/* =========================================================
   DUAL-MODE INTERACTIVE PORTFOLIO ENGINE — TAKÁCS RÓBERT
   Mode Chooser + Classic Website + Lifelike 3D Driving World
   ========================================================= */
(function () {
    const DATA = window.PORTFOLIO_DATA;
    const canvas = document.getElementById("webgl");
    const sound = new window.SoundEngine();

    /* ---------- APP MODE STATE ---------- */
    let appMode = "chooser"; // "chooser" | "classic" | "3d"
    let animRunning = true;
    let modalOpen = false;
    let activePad = null;
    let currentZoneId = "home";
    let toastTimeout = null;

    const THEMES = [
        { id: "day",    icon: "fa-sun",       toast: "☀️ Vibrant Day Lighting" },
        { id: "sunset", icon: "fa-cloud-sun", toast: "🌅 Golden Sunset Lighting" },
        { id: "night",  icon: "fa-moon",      toast: "🌙 Neon Night Lighting" }
    ];
    let themeIdx = 1; // Default: Golden Sunset Lighting

    const SEASONS = [
        { id: "winter", label: "Winter", icon: "fa-snowflake", toast: "❄️ Winter — Snowy World & Frozen River" },
        { id: "summer", label: "Summer", icon: "fa-sun",       toast: "☀️ Summer — Lush Green Meadow & Sun" },
        { id: "spring", label: "Spring", icon: "fa-seedling",  toast: "🌸 Spring — Blooming Cherry Blossoms" },
        { id: "autumn", label: "Autumn", icon: "fa-leaf",      toast: "🍂 Autumn — Golden Foliage & Falling Leaves" }
    ];
    let seasonToastShown = false;

    /* ---------- THREE.JS RENDERER & CAMERA (ADAPTIVE HIGH-FPS DPR) ---------- */
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
        stencil: false
    });
    const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let currentDpr = maxDpr;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 280);
    let camZoom = window.innerWidth < 720 ? 1.28 : 1.0;
    const baseCamOffset = new THREE.Vector3(20, 22, 23);
    const camPos = new THREE.Vector3(20, 22, 30);
    const camLook = new THREE.Vector3(0, 1, 7);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    /* ---------- BUILD LIFELIKE 3D WORLD ---------- */
    const world = new window.PortfolioWorld(scene, renderer, DATA);
    let seasonIdx = Math.max(0, SEASONS.findIndex(s => s.id === world.season));

    /* ---------- CAR PHYSICS STATE ---------- */
    const car = {
        x: 0, y: 0, z: 7,
        heading: 0,
        vx: 0, vy: 0, vz: 0,
        steer: 0, wheelSpin: 0,
        pitch: 0, roll: 0,
        wingAngle: 0,
        grounded: true,
        exhaustTimer: 0, skidTimer: 0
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

    /* ---------- TOAST ---------- */
    function showToast(msg) {
        toastBanner.textContent = msg;
        toastBanner.classList.add("show");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toastBanner.classList.remove("show"), 2600);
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
            sound.updateEngine(0, false);
            if (!animRunning) {
                animRunning = true;
                clock.getDelta();
                animate();
            }
            return;
        }

        modeChooser.classList.add("hidden");

        if (nextMode === "classic") {
            classicView.setAttribute("aria-hidden", "false");
            closeModal();
            animRunning = false;
            keys.forward = keys.backward = keys.left = keys.right = keys.boost = false;
            sound.updateEngine(0, false);

            requestAnimationFrame(() => {
                if (targetSectionId && targetSectionId !== "home") {
                    const el = document.getElementById(`c-${targetSectionId}`);
                    if (el) {
                        el.scrollIntoView({ behavior: "auto" });
                        updateClassicScroll();
                        return;
                    }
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
                showToast(`${cur.toast.split("—")[0].trim()} (Auto Season) · Click ${cur.label} in top bar to switch!`);
            }
        }
    }

    /* ---------- CLASSIC WEBSITE SCROLL-SPY ---------- */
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
            if (sec.offsetHeight > 0 && trigger >= sec.offsetTop) {
                current = sec.id;
            }
        });
        if (docH > 0 && scrollY >= docH - 40 && classicSections.length) {
            current = classicSections[classicSections.length - 1].id;
        }

        classicNavLinks.forEach(a => {
            a.classList.toggle("active", a.getAttribute("href") === `#${current}`);
        });

        if (classicScrollTop) {
            classicScrollTop.classList.toggle("visible", scrollY > 320);
        }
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
                    <i class="fab fa-github"></i>
                    <span>Open on GitHub</span>
                </a>
            </div>
        `;

        detailContent.querySelectorAll(".proj-switch-pill").forEach(btn => {
            btn.addEventListener("click", () => {
                sound.playOpen();
                const pid = btn.getAttribute("data-pid");
                const target = DATA.projects.find(p => p.id === pid);
                if (target) {
                    car.x = target.padPos.x; car.z = target.padPos.z;
                    car.heading = 0; car.vx = car.vz = 0;
                }
                openProjectModal(pid);
            });
        });

        openModal();
    }

    function openSectionModal(sectionId) {
        if (sectionId === "projects") {
            openProjectModal(DATA.projects[0].id);
            return;
        }

        if (sectionId === "about") {
            detailContent.innerHTML = `
                <span class="modal-eyebrow"><i class="fas fa-user"></i> Background</span>
                <h2 class="modal-title">About Me</h2>
                <div class="modal-about-top">
                    <div class="modal-about-photo">
                        <img src="${DATA.profile.aboutPhoto}" alt="${DATA.profile.name}">
                    </div>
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
                    <div class="modal-meme">
                        <img src="${DATA.profile.memePhoto}" alt="VS said no">
                    </div>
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
                                    <span class="date-pill ${w.current ? "live" : ""}">
                                        ${w.current ? '<span class="live-dot"></span>' : ""}${w.period}
                                    </span>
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
                    <a href="mailto:${DATA.profile.email}" class="modal-contact-btn">
                        <i class="fas fa-envelope"></i><strong>Email</strong><span>${DATA.profile.email}</span>
                    </a>
                    <a href="${DATA.profile.linkedin}" target="_blank" rel="noopener noreferrer" class="modal-contact-btn">
                        <i class="fab fa-linkedin-in"></i><strong>LinkedIn</strong><span>/in/takacsrobi</span>
                    </a>
                    <a href="${DATA.profile.github}" target="_blank" rel="noopener noreferrer" class="modal-contact-btn">
                        <i class="fab fa-github"></i><strong>GitHub</strong><span>@takacsrobi</span>
                    </a>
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
            if (d > 0.1 && d < 7.5) {
                const force = (1 - d / 7.5) * 9;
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
        showToast("🔄 World & Bricks Reset!");
    }

    /* ---------- BUTTON BINDINGS ---------- */
    function enterClassic() {
        sound.init();
        sound.playOpen();
        setAppMode("classic");
    }

    function enter3D() {
        sound.init();
        sound.playChime();
        setAppMode("3d");
    }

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
            sound.init();
            sound.playOpen();
            seasonIdx = (seasonIdx + 1) % SEASONS.length;
            const s = SEASONS[seasonIdx];
            world.applySeason(s.id);
            syncSeasonButton();
            rebuildMinimapCache();
            showToast(s.toast);
        });
    }

    document.getElementById("themeToggleBtn").addEventListener("click", e => {
        sound.init();
        sound.playOpen();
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

    document.getElementById("resetWorldBtn").addEventListener("click", () => {
        sound.init();
        resetWorld();
    });

    document.getElementById("helpBtn").addEventListener("click", () => {
        setAppMode("chooser");
    });

    document.getElementById("detailCloseBtn").addEventListener("click", closeModal);
    document.getElementById("detailBackdrop").addEventListener("click", closeModal);

    padPrompt.addEventListener("click", () => {
        if (!activePad) return;
        sound.init();
        sound.playOpen();
        triggerAction(activePad.actionType, activePad.actionPayload);
    });

    minimapCanvas.addEventListener("click", e => {
        const rect = minimapCanvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        car.x = Math.max(-52, Math.min(52, (nx * 120) - 60));
        car.z = Math.max(-52, Math.min(52, (ny * 120) - 60));
        car.y = 1.0; car.vx = car.vz = 0;
        sound.init(); sound.playHop();
    });

    /* ---------- KEYBOARD & WHEEL ---------- */
    window.addEventListener("keydown", e => {
        if (e.code === "Escape") {
            e.preventDefault();
            if (modalOpen) {
                closeModal();
            } else if (appMode !== "chooser") {
                setAppMode("chooser");
            }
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
        camZoom = Math.max(0.68, Math.min(1.55, camZoom + e.deltaY * 0.0005));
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
    function stepPhysics(dt) {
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

        const accel = isBoosting ? 58 : 34;
        const maxSpeed = isBoosting ? 35 : 23;
        if (throttle > 0) fwdSpeed += throttle * accel * dt;
        else if (throttle < 0) fwdSpeed += throttle * 26 * dt;
        else fwdSpeed *= Math.pow(0.18, dt);
        fwdSpeed = Math.max(-12, Math.min(maxSpeed, fwdSpeed));

        car.steer += (steerInput * 0.48 - car.steer) * Math.min(1, dt * 12);
        const speedFactor = Math.min(1, Math.abs(fwdSpeed) / 4.5);
        car.heading += steerInput * 2.45 * speedFactor * (fwdSpeed >= -0.2 ? 1 : -1) * dt;

        const grip = Math.abs(steerInput) > 0.5 && Math.abs(fwdSpeed) > 10 ? 0.04 : 0.003;
        latSpeed *= Math.pow(grip, dt);

        const nFwdX = -Math.sin(car.heading), nFwdZ = -Math.cos(car.heading);
        const nRightX = Math.cos(car.heading), nRightZ = -Math.sin(car.heading);
        car.vx = nFwdX * fwdSpeed + nRightX * latSpeed;
        car.vz = nFwdZ * fwdSpeed + nRightZ * latSpeed;

        car.x += car.vx * dt;
        car.z += car.vz * dt;

        // Match playable boundary right up to the Red & White Perimeter Racing Barrier (±56)
        const limit = 53.8;
        if (car.x > limit)  { car.x = limit;  car.vx *= -0.38; sound.playKnock(0.45); }
        if (car.x < -limit) { car.x = -limit; car.vx *= -0.38; sound.playKnock(0.45); }
        if (car.z > limit)  { car.z = limit;  car.vz *= -0.38; sound.playKnock(0.45); }
        if (car.z < -limit) { car.z = -limit; car.vz *= -0.38; sound.playKnock(0.45); }

        let floorY = 0;
        let bridgePitch = 0;

        // Smooth Arched Wooden Bridge Elevation & Slope Pitch
        world.bridges.forEach(b => {
            if (Math.abs(car.x - b.x) <= b.halfLen && Math.abs(car.z - b.z) <= b.halfWidth) {
                const t = Math.max(0, Math.min(1, (car.x - (b.x - b.halfLen)) / (b.halfLen * 2)));
                const by = b.archHeight * Math.sin(Math.PI * t);
                if (by > floorY) {
                    floorY = by;
                    // Derivative dy/dx projected onto car's forward vector for realistic climb/descent pitch!
                    const dydx = (b.archHeight * Math.PI / (b.halfLen * 2)) * Math.cos(Math.PI * t);
                    bridgePitch = Math.atan(dydx * nFwdX);
                }
            }
        });

        world.ramps.forEach(r => {
            if (Math.abs(car.x - r.x) < r.hw && Math.abs(car.z - r.z) < r.hd) {
                const prog = (r.z + r.hd - car.z) / (r.hd * 2);
                const rampY = Math.max(0, prog) * r.height;
                if (rampY > floorY) floorY = rampY;
                if (prog > 0.86 && fwdSpeed > 11 && car.y <= rampY + 0.35) {
                    car.vy = Math.min(15.5, fwdSpeed * 0.58);
                    car.grounded = false;
                    sound.playHop();
                    if (fwdSpeed > 17) showToast("🚀 BIG AIR!");
                }
            }
        });

        car.vy -= 32 * dt;
        car.y += car.vy * dt;
        if (car.y <= floorY) {
            if (!car.grounded && car.vy < -5) sound.playKnock(0.4);
            car.y = floorY; car.vy = 0; car.grounded = true;
        } else {
            car.grounded = false;
        }

        // Static Colliders (tightened carR so turning around curbs/poles feels super smooth!)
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

        // Dynamic Props
        const props = world.dynamicProps;
        for (let i = 0; i < props.length; i++) {
            const p = props[i], pos = p.mesh.position;
            const dx = pos.x - car.x, dz = pos.z - car.z, md = carR + p.radius, dist = Math.hypot(dx, dz);
            if (dist < md && dist > 0.001 && Math.abs(pos.y - car.y) < 2.2) {
                const nx = dx / dist, nz = dz / dist;
                pos.x = car.x + nx * md; pos.z = car.z + nz * md;
                const rel = Math.hypot(car.vx, car.vz);
                const imp = Math.max(4.5, rel * 1.15) / Math.sqrt(p.mass);
                p.vx += nx * imp + car.vx * 0.45; p.vz += nz * imp + car.vz * 0.45;
                p.vy += Math.min(7.5, 2.2 + rel * 0.22);
                p.rx += (Math.random() - 0.5) * 9; p.rz += (Math.random() - 0.5) * 9;
                sound.playKnock(Math.min(1, rel / 14));
            }
            for (let j = i + 1; j < props.length; j++) {
                const q = props[j], qx = q.mesh.position.x - pos.x, qz = q.mesh.position.z - pos.z;
                const m2 = p.radius + q.radius, d2 = qx * qx + qz * qz;
                if (d2 < m2 * m2 && d2 > 0.0001) {
                    const d = Math.sqrt(d2), nx = qx / d, nz = qz / d, ov = (m2 - d) * 0.5;
                    pos.x -= nx * ov; pos.z -= nz * ov; q.mesh.position.x += nx * ov; q.mesh.position.z += nz * ov;
                    const vn = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
                    if (vn > 0) {
                        const ji = vn * 0.85;
                        p.vx -= ji * nx; p.vz -= ji * nz; q.vx += ji * nx; q.vz += ji * nz;
                        if (q.kind === "pin") { q.vy += Math.min(4.5, ji * 0.35); q.rx += (Math.random() - 0.5) * 8; q.rz += (Math.random() - 0.5) * 8; }
                    }
                }
            }
            if (Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz) > 0.04 || pos.y > p.halfHeight + 0.02) {
                p.vy -= 26 * dt; pos.x += p.vx * dt; pos.y += p.vy * dt; pos.z += p.vz * dt;
                if (pos.y < p.halfHeight) {
                    pos.y = p.halfHeight;
                    p.vy = Math.abs(p.vy) > 1.5 ? -p.vy * p.bounciness : 0;
                    p.vx *= Math.pow(p.friction, dt * 60); p.vz *= Math.pow(p.friction, dt * 60);
                    p.rx *= Math.pow(0.86, dt * 60); p.rz *= Math.pow(0.86, dt * 60);
                }
                if (p.kind === "soccer" || p.kind === "ball") { p.mesh.rotation.x += p.vz * dt * 1.1; p.mesh.rotation.z -= p.vx * dt * 1.1; }
                else {
                    p.mesh.rotation.x += p.rx * dt; p.mesh.rotation.z += p.rz * dt;
                    if (p.kind === "pin" && (Math.abs(p.mesh.rotation.x) > 0.5 || Math.abs(p.mesh.rotation.z) > 0.5 || Math.hypot(pos.x - p.homePos.x, pos.z - p.homePos.z) > 1.0)) p.fallen = true;
                }
                pos.x = Math.max(-55, Math.min(55, pos.x)); pos.z = Math.max(-55, Math.min(55, pos.z));
            }
        }

        if (!world.bowlingStrikeDone && world.bowlingPins.filter(p => p.fallen).length >= 8) {
            world.bowlingStrikeDone = true;
            sound.playCelebrate();
            world.spawnConfetti(-25, 2.2, 34, 42);
            showToast("🎳 STRIKE! All bowling pins down!");
        }

        if (world.goalScoredCooldown > 0) world.goalScoredCooldown -= dt;
        else if (world.soccerBall && world.goalBounds) {
            const bp = world.soccerBall.mesh.position, g = world.goalBounds;
            if (bp.x > g.minX && bp.x < g.maxX && bp.z > g.minZ && bp.z < g.maxZ) {
                world.goalScoredCooldown = 3.5;
                sound.playCelebrate();
                world.spawnConfetti(-12.75, 2.5, 26.2, 48);
                showToast("⚽ GOOOAL! Nice shot!");
                setTimeout(() => {
                    world.soccerBall.mesh.position.copy(world.soccerBall.homePos);
                    world.soccerBall.vx = world.soccerBall.vy = world.soccerBall.vz = 0;
                }, 1400);
            }
        }

        // Update Koenigsegg Agera RS Visuals
        world.carGroup.position.set(car.x, car.y, car.z);
        world.carGroup.rotation.y = car.heading;
        const targetPitch = bridgePitch + throttle * (isBoosting ? 0.065 : 0.032) + (car.grounded ? 0 : Math.max(-0.22, Math.min(0.22, car.vy * 0.016)));
        const targetRoll = -steerInput * Math.min(1, Math.abs(fwdSpeed) / 16) * 0.06;
        car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 11);
        car.roll += (targetRoll - car.roll) * Math.min(1, dt * 11);
        world.carBody.rotation.x = car.pitch;
        world.carBody.rotation.z = car.roll;

        // Koenigsegg Active Hydraulic Rear Airbrake / Aero Wing
        if (world.activeWingPivot) {
            const targetWing = throttle < -0.1 ? -0.34 : (isBoosting ? 0.14 : 0.04);
            car.wingAngle += (targetWing - car.wingAngle) * Math.min(1, dt * 10);
            world.activeWingPivot.rotation.x = car.wingAngle;
        }

        car.wheelSpin -= fwdSpeed * dt * 2.55;
        world.wheelMeshes.forEach(w => { w.rotation.x = car.wheelSpin; });
        world.frontWheelPivots.forEach(p => { p.rotation.y = car.steer; });
        world.brakeLightMat.color.setHex(throttle < 0 ? 0xff4d6d : 0xd9102e);

        car.exhaustTimer -= dt;
        if (Math.abs(fwdSpeed) > 3 && car.exhaustTimer <= 0) {
            car.exhaustTimer = isBoosting ? 0.035 : 0.12;
            const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
            _backVec.set(sinH, 0, cosH);
            _exhaustPos.set(car.x + sinH * 2.38, car.y + 0.34, car.z + cosH * 2.38);
            world.spawnExhaust(_exhaustPos, _backVec, isBoosting);
        }

        car.skidTimer -= dt;
        if (car.grounded && Math.abs(latSpeed) > 2.4 && car.skidTimer <= 0) {
            car.skidTimer = 0.05;
            const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
            world.spawnSkidMark(car.x - nRightX * 0.96 + sinH, car.z - nRightZ * 0.96 + cosH, car.heading, car.y + 0.03);
            world.spawnSkidMark(car.x + nRightX * 0.96 + sinH, car.z + nRightZ * 0.96 + cosH, car.heading, car.y + 0.03);
        }

        const speedKmh = Math.round(Math.hypot(car.vx, car.vz) * 4.5);
        if (speedKmh !== lastSpeedKmh) {
            lastSpeedKmh = speedKmh;
            hudSpeedValue.textContent = speedKmh;
        }
        sound.updateEngine(fwdSpeed / 23, isBoosting);
    }

    const _backVec = new THREE.Vector3();
    const _exhaustPos = new THREE.Vector3();
    let lastSpeedKmh = -1;
    let lastShownPadId = null;
    let lastNavZoneId = null;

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
            const dist = Math.hypot(car.x - data.pos.x, car.z - data.pos.z);
            if (dist >= 66) {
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
                const op = dist < 44 ? "1" : Math.max(0.25, 1 - (dist - 44) / 22).toFixed(2);
                if (item.op !== op) { item.op = op; el.style.opacity = op; }
            } else if (item.visible !== false) {
                el.style.display = "none";
                item.visible = false;
            }
        }
    }

    /* ---------- PRE-RENDERED OFFSCREEN MINIMAP CACHE (ZERO REDRAW OVERHEAD) ---------- */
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

        // Red & White Perimeter Racing Barrier outline on Radar
        const bMin = toM(-56), bSpan = toM(56) - bMin;
        ctx.save();
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bMin, bMin, bSpan, bSpan);
        ctx.strokeStyle = "#ef4444";
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(bMin, bMin, bSpan, bSpan);
        ctx.restore();

        // Scenic River & Ponds on Radar
        ctx.fillStyle = world.season === "winter" ? "rgba(147, 197, 253, 0.58)" : "rgba(14, 165, 233, 0.55)";
        ctx.beginPath(); ctx.arc(toM(-18.5), toM(-13.8), 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(toM(-18.5), toM(8.0), 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(toM(-21.2), toM(-12), 6.4, toM(8) - toM(-12));

        ctx.strokeStyle = "rgba(226, 232, 240, 0.34)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(toM(0), toM(-32)); ctx.lineTo(toM(0), toM(32));
        ctx.moveTo(toM(-32), toM(0)); ctx.lineTo(toM(34), toM(0));
        ctx.moveTo(toM(-21), toM(-27)); ctx.lineTo(toM(21), toM(-27));
        ctx.moveTo(toM(0), toM(12)); ctx.lineTo(toM(24), toM(25));
        ctx.stroke();

        // Rich Brown Bridge highlight on Radar
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(toM(-24.8), toM(0)); ctx.lineTo(toM(-12.2), toM(0));
        ctx.stroke();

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

    /* ---------- MAIN LOOP WITH ADAPTIVE DPR AUTO-TUNER ---------- */
    const clock = new THREE.Clock();
    let frameCount = 0;
    let avgFrameMs = 16.6;
    let slowTime = 0;
    let fastTime = 0;

    function animate() {
        if (!animRunning) return;
        requestAnimationFrame(animate);
        const rawDt = clock.getDelta();
        const dt = Math.min(rawDt, 0.05);
        const elapsed = clock.getElapsedTime();
        frameCount++;

        // Smooth adaptive resolution scaling if GPU frame times ever dip below ~44 FPS
        if (appMode === "3d" && rawDt > 0.001 && rawDt < 0.2) {
            avgFrameMs += (rawDt * 1000 - avgFrameMs) * 0.08;
            if (avgFrameMs > 23) {
                slowTime += dt; fastTime = 0;
                if (slowTime > 1.4 && currentDpr > 0.85) {
                    currentDpr = Math.max(0.85, +(currentDpr - 0.2).toFixed(2));
                    renderer.setPixelRatio(currentDpr);
                    slowTime = 0;
                }
            } else if (avgFrameMs < 13) {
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

        if (appMode === "3d") stepPhysics(dt);
        world.updateAnimations(elapsed, dt);
        world.updateShadowCenter(car.x, car.z);
        updateZonesAndPads();

        // Gentle scenic orbit while Chooser overlay is shown, smooth car follow while driving!
        if (appMode === "chooser") {
            const ang = elapsed * 0.14;
            camera.position.set(Math.sin(ang) * 28, 22, Math.cos(ang) * 28);
            camera.lookAt(0, 1.5, -4);
        } else {
            const speedMag = Math.hypot(car.vx, car.vz);
            const dynZoom = camZoom * (1 + Math.min(0.14, speedMag * 0.0045));
            const tx = car.x + baseCamOffset.x * dynZoom + car.vx * 0.16;
            const ty = car.y + baseCamOffset.y * dynZoom;
            const tz = car.z + baseCamOffset.z * dynZoom + car.vz * 0.16;
            const lr = Math.min(1, dt * 5.2);
            camPos.x += (tx - camPos.x) * lr; camPos.y += (ty - camPos.y) * lr; camPos.z += (tz - camPos.z) * lr;
            camLook.x += (car.x + car.vx * 0.12 - camLook.x) * Math.min(1, dt * 7);
            camLook.y += (car.y + 0.8 - camLook.y) * Math.min(1, dt * 7);
            camLook.z += (car.z + car.vz * 0.12 - camLook.z) * Math.min(1, dt * 7);
            camera.position.copy(camPos);
            camera.lookAt(camLook);
        }

        renderer.render(scene, camera);
        updateWorldLabels();
        if (frameCount % 2 === 0) drawMinimap();
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            animRunning = false;
            sound.updateEngine(0, false);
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
