/* =========================================================
   DUAL-MODE INTERACTIVE PORTFOLIO ENGINE — TAKÁCS RÓBERT
   Mode Chooser + Classic Website + Ultra-Lifelike 3D World
   with 3 Camera Modes, Speed Camera Trap & Dynamic Physics
   ========================================================= */
(function () {
    const DATA = window.PORTFOLIO_DATA;
    const canvas = document.getElementById("webgl");
    const sound = new window.SoundEngine();

    /* ---------- APP MODE STATE ---------- */
    let appMode = "chooser"; // "chooser" | "classic" | "3d"
    let lastActiveMode = null;
    let animRunning = true;
    let modalOpen = false;
    let activePad = null;
    let currentZoneId = "home";
    let toastTimeout = null;

    const THEMES = [
        { id: "day",    icon: "fa-sun",       toast: "☀️ Vibrant Day Lighting" },
        { id: "sunset", icon: "fa-cloud-sun", toast: "🌅 Golden Sunset Lighting" },
        { id: "night",  icon: "fa-moon",      toast: "🌙 Neon Night & Aurora Lighting" }
    ];
    let themeIdx = 0;

    const SEASONS = [
        { id: "winter", label: "Winter", icon: "fa-snowflake", toast: "❄️ Winter — Alpine Snow, Frozen River & Snowman" },
        { id: "summer", label: "Summer", icon: "fa-sun",       toast: "☀️ Summer — Lush Meadow, Waterfall & Swimming Ducks" },
        { id: "spring", label: "Spring", icon: "fa-seedling",  toast: "🌸 Spring — Blooming Sakura & Wildflowers" },
        { id: "autumn", label: "Autumn", icon: "fa-leaf",      toast: "🍂 Autumn — Golden Foliage & Falling Leaves" }
    ];
    let seasonToastShown = false;

    const CAM_MODES = [
        { id: "diorama", icon: "fa-cube",  toast: "🎥 Diorama Camera (Drag to peek · Scroll to zoom)" },
        { id: "chase",   icon: "fa-car",   toast: "🏎️ Supercar Chase Camera (Dynamic Turbo FOV)" },
        { id: "orbit",   icon: "fa-globe", toast: "📸 Photo Orbit Mode (Click & drag 360° around car)" }
    ];
    let camModeIdx = 0;
    let orbitYaw = 0.72;
    let orbitPitch = 0.56;
    let isDraggingCam = false;
    let dragLastX = 0, dragLastY = 0;

    /* ---------- THREE.JS RENDERER & CAMERA (CRISP ADAPTIVE DPR) ---------- */
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
        stencil: false
    });
    const maxDpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let currentDpr = maxDpr;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 440);
    let camZoom = window.innerWidth < 720 ? 1.28 : 1.0;
    const baseCamOffset = new THREE.Vector3(20, 21.5, 23);
    const camPos = new THREE.Vector3(20, 21.5, 30);
    const camLook = new THREE.Vector3(0, 1, 7);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    /* ---------- BUILD LIFELIKE 3D WORLD + HDR GPU POST-FX ---------- */
    const world = new window.PortfolioWorld(scene, renderer, DATA);
    const postFX = window.PostFXPipeline ? new window.PostFXPipeline(renderer, scene, camera) : null;
    if (postFX) {
        world.postFX = postFX;
        world.applyVisualState(world.theme, world.season);
    }
    let seasonIdx = Math.max(0, SEASONS.findIndex(s => s.id === world.season));
    let camShake = 0;

    /* ---------- CAR PHYSICS STATE ---------- */
    const car = {
        x: 0, y: 0, z: 7,
        heading: 0,
        vx: 0, vy: 0, vz: 0,
        steer: 0, wheelSpin: 0,
        pitch: 0, roll: 0,
        wingAngle: 0,
        grounded: true,
        airTime: 0,
        exhaustTimer: 0, skidTimer: 0, dustTimer: 0
    };

    const keys = { forward: false, backward: false, left: false, right: false, boost: false };
    const joy = { x: 0, y: 0, active: false };

    /* ---------- DOM ELEMENTS ---------- */
    const modeChooser = document.getElementById("modeChooser");
    const classicView = document.getElementById("classicView");
    const hudNav = document.getElementById("hudNav");
    const hudZoneName = document.getElementById("hudZoneName");
    const hudSpeedValue = document.getElementById("hudSpeedValue");
    const padPrompt = document.getElementById("padPrompt");
    const padPromptLabel = document.getElementById("padPromptLabel");
    const toastBanner = document.getElementById("toastBanner");
    const detailModal = document.getElementById("detailModal");
    const detailContent = document.getElementById("detailContent");
    const worldLabelsEl = document.getElementById("worldLabels");
    const minimapCanvas = document.getElementById("minimap");
    const minimapCtx = minimapCanvas.getContext("2d");
    const seasonToggleBtn = document.getElementById("seasonToggleBtn");
    const seasonLabelEl = document.getElementById("seasonLabel");
    const cameraToggleBtn = document.getElementById("cameraToggleBtn");

    function syncSeasonButton() {
        const s = SEASONS[seasonIdx];
        if (!seasonToggleBtn) return;
        seasonToggleBtn.setAttribute("data-season", s.id);
        seasonToggleBtn.querySelector("i").className = `fas ${s.icon}`;
        if (seasonLabelEl) {
            const isAuto = s.id === world.autoSeason;
            seasonLabelEl.textContent = isAuto ? `${s.label} · Auto` : s.label;
        }
    }
    syncSeasonButton();

    /* ---------- CLASSIC WEBSITE ELEMENTS ---------- */
    const classicSections = document.querySelectorAll("#classicView main section[id]");
    const classicNavLinks = document.querySelectorAll(".c-nav-links a");
    const classicScrollProgress = document.getElementById("classicScrollProgress");
    const classicScrollTop = document.getElementById("classicScrollTop");

    function showToast(msg) {
        toastBanner.textContent = msg;
        toastBanner.classList.add("show");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toastBanner.classList.remove("show"), 2600);
    }

    function cycleCameraMode() {
        camModeIdx = (camModeIdx + 1) % CAM_MODES.length;
        const m = CAM_MODES[camModeIdx];
        if (cameraToggleBtn) {
            cameraToggleBtn.querySelector("i").className = `fas ${m.icon}`;
        }
        if (m.id === "orbit") {
            orbitYaw = Math.atan2(camPos.x - car.x, camPos.z - car.z);
            orbitPitch = 0.42;
        }
        showToast(m.toast);
    }

    /* ---------- MODE SWITCHING (Chooser <-> Classic <-> 3D) ---------- */
    function setAppMode(nextMode, targetSectionId) {
        appMode = nextMode;
        document.body.setAttribute("data-mode", nextMode);

        if (nextMode === "chooser") {
            modeChooser.classList.remove("hidden");
            classicView.setAttribute("aria-hidden", "true");
            closeModal();
            keys.forward = keys.backward = keys.left = keys.right = keys.boost = false;
            car.vx = car.vz = 0;
            sound.silenceEngine();
            if (!animRunning) {
                animRunning = true;
                clock.getDelta();
                animate();
            }
            return;
        }

        lastActiveMode = nextMode;
        modeChooser.classList.add("hidden");

        if (nextMode === "classic") {
            classicView.setAttribute("aria-hidden", "false");
            closeModal();
            animRunning = false;
            keys.forward = keys.backward = keys.left = keys.right = keys.boost = false;
            sound.silenceEngine();
            requestAnimationFrame(() => {
                if (targetSectionId && targetSectionId !== "home") {
                    const el = document.getElementById(`c-${targetSectionId}`);
                    if (el) { el.scrollIntoView({ behavior: "auto" }); updateClassicScroll(); return; }
                }
                window.scrollTo(0, 0);
                updateClassicScroll();
            });
        } else if (nextMode === "3d") {
            classicView.setAttribute("aria-hidden", "true");
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            if (!animRunning) {
                animRunning = true;
                clock.getDelta();
                animate();
            }
            if (!seasonToastShown) {
                seasonToastShown = true;
                const cur = SEASONS[seasonIdx];
                showToast(`${cur.toast.split("—")[0].trim()} · Press C for Chase/Orbit Cam · Drag to inspect!`);
            }
        }
    }

    function updateClassicScroll() {
        if (appMode !== "classic") return;
        const scrollY = window.scrollY;
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        if (classicScrollProgress && docH > 0) {
            const pct = Math.min(100, Math.max(0, (scrollY / docH) * 100));
            classicScrollProgress.style.setProperty("--scroll-progress", `${pct}%`);
        }
        let current = "c-home";
        const trigger = scrollY + window.innerHeight * 0.35;
        classicSections.forEach(sec => {
            if (sec.offsetHeight > 0 && trigger >= sec.offsetTop) current = sec.id;
        });
        if (docH > 0 && scrollY >= docH - 40 && classicSections.length) {
            current = classicSections[classicSections.length - 1].id;
        }
        classicNavLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === `#${current}`));
        if (classicScrollTop) classicScrollTop.classList.toggle("visible", scrollY > 320);
    }

    window.addEventListener("scroll", updateClassicScroll, { passive: true });
    if (classicScrollTop) {
        classicScrollTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    }

    /* ---------- BUILD 3D TOP QUICK-TELEPORT NAV ---------- */
    const navButtons = {};
    DATA.zones.forEach(z => {
        const btn = document.createElement("button");
        btn.className = "hud-nav-btn";
        btn.type = "button";
        btn.innerHTML = `<i class="fas ${z.icon}"></i><span>${z.navLabel}</span>`;
        btn.addEventListener("click", () => {
            sound.init();
            sound.playOpen();
            if (appMode !== "3d") setAppMode("3d");
            teleportToZone(z.id, z.id !== "home");
        });
        hudNav.appendChild(btn);
        navButtons[z.id] = btn;
    });

    /* ---------- BUILD 3D PROJECTED WORLD LABELS ---------- */
    const labelDomItems = world.worldLabels.map(lbl => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "world-label";
        el.style.setProperty("--label-accent", lbl.color);
        el.innerHTML = `<strong>${lbl.title}</strong><span>${lbl.subtitle}</span>`;
        el.addEventListener("click", () => {
            sound.init();
            sound.playOpen();
            triggerAction(lbl.actionType, lbl.actionPayload);
        });
        worldLabelsEl.appendChild(el);
        return { data: lbl, el };
    });

    /* ---------- MODAL RENDERERS ---------- */
    const CSHARP_SVG = `<svg viewBox="0 0 61 48" xmlns="http://www.w3.org/2000/svg" aria-label="C#"><path d="M40.85 9.86 A22 22 0 1 0 40.85 38.14 L33.19 31.71 A12 12 0 1 1 33.19 16.29 Z"/><rect x="43.3" y="14" width="3.4" height="20" rx="0.7"/><rect x="51.3" y="14" width="3.4" height="20" rx="0.7"/><rect x="39" y="18.3" width="20" height="3.4" rx="0.7"/><rect x="39" y="26.3" width="20" height="3.4" rx="0.7"/></svg>`;

    function openProjectModal(projectId) {
        const proj = DATA.projects.find(p => p.id === projectId) || DATA.projects[0];
        const pills = DATA.projects.map(p =>
            `<button type="button" class="proj-switch-pill ${p.id === proj.id ? "active" : ""}" data-pid="${p.id}">${p.shortTitle}</button>`
        ).join("");
        detailContent.innerHTML = `
            <span class="modal-eyebrow"><i class="fas ${proj.icon}"></i> ${proj.eyebrow}</span>
            <h2 class="modal-title">${proj.title}</h2>
            <p class="modal-lead">${proj.summary}</p>
            <ul class="project-highlights">
                ${proj.highlights.map(h => `<li><i class="fas fa-circle-check"></i><span>${h}</span></li>`).join("")}
            </ul>
            <div class="modal-footer-row">
                <div class="project-switcher">${pills}</div>
                <a href="${proj.url}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="flex:0 0 auto;padding:0.72rem 1.35rem;">
                    <i class="fab fa-github"></i><span>Open on GitHub</span>
                </a>
            </div>
        `;
        detailContent.querySelectorAll(".proj-switch-pill").forEach(btn => {
            btn.addEventListener("click", () => {
                sound.playOpen();
                const pid = btn.getAttribute("data-pid");
                const target = DATA.projects.find(p => p.id === pid);
                if (target) {
                    car.x = target.padPos.x; car.z = target.padPos.z; car.y = 0.25;
                    car.heading = 0; car.vx = car.vz = car.vy = 0;
                }
                openProjectModal(pid);
            });
        });
        openModal();
    }

    function openSectionModal(sectionId) {
        if (sectionId === "projects") { openProjectModal(DATA.projects[0].id); return; }

        if (sectionId === "about") {
            detailContent.innerHTML = `
                <span class="modal-eyebrow"><i class="fas fa-user"></i> Background</span>
                <h2 class="modal-title">About Me</h2>
                <div class="modal-about-top">
                    <div class="modal-about-photo"><img src="${DATA.profile.aboutPhoto}" alt="${DATA.profile.name}"></div>
                    <div>
                        <p class="modal-lead" style="margin-bottom:0;">${DATA.about.intro}</p>
                        <div class="modal-facts">
                            ${DATA.about.facts.map(f => `<span class="fact-chip"><i class="fas ${f.icon}"></i> ${f.text}</span>`).join("")}
                        </div>
                    </div>
                </div>
                <div class="modal-interests-row">
                    <div>
                        <span class="modal-eyebrow"><i class="fas fa-compass"></i> Beyond Code</span>
                        <h4 style="font-size:1.1rem;margin-bottom:0.45rem;">Interests</h4>
                        <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.6;">${DATA.about.interests}</p>
                        <div class="modal-facts">
                            ${DATA.about.chips.map(c => `<span class="fact-chip"><i class="fas ${c.icon}"></i> ${c.label}</span>`).join("")}
                        </div>
                    </div>
                    <div class="modal-meme"><img src="${DATA.profile.memePhoto}" alt="VS said no"></div>
                </div>
            `;
        } else if (sectionId === "work") {
            detailContent.innerHTML = `
                <span class="modal-eyebrow"><i class="fas fa-briefcase"></i> Career Timeline</span>
                <h2 class="modal-title">Work Experience</h2>
                <div class="modal-work-list">
                    ${DATA.work.map(w => `
                        <div class="modal-work-card ${w.current ? "current" : ""}">
                            <a href="${w.url}" target="_blank" rel="noopener noreferrer" class="modal-work-logo" style="background:${w.logoBg};">
                                <img src="${w.logo}" alt="${w.company}" style="object-fit:${w.logoFit};transform:scale(${w.logoScale});">
                            </a>
                            <div class="modal-work-body">
                                <div class="modal-work-head">
                                    <h4>${w.role}</h4>
                                    <span class="date-pill ${w.current ? "live" : ""}">${w.current ? '<span class="live-dot"></span>' : ""}${w.period}</span>
                                </div>
                                <a href="${w.url}" target="_blank" rel="noopener noreferrer" class="company-link">
                                    ${w.company} <i class="fas fa-arrow-up-right-from-square" style="font-size:0.7rem;"></i>
                                </a>
                                <p>${w.desc}</p>
                            </div>
                        </div>
                    `).join("")}
                </div>
            `;
        } else if (sectionId === "education") {
            detailContent.innerHTML = `
                <span class="modal-eyebrow"><i class="fas fa-graduation-cap"></i> Academic</span>
                <h2 class="modal-title">Education</h2>
                <div class="modal-edu-grid">
                    ${DATA.education.map(e => `
                        <div class="modal-edu-card">
                            <a href="${e.url}" target="_blank" rel="noopener noreferrer" class="modal-edu-banner ${e.logoClass}">
                                <img src="${e.logo}" alt="${e.school}">
                            </a>
                            <div class="modal-edu-body">
                                <div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-bottom:0.2rem;">
                                    <span class="date-pill ${e.current ? "live" : ""}">${e.current ? '<span class="live-dot"></span>' : ""}${e.period}</span>
                                    <span class="date-pill">${e.level}</span>
                                </div>
                                <h4>${e.degree}</h4>
                                <a href="${e.url}" target="_blank" rel="noopener noreferrer" class="company-link">
                                    ${e.school} <i class="fas fa-arrow-up-right-from-square" style="font-size:0.68rem;"></i>
                                </a>
                                <span class="modal-edu-loc"><i class="fas fa-location-dot"></i>${e.location}</span>
                            </div>
                        </div>
                    `).join("")}
                </div>
            `;
        } else if (sectionId === "skills") {
            detailContent.innerHTML = `
                <span class="modal-eyebrow"><i class="fas fa-tools"></i> Expertise</span>
                <h2 class="modal-title">Skills</h2>
                <div class="modal-skills-grid">
                    ${DATA.skills.map(s => `
                        <div class="modal-skill-card">
                            <div class="modal-skill-icon">${s.isCSharp ? CSHARP_SVG : `<i class="fas ${s.icon}"></i>`}</div>
                            <h4>${s.name}</h4>
                            <p>${s.desc}</p>
                        </div>
                    `).join("")}
                </div>
            `;
        } else if (sectionId === "contact") {
            detailContent.innerHTML = `
                <span class="modal-eyebrow"><i class="fas fa-envelope"></i> Get in Touch</span>
                <h2 class="modal-title">Contact Me</h2>
                <p class="modal-lead">Open to interesting technical challenges, collaborations, and conversations.</p>
                <div class="modal-contact-grid">
                    <a href="mailto:${DATA.profile.email}" class="modal-contact-btn"><i class="fas fa-envelope"></i><strong>Email</strong><span>${DATA.profile.email}</span></a>
                    <a href="${DATA.profile.linkedin}" target="_blank" rel="noopener noreferrer" class="modal-contact-btn"><i class="fab fa-linkedin-in"></i><strong>LinkedIn</strong><span>/in/takacsrobi</span></a>
                    <a href="${DATA.profile.github}" target="_blank" rel="noopener noreferrer" class="modal-contact-btn"><i class="fab fa-github"></i><strong>GitHub</strong><span>@takacsrobi</span></a>
                </div>
                <div class="modal-contact-foot">
                    <span><i class="fas fa-map-marker-alt" style="color:var(--primary);margin-right:0.4rem;"></i>${DATA.profile.location}</span>
                    <span>&copy; 2026 ${DATA.profile.name}</span>
                </div>
            `;
        }
        openModal();
    }

    function openModal() {
        modalOpen = true;
        detailModal.classList.add("open");
        detailModal.setAttribute("aria-hidden", "false");
        keys.forward = keys.backward = keys.left = keys.right = keys.boost = false;
    }

    function closeModal() {
        modalOpen = false;
        detailModal.classList.remove("open");
        detailModal.setAttribute("aria-hidden", "true");
    }

    function triggerAction(type, payload) {
        if (type === "project") {
            const p = DATA.projects.find(item => item.id === payload);
            if (p) {
                car.x = p.padPos.x; car.z = p.padPos.z; car.y = 0.8;
                car.vx = car.vz = 0; car.heading = 0;
            }
            openProjectModal(payload);
        } else if (type === "section") {
            teleportToZone(payload, true);
        } else if (type === "teleport") {
            car.x = payload.x; car.z = payload.z; car.y = 0.8;
            car.heading = payload.heading || 0; car.vx = car.vz = 0;
            showToast("🎳 Ready to bowl! Drive forward!");
        }
    }

    function teleportToZone(zoneId, shouldOpenModal) {
        const z = DATA.zones.find(item => item.id === zoneId);
        if (!z) return;
        car.x = z.x; car.z = z.z; car.y = 0.9;
        car.vy = 0; car.vx = car.vz = 0; car.heading = z.heading;
        if (shouldOpenModal && zoneId !== "home") {
            openSectionModal(zoneId);
        } else {
            closeModal();
            showToast(`📍 ${z.label}`);
        }
    }

    /* ---------- ACTIONS ---------- */
    function doHorn() {
        sound.playHorn();
        world.hornRingState = 1.0;
        world.dynamicProps.forEach(p => {
            const dx = p.mesh.position.x - car.x;
            const dz = p.mesh.position.z - car.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.1 && d < 8.0) {
                const force = (1 - d / 8.0) * 9.5;
                p.awake = true;
                p.vx += (dx / d) * force; p.vz += (dz / d) * force; p.vy += force * 0.45;
            }
        });
    }

    function doHop() {
        if (!car.grounded) return;
        car.vy = 11.5; car.grounded = false;
        sound.playHop();
    }

    function resetWorld() {
        world.resetDynamicProps();
        car.x = 0; car.z = 7; car.y = 1.2;
        car.vx = car.vy = car.vz = 0; car.heading = 0; car.steer = 0;
        sound.playChime([392, 523.25]);
        showToast("🔄 World, Bricks & Pins Reset!");
    }

    /* ---------- BUTTON BINDINGS ---------- */
    function enterClassic() { sound.init(); sound.playOpen(); setAppMode("classic"); }
    function enter3D() { sound.init(); sound.playChime(); setAppMode("3d"); }

    document.getElementById("chooseClassicBtn").addEventListener("click", enterClassic);
    document.getElementById("choose3DBtn").addEventListener("click", enter3D);
    document.getElementById("switchTo3DBtn").addEventListener("click", enter3D);
    document.getElementById("heroSwitch3DBtn").addEventListener("click", enter3D);
    document.getElementById("switchToClassicBtn").addEventListener("click", () => {
        sound.playOpen();
        setAppMode("classic", currentZoneId);
    });
    document.getElementById("brandHomeBtn").addEventListener("click", () => {
        sound.init();
        teleportToZone("home", false);
    });

    if (seasonToggleBtn) {
        seasonToggleBtn.addEventListener("click", () => {
            sound.init(); sound.playOpen();
            seasonIdx = (seasonIdx + 1) % SEASONS.length;
            const s = SEASONS[seasonIdx];
            world.applySeason(s.id);
            syncSeasonButton();
            rebuildMinimapCache();
            showToast(s.toast);
        });
    }

    if (cameraToggleBtn) {
        cameraToggleBtn.addEventListener("click", () => {
            sound.init(); sound.playOpen();
            cycleCameraMode();
        });
    }

    document.getElementById("themeToggleBtn").addEventListener("click", e => {
        sound.init(); sound.playOpen();
        themeIdx = (themeIdx + 1) % THEMES.length;
        const t = THEMES[themeIdx];
        world.applyTheme(t.id);
        document.body.setAttribute("data-theme", t.id);
        e.currentTarget.querySelector("i").className = `fas ${t.icon}`;
        showToast(t.toast);
    });

    document.getElementById("soundToggleBtn").addEventListener("click", e => {
        sound.init();
        const next = !sound.enabled;
        sound.setEnabled(next);
        e.currentTarget.classList.toggle("muted", !next);
        e.currentTarget.querySelector("i").className = next ? "fas fa-volume-high" : "fas fa-volume-xmark";
    });

    document.getElementById("resetWorldBtn").addEventListener("click", () => { sound.init(); resetWorld(); });
    document.getElementById("helpBtn").addEventListener("click", () => setAppMode("chooser"));
    document.getElementById("detailCloseBtn").addEventListener("click", closeModal);
    document.getElementById("detailBackdrop").addEventListener("click", closeModal);

    padPrompt.addEventListener("click", () => {
        if (!activePad) return;
        sound.init(); sound.playOpen();
        triggerAction(activePad.actionType, activePad.actionPayload);
    });

    minimapCanvas.addEventListener("click", e => {
        const rect = minimapCanvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        car.x = Math.max(-52, Math.min(52, (nx * 120) - 60));
        car.z = Math.max(-52, Math.min(52, (ny * 120) - 60));
        const onBridge = Math.abs(car.x + 18.5) <= 6.6 && Math.abs(car.z) <= 3.6;
        car.y = onBridge ? 2.4 : Math.max(0, world.getTerrainHeight(car.x, car.z)) + 1.0;
        car.vx = car.vz = car.vy = 0;
        sound.init(); sound.playHop();
    });

    /* ---------- CANVAS MOUSE DRAG ORBIT / PEEK ---------- */
    canvas.addEventListener("pointerdown", e => {
        if (appMode !== "3d" || modalOpen) return;
        isDraggingCam = true;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
    });
    window.addEventListener("pointermove", e => {
        if (!isDraggingCam || appMode !== "3d" || modalOpen) return;
        const dx = e.clientX - dragLastX;
        const dy = e.clientY - dragLastY;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
        if (CAM_MODES[camModeIdx].id !== "orbit" && Math.hypot(dx, dy) > 2) {
            camModeIdx = 2; // Smoothly switch to Orbit mode when user drags canvas!
            if (cameraToggleBtn) cameraToggleBtn.querySelector("i").className = "fas fa-globe";
        }
        orbitYaw -= dx * 0.0065;
        orbitPitch = Math.max(0.16, Math.min(1.22, orbitPitch + dy * 0.0055));
    });
    window.addEventListener("pointerup", () => { isDraggingCam = false; });

    /* ---------- KEYBOARD & WHEEL ---------- */
    window.addEventListener("keydown", e => {
        if (e.code === "Escape") {
            e.preventDefault();
            if (modalOpen) closeModal();
            else if (appMode !== "chooser") setAppMode("chooser");
            else if (lastActiveMode) setAppMode(lastActiveMode);
            return;
        }
        if (appMode !== "3d" || modalOpen) return;

        sound.init();
        if (e.code === "KeyW" || e.code === "ArrowUp")    { keys.forward = true;  e.preventDefault(); }
        if (e.code === "KeyS" || e.code === "ArrowDown")  { keys.backward = true; e.preventDefault(); }
        if (e.code === "KeyA" || e.code === "ArrowLeft")  { keys.left = true;     e.preventDefault(); }
        if (e.code === "KeyD" || e.code === "ArrowRight") { keys.right = true;    e.preventDefault(); }
        if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.boost = true;
        if (e.code === "Space") { e.preventDefault(); doHop(); }
        if (e.code === "KeyH")  doHorn();
        if (e.code === "KeyR")  resetWorld();
        if (e.code === "KeyC")  cycleCameraMode();
        if ((e.code === "Enter" || e.code === "KeyE") && activePad) {
            sound.playOpen();
            triggerAction(activePad.actionType, activePad.actionPayload);
        }
    });

    window.addEventListener("keyup", e => {
        if (e.code === "KeyW" || e.code === "ArrowUp")    keys.forward = false;
        if (e.code === "KeyS" || e.code === "ArrowDown")  keys.backward = false;
        if (e.code === "KeyA" || e.code === "ArrowLeft")  keys.left = false;
        if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = false;
        if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.boost = false;
    });

    window.addEventListener("wheel", e => {
        if (appMode !== "3d" || modalOpen) return;
        camZoom = Math.max(0.45, Math.min(1.65, camZoom + e.deltaY * 0.00055));
    }, { passive: true });

    /* ---------- MOBILE VIRTUAL JOYSTICK ---------- */
    const joyBase = document.getElementById("joystickBase");
    const joyKnob = document.getElementById("joystickKnob");
    let joyPointerId = null;

    function updateJoystick(clientX, clientY) {
        const rect = joyBase.getBoundingClientRect();
        const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.38;
        let dx = clientX - cx, dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        joy.x = dx / maxR; joy.y = dy / maxR;
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    joyBase.addEventListener("pointerdown", e => {
        sound.init(); joyPointerId = e.pointerId; joy.active = true;
        joyBase.setPointerCapture(e.pointerId); updateJoystick(e.clientX, e.clientY);
    });
    joyBase.addEventListener("pointermove", e => { if (e.pointerId === joyPointerId) updateJoystick(e.clientX, e.clientY); });
    function releaseJoystick(e) {
        if (e.pointerId !== joyPointerId) return;
        joyPointerId = null; joy.active = false; joy.x = joy.y = 0;
        joyKnob.style.transform = "translate(0px, 0px)";
    }
    joyBase.addEventListener("pointerup", releaseJoystick);
    joyBase.addEventListener("pointercancel", releaseJoystick);

    const mobBoostBtn = document.getElementById("mobBoostBtn");
    mobBoostBtn.addEventListener("pointerdown", () => { sound.init(); keys.boost = true; });
    mobBoostBtn.addEventListener("pointerup", () => { keys.boost = false; });
    mobBoostBtn.addEventListener("pointerleave", () => { keys.boost = false; });
    document.getElementById("mobHopBtn").addEventListener("click", () => { sound.init(); doHop(); });
    document.getElementById("mobHornBtn").addEventListener("click", () => { sound.init(); doHorn(); });

    /* ---------- PHYSICS ---------- */
    const _backVec = new THREE.Vector3();
    const _exhaustPos = new THREE.Vector3();
    let lastSpeedKmh = -1;
    let lastShownPadId = null;
    let lastNavZoneId = null;

    function stepPhysics(dt, elapsed) {
        let throttle = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0);
        let steerInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);

        if (joy.active && Math.hypot(joy.x, joy.y) > 0.12) {
            const targetAngle = Math.atan2(-joy.x, -joy.y) - Math.PI * 0.25;
            let diff = targetAngle - car.heading;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            steerInput = Math.max(-1, Math.min(1, diff * 2.2));
            throttle = Math.min(1, Math.hypot(joy.x, joy.y) * 1.15);
        }

        const isBoosting = keys.boost && throttle > 0.1;
        const forwardX = -Math.sin(car.heading), forwardZ = -Math.cos(car.heading);
        const rightX = Math.cos(car.heading), rightZ = -Math.sin(car.heading);

        let fwdSpeed = car.vx * forwardX + car.vz * forwardZ;
        let latSpeed = car.vx * rightX + car.vz * rightZ;

        const accel = isBoosting ? 60 : 35;
        const maxSpeed = isBoosting ? 36 : 23.5;
        if (throttle > 0) fwdSpeed += throttle * accel * dt;
        else if (throttle < 0) fwdSpeed += throttle * 27 * dt;
        else fwdSpeed *= Math.pow(0.18, dt);
        fwdSpeed = Math.max(-12, Math.min(maxSpeed, fwdSpeed));

        car.steer += (steerInput * 0.50 - car.steer) * Math.min(1, dt * 12);
        const speedFactor = Math.min(1, Math.abs(fwdSpeed) / 4.2);
        car.heading += steerInput * 2.48 * speedFactor * (fwdSpeed >= -0.2 ? 1 : -1) * dt;

        const grip = Math.abs(steerInput) > 0.5 && Math.abs(fwdSpeed) > 10 ? 0.045 : 0.003;
        latSpeed *= Math.pow(grip, dt);

        const nFwdX = -Math.sin(car.heading), nFwdZ = -Math.cos(car.heading);
        const nRightX = Math.cos(car.heading), nRightZ = -Math.sin(car.heading);
        car.vx = nFwdX * fwdSpeed + nRightX * latSpeed;
        car.vz = nFwdZ * fwdSpeed + nRightZ * latSpeed;

        car.x += car.vx * dt;
        car.z += car.vz * dt;

        const limit = 53.8;
        if (car.x > limit)  { car.x = limit;  car.vx *= -0.38; sound.playKnock(0.45); }
        if (car.x < -limit) { car.x = -limit; car.vx *= -0.38; sound.playKnock(0.45); }
        if (car.z > limit)  { car.z = limit;  car.vz *= -0.38; sound.playKnock(0.45); }
        if (car.z < -limit) { car.z = -limit; car.vz *= -0.38; sound.playKnock(0.45); }

        // Smooth Terrain Elevation + Arched Wooden Bridge + Stunt Ramp Pitch!
        const terrainH = Math.max(0, world.getTerrainHeight(car.x, car.z));
        let floorY = terrainH;
        let surfacePitch = 0;

        world.bridges.forEach(b => {
            if (Math.abs(car.x - b.x) <= b.halfLen && Math.abs(car.z - b.z) <= b.halfWidth) {
                const t = Math.max(0, Math.min(1, (car.x - (b.x - b.halfLen)) / (b.halfLen * 2)));
                const by = b.archHeight * Math.sin(Math.PI * t);
                if (by >= floorY - 0.5) {
                    floorY = by;
                    const dydx = (b.archHeight * Math.PI / (b.halfLen * 2)) * Math.cos(Math.PI * t);
                    surfacePitch = Math.atan(dydx * nFwdX);
                }
            }
        });

        world.ramps.forEach(r => {
            if (Math.abs(car.x - r.x) < r.hw && Math.abs(car.z - r.z) < r.hd) {
                const prog = (r.z + r.hd - car.z) / (r.hd * 2);
                const rampY = Math.max(0, prog) * r.height;
                if (rampY > floorY) {
                    floorY = rampY;
                    surfacePitch = Math.atan((r.height / (r.hd * 2)) * (-nFwdZ));
                }
                if (prog > 0.85 && fwdSpeed > 11 && car.y <= rampY + 0.35) {
                    car.vy = Math.min(16.2, fwdSpeed * 0.59);
                    car.grounded = false;
                    sound.playHop();
                    if (fwdSpeed > 17) showToast("🚀 BIG AIR! Koenigsegg Launch!");
                }
            }
        });

        car.vy -= 32 * dt;
        car.y += car.vy * dt;
        if (car.y <= floorY) {
            if (!car.grounded && car.vy < -5) {
                sound.playKnock(0.45);
                camShake = Math.min(0.42, camShake + Math.abs(car.vy) * 0.022);
                if (car.airTime > 0.72) {
                    showToast(`🏆 Stunt Landing! Airtime: ${car.airTime.toFixed(2)}s`);
                }
            }
            car.y = floorY; car.vy = 0; car.grounded = true; car.airTime = 0;
        } else {
            car.grounded = false;
            car.airTime += dt;
        }

        // Tactile Speed-Bump Suspension Jolt when driving across the asphalt speed bumps!
        if (car.grounded && Math.abs(fwdSpeed) > 6.5) {
            const onBump1 = Math.abs(car.x) < 3.6 && Math.abs(car.z + 11.4) < 0.45;
            const onBump2 = Math.abs(car.z) < 3.2 && Math.abs(car.x - 25.6) < 0.45;
            if (onBump1 || onBump2) {
                car.vy = Math.min(3.6, Math.abs(fwdSpeed) * 0.14);
                car.grounded = false;
                camShake = Math.max(camShake, 0.10);
            }
        }

        // Static Colliders
        const carR = 1.26;
        world.staticColliders.forEach(c => {
            if (c.type === "circle") {
                const dx = car.x - c.x, dz = car.z - c.z, md = carR + c.r, dist = Math.hypot(dx, dz);
                if (dist < md && dist > 0.001) {
                    const nx = dx / dist, nz = dz / dist;
                    car.x = c.x + nx * md; car.z = c.z + nz * md;
                    const dot = car.vx * nx + car.vz * nz;
                    if (dot < 0) { car.vx -= 1.45 * dot * nx; car.vz -= 1.45 * dot * nz; sound.playKnock(Math.min(1, Math.abs(dot) / 14)); }
                }
            } else {
                const cx = Math.max(c.x - c.hw, Math.min(car.x, c.x + c.hw));
                const cz = Math.max(c.z - c.hd, Math.min(car.z, c.z + c.hd));
                const dx = car.x - cx, dz = car.z - cz, dist = Math.hypot(dx, dz);
                if (dist < carR && dist > 0.001) {
                    const nx = dx / dist, nz = dz / dist;
                    car.x = cx + nx * carR; car.z = cz + nz * carR;
                    const dot = car.vx * nx + car.vz * nz;
                    if (dot < 0) { car.vx -= 1.45 * dot * nx; car.vz -= 1.45 * dot * nz; sound.playKnock(Math.min(1, Math.abs(dot) / 14)); }
                }
            }
        });

        // Dynamic Physics Props (Letters, Bricks, Bowling Pins, Soccer Ball, Barrels, Cones, Crates)
        const props = world.dynamicProps;
        for (let i = 0; i < props.length; i++) {
            const p = props[i], pos = p.mesh.position;
            const dx = pos.x - car.x, dz = pos.z - car.z, md = carR + p.radius, dist = Math.hypot(dx, dz);
            if (dist < md && dist > 0.001 && Math.abs(pos.y - car.y) < 2.3) {
                p.awake = true;
                const nx = dx / dist, nz = dz / dist;
                pos.x = car.x + nx * md; pos.z = car.z + nz * md;
                const rel = Math.hypot(car.vx, car.vz);
                const imp = Math.max(4.5, rel * 1.15) / Math.sqrt(p.mass);
                p.vx += nx * imp + car.vx * 0.45; p.vz += nz * imp + car.vz * 0.45;
                p.vy += Math.min(7.8, 2.2 + rel * 0.24);
                p.rx += (Math.random() - 0.5) * 9; p.rz += (Math.random() - 0.5) * 9;
                sound.playKnock(Math.min(1, rel / 14), p.kind);
                if (rel > 9 && (p.kind === "brick" || p.kind === "letter" || p.kind === "crate")) {
                    camShake = Math.min(0.28, camShake + 0.08);
                }
                // Wake any bricks/crates stacked directly above this hit prop!
                for (let k = 0; k < props.length; k++) {
                    const other = props[k];
                    if (!other.awake && Math.hypot(other.mesh.position.x - pos.x, other.mesh.position.z - pos.z) < 2.2) {
                        other.awake = true;
                    }
                }
            }
            for (let j = i + 1; j < props.length; j++) {
                const q = props[j];
                if (!p.awake && !q.awake) continue;
                const qx = q.mesh.position.x - pos.x, qz = q.mesh.position.z - pos.z;
                const m2 = p.radius + q.radius, d2 = qx * qx + qz * qz;
                const vertTol = Math.max(0.32, (p.halfHeight + q.halfHeight) * 0.65);
                if (d2 < m2 * m2 && d2 > 0.0001 && Math.abs(q.mesh.position.y - pos.y) < vertTol) {
                    p.awake = true; q.awake = true;
                    const d = Math.sqrt(d2), nx = qx / d, nz = qz / d, ov = (m2 - d) * 0.5;
                    pos.x -= nx * ov; pos.z -= nz * ov; q.mesh.position.x += nx * ov; q.mesh.position.z += nz * ov;
                    const vn = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
                    if (vn > 0) {
                        const ji = vn * 0.85;
                        p.vx -= ji * nx; p.vz -= ji * nz; q.vx += ji * nx; q.vz += ji * nz;
                        if (q.kind === "pin" || q.kind === "brick") {
                            q.vy += Math.min(4.5, ji * 0.35);
                            q.rx += (Math.random() - 0.5) * 8; q.rz += (Math.random() - 0.5) * 8;
                        }
                    }
                }
            }
            const pFloor = Math.max(0, world.getTerrainHeight(pos.x, pos.z)) + p.halfHeight;
            if (p.awake && (Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz) > 0.04 || pos.y > pFloor + 0.02)) {
                p.vy -= 26 * dt; pos.x += p.vx * dt; pos.y += p.vy * dt; pos.z += p.vz * dt;
                if (pos.y < pFloor) {
                    pos.y = pFloor;
                    p.vy = Math.abs(p.vy) > 1.5 ? -p.vy * p.bounciness : 0;
                    p.vx *= Math.pow(p.friction, dt * 60); p.vz *= Math.pow(p.friction, dt * 60);
                    p.rx *= Math.pow(0.86, dt * 60); p.rz *= Math.pow(0.86, dt * 60);
                }
                if (p.kind === "soccer" || p.kind === "ball") {
                    p.mesh.rotation.x += p.vz * dt * 1.1; p.mesh.rotation.z -= p.vx * dt * 1.1;
                } else {
                    p.mesh.rotation.x += p.rx * dt; p.mesh.rotation.z += p.rz * dt;
                    if (p.kind === "pin" && (Math.abs(p.mesh.rotation.x) > 0.48 || Math.abs(p.mesh.rotation.z) > 0.48 || Math.hypot(pos.x - p.homePos.x, pos.z - p.homePos.z) > 0.95)) {
                        p.fallen = true;
                    }
                }
                pos.x = Math.max(-54.8, Math.min(54.8, pos.x));
                pos.z = Math.max(-54.8, Math.min(54.8, pos.z));
            }
        }

        // Live Bowling Scoreboard & Strike Celebration!
        const knockedNow = world.bowlingPins.filter(p => p.fallen).length;
        if (knockedNow !== world.lastKnockedPins) {
            world.lastKnockedPins = knockedNow;
            if (world.updateBowlingBoard) world.updateBowlingBoard(knockedNow);
        }
        if (!world.bowlingStrikeDone && knockedNow >= 8) {
            world.bowlingStrikeDone = true;
            sound.playCelebrate();
            world.spawnConfetti(-25, 2.5, 34, 48);
            showToast("🎳 STRIKE!! Bowling Master!");
        }

        // Live Soccer Goal Scoreboard & Celebration!
        if (world.goalScoredCooldown > 0) world.goalScoredCooldown -= dt;
        else if (world.soccerBall && world.goalBounds) {
            const bp = world.soccerBall.mesh.position, g = world.goalBounds;
            if (bp.x > g.minX && bp.x < g.maxX && bp.z > g.minZ && bp.z < g.maxZ) {
                world.goalScoredCooldown = 3.5;
                world.goalsScored = (world.goalsScored || 0) + 1;
                if (world.updateSoccerBoard) world.updateSoccerBoard(world.goalsScored);
                sound.playCelebrate();
                world.spawnConfetti(-12.75, 2.6, 26.2, 52);
                showToast(`⚽ GOOOAL #${world.goalsScored}! What a strike!`);
                setTimeout(() => {
                    world.soccerBall.mesh.position.copy(world.soccerBall.homePos);
                    world.soccerBall.vx = world.soccerBall.vy = world.soccerBall.vz = 0;
                }, 1400);
            }
        }

        // Live Roadside Speed Camera Radar Trap on East Avenue!
        const speedKmh = Math.round(Math.hypot(car.vx, car.vz) * 4.5);
        if (world.speedTrap && world.speedTrap.cooldown <= 0) {
            if (Math.abs(car.x - world.speedTrap.x) < 2.2 && Math.abs(car.z - world.speedTrap.z) < 4.2 && speedKmh > 38) {
                world.speedTrap.cooldown = 3.2;
                world.speedTrap.flashTimer = 1.0;
                const isRecord = speedKmh > world.speedTrap.bestSpeed;
                if (isRecord) world.speedTrap.bestSpeed = speedKmh;
                if (world.updateSpeedTrapBoard) world.updateSpeedTrapBoard(speedKmh, world.speedTrap.bestSpeed);
                sound.playShutter();
                showToast(isRecord ? `📸 SPEED TRAP: ${speedKmh} km/h — NEW RECORD!` : `📸 SPEED TRAP: ${speedKmh} km/h`);
            }
        }

        // Update Photorealistic Koenigsegg Agera RS Visuals
        world.carGroup.position.set(car.x, car.y, car.z);
        world.carGroup.rotation.y = car.heading;
        const targetPitch = surfacePitch + throttle * (isBoosting ? 0.068 : 0.032) + (car.grounded ? 0 : Math.max(-0.24, Math.min(0.24, car.vy * 0.016)));
        const targetRoll = -steerInput * Math.min(1, Math.abs(fwdSpeed) / 16) * 0.062;
        car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 11);
        car.roll += (targetRoll - car.roll) * Math.min(1, dt * 11);
        world.carBody.rotation.x = car.pitch;
        world.carBody.rotation.z = car.roll;

        // Soft Contact Shadow fades & shrinks gently during big stunt jumps!
        if (world.carAO) {
            const airH = Math.max(0, car.y - floorY);
            world.carAO.position.y = 0.032 - airH;
            world.carAO.scale.setScalar(Math.max(0.55, 1.0 - airH * 0.08));
            world.carAO.material.opacity = Math.max(0.18, 0.82 - airH * 0.14);
        }

        // Turning Cockpit 3D Steering Wheel + Active Hydraulic Rear Airbrake Wing!
        if (world.steeringWheelPivot) {
            world.steeringWheelPivot.rotation.z = car.steer * 1.95;
        }
        if (world.activeWingPivot) {
            const targetWing = throttle < -0.1 ? -0.40 : (isBoosting ? 0.14 : 0.04);
            car.wingAngle += (targetWing - car.wingAngle) * Math.min(1, dt * 10);
            world.activeWingPivot.rotation.x = car.wingAngle;
        }

        // Twin-Stage Animated Afterburner Turbo Flames!
        if (world.flameGroup) {
            world.flameGroup.visible = isBoosting;
            if (isBoosting) {
                const flick = 0.82 + Math.sin(elapsed * 58) * 0.25 + Math.random() * 0.2;
                world.outerFlame.scale.set(0.95 + Math.random() * 0.18, flick, 0.95 + Math.random() * 0.18);
                world.innerFlame.scale.set(0.9, flick * 1.08, 0.9);
            }
        }

        car.wheelSpin -= fwdSpeed * dt * 2.55;
        world.wheelMeshes.forEach(w => { w.rotation.x = car.wheelSpin; });
        world.frontWheelPivots.forEach(p => { p.rotation.y = car.steer; });
        world.brakeLightMat.color.setHex(throttle < 0 ? 0xff080c : 0xb80003);
        if (world.tailGlowMesh) {
            const baseTail = world.theme === "night" ? 0.34 : (world.theme === "sunset" ? 0.16 : 0.0);
            world.tailGlowMesh.material.opacity = throttle < -0.05 ? Math.max(0.24, baseTail * 1.75) : baseTail;
        }
        if (world.rotorMat) {
            const hardBraking = throttle < -0.1 && fwdSpeed > 8;
            const targetGlow = hardBraking ? Math.min(2.0, fwdSpeed * 0.10) : 0;
            world.rotorMat.emissiveIntensity += (targetGlow - world.rotorMat.emissiveIntensity) * Math.min(1, dt * 6);
        }
        if (world.reverseLightMat) {
            world.reverseLightMat.color.setHex(fwdSpeed < -0.5 ? 0xffffff : 0x2a3444);
        }

        // Exhaust puffs + Authentic Winter Cold-Start Idle Condensation Steam!
        car.exhaustTimer -= dt;
        const isWinterIdle = world.season === "winter" && Math.abs(fwdSpeed) <= 3;
        if ((Math.abs(fwdSpeed) > 3 || isWinterIdle) && car.exhaustTimer <= 0) {
            car.exhaustTimer = isBoosting ? 0.032 : (isWinterIdle ? 0.28 : 0.12);
            const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
            _backVec.set(sinH, 0, cosH);
            _exhaustPos.set(car.x + sinH * 2.42, car.y + 0.33, car.z + cosH * 2.42);
            world.spawnExhaust(_exhaustPos, _backVec, isBoosting, isWinterIdle);
        }

        // Skid Marks + Rear Tire Smoke / Winter Snow Rooster-Tail Spray!
        const isDrifting = car.grounded && Math.abs(latSpeed) > 2.35;
        const isOffroad = car.grounded && window.WorldNature.getOpenMeadowMask(car.x, car.z) > 0.15;
        car.skidTimer -= dt;
        if (isDrifting && car.skidTimer <= 0) {
            car.skidTimer = 0.045;
            const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
            world.spawnSkidMark(car.x - nRightX * 0.96 + sinH * 1.15, car.z - nRightZ * 0.96 + cosH * 1.15, car.heading, car.y + 0.032);
            world.spawnSkidMark(car.x + nRightX * 0.96 + sinH * 1.15, car.z + nRightZ * 0.96 + cosH * 1.15, car.heading, car.y + 0.032);
        }
        car.dustTimer -= dt;
        if ((isDrifting || (isOffroad && Math.abs(fwdSpeed) > 6.5)) && car.dustTimer <= 0) {
            car.dustTimer = isDrifting ? 0.04 : 0.075;
            const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
            world.spawnTireDust(car.x - nRightX * 0.96 + sinH * 1.28, car.y, car.z - nRightZ * 0.96 + cosH * 1.28, car.vx, car.vz, isDrifting, isOffroad);
            world.spawnTireDust(car.x + nRightX * 0.96 + sinH * 1.28, car.y, car.z + nRightZ * 0.96 + cosH * 1.28, car.vx, car.vz, isDrifting, isOffroad);
        }

        if (speedKmh !== lastSpeedKmh) {
            lastSpeedKmh = speedKmh;
            hudSpeedValue.textContent = speedKmh;
        }
        const driftAudio = isDrifting ? Math.min(1, (Math.abs(latSpeed) - 2.2) / 5.5) : 0;
        sound.updateEngine(fwdSpeed / 23.5, isBoosting, driftAudio);
    }

    function updateZonesAndPads() {
        let foundPad = null;
        for (let i = 0; i < world.triggerPads.length; i++) {
            const pad = world.triggerPads[i];
            pad.active = Math.hypot(car.x - pad.x, car.z - pad.z) < pad.radius + 0.9;
            if (pad.active) foundPad = pad;
        }
        activePad = foundPad;
        const nextPadId = (activePad && appMode === "3d" && !modalOpen) ? activePad.id : null;
        if (nextPadId !== lastShownPadId) {
            lastShownPadId = nextPadId;
            if (nextPadId) {
                padPromptLabel.textContent = `Inspect: ${activePad.label}`;
                padPrompt.classList.add("visible");
            } else {
                padPrompt.classList.remove("visible");
            }
        }
        let nearest = DATA.zones[0], bestDist = Infinity;
        for (let i = 0; i < DATA.zones.length; i++) {
            const z = DATA.zones[i];
            const d = Math.hypot(car.x - z.x, car.z - z.z);
            if (d < bestDist) { bestDist = d; nearest = z; }
        }
        currentZoneId = nearest.id;
        if (nearest.id !== lastNavZoneId) {
            lastNavZoneId = nearest.id;
            hudZoneName.textContent = nearest.label;
            Object.keys(navButtons).forEach(id => navButtons[id].classList.toggle("active", id === nearest.id));
        }
    }

    const projVec = new THREE.Vector3();
    function updateWorldLabels() {
        const W = window.innerWidth, H = window.innerHeight;
        for (let i = 0; i < labelDomItems.length; i++) {
            const item = labelDomItems[i];
            const { data, el } = item;
            if (appMode !== "3d" || modalOpen) {
                if (item.visible !== false) { el.style.display = "none"; item.visible = false; }
                continue;
            }
            const maxLabelDist = CAM_MODES[camModeIdx].id === "chase" ? 40 : 68;
            const dist = Math.hypot(car.x - data.pos.x, car.z - data.pos.z);
            if (dist >= maxLabelDist) {
                if (item.visible !== false) { el.style.display = "none"; item.visible = false; }
                continue;
            }
            projVec.copy(data.pos).project(camera);
            const sx = Math.round((projVec.x * 0.5 + 0.5) * W);
            const sy = Math.round((-projVec.y * 0.5 + 0.5) * H);
            const show = projVec.z < 1 && sx > 95 && sx < W - 95 && sy > 108 && sy < H - 72;
            if (show) {
                if (!item.visible) { el.style.display = "inline-flex"; item.visible = true; }
                if (item.lx !== sx || item.ly !== sy) {
                    item.lx = sx; item.ly = sy;
                    el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
                }
                const op = dist < 44 ? "1" : Math.max(0.25, 1 - (dist - 44) / 24).toFixed(2);
                if (item.op !== op) { item.op = op; el.style.opacity = op; }
            } else if (item.visible !== false) {
                el.style.display = "none";
                item.visible = false;
            }
        }
    }

    /* ---------- PRE-RENDERED OFFSCREEN MINIMAP CACHE ---------- */
    const minimapBg = document.createElement("canvas");
    minimapBg.width = minimapCanvas.width;
    minimapBg.height = minimapCanvas.height;
    const minimapBgCtx = minimapBg.getContext("2d");

    function rebuildMinimapCache() {
        const ctx = minimapBgCtx, W = minimapBg.width, H = minimapBg.height;
        const toM = v => ((v + 60) / 120) * W;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "rgba(10, 16, 28, 0.92)";
        ctx.fillRect(0, 0, W, H);

        const bMin = toM(-56), bSpan = toM(56) - bMin;
        ctx.save();
        ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2.5; ctx.strokeRect(bMin, bMin, bSpan, bSpan);
        ctx.strokeStyle = "#ef4444"; ctx.setLineDash([5, 5]); ctx.strokeRect(bMin, bMin, bSpan, bSpan);
        ctx.restore();

        ctx.fillStyle = world.season === "winter" ? "rgba(147, 197, 253, 0.58)" : "rgba(14, 165, 233, 0.58)";
        ctx.beginPath(); ctx.arc(toM(-18.5), toM(-14.0), 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(toM(-18.5), toM(8.2), 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(toM(-21.2), toM(-12), 6.4, toM(8) - toM(-12));

        ctx.strokeStyle = "rgba(226, 232, 240, 0.36)"; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(toM(0), toM(-32)); ctx.lineTo(toM(0), toM(32));
        ctx.moveTo(toM(-32), toM(0)); ctx.lineTo(toM(34), toM(0));
        ctx.moveTo(toM(-21), toM(-27)); ctx.lineTo(toM(21), toM(-27));
        ctx.moveTo(toM(3), toM(13.5)); ctx.lineTo(toM(24), toM(25));
        ctx.stroke();

        ctx.strokeStyle = "#b45309"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(toM(-25), toM(0)); ctx.lineTo(toM(-12), toM(0)); ctx.stroke();

        DATA.zones.forEach(z => {
            ctx.fillStyle = z.color;
            ctx.beginPath(); ctx.arc(toM(z.x), toM(z.z), 3.4, 0, Math.PI * 2); ctx.fill();
        });
    }
    rebuildMinimapCache();

    function drawMinimap() {
        const ctx = minimapCtx, W = minimapCanvas.width;
        const toM = v => ((v + 60) / 120) * W;
        ctx.drawImage(minimapBg, 0, 0);
        ctx.save();
        ctx.translate(toM(car.x), toM(car.z));
        ctx.rotate(-car.heading);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(4.5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
    }

    /* ---------- MAIN LOOP WITH ADAPTIVE DPR & 3 CAMERA MODES ---------- */
    const clock = new THREE.Clock();
    let frameCount = 0;
    let avgFrameMs = 16.6;
    let slowTime = 0, fastTime = 0;

    function animate() {
        if (!animRunning) return;
        requestAnimationFrame(animate);
        const rawDt = clock.getDelta();
        const dt = Math.min(rawDt, 0.05);
        const elapsed = clock.getElapsedTime();
        frameCount++;

        if (appMode === "3d" && rawDt > 0.001 && rawDt < 0.2) {
            avgFrameMs += (rawDt * 1000 - avgFrameMs) * 0.08;
            if (avgFrameMs > 23) {
                slowTime += dt; fastTime = 0;
                if (slowTime > 1.5 && currentDpr > 0.9) {
                    currentDpr = Math.max(0.9, +(currentDpr - 0.2).toFixed(2));
                    renderer.setPixelRatio(currentDpr);
                    slowTime = 0;
                }
            } else if (avgFrameMs < 13.5) {
                fastTime += dt; slowTime = 0;
                if (fastTime > 4.0 && currentDpr < maxDpr) {
                    currentDpr = Math.min(maxDpr, +(currentDpr + 0.15).toFixed(2));
                    renderer.setPixelRatio(currentDpr);
                    fastTime = 0;
                }
            } else {
                slowTime = Math.max(0, slowTime - dt);
            }
        }

        if (appMode === "3d") stepPhysics(dt, elapsed);
        world.updateAnimations(elapsed, dt);
        world.updateShadowCenter(car.x, car.z);
        updateZonesAndPads();

        // Camera Controller (Chooser Orbit | Diorama | Supercar Chase | Free 360° Photo Orbit)
        if (appMode === "chooser") {
            const ang = elapsed * 0.13;
            camera.position.set(Math.sin(ang) * 29, 21.5, Math.cos(ang) * 29);
            camera.lookAt(0, 1.8, -4);
        } else {
            const speedMag = Math.hypot(car.vx, car.vz);
            const camMode = CAM_MODES[camModeIdx].id;
            let tx, ty, tz, lx, ly, lz, targetFov = 42;

            if (camMode === "chase") {
                const cz = Math.max(0.88, Math.min(1.45, camZoom));
                const dist = 11.8 * cz;
                const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
                tx = car.x + sinH * dist;
                ty = car.y + 4.95 * cz;
                tz = car.z + cosH * dist;
                lx = car.x - sinH * 4.2;
                ly = car.y + 1.05;
                lz = car.z - cosH * 4.2;
                targetFov = 46 + Math.min(10, speedMag * 0.28) + (keys.boost ? 4.5 : 0);
            } else if (camMode === "orbit") {
                const dist = 19.5 * camZoom;
                tx = car.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * dist;
                ty = car.y + Math.max(2.0, Math.sin(orbitPitch) * dist);
                tz = car.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * dist;
                lx = car.x; ly = car.y + 1.05; lz = car.z;
                targetFov = 42;
            } else {
                const dynZoom = camZoom * (1 + Math.min(0.14, speedMag * 0.0045));
                tx = car.x + baseCamOffset.x * dynZoom + car.vx * 0.16;
                ty = car.y + baseCamOffset.y * dynZoom;
                tz = car.z + baseCamOffset.z * dynZoom + car.vz * 0.16;
                lx = car.x + car.vx * 0.12;
                ly = car.y + 0.85;
                lz = car.z + car.vz * 0.12;
                targetFov = 42 + (keys.boost ? 2.5 : 0);
            }

            const lr = Math.min(1, dt * (camMode === "orbit" ? 9.5 : 5.6));
            camPos.x += (tx - camPos.x) * lr; camPos.y += (ty - camPos.y) * lr; camPos.z += (tz - camPos.z) * lr;
            camLook.x += (lx - camLook.x) * Math.min(1, dt * 8);
            camLook.y += (ly - camLook.y) * Math.min(1, dt * 8);
            camLook.z += (lz - camLook.z) * Math.min(1, dt * 8);

            if (Math.abs(camera.fov - targetFov) > 0.05) {
                camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
                camera.updateProjectionMatrix();
            }
            if (camShake > 0.002) {
                camera.position.set(
                    camPos.x + (Math.random() - 0.5) * camShake,
                    camPos.y + (Math.random() - 0.5) * camShake,
                    camPos.z + (Math.random() - 0.5) * camShake
                );
                camShake *= Math.pow(0.015, dt);
            } else {
                camera.position.copy(camPos);
            }
            camera.lookAt(camLook);
        }

        if (postFX) postFX.render();
        else renderer.render(scene, camera);
        updateWorldLabels();
        if (frameCount % 2 === 0) drawMinimap();
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            animRunning = false;
            sound.silenceEngine();
        } else if (appMode !== "classic" && !animRunning) {
            animRunning = true;
            clock.getDelta();
            animate();
        }
    });

    window.addEventListener("resize", () => {
        if (appMode !== "classic") {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setPixelRatio(currentDpr);
            renderer.setSize(window.innerWidth, window.innerHeight);
        }
    });

    drawMinimap();
    animate();
})();
