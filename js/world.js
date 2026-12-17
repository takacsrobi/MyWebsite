/* =========================================================
   HIGH-CONTRAST SEASONAL 3D WORLD — TAKÁCS RÓBERT
   Koenigsegg Agera RS, Rich Brown Arched Bridge, Real-Time
   Seasons (Winter/Spring/Summer/Autumn) & PBR Reflections
   ========================================================= */
class PortfolioWorld {
    constructor(scene, renderer, data) {
        this.scene = scene;
        this.renderer = renderer;
        this.data = data;
        this.theme = "sunset"; // "day" | "sunset" | "night"
        this.autoSeason = PortfolioWorld.detectCurrentSeason();
        this.season = this.autoSeason;

        this.pmremGenerator = new THREE.PMREMGenerator(renderer);
        this.pmremGenerator.compileEquirectangularShader();
        this.envRT = null;

        this.animatedObjects = [];
        this.staticColliders = [];
        this.dynamicProps = [];
        this.triggerPads = [];
        this.worldLabels = [];
        this.lampLights = [];
        this.ramps = [];
        this.bridges = [];
        this.confettiPool = [];
        this.skidPool = [];
        this.skidCursor = 0;
        this.exhaustPool = [];
        this.exhaustCursor = 0;
        this.clouds = [];
        this.weatherPoints = null;
        this.weatherData = [];

        // Seasonal material / mesh registries
        this.seasonalTrees = [];
        this.seasonalSnowMeshes = [];
        this.seasonalFlowerMeshes = [];
        this.seasonalWinterShrubMeshes = [];
        this.pondLilyGroup = null;

        this.bowlingPins = [];
        this.bowlingStrikeDone = false;
        this.soccerBall = null;
        this.goalBounds = null;
        this.goalScoredCooldown = 0;

        this.sunOffset = new THREE.Vector3(34, 52, 26);

        this.buildLights();
        this.buildGround();
        this.buildWaterAndBridge();
        this.buildCar();
        this.buildStartPlaza();
        this.buildProjectsPark();
        this.buildWorkBoulevard();
        this.buildAboutAndEducation();
        this.buildSkillsArena();
        this.buildContactLounge();
        this.buildFunZone();
        this.buildEnvironment();
        this.buildPerimeterBarrier();
        this.buildCloudsAndWeather();
        this.initParticlePools();
        this.applyVisualState(this.theme, this.season);
    }

    static detectCurrentSeason() {
        const m = new Date().getMonth(); // 0=Jan .. 11=Dec
        if (m === 11 || m <= 1) return "winter";
        if (m >= 2 && m <= 4)   return "spring";
        if (m >= 5 && m <= 7)   return "summer";
        return "autumn";
    }

    /* ---------- HELPERS ---------- */
    makeCanvasTexture(width, height, drawFn, isColor = true) {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        drawFn(ctx, width, height);
        const tex = new THREE.CanvasTexture(canvas);
        if (isColor) tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
        tex.needsUpdate = true;
        return tex;
    }

    buildEnvMap(theme, season) {
        const isWinter = season === "winter";
        const isAutumn = season === "autumn";
        const tex = this.makeCanvasTexture(512, 256, (ctx, W, H) => {
            const grad = ctx.createLinearGradient(0, 0, 0, H);
            if (theme === "day") {
                if (isWinter) {
                    grad.addColorStop(0.0, "#1d4ed8");
                    grad.addColorStop(0.4, "#7cc4fa");
                    grad.addColorStop(0.5, "#e8f3ff");
                    grad.addColorStop(0.55, "#c7dcf2");
                    grad.addColorStop(1.0, "#6482a3");
                } else if (isAutumn) {
                    grad.addColorStop(0.0, "#1d5fbf");
                    grad.addColorStop(0.4, "#7fbce8");
                    grad.addColorStop(0.5, "#fde6c4");
                    grad.addColorStop(0.56, "#9e6b2e");
                    grad.addColorStop(1.0, "#4a3216");
                } else {
                    grad.addColorStop(0.0, "#0b52c9");
                    grad.addColorStop(0.38, "#3da3f5");
                    grad.addColorStop(0.5, "#d8f2ff");
                    grad.addColorStop(0.56, "#2c8c3c");
                    grad.addColorStop(1.0, "#113d1c");
                }
            } else if (theme === "sunset") {
                grad.addColorStop(0.0, "#1f2b5e");
                grad.addColorStop(0.34, "#cc4f52");
                grad.addColorStop(0.5, "#ffae5c");
                grad.addColorStop(0.56, isWinter ? "#8c7a96" : "#9c4b22");
                grad.addColorStop(1.0, "#2b140c");
            } else {
                grad.addColorStop(0.0, "#03060f");
                grad.addColorStop(0.42, "#0b1733");
                grad.addColorStop(0.5, "#1e40af");
                grad.addColorStop(0.56, "#090f1d");
                grad.addColorStop(1.0, "#02040a");
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            // Bright crisp studio-like sun/moon specular highlight for hypercar reflections
            ctx.beginPath();
            const sx = W * 0.72, sy = H * (theme === "sunset" ? 0.42 : 0.25);
            const sunGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 52);
            sunGrad.addColorStop(0, theme === "night" ? "#93c5fd" : "#ffffff");
            sunGrad.addColorStop(0.32, theme === "sunset" ? "rgba(255,200,110,0.9)" : "rgba(255,255,255,0.75)");
            sunGrad.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = sunGrad;
            ctx.arc(sx, sy, 52, 0, Math.PI * 2);
            ctx.fill();
        }, true);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        if (this.envRT) this.envRT.dispose();
        this.envRT = this.pmremGenerator.fromEquirectangular(tex);
        this.scene.environment = this.envRT.texture;
        tex.dispose();
    }

    addStaticCircle(x, z, r) {
        this.staticColliders.push({ type: "circle", x, z, r });
    }

    addStaticBox(x, z, hw, hd) {
        this.staticColliders.push({ type: "box", x, z, hw, hd });
    }

    addLabel(id, title, subtitle, x, y, z, color, actionType, actionPayload) {
        this.worldLabels.push({
            id, title, subtitle,
            pos: new THREE.Vector3(x, y, z),
            color, actionType, actionPayload
        });
    }

    addTriggerPad(id, x, z, radius, color, label, actionType, actionPayload) {
        const group = new THREE.Group();
        group.position.set(x, 0.05, z);

        const ring = new THREE.Mesh(
            new THREE.RingGeometry(radius - 0.24, radius, 44),
            new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.94 })
        );
        ring.rotation.x = -Math.PI / 2;
        group.add(ring);

        const fill = new THREE.Mesh(
            new THREE.CircleGeometry(radius - 0.26, 40),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22 })
        );
        fill.rotation.x = -Math.PI / 2;
        group.add(fill);

        const pulse = new THREE.Mesh(
            new THREE.RingGeometry(radius, radius + 0.22, 44),
            new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
        );
        pulse.rotation.x = -Math.PI / 2;
        pulse.position.y = 0.01;
        group.add(pulse);

        this.scene.add(group);
        const pad = {
            id, x, z, radius, color, label, actionType, actionPayload,
            group, ring, fill, pulse, active: false
        };
        this.triggerPads.push(pad);
        return pad;
    }

    addDynamicProp(mesh, opts) {
        const prop = {
            mesh,
            homePos: mesh.position.clone(),
            homeRot: mesh.rotation.clone(),
            vx: 0, vy: 0, vz: 0,
            rx: 0, ry: 0, rz: 0,
            radius: opts.radius || 0.7,
            halfHeight: opts.halfHeight || 0.7,
            mass: opts.mass || 1,
            bounciness: opts.bounciness || 0.42,
            friction: opts.friction || 0.93,
            kind: opts.kind || "prop",
            fallen: false
        };
        this.dynamicProps.push(prop);
        return prop;
    }

    /* ---------- 1. HIGH-CONTRAST CAR-FOLLOWING SHADOW LIGHTING (FAST 1024x1024) ---------- */
    buildLights() {
        this.hemiLight = new THREE.HemisphereLight(0x9bd7ff, 0x16421d, 0.4);
        this.scene.add(this.hemiLight);

        this.dirLight = new THREE.DirectionalLight(0xfff4de, 1.85);
        this.dirLight.position.copy(this.sunOffset);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = 1024;
        this.dirLight.shadow.mapSize.height = 1024;
        const d = 38;
        this.dirLight.shadow.camera.left = -d;
        this.dirLight.shadow.camera.right = d;
        this.dirLight.shadow.camera.top = d;
        this.dirLight.shadow.camera.bottom = -d;
        this.dirLight.shadow.camera.near = 8;
        this.dirLight.shadow.camera.far = 135;
        this.dirLight.shadow.bias = -0.0005;

        this.dirLightTarget = new THREE.Object3D();
        this.scene.add(this.dirLightTarget);
        this.dirLight.target = this.dirLightTarget;
        this.scene.add(this.dirLight);

        this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.34);
        this.rimLight.position.set(-34, 24, -28);
        this.scene.add(this.rimLight);
    }

    updateShadowCenter(x, z) {
        // Snap shadow camera to texel-aligned steps (2.0 units) so shadows stay razor-sharp & NEVER shimmer!
        const sx = Math.round(x * 0.5) * 2.0;
        const sz = Math.round(z * 0.5) * 2.0;
        if (this.dirLightTarget.position.x !== sx || this.dirLightTarget.position.z !== sz) {
            this.dirLightTarget.position.set(sx, 0, sz);
            this.dirLight.position.set(sx + this.sunOffset.x, this.sunOffset.y, sz + this.sunOffset.z);
        }
    }

    /* ---------- 2. VIVID SEASONAL GROUND & SEAMLESS DARK ASPHALT ROADS ---------- */
    drawGroundCanvas(theme, season) {
        const isDay = theme === "day";
        const isSunset = theme === "sunset";
        const isNight = theme === "night";
        const isWinter = season === "winter";
        const isSpring = season === "spring";
        const isSummer = season === "summer";
        const isAutumn = season === "autumn";

        return this.makeCanvasTexture(2048, 2048, (ctx, W, H) => {
            const toPx = v => ((v + 60) / 120) * W;
            const scale = W / 120;

            // 1) Rich Seasonal Terrain Base
            let baseHex, patchCols;
            if (isNight) {
                if (isWinter) {
                    baseHex = "#18283e";
                    patchCols = ["rgba(147, 197, 253, 0.14)", "rgba(15, 23, 42, 0.42)", "rgba(224, 242, 254, 0.08)"];
                } else {
                    baseHex = "#0e1726";
                    patchCols = ["rgba(30, 144, 255, 0.08)", "rgba(10, 16, 30, 0.42)", "rgba(34, 197, 94, 0.06)"];
                }
            } else if (isWinter) {
                baseHex = isSunset ? "#c8b9cc" : "#d8e7f6";
                patchCols = isSunset
                    ? ["rgba(246, 205, 192, 0.35)", "rgba(148, 163, 194, 0.28)", "rgba(255, 245, 240, 0.3)"]
                    : ["rgba(255, 255, 255, 0.46)", "rgba(176, 206, 236, 0.34)", "rgba(218, 236, 252, 0.36)"];
            } else if (isAutumn) {
                baseHex = isSunset ? "#8a5a26" : "#5e7523";
                patchCols = isSunset
                    ? ["rgba(196, 118, 42, 0.34)", "rgba(92, 54, 18, 0.28)", "rgba(232, 164, 62, 0.22)"]
                    : ["rgba(130, 148, 38, 0.32)", "rgba(64, 88, 22, 0.3)", "rgba(194, 134, 34, 0.26)"];
            } else if (isSpring) {
                baseHex = isSunset ? "#608030" : "#228b38";
                patchCols = isSunset
                    ? ["rgba(156, 164, 58, 0.26)", "rgba(56, 92, 32, 0.28)", "rgba(224, 166, 84, 0.16)"]
                    : ["rgba(58, 178, 68, 0.34)", "rgba(20, 102, 38, 0.32)", "rgba(106, 202, 74, 0.22)"];
            } else {
                // Lush Rich Vibrant Summer Green!
                baseHex = isSunset ? "#507829" : "#1c7c32";
                patchCols = isSunset
                    ? ["rgba(138, 154, 48, 0.28)", "rgba(44, 86, 26, 0.3)", "rgba(218, 152, 68, 0.18)"]
                    : ["rgba(48, 168, 62, 0.38)", "rgba(15, 88, 34, 0.34)", "rgba(92, 194, 66, 0.22)"];
            }

            ctx.fillStyle = baseHex;
            ctx.fillRect(0, 0, W, H);

            let seed = 42;
            const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

            for (let i = 0; i < 180; i++) {
                ctx.fillStyle = patchCols[i % patchCols.length];
                ctx.beginPath();
                ctx.arc(rand() * W, rand() * H, 38 + rand() * 140, 0, Math.PI * 2);
                ctx.fill();
            }

            // Fine grass blades / snow crystals / fallen autumn leaves
            if (!isNight) {
                for (let i = 0; i < 4200; i++) {
                    const x = rand() * W, y = rand() * H;
                    if (isWinter) {
                        ctx.fillStyle = rand() > 0.45 ? "rgba(255,255,255,0.42)" : "rgba(120,165,212,0.18)";
                    } else {
                        ctx.fillStyle = rand() > 0.5 ? "rgba(160,255,140,0.08)" : "rgba(0,38,10,0.12)";
                    }
                    ctx.fillRect(x, y, 3, 3);
                }

                if (isAutumn) {
                    const leafCols = ["#ea580c", "#f59e0b", "#dc2626", "#facc15", "#b45309"];
                    for (let i = 0; i < 720; i++) {
                        ctx.fillStyle = leafCols[i % leafCols.length];
                        ctx.globalAlpha = 0.85;
                        ctx.beginPath();
                        ctx.ellipse(rand() * W, rand() * H, 2.5 + rand() * 3, 1.8 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                } else if (!isWinter) {
                    const blooms = isSpring
                        ? ["#f472b6", "#fde047", "#ffffff", "#c084fc", "#fb7185"]
                        : ["#fde047", "#ffffff", "#fb923c", "#f472b6", "#a3e635"];
                    const bloomCount = isSpring ? 620 : 380;
                    for (let i = 0; i < bloomCount; i++) {
                        ctx.fillStyle = blooms[i % blooms.length];
                        ctx.globalAlpha = 0.82;
                        ctx.beginPath();
                        ctx.arc(rand() * W, rand() * H, 2 + rand() * 2.6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                }
            } else {
                // Crisp subtle architectural grid at night
                ctx.strokeStyle = isWinter ? "rgba(147, 197, 253, 0.1)" : "rgba(56, 189, 248, 0.09)";
                ctx.lineWidth = 2;
                for (let g = -60; g <= 60; g += 4) {
                    const p = toPx(g);
                    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, H); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(W, p); ctx.stroke();
                }
            }

            // 2) Realistic High-Contrast Dark Charcoal Asphalt Roads
            const sidewalkCol = isNight
                ? (isWinter ? "#384b68" : "#1f2b3f")
                : (isWinter ? "#eef6ff" : (isSunset ? "#c8a98d" : "#9aa8ba"));
            const asphaltCol = isNight
                ? "#141a26"
                : (isWinter ? "#242c38" : (isSunset ? "#292328" : "#1f2530"));
            const asphaltInner = isNight
                ? "#111722"
                : (isWinter ? "#1f2632" : (isSunset ? "#241f24" : "#1b202a"));
            const stripeCol = isNight
                ? "rgba(56, 189, 248, 0.78)"
                : (isSunset ? "rgba(255, 232, 190, 0.88)" : "rgba(255, 255, 255, 0.92)");
            const edgeCol = isNight
                ? "rgba(56, 189, 248, 0.55)"
                : (isSunset ? "rgba(255, 210, 155, 0.52)" : "rgba(255, 255, 255, 0.45)");

            // Draw road underlay (sidewalk curbs first so junctions merge cleanly!)
            const roads = [
                [0, 30, 0, -28, 7.6],
                [-30, 0, -24.5, 0, 6.8],  // West of wooden bridge
                [-12.5, 0, 32, 0, 6.8],   // East of wooden bridge through center to Work
                [-21, -26.5, 21, -26.5, 5.4],
                [31, -13, 31, 13, 5.4],
                [-29, -10, -29, 13, 5.4],
                [0, 12, 23, 24, 5.2]
            ];

            // Pass A: Sidewalk curb outlines
            ctx.save();
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            roads.forEach(([x1, z1, x2, z2, width]) => {
                ctx.strokeStyle = sidewalkCol;
                ctx.lineWidth = (width + 1.45) * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            // Smooth asphalt flare at center junction (dark road, NOT a white circle!)
            ctx.fillStyle = sidewalkCol;
            ctx.beginPath();
            ctx.roundRect(toPx(-7.6), toPx(-7.6), 15.2 * scale, 15.2 * scale, 3.6 * scale);
            ctx.fill();

            // Dark asphalt turnarounds at Contact (0, 29) & Skills (24, 25)
            const drawAsphaltRound = (cx, cz, r, ringCol) => {
                ctx.beginPath();
                ctx.arc(toPx(cx), toPx(cz), (r + 0.65) * scale, 0, Math.PI * 2);
                ctx.fillStyle = sidewalkCol;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(toPx(cx), toPx(cz), r * scale, 0, Math.PI * 2);
                ctx.fillStyle = asphaltCol;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(toPx(cx), toPx(cz), (r - 1.1) * scale, 0, Math.PI * 2);
                ctx.strokeStyle = ringCol;
                ctx.lineWidth = 0.24 * scale;
                ctx.setLineDash([0.9 * scale, 0.9 * scale]);
                ctx.stroke();
                ctx.setLineDash([]);
            };
            drawAsphaltRound(0, 29, 6.8, isNight ? "rgba(244,114,182,0.65)" : "rgba(244,114,182,0.58)");
            drawAsphaltRound(24, 25, 7.4, isNight ? "rgba(96,165,250,0.65)" : "rgba(56,189,248,0.58)");

            // Pass B: Dark Charcoal Asphalt Surface
            roads.forEach(([x1, z1, x2, z2, width]) => {
                ctx.strokeStyle = asphaltCol;
                ctx.lineWidth = width * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            // Seamless central asphalt intersection apron (blends N-S and E-W roads!)
            ctx.fillStyle = asphaltCol;
            ctx.beginPath();
            ctx.roundRect(toPx(-6.95), toPx(-6.95), 13.9 * scale, 13.9 * scale, 3.1 * scale);
            ctx.fill();

            // Pass C: Crisp Lane Borders FIRST across all roads, THEN inner dark asphalt so junctions merge 100% seamlessly!
            roads.forEach(([x1, z1, x2, z2, width]) => {
                ctx.strokeStyle = edgeCol;
                ctx.lineWidth = (width - 0.55) * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            roads.forEach(([x1, z1, x2, z2, width]) => {
                ctx.strokeStyle = asphaltInner;
                ctx.lineWidth = (width - 0.88) * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            roads.forEach(([x1, z1, x2, z2, width]) => {
                ctx.strokeStyle = stripeCol;
                ctx.lineWidth = 0.2 * scale;
                ctx.setLineDash([1.35 * scale, 1.35 * scale]);
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
                ctx.setLineDash([]);
            });

            // Re-fill central intersection core cleanly so dashed lines stop neatly at the crosswalks!
            ctx.fillStyle = asphaltInner;
            ctx.beginPath();
            ctx.roundRect(toPx(-6.35), toPx(-6.35), 12.7 * scale, 12.7 * scale, 2.6 * scale);
            ctx.fill();

            // Subtle asphalt grain speckles over central junction & roads
            ctx.fillStyle = "rgba(255,255,255,0.035)";
            for (let i = 0; i < 600; i++) {
                const gx = toPx(-6.2 + rand() * 12.4);
                const gz = toPx(-6.2 + rand() * 12.4);
                ctx.fillRect(gx, gz, 2.5, 2.5);
            }

            // Crisp twin accent lines framing the central junction road box
            ctx.strokeStyle = isNight ? "rgba(56, 189, 248, 0.35)" : "rgba(255, 255, 255, 0.26)";
            ctx.lineWidth = 0.16 * scale;
            ctx.setLineDash([0.85 * scale, 0.85 * scale]);
            ctx.beginPath();
            ctx.roundRect(toPx(-5.95), toPx(-5.95), 11.9 * scale, 11.9 * scale, 2.2 * scale);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            // Zebra Crosswalks neatly framing the 4-way asphalt intersection!
            const drawCrosswalk = (cx, cz, horizontal) => {
                ctx.save();
                ctx.fillStyle = "rgba(255,255,255,0.88)";
                for (let k = -2; k <= 2; k++) {
                    if (horizontal) {
                        ctx.fillRect(toPx(cx + k * 1.15 - 0.34), toPx(cz - 1.0), 0.68 * scale, 2.0 * scale);
                    } else {
                        ctx.fillRect(toPx(cx - 1.0), toPx(cz + k * 1.15 - 0.34), 2.0 * scale, 0.68 * scale);
                    }
                }
                ctx.restore();
            };
            drawCrosswalk(0, -8.2, true);
            drawCrosswalk(0, 8.2, true);
            drawCrosswalk(8.2, 0, false);
            drawCrosswalk(-8.2, 0, false);

            // 4) Rich Warm Wood-Plank Bowling Alley (Southwest)
            ctx.save();
            const bx = toPx(-28.5), bz = toPx(20), bw = 7 * scale, bh = 19 * scale;
            ctx.fillStyle = isNight ? "#332215" : (isWinter ? "#c2925d" : "#d99d59");
            ctx.fillRect(bx, bz, bw, bh);
            ctx.strokeStyle = "#7c2d12";
            ctx.lineWidth = 0.35 * scale;
            ctx.strokeRect(bx, bz, bw, bh);
            ctx.strokeStyle = "rgba(90, 38, 10, 0.28)";
            ctx.lineWidth = 0.12 * scale;
            for (let i = 1; i < 8; i++) {
                ctx.beginPath(); ctx.moveTo(bx + (bw / 8) * i, bz); ctx.lineTo(bx + (bw / 8) * i, bz + bh); ctx.stroke();
            }
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(bx, bz + 3.2 * scale, bw, 0.28 * scale);
            ctx.restore();

            // 5) High-Contrast Striped Mini Soccer Pitch
            ctx.save();
            const sx = toPx(-18), sz = toPx(13.5), sw = 10.5 * scale, sh = 13 * scale;
            for (let r = 0; r < 6; r++) {
                ctx.fillStyle = (r % 2 === 0)
                    ? (isNight ? "#124229" : (isWinter ? "#487f60" : "#1f8c3c"))
                    : (isNight ? "#0c331f" : (isWinter ? "#3b6e52" : "#17702e"));
                ctx.fillRect(sx, sz + (sh / 6) * r, sw, sh / 6 + 1);
            }
            ctx.strokeStyle = "rgba(255,255,255,0.92)";
            ctx.lineWidth = 0.22 * scale;
            ctx.strokeRect(sx, sz, sw, sh);
            ctx.beginPath(); ctx.moveTo(sx, sz + sh / 2); ctx.lineTo(sx + sw, sz + sh / 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(sx + sw / 2, sz + sh / 2, 1.8 * scale, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeRect(sx + sw * 0.22, sz + sh - 2.6 * scale, sw * 0.56, 2.6 * scale);
            ctx.restore();

            // 6) Crisp High-Contrast Road Typography painted right on the dark asphalt!
            const drawFloorText = (text, x, z, size = 1.5, rot = 0, color = null) => {
                ctx.save();
                ctx.translate(toPx(x), toPx(z));
                ctx.rotate(rot);
                ctx.font = `800 ${size * scale}px Poppins, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillStyle = "rgba(0,0,0,0.45)";
                ctx.fillText(text, 2, 2);
                ctx.fillStyle = color || (isNight ? "rgba(224,242,254,0.92)" : "rgba(255,255,255,0.95)");
                ctx.fillText(text, 0, 0);
                ctx.restore();
            };

            // Painted directly onto the dark asphalt road — NO white circle!
            drawFloorText("TAKÁCS RÓBERT", 0, 2.8, 1.48, 0, isNight ? "#38bdf8" : "#ffffff");
            drawFloorText("↑ PROJECTS", 0, -16.8, 1.32);
            drawFloorText("WORK →", 18.5, 0, 1.32);
            drawFloorText("←", -10.3, 0, 1.45);
            drawFloorText("↓ CONTACT", 0, 17.5, 1.3);
            drawFloorText("SKILLS ↘", 13.5, 19.2, 1.2, 0.45);
            drawFloorText("BOWLING", -25, 22.0, 1.0, 0, isNight ? "#fbbf24" : "#5c260a");
            drawFloorText("STUNT RAMP ↗", 17, -10.0, 1.0, 0, isWinter && !isNight ? "#1e293b" : "#ffffff");
        }, true);
    }

    buildGround() {
        const tex = this.drawGroundCanvas(this.theme, this.season);
        this.groundMat = new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.92,
            metalness: 0.02,
            envMapIntensity: 0.16
        });
        this.groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), this.groundMat);
        this.groundMesh.rotation.x = -Math.PI / 2;
        this.groundMesh.receiveShadow = true;
        this.scene.add(this.groundMesh);

        this.skirtMat = new THREE.MeshStandardMaterial({
            color: 0x1c7c32,
            roughness: 0.96,
            metalness: 0.0,
            envMapIntensity: 0.14
        });
        const skirt = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), this.skirtMat);
        skirt.rotation.x = -Math.PI / 2;
        skirt.position.y = -0.06;
        this.scene.add(skirt);
    }

    /* ---------- 2B. SCENIC RIVER, PONDS & RICH-BROWN ARCHED WOODEN BRIDGE ---------- */
    buildWaterAndBridge() {
        const waterGroup = new THREE.Group();

        // Shoreline material (seasonal sand / autumn pebbles / snow-rim in winter)
        this.pondShoreMat = new THREE.MeshStandardMaterial({
            color: 0xc8a97e,
            roughness: 0.9,
            envMapIntensity: 0.2
        });

        // Reflective deep crystal turquoise-blue water surface (freezes to glossy ice in Winter!)
        this.waterMat = new THREE.MeshStandardMaterial({
            color: 0x0369a1,
            roughness: 0.14,
            metalness: 0.22,
            transparent: true,
            opacity: 0.92,
            envMapIntensity: 0.68
        });

        // 1) North Park Pond (-18.5, -13.8)
        const nShore = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.8, 0.14, 28), this.pondShoreMat);
        nShore.scale.set(1.12, 1, 0.86);
        nShore.position.set(-18.5, 0.02, -13.8);
        nShore.receiveShadow = true;
        waterGroup.add(nShore);

        const nWater = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 5.7, 0.18, 28), this.waterMat);
        nWater.scale.set(1.1, 1, 0.84);
        nWater.position.set(-18.5, 0.06, -13.8);
        waterGroup.add(nWater);

        // 2) Flowing River Channel connecting North Pond & South Lagoon right under the West Road (x = -18.5)
        const rShore = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.13, 18.6), this.pondShoreMat);
        rShore.position.set(-18.5, 0.02, -2.5);
        rShore.receiveShadow = true;
        waterGroup.add(rShore);

        const rWater = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 19.4), this.waterMat);
        rWater.position.set(-18.5, 0.06, -2.5);
        waterGroup.add(rWater);

        // Animated water shimmer ripples flowing under the bridge
        const rippleMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35 });
        for (let i = 0; i < 6; i++) {
            const rip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.2), rippleMat);
            rip.rotation.x = -Math.PI / 2;
            const rx = -18.5 + (i % 3 - 1) * 1.45;
            const baseZ = -10 + i * 3.2;
            rip.position.set(rx, 0.17, baseZ);
            waterGroup.add(rip);
            this.animatedObjects.push(t => {
                if (this.season === "winter") { rip.visible = false; return; }
                rip.visible = true;
                rip.position.z = -10 + ((baseZ + 10 + t * 1.55) % 17.5);
            });
        }

        // 3) South Lotus Lagoon (-18.5, +8.0) — neatly clear of Soccer Pitch & West Avenue!
        const sShore = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.7, 0.14, 24), this.pondShoreMat);
        sShore.scale.set(1.06, 1, 0.78);
        sShore.position.set(-18.5, 0.02, 8.0);
        sShore.receiveShadow = true;
        waterGroup.add(sShore);

        const sWater = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.18, 24), this.waterMat);
        sWater.scale.set(1.04, 1, 0.76);
        sWater.position.set(-18.5, 0.06, 8.0);
        waterGroup.add(sWater);

        // Shoreline rocks along both ponds & river banks (dark river slate so clearly visible in winter snow!)
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b4758, roughness: 0.84, flatShading: true, envMapIntensity: 0.22 });
        [
            [-24.2, -14.8, 0.78], [-22.8, -10.5, 0.62], [-12.8, -12.2, 0.85], [-13.4, -17.0, 0.68],
            [-19.6, -18.1, 0.72], [-22.1, 6.8, 0.65], [-14.7, 7.6, 0.72], [-17.4, 10.6, 0.6]
        ].forEach(([rx, rz, rs]) => {
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
            rock.scale.set(1.2, 0.65, 1);
            rock.position.set(rx, rs * 0.3, rz);
            rock.castShadow = true;
            waterGroup.add(rock);
        });

        // Floating Lily Pads & Lotus Flowers (hidden when frozen in Winter)
        this.pondLilyGroup = new THREE.Group();
        const padMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55, envMapIntensity: 0.3 });
        const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x4c0519, roughness: 0.32 });
        [
            [-20.6, -14.8], [-16.5, -12.6], [-19.2, -11.9], [-16.0, -15.3],
            [-19.5, 7.8], [-17.2, 8.6]
        ].forEach(([px, pz], idx) => {
            const lp = new THREE.Group();
            const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 16, 1, false, 0.3, Math.PI * 1.85), padMat);
            lp.add(leaf);
            if (idx % 2 === 0) {
                const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.32, 6), flowerMat);
                bloom.rotation.x = Math.PI;
                bloom.position.y = 0.18;
                lp.add(bloom);
            }
            lp.position.set(px, 0.18, pz);
            this.pondLilyGroup.add(lp);
            this.animatedObjects.push(t => {
                lp.position.y = 0.18 + Math.sin(t * 1.8 + idx) * 0.03;
                lp.rotation.y = Math.sin(t * 0.6 + idx) * 0.25;
            });
        });
        waterGroup.add(this.pondLilyGroup);

        // Cozy wooden fishing pier on the north pond east bank
        const pierWood = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.82, envMapIntensity: 0.25 });
        for (let i = 0; i < 5; i++) {
            const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 2.0), pierWood);
            plank.position.set(-14.2 + i * 0.48, 0.32, -14.0);
            plank.castShadow = true;
            plank.receiveShadow = true;
            waterGroup.add(plank);
        }

        this.scene.add(waterGroup);

        // Colliders for North Pond & South Lagoon (keeps car cleanly on land or bridge!)
        this.addStaticCircle(-18.5, -13.8, 5.5);
        this.addStaticCircle(-18.5, 8.0, 3.6);
        // Riverbank colliders just outside bridge approaches (north & south of bridge deck)
        this.addStaticBox(-18.5, -6.5, 2.8, 2.2);
        this.addStaticBox(-18.5, 5.6, 2.8, 1.3);

        /* ===== GORGEOUS RICH-BROWN ARCHED WOODEN BRIDGE (West Road to About Me / Education) ===== */
        const bridgeX = -18.5, bridgeZ = 0;
        const halfLen = 6.5, halfWidth = 3.55, archHeight = 1.55;
        const bridgeGroup = new THREE.Group();
        bridgeGroup.position.set(bridgeX, 0, bridgeZ);

        // Procedural warm walnut/chestnut wood-plank texture
        const woodDeckTex = this.makeCanvasTexture(512, 256, (ctx, w, h) => {
            ctx.fillStyle = "#6e3f1d";
            ctx.fillRect(0, 0, w, h);
            const planks = 12;
            const pw = w / planks;
            for (let i = 0; i < planks; i++) {
                const shade = (i % 3 === 0) ? "#7c4722" : (i % 3 === 1 ? "#633617" : "#73411e");
                ctx.fillStyle = shade;
                ctx.fillRect(i * pw + 2, 0, pw - 4, h);
                // Wood grain streaks
                ctx.fillStyle = "rgba(42, 20, 6, 0.22)";
                for (let g = 0; g < 6; g++) {
                    ctx.fillRect(i * pw + 4 + g * 5, 0, 2, h);
                }
                // Dark plank seam
                ctx.fillStyle = "#33190a";
                ctx.fillRect(i * pw, 0, 2.5, h);
            }
            // Subtle pale road wheel guides along bridge deck
            ctx.fillStyle = "rgba(255, 232, 198, 0.24)";
            ctx.fillRect(0, h * 0.22, w, 10);
            ctx.fillRect(0, h * 0.78 - 10, w, 10);
        }, true);

        const deckMat = new THREE.MeshStandardMaterial({ map: woodDeckTex, roughness: 0.76, metalness: 0.05, envMapIntensity: 0.3 });
        const timberRichMat = new THREE.MeshStandardMaterial({ color: 0x5c3014, roughness: 0.74, metalness: 0.06, envMapIntensity: 0.3 });
        const timberWarmMat = new THREE.MeshStandardMaterial({ color: 0x854921, roughness: 0.72, metalness: 0.05, envMapIntensity: 0.32 });
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.4, metalness: 0.82 });
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b818c, roughness: 0.85, flatShading: true, envMapIntensity: 0.22 });
        const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.65, envMapIntensity: 0.35 });

        // 1) Smooth Arched Wooden Deck Planks (18 segments, shared geometries for high FPS!)
        const segs = 18;
        const totalLen = halfLen * 2;
        const segLen = totalLen / segs;
        const plankGeo = new THREE.BoxGeometry(segLen + 0.14, 0.3, halfWidth * 2);
        const curbGeo = new THREE.BoxGeometry(segLen + 0.12, 0.22, 0.32);
        const underBeamGeo = new THREE.BoxGeometry(segLen + 0.16, 0.36, 0.32);
        for (let i = 0; i < segs; i++) {
            const tMid = (i + 0.5) / segs;
            const xLocal = -halfLen + tMid * totalLen;
            const yMid = archHeight * Math.sin(Math.PI * tMid);
            const dydx = (archHeight * Math.PI / totalLen) * Math.cos(Math.PI * tMid);
            const slopeAng = Math.atan(dydx);

            const plank = new THREE.Mesh(plankGeo, deckMat);
            plank.position.set(xLocal, yMid - 0.12, 0);
            plank.rotation.z = slopeAng;
            plank.castShadow = true;
            plank.receiveShadow = true;
            bridgeGroup.add(plank);

            // Wooden side wheel curbs
            [-halfWidth + 0.22, halfWidth - 0.22].forEach(cz => {
                const curb = new THREE.Mesh(curbGeo, timberRichMat);
                curb.position.set(xLocal, yMid + 0.08, cz);
                curb.rotation.z = slopeAng;
                bridgeGroup.add(curb);
            });

            // Curved bottom support arch beam on both sides
            [-halfWidth + 0.35, halfWidth - 0.35].forEach(cz => {
                const underBeam = new THREE.Mesh(underBeamGeo, timberRichMat);
                underBeam.position.set(xLocal, yMid - 0.42, cz);
                underBeam.rotation.z = slopeAng;
                bridgeGroup.add(underBeam);
            });
        }

        // 2) Graceful Timber Arch Truss Railings, Vertical Posts & Handrails on both sides
        const endPostGeo = new THREE.BoxGeometry(0.42, 2.15, 0.42);
        const midPostGeo = new THREE.BoxGeometry(0.24, 1.32, 0.24);
        const collarGeo = new THREE.BoxGeometry(0.29, 0.12, 0.29);
        [-halfWidth + 0.14, halfWidth - 0.14].forEach(sideZ => {
            // Vertical timber balustrade posts along the arch
            for (let i = 0; i <= 8; i++) {
                const t = i / 8;
                const px = -halfLen + t * totalLen;
                const py = archHeight * Math.sin(Math.PI * t);
                const isEnd = (i === 0 || i === 8);
                const postH = isEnd ? 2.15 : 1.32;

                const post = new THREE.Mesh(
                    isEnd ? endPostGeo : midPostGeo,
                    isEnd ? timberRichMat : timberWarmMat
                );
                post.position.set(px, py + postH / 2 - 0.12, sideZ);
                if (isEnd) post.castShadow = true;
                bridgeGroup.add(post);

                // Iron mounting collar on intermediate posts
                if (!isEnd) {
                    const collar = new THREE.Mesh(collarGeo, ironMat);
                    collar.position.set(px, py + 0.15, sideZ);
                    bridgeGroup.add(collar);
                }

                // Warm Glowing Lanterns mounted on the 4 corner timber entrance posts!
                if (isEnd) {
                    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 4), ironMat);
                    cap.rotation.y = Math.PI / 4;
                    cap.position.set(px, py + postH + 0.34, sideZ);
                    bridgeGroup.add(cap);

                    const bulbMat = new THREE.MeshStandardMaterial({
                        color: 0xfff3c4,
                        emissive: 0xff9f1c,
                        emissiveIntensity: 0.45,
                        roughness: 0.2
                    });
                    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), bulbMat);
                    lantern.position.set(px, py + postH + 0.08, sideZ);
                    bridgeGroup.add(lantern);

                    const glowMesh = new THREE.Mesh(
                        new THREE.CircleGeometry(2.4, 20),
                        new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: 0.14, depthWrite: false })
                    );
                    glowMesh.rotation.x = -Math.PI / 2;
                    glowMesh.position.set(px, 0.04, sideZ);
                    bridgeGroup.add(glowMesh);
                    this.lampLights.push({ bulbMat, glowMesh });
                }

                // Upper & lower curved wooden handrail segments between posts
                if (i < 8) {
                    const t2 = (i + 1) / 8;
                    const px2 = -halfLen + t2 * totalLen;
                    const py2 = archHeight * Math.sin(Math.PI * t2);
                    const mx = (px + px2) / 2;
                    const my = (py + py2) / 2;
                    const segD = Math.hypot(px2 - px, py2 - py);
                    const ang = Math.atan2(py2 - py, px2 - px);

                    const topRail = new THREE.Mesh(new THREE.BoxGeometry(segD + 0.12, 0.2, 0.28), timberRichMat);
                    topRail.position.set(mx, my + 1.18, sideZ);
                    topRail.rotation.z = ang;
                    bridgeGroup.add(topRail);

                    const midRail = new THREE.Mesh(new THREE.BoxGeometry(segD + 0.08, 0.14, 0.18), timberWarmMat);
                    midRail.position.set(mx, my + 0.62, sideZ);
                    midRail.rotation.z = ang;
                    bridgeGroup.add(midRail);

                    // Diagonal timber X-brace truss detail for realistic carpentry charm!
                    const brace = new THREE.Mesh(new THREE.BoxGeometry(segD * 0.92, 0.1, 0.12), timberWarmMat);
                    brace.position.set(mx, my + 0.88, sideZ);
                    brace.rotation.z = ang + (i % 2 === 0 ? 0.32 : -0.32);
                    bridgeGroup.add(brace);

                    // Winter snow trim along top wooden handrail
                    const snowTrim = new THREE.Mesh(new THREE.BoxGeometry(segD + 0.06, 0.09, 0.24), snowCapMat);
                    snowTrim.position.set(mx, my + 1.31, sideZ);
                    snowTrim.rotation.z = ang;
                    bridgeGroup.add(snowTrim);
                    this.seasonalSnowMeshes.push(snowTrim);
                }
            }
        });

        // 3) Stone Bridge Abutments & Timber Pier Pilings anchored in the river
        [-halfLen + 0.2, halfLen - 0.2].forEach(ax => {
            const abut = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, halfWidth * 2 + 0.9), stoneMat);
            abut.position.set(ax, 0.1, 0);
            abut.receiveShadow = true;
            bridgeGroup.add(abut);
        });
        [[-2.8, -2.9], [-2.8, 2.9], [2.8, -2.9], [2.8, 2.9]].forEach(([px, pz]) => {
            const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.5, 10), timberRichMat);
            piling.position.set(px, 0.5, pz);
            piling.castShadow = true;
            bridgeGroup.add(piling);
        });

        this.scene.add(bridgeGroup);

        // Register bridge for smooth 3D arch elevation + pitch physics in app.js
        this.bridges.push({
            x: bridgeX,
            z: bridgeZ,
            halfLen: halfLen,
            halfWidth: halfWidth - 0.35,
            archHeight: archHeight,
            axis: "x"
        });

        // Bridge side railing colliders (prevents driving sideways off the bridge into water)
        this.addStaticBox(bridgeX, bridgeZ - (halfWidth + 0.2), halfLen, 0.42);
        this.addStaticBox(bridgeX, bridgeZ + (halfWidth + 0.2), halfLen, 0.42);
    }

    /* ---------- 3. CUSTOM SCULPTED KOENIGSEGG AGERA RS (CRIMSON RED + CARBON FIBER) ---------- */
    buildCar() {
        this.carGroup = new THREE.Group();
        this.carGroup.position.set(0, 0, 7);

        // Crisp dark ground-hugging contact shadow
        const shadowTex = this.makeCanvasTexture(128, 256, (ctx, w, h) => {
            const g = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.54);
            g.addColorStop(0, "rgba(0,0,0,0.78)");
            g.addColorStop(0.68, "rgba(0,0,0,0.42)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        }, false);
        const aoPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(2.9, 5.1),
            new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
        );
        aoPlane.rotation.x = -Math.PI / 2;
        aoPlane.position.y = 0.03;
        this.carGroup.add(aoPlane);

        this.carBody = new THREE.Group();
        this.carGroup.add(this.carBody);

        // Woven Carbon Fiber Procedural Texture
        const carbonTex = this.makeCanvasTexture(128, 128, (ctx, w, h) => {
            ctx.fillStyle = "#161920";
            ctx.fillRect(0, 0, w, h);
            for (let y = 0; y < h; y += 8) {
                for (let x = 0; x < w; x += 8) {
                    ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? "#242934" : "#12151c";
                    ctx.fillRect(x, y, 4, 4);
                    ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? "#12151c" : "#2b313f";
                    ctx.fillRect(x + 4, y + 4, 4, 4);
                }
            }
        }, true);
        carbonTex.wrapS = carbonTex.wrapT = THREE.RepeatWrapping;
        carbonTex.repeat.set(3, 6);

        // Iconic Koenigsegg Agera RS Materials (True Deep Glossy Rosso Red — zero ACES pink shift!)
        const crimsonPaint = new THREE.MeshStandardMaterial({
            color: 0x9c0408,
            emissive: 0x180000,
            roughness: 0.2,
            metalness: 0.26,
            envMapIntensity: 0.72
        });
        const carbonMat = new THREE.MeshStandardMaterial({
            map: carbonTex,
            color: 0x262b35,
            roughness: 0.34,
            metalness: 0.32,
            envMapIntensity: 0.72
        });
        const canopyGlass = new THREE.MeshStandardMaterial({
            color: 0x05080f,
            roughness: 0.08,
            metalness: 0.52,
            transparent: true,
            opacity: 0.92,
            envMapIntensity: 0.85
        });
        const gunmetalMat = new THREE.MeshStandardMaterial({
            color: 0x1c212b,
            roughness: 0.28,
            metalness: 0.68,
            envMapIntensity: 0.65
        });
        const chromeMat = new THREE.MeshStandardMaterial({
            color: 0x9aa4b2,
            roughness: 0.22,
            metalness: 0.78,
            envMapIntensity: 0.75
        });
        const goldCrestMat = new THREE.MeshStandardMaterial({
            color: 0xf5c542,
            roughness: 0.22,
            metalness: 0.85
        });

        // 1) Sculpted Low-Slung Aerodynamic Monocoque Body (ExtrudeGeometry side silhouette!)
        // Profile in (z-front..back, y-height): front is at -2.2, rear is at +2.22
        const bodyShape = new THREE.Shape();
        bodyShape.moveTo(-2.22, 0.24);        // Front splitter lip
        bodyShape.lineTo(-2.14, 0.48);        // Low sharp nose
        bodyShape.quadraticCurveTo(-1.72, 0.78, -1.02, 0.84); // Sweeping front fender hood
        bodyShape.lineTo(-0.35, 0.88);        // Base of windshield
        bodyShape.lineTo(0.85, 0.92);         // Rear haunch shoulder
        bodyShape.quadraticCurveTo(1.75, 0.94, 2.22, 0.78); // Sweeping rear engine deck
        bodyShape.lineTo(2.26, 0.36);         // Rear fascia
        bodyShape.lineTo(2.06, 0.22);         // Rear diffuser tuck
        bodyShape.lineTo(-2.08, 0.22);        // Flat carbon floor
        bodyShape.closePath();

        const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
            depth: 1.96,
            bevelEnabled: true,
            bevelThickness: 0.11,
            bevelSize: 0.08,
            bevelSegments: 4
        });
        // Rotate so shape's X maps to Z (length), Y stays Y (height), extrusion Z maps to X (width)
        bodyGeo.center();
        const chassis = new THREE.Mesh(bodyGeo, crimsonPaint);
        chassis.rotation.y = -Math.PI / 2;
        chassis.position.set(0, 0.56, 0.02);
        chassis.castShadow = true;
        chassis.receiveShadow = true;
        this.carBody.add(chassis);

        // 2) Flared Muscular Wheel Haunches (Wide hypercar stance!)
        [[-0.98, -1.32, 0.52], [0.98, -1.32, 0.52], [-1.02, 1.28, 0.56], [1.02, 1.28, 0.56]].forEach(([hx, hz, hr]) => {
            const fender = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr * 1.06, 0.34, 18, 1, false, 0, Math.PI), crimsonPaint);
            fender.rotation.z = Math.PI / 2;
            fender.rotation.x = Math.PI / 2;
            fender.position.set(hx, 0.44, hz);
            fender.castShadow = true;
            this.carBody.add(fender);

            // Dark inner wheel well liner
            const liner = new THREE.Mesh(new THREE.CylinderGeometry(hr - 0.04, hr - 0.04, 0.38, 14, 1, false, 0, Math.PI), carbonMat);
            liner.rotation.z = Math.PI / 2;
            liner.rotation.x = Math.PI / 2;
            liner.position.set(hx * 0.96, 0.42, hz);
            this.carBody.add(liner);
        });

        // 3) Signature Exposed Carbon-Fiber Center Stripe (Nose → Hood Vent → Roof → Engine Deck)
        const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 1.38), carbonMat);
        noseStripe.position.set(0, 0.78, -1.48);
        noseStripe.rotation.x = 0.24;
        this.carBody.add(noseStripe);

        // Front hood aero extractor vent
        const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.36), gunmetalMat);
        hoodVent.position.set(0, 0.85, -1.28);
        hoodVent.rotation.x = 0.16;
        this.carBody.add(hoodVent);

        // Gold Koenigsegg Shield Crest right on the nose!
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.18), goldCrestMat);
        crest.position.set(0, 0.62, -2.14);
        crest.rotation.x = 0.45;
        this.carBody.add(crest);

        // Rear engine cover carbon spine & glass louvers
        const engineSpine = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.42), carbonMat);
        engineSpine.position.set(0, 0.98, 1.35);
        engineSpine.rotation.x = -0.08;
        engineSpine.castShadow = true;
        this.carBody.add(engineSpine);

        for (let v = 0; v < 4; v++) {
            const vent = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.14), gunmetalMat);
            vent.position.set(0, 1.05 - v * 0.02, 0.92 + v * 0.26);
            vent.rotation.x = -0.15;
            this.carBody.add(vent);
        }

        // 4) Signature Koenigsegg Wrap-Around Teardrop Fighter-Jet Canopy!
        const canopyGroup = new THREE.Group();
        canopyGroup.position.set(0, 0.85, -0.05);

        // Sleek sculpted glass bubble dome
        const domeGeo = new THREE.SphereGeometry(0.95, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
        const dome = new THREE.Mesh(domeGeo, canopyGlass);
        dome.scale.set(0.84, 0.52, 1.38);
        dome.position.set(0, 0.02, 0.02);
        dome.castShadow = true;
        canopyGroup.add(dome);

        // Painted crimson roof spine + carbon roof panel capping the canopy
        const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 1.08), crimsonPaint);
        roofCap.position.set(0, 0.44, 0.24);
        roofCap.castShadow = true;
        canopyGroup.add(roofCap);

        const roofCarbon = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 1.12), carbonMat);
        roofCarbon.position.set(0, 0.45, 0.24);
        canopyGroup.add(roofCarbon);

        // Iconic flying buttress rear pillars sloping smoothly to engine bay
        [-0.48, 0.48].forEach(bx => {
            const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 1.05), crimsonPaint);
            buttress.position.set(bx, 0.24, 0.94);
            buttress.rotation.x = -0.34;
            buttress.castShadow = true;
            canopyGroup.add(buttress);
        });

        // Racing bucket seats inside cabin
        const seatMat = new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.7 });
        [-0.3, 0.3].forEach(sx => {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.3), seatMat);
            seat.position.set(sx, 0.16, 0.18);
            canopyGroup.add(seat);
        });
        this.carBody.add(canopyGroup);

        // 5) Iconic Koenigsegg Long-Stalk Teardrop Side Mirrors
        [-1.08, 1.08].forEach(mx => {
            const dir = Math.sign(mx);
            const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.07), carbonMat);
            stalk.position.set(mx - dir * 0.08, 0.94, -0.45);
            stalk.rotation.z = dir * 0.28;
            const pod = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), carbonMat);
            pod.scale.set(1.2, 0.72, 1.35);
            pod.position.set(mx + dir * 0.04, 0.98, -0.45);
            pod.castShadow = true;
            this.carBody.add(stalk, pod);
        });

        // 6) Massive Sculpted Carbon-Fiber Side Air Intakes + Side Skirts (Signature Agera RS look!)
        [-1.07, 1.07].forEach(sx => {
            const dir = Math.sign(sx);
            // Carbon side skirt splitter running full wheelbase
            const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 2.25), carbonMat);
            skirt.position.set(sx + dir * 0.03, 0.23, 0.0);
            skirt.castShadow = true;
            this.carBody.add(skirt);

            // Dramatic angular black carbon side intake vent on the door
            const intake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 1.48), carbonMat);
            intake.position.set(sx, 0.48, 0.28);
            intake.rotation.x = -0.14;
            this.carBody.add(intake);

            // Sleek horizontal aero winglet fin inside the side intake
            const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.92), crimsonPaint);
            fin.position.set(sx + dir * 0.02, 0.56, 0.35);
            fin.rotation.x = -0.14;
            this.carBody.add(fin);
        });

        // 7) Aggressive Front Carbon Splitter + Dual Curved Aero Canards (Just like the photo!)
        const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.07, 0.58), carbonMat);
        splitter.position.set(0, 0.22, -2.14);
        splitter.castShadow = true;
        this.carBody.add(splitter);

        // Front central air dam mouth
        const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.16), gunmetalMat);
        frontGrille.position.set(0, 0.36, -2.24);
        this.carBody.add(frontGrille);

        // Twin curved black carbon dive planes (canards) on each side of the front bumper!
        [-1.08, 1.08].forEach(cx => {
            const dir = Math.sign(cx);
            [0.34, 0.48].forEach((cy, idx) => {
                const canard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.32 - idx * 0.05), carbonMat);
                canard.position.set(cx + dir * 0.04, cy, -2.02 + idx * 0.12);
                canard.rotation.z = -dir * 0.25;
                canard.rotation.y = dir * 0.22;
                this.carBody.add(canard);
            });
        });

        // 8) Swept-Back Aggressive Koenigsegg LED Headlights + Active Beams
        const hlHousingMat = new THREE.MeshStandardMaterial({ color: 0x0e1118, roughness: 0.2, metalness: 0.6 });
        const hlLedMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.headlightBeams = new THREE.Group();
        const beamMat = new THREE.MeshBasicMaterial({
            color: 0xcce8ff, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide
        });

        [-0.76, 0.76].forEach(x => {
            const dir = Math.sign(x);
            const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.58), hlHousingMat);
            pod.position.set(x, 0.64, -1.78);
            pod.rotation.x = 0.26;
            pod.rotation.y = -dir * 0.18;
            this.carBody.add(pod);

            // Crisp LED DRL blade
            const drl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.46), hlLedMat);
            drl.position.set(x, 0.67, -1.8);
            drl.rotation.x = 0.26;
            drl.rotation.y = -dir * 0.18;
            this.carBody.add(drl);

            const beam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 7.6, 16, 1, true), beamMat);
            beam.rotation.x = -Math.PI / 2 + 0.07;
            beam.position.set(x, 0.5, -5.8);
            this.headlightBeams.add(beam);
        });
        this.carBody.add(this.headlightBeams);

        this.headlightSpot = new THREE.SpotLight(0xe0f2ff, 0, 26, Math.PI / 4, 0.62, 1.35);
        this.headlightSpot.position.set(0, 0.78, -2.0);
        const spotTarget = new THREE.Object3D();
        spotTarget.position.set(0, 0, -13);
        this.carBody.add(spotTarget);
        this.headlightSpot.target = spotTarget;
        this.carBody.add(this.headlightSpot);

        // 9) Iconic Top-Mounted Swan-Neck Active Carbon Rear Wing with Crimson Endplates!
        this.activeWingPivot = new THREE.Group();
        this.activeWingPivot.position.set(0, 1.18, 2.02);

        const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.065, 0.42), carbonMat);
        wingBlade.rotation.x = 0.12;
        wingBlade.castShadow = true;
        this.activeWingPivot.add(wingBlade);

        // Crimson Agera RS Sculpted Wing Endplates
        [-1.04, 1.04].forEach(ex => {
            const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.56), crimsonPaint);
            plate.position.set(ex, 0.02, 0.02);
            plate.rotation.x = 0.08;
            plate.castShadow = true;
            this.activeWingPivot.add(plate);
        });
        this.carBody.add(this.activeWingPivot);

        // Twin curved swan-neck carbon pylons connecting deck to top of wing!
        [-0.44, 0.44].forEach(px => {
            const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.28), carbonMat);
            pylon.position.set(px, 1.0, 1.88);
            pylon.rotation.x = -0.35;
            pylon.castShadow = true;
            this.carBody.add(pylon);
        });

        // 10) Rear Carbon Diffuser, Central Wide Koenigsegg Exhaust & Aggressive LED Taillights
        const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.28), carbonMat);
        diffuser.position.set(0, 0.3, 2.24);
        diffuser.castShadow = true;
        this.carBody.add(diffuser);

        // Diffuser vertical fins
        [-0.65, -0.32, 0.32, 0.65].forEach(fx => {
            const df = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.34), gunmetalMat);
            df.position.set(fx, 0.28, 2.28);
            this.carBody.add(df);
        });

        // Iconic Wide Central Trapezoidal Titanium Exhaust
        const exhaustOuter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.22), chromeMat);
        exhaustOuter.position.set(0, 0.34, 2.34);
        const exhaustCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.24), new THREE.MeshBasicMaterial({ color: 0x111111 }));
        exhaustCore.position.set(0, 0.34, 2.35);
        this.carBody.add(exhaustOuter, exhaustCore);

        // Horizontal Crimson LED Taillights
        this.brakeLightMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
        [-0.72, 0.72].forEach(tx => {
            const tail = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.08), this.brakeLightMat);
            tail.position.set(tx, 0.68, 2.32);
            this.carBody.add(tail);
        });

        // Rear License Plate "ROBI-RS"
        const plateTex = this.makeCanvasTexture(128, 42, (ctx, w, h) => {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#1d4ed8";
            ctx.fillRect(0, 0, 18, h);
            ctx.fillStyle = "#0f172a";
            ctx.font = "800 22px Poppins, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("ROBI-RS", w / 2 + 8, h / 2 + 1);
        }, true);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.2), new THREE.MeshBasicMaterial({ map: plateTex }));
        plate.position.set(0, 0.56, 2.35);
        this.carBody.add(plate);

        // 11) Staggered Low-Profile Koenigsegg Aircore Carbon Wheels + Red Brake Calipers
        this.wheelMeshes = [];
        this.frontWheelPivots = [];
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.88, envMapIntensity: 0.25 });
        const caliperMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.4 });
        const rotorMat = new THREE.MeshStandardMaterial({ color: 0xb8c2d0, roughness: 0.35, metalness: 0.85 });

        [
            { x: -1.04, z: -1.32, r: 0.41, w: 0.35, front: true },
            { x: 1.04,  z: -1.32, r: 0.41, w: 0.35, front: true },
            { x: -1.08, z: 1.28,  r: 0.44, w: 0.41, front: false },
            { x: 1.08,  z: 1.28,  r: 0.44, w: 0.41, front: false }
        ].forEach(wp => {
            const pivot = new THREE.Group();
            pivot.position.set(wp.x, wp.r, wp.z);

            const wheelSpin = new THREE.Group();
            const tire = new THREE.Mesh(new THREE.CylinderGeometry(wp.r, wp.r, wp.w, 24), tireMat);
            tire.rotation.z = Math.PI / 2;
            tire.castShadow = true;
            wheelSpin.add(tire);

            // Outer dark metallic rim lip (forged carbon Aircore look!)
            const rimOuter = new THREE.Mesh(new THREE.CylinderGeometry(wp.r * 0.72, wp.r * 0.72, wp.w + 0.015, 20), gunmetalMat);
            rimOuter.rotation.z = Math.PI / 2;
            wheelSpin.add(rimOuter);

            // Deep dark carbon Aircore center dish
            const rimInner = new THREE.Mesh(new THREE.CylinderGeometry(wp.r * 0.64, wp.r * 0.64, wp.w + 0.02, 18), carbonMat);
            rimInner.rotation.z = Math.PI / 2;
            wheelSpin.add(rimInner);

            // 5-Spoke Hypercar Star Pattern in Forged Alloy
            for (let s = 0; s < 5; s++) {
                const sp = new THREE.Mesh(new THREE.BoxGeometry(wp.w + 0.03, wp.r * 0.62, 0.055), chromeMat);
                const ang = (s / 5) * Math.PI * 2;
                sp.position.set(0, Math.cos(ang) * wp.r * 0.32, Math.sin(ang) * wp.r * 0.32);
                sp.rotation.x = ang;
                wheelSpin.add(sp);
            }

            // Center lock nut (gold)
            const centerLock = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, wp.w + 0.045, 10), goldCrestMat);
            centerLock.rotation.z = Math.PI / 2;
            wheelSpin.add(centerLock);

            // Brake rotor & glowing red brake caliper inside wheel
            const rotor = new THREE.Mesh(new THREE.CylinderGeometry(wp.r * 0.56, wp.r * 0.56, 0.08, 16), rotorMat);
            rotor.rotation.z = Math.PI / 2;
            pivot.add(rotor);

            const cal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), caliperMat);
            cal.position.set(Math.sign(wp.x) * -0.02, 0.1, 0.12);
            pivot.add(cal);

            pivot.add(wheelSpin);
            this.carGroup.add(pivot);
            this.wheelMeshes.push(wheelSpin);
            if (wp.front) this.frontWheelPivots.push(pivot);
        });

        // Horn shockwave ring
        this.hornRing = new THREE.Mesh(
            new THREE.RingGeometry(0.9, 1.25, 36),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0, side: THREE.DoubleSide })
        );
        this.hornRing.rotation.x = -Math.PI / 2;
        this.hornRing.position.y = 0.2;
        this.hornRingState = 0;
        this.carGroup.add(this.hornRing);

        this.scene.add(this.carGroup);
    }

    /* ---------- 4. START INTERSECTION (Knockable RÓBERT Blocks + Welcome Arch) ---------- */
    buildStartPlaza() {
        const letters = ["R", "Ó", "B", "E", "R", "T"];
        const colors = ["#0ea5e9", "#38bdf8", "#818cf8", "#c084fc", "#34d399", "#fbbf24"];
        const spacing = 1.98;
        const startX = -((letters.length - 1) * spacing) / 2;

        letters.forEach((ch, idx) => {
            const tex = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const g = ctx.createLinearGradient(0, 0, w, h);
                g.addColorStop(0, "#142038");
                g.addColorStop(1, "#0b1120");
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = colors[idx];
                ctx.lineWidth = 22;
                ctx.strokeRect(12, 12, w - 24, h - 24);
                ctx.fillStyle = "#ffffff";
                ctx.font = "800 156px Poppins, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(ch, w / 2, h / 2 + 8);
            }, true);
            const cube = new THREE.Mesh(
                new THREE.BoxGeometry(1.6, 1.8, 1.12),
                new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.28, envMapIntensity: 0.7 })
            );
            cube.position.set(startX + idx * spacing, 0.9, -4.2);
            cube.castShadow = true;
            cube.receiveShadow = true;
            this.scene.add(cube);

            this.addDynamicProp(cube, { radius: 0.88, halfHeight: 0.9, mass: 0.7, bounciness: 0.5, kind: "letter" });
        });

        // Sleek North Entrance Welcome Archway (dark slate footings so clearly visible in snow!)
        const arch = new THREE.Group();
        arch.position.set(0, 0, -13.2);
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.45 });
        const footingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 });
        [-4.5, 4.5].forEach(x => {
            const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.55, 14), footingMat);
            foot.position.set(x, 0.275, 0); foot.castShadow = true;
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 14), pillarMat);
            p.position.set(x, 2.7, 0); p.castShadow = true;
            arch.add(foot, p);
        });
        const bannerTex = this.makeCanvasTexture(512, 110, (ctx, w, h) => {
            const grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, "#0284c7");
            grad.addColorStop(0.5, "#4f46e5");
            grad.addColorStop(1, "#059669");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#ffffff";
            ctx.font = "800 38px Poppins, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("PROJECTS PARK  ↑", w / 2, h / 2 + 2);
        }, true);
        const header = new THREE.Mesh(
            new THREE.BoxGeometry(9.6, 1.35, 0.45),
            new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32, envMapIntensity: 0.4 })
        );
        header.position.y = 5.4;
        header.castShadow = true;
        arch.add(header);
        this.scene.add(arch);
        this.addStaticCircle(-4.5, -13.2, 0.55);
        this.addStaticCircle(4.5, -13.2, 0.55);

        // Directional Signpost cleanly placed on grass corner (clear of road!)
        const totem = new THREE.Group();
        totem.position.set(-8.6, 0, 7.6);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.8, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
        pole.position.y = 1.9; pole.castShadow = true;
        totem.add(pole);
        [
            { text: "PROJECTS ↑", y: 3.3, rot: 0, col: "#38bdf8" },
            { text: "WORK →",     y: 2.65, rot: -0.32, col: "#34d399" },
            { text: "← BRIDGE",   y: 2.0, rot: 0.32, col: "#f59e0b" }
        ].forEach(s => {
            const stex = this.makeCanvasTexture(256, 72, (ctx, w, h) => {
                ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = s.col; ctx.lineWidth = 7; ctx.strokeRect(4, 4, w - 8, h - 8);
                ctx.fillStyle = "#ffffff"; ctx.font = "700 30px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText(s.text, w / 2, h / 2 + 2);
            }, true);
            const board = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.56, 0.14), new THREE.MeshStandardMaterial({ map: stex, roughness: 0.35 }));
            board.position.y = s.y; board.rotation.y = s.rot; board.castShadow = true;
            totem.add(board);
        });
        this.scene.add(totem);
        this.addStaticCircle(-8.6, 7.6, 0.45);
    }

    /* ---------- 5. NORTH ZONE — COLORFUL PROJECTS PARK ---------- */
    buildProjectsPark() {
        const makePlinth = (x, z, accentHex) => {
            const g = new THREE.Group();
            g.position.set(x, 0, z);
            const darkCurb = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.22, envMapIntensity: 0.25 });
            const curb = new THREE.Mesh(new THREE.CylinderGeometry(3.62, 3.78, 0.26, 28), darkCurb);
            curb.position.y = 0.13; curb.receiveShadow = true;
            g.add(curb);
            const marble = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.38, metalness: 0.14, envMapIntensity: 0.4 });
            const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.55, 0.56, 28), marble);
            base.position.y = 0.48; base.castShadow = true; base.receiveShadow = true;
            g.add(base);

            const cap = new THREE.Mesh(
                new THREE.CylinderGeometry(3.05, 3.15, 0.16, 28),
                new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.38, metalness: 0.35 })
            );
            cap.position.y = 0.78;
            g.add(cap);

            const ring = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.1, 10, 40), new THREE.MeshBasicMaterial({ color: accentHex }));
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 0.84;
            g.add(ring);

            this.scene.add(g);
            this.addStaticCircle(x, z, 3.6);
            return g;
        };

        // 1. Tumor Growth Surrogate — Cyan & Magenta 3D DNA Double Helix
        {
            const p = this.data.projects[0];
            const plinth = makePlinth(p.monumentPos.x, p.monumentPos.z, 0x38bdf8);
            const helix = new THREE.Group();
            helix.position.y = 1.45;
            const matA = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x075985, roughness: 0.2, metalness: 0.35 });
            const matB = new THREE.MeshStandardMaterial({ color: 0xdb2777, emissive: 0x831843, roughness: 0.2, metalness: 0.35 });
            const rungMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.65 });

            for (let i = 0; i < 12; i++) {
                const y = i * 0.44, ang = i * 0.55, r = 1.25;
                const x1 = Math.cos(ang) * r, z1 = Math.sin(ang) * r;
                const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), matA);
                s1.position.set(x1, y, z1); s1.castShadow = true;
                const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), matB);
                s2.position.set(-x1, y, -z1); s2.castShadow = true;
                const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, r * 2, 8), rungMat);
                rung.position.set(0, y, 0); rung.rotation.z = Math.PI / 2; rung.rotation.y = -ang;
                helix.add(s1, s2, rung);
            }
            plinth.add(helix);
            this.animatedObjects.push(t => { helix.rotation.y = t * 0.85; });
            this.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.7, 0x0ea5e9, p.title, "project", p.id);
            this.addLabel(p.id, p.shortTitle, "Python · Neural Net", p.monumentPos.x, 7.6, p.monumentPos.z, "#38bdf8", "project", p.id);
        }

        // 2. Brain MRI Classification — Medical MRI Scanner + Holographic Brain
        {
            const p = this.data.projects[1];
            const plinth = makePlinth(p.monumentPos.x, p.monumentPos.z, 0x818cf8);

            const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.16, envMapIntensity: 0.45 });
            const gantry = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.4, 16, 36), bodyMat);
            gantry.position.y = 3.25; gantry.castShadow = true;
            plinth.add(gantry);

            const cobaltRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.08, 12, 36), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            cobaltRing.position.y = 3.25;
            plinth.add(cobaltRing);

            const bed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 3.2), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }));
            bed.position.set(0, 1.9, 0.95); bed.castShadow = true;
            plinth.add(bed);

            const brain = new THREE.Group();
            brain.position.y = 3.25;
            const brainMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x312e81, roughness: 0.28, metalness: 0.25 });
            [[-0.44, 0.16, 0.1, 0.6], [0.44, 0.16, 0.1, 0.6], [-0.35, 0.38, -0.35, 0.44], [0.35, 0.38, -0.35, 0.44], [-0.32, -0.18, 0.35, 0.42], [0.32, -0.18, 0.35, 0.42]]
                .forEach(([x, y, z, r]) => {
                    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), brainMat);
                    m.position.set(x, y, z); m.castShadow = true;
                    brain.add(m);
                });
            plinth.add(brain);

            const scanPlane = new THREE.Mesh(
                new THREE.CircleGeometry(1.72, 28),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
            );
            scanPlane.position.y = 3.25;
            plinth.add(scanPlane);

            this.animatedObjects.push(t => {
                brain.rotation.y = t * 0.72;
                brain.position.y = 3.25 + Math.sin(t * 2.1) * 0.16;
                scanPlane.position.z = Math.sin(t * 2.4) * 1.05;
            });

            this.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.7, 0x818cf8, p.title, "project", p.id);
            this.addLabel(p.id, p.shortTitle, "94.4% SVM Accuracy", p.monumentPos.x, 6.8, p.monumentPos.z, "#818cf8", "project", p.id);
        }

        // 3. Red Wine Quality ML — Glossy Bordeaux Bottle, Ruby Glass & Gradient ML Bars
        {
            const p = this.data.projects[2];
            const plinth = makePlinth(p.monumentPos.x, p.monumentPos.z, 0xf43f5e);

            const bottleMat = new THREE.MeshStandardMaterial({ color: 0x3b0716, roughness: 0.14, metalness: 0.45 });
            const bottle = new THREE.Group();
            bottle.position.set(-1.15, 0.82, 0.15);
            const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 2.55, 20), bottleMat);
            bBody.position.y = 1.28; bBody.castShadow = true;
            const bSh = new THREE.Mesh(new THREE.SphereGeometry(0.66, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), bottleMat);
            bSh.position.y = 2.55;
            const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 1.15, 16), bottleMat);
            bNeck.position.y = 3.5; bNeck.castShadow = true;
            const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.36, 16), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.25, metalness: 0.3 }));
            bCap.position.y = 4.02;
            const bLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.92, 20), new THREE.MeshStandardMaterial({ color: 0xfff5f5, roughness: 0.6 }));
            bLabel.position.y = 1.48;
            bottle.add(bBody, bSh, bNeck, bCap, bLabel);
            plinth.add(bottle);

            const glassStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.72 }));
            glassStem.position.set(-0.05, 1.4, 1.25);
            const glassBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.07, 16), glassStem.material);
            glassBase.position.set(-0.05, 0.88, 1.25);
            const rubyBowl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.15, metalness: 0.2 }));
            rubyBowl.position.set(-0.05, 2.25, 1.25);
            plinth.add(glassStem, glassBase, rubyBowl);

            const barColors = [0xfb7185, 0xf43f5e, 0xe11d48, 0xbe123c];
            const bars = [];
            [1.2, 2.1, 3.0, 3.9].forEach((h, i) => {
                const bar = new THREE.Mesh(
                    new THREE.BoxGeometry(0.5, h, 0.5),
                    new THREE.MeshStandardMaterial({ color: barColors[i], roughness: 0.28, metalness: 0.25 })
                );
                bar.position.set(0.4 + i * 0.62, 0.82 + h / 2, 0.4 - i * 0.28);
                bar.castShadow = true;
                plinth.add(bar);
                bars.push({ mesh: bar, baseH: h, phase: i * 0.8 });
            });
            this.animatedObjects.push(t => {
                bars.forEach(b => {
                    const s = 0.92 + Math.sin(t * 2.2 + b.phase) * 0.09;
                    b.mesh.scale.y = s;
                    b.mesh.position.y = 0.82 + (b.baseH * s) / 2;
                });
            });

            this.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.7, 0xf43f5e, p.title, "project", p.id);
            this.addLabel(p.id, p.shortTitle, "Python · Data Science", p.monumentPos.x, 6.2, p.monumentPos.z, "#fb7185", "project", p.id);
        }

        // 4. SetBro — Gleaming Chrome Dumbbell + Live Mobile App Screen
        {
            const p = this.data.projects[3];
            const plinth = makePlinth(p.monumentPos.x, p.monumentPos.z, 0x34d399);

            const chrome = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.92, roughness: 0.14 });
            const rubber = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
            const emerald = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, roughness: 0.28 });

            const phoneTex = this.makeCanvasTexture(180, 320, (ctx, w, h) => {
                ctx.fillStyle = "#0b1120"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#10b981"; ctx.fillRect(0, 0, w, 58);
                ctx.fillStyle = "#fff"; ctx.font = "800 28px Poppins, sans-serif";
                ctx.fillText("SetBro", 22, 39);
                ["Bench Press 80kg", "Squat 110kg", "Pull-Ups 4×10"].forEach((txt, idx) => {
                    ctx.fillStyle = "#1e293b"; ctx.fillRect(14, 78 + idx * 72, w - 28, 56);
                    ctx.fillStyle = "#34d399"; ctx.fillRect(14, 78 + idx * 72, 6, 56);
                    ctx.fillStyle = "#e2e8f0"; ctx.font = "600 15px Poppins, sans-serif";
                    ctx.fillText(txt, 28, 112 + idx * 72);
                });
            }, true);
            const phone = new THREE.Mesh(
                new THREE.BoxGeometry(1.75, 3.1, 0.18),
                [rubber, rubber, rubber, rubber, new THREE.MeshBasicMaterial({ map: phoneTex }), rubber]
            );
            phone.position.set(-0.9, 2.55, -0.3);
            phone.rotation.y = 0.28;
            phone.castShadow = true;
            plinth.add(phone);

            const db = new THREE.Group();
            db.position.set(1.0, 2.7, 0.45);
            db.rotation.z = 0.35;
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 14), chrome);
            handle.rotation.z = Math.PI / 2; handle.castShadow = true;
            db.add(handle);
            [-1.0, -0.76, 0.76, 1.0].forEach((x, idx) => {
                const rad = (idx === 0 || idx === 3) ? 0.56 : 0.72;
                const plate = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.19, 20), idx % 2 === 0 ? emerald : rubber);
                plate.rotation.z = Math.PI / 2; plate.position.x = x; plate.castShadow = true;
                db.add(plate);
            });
            plinth.add(db);

            this.animatedObjects.push(t => {
                db.rotation.y = t * 0.9;
                db.position.y = 2.7 + Math.sin(t * 2.4) * 0.2;
            });

            this.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.7, 0x10b981, p.title, "project", p.id);
            this.addLabel(p.id, p.shortTitle, "C# · .NET MAUI", p.monumentPos.x, 6.2, p.monumentPos.z, "#34d399", "project", p.id);
        }
    }

    /* ---------- 6. EAST ZONE — WORK EXPERIENCE BOULEVARD ---------- */
    buildWorkBoulevard() {
        // 1. evosoft — Brushed-Steel Siemens SINAMICS Drive Unit
        {
            const g = new THREE.Group();
            g.position.set(41, 0, -12);

            const steel = new THREE.MeshStandardMaterial({ color: 0x2a3647, roughness: 0.3, metalness: 0.72 });
            const cab = new THREE.Mesh(new THREE.BoxGeometry(4.3, 6.4, 3.3), steel);
            cab.position.y = 3.2; cab.castShadow = true; cab.receiveShadow = true;
            g.add(cab);

            const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.38, 0.22, 3.38), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
            stripe.position.y = 6.2;
            g.add(stripe);

            const scrTex = this.makeCanvasTexture(256, 160, (ctx, w, h) => {
                ctx.fillStyle = "#061523"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
                ctx.fillStyle = "#34d399"; ctx.font = "800 28px Poppins, sans-serif"; ctx.fillText("SINAMICS", 22, 50);
                ctx.fillStyle = "#38bdf8"; ctx.font = "700 20px Poppins, sans-serif"; ctx.fillText("C# TESTS: PASS ✓", 22, 92);
                ctx.fillStyle = "#e2e8f0"; ctx.font = "600 18px Poppins, sans-serif"; ctx.fillText("evosoft Hungary", 22, 130);
            }, true);
            const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.65), new THREE.MeshBasicMaterial({ map: scrTex }));
            screen.position.set(-2.17, 4.5, 0); screen.rotation.y = -Math.PI / 2;
            g.add(screen);

            for (let v = 0; v < 4; v++) {
                const louver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 2.3), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
                louver.position.set(-2.16, 1.0 + v * 0.34, 0);
                g.add(louver);
            }

            const leds = [];
            [0x22c55e, 0x38bdf8, 0x22c55e].forEach((col, i) => {
                const led = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: col }));
                led.position.set(-2.18, 2.9, -0.7 + i * 0.7);
                g.add(led); leds.push(led);
            });

            const rotor = new THREE.Group();
            rotor.position.set(0, 6.85, 0);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.45, 18), new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.7, roughness: 0.2 }));
            const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.36), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.85, roughness: 0.2 }));
            const b2 = b1.clone(); b2.rotation.y = Math.PI / 2;
            rotor.add(hub, b1, b2);
            g.add(rotor);

            this.animatedObjects.push(t => {
                rotor.rotation.y = t * 2.2;
                leds.forEach((l, i) => { l.visible = Math.sin(t * 5 + i * 1.4) > -0.35; });
            });

            this.scene.add(g);
            this.addStaticBox(41, -12, 2.4, 1.9);
        }

        // 2. Szerencsejáték Zrt. — Emerald & Gold Clover Pavilion
        {
            const g = new THREE.Group();
            g.position.set(41, 0, 0);
            const darkRim = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 2.95, 0.28, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }));
            darkRim.position.y = 0.14;
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 1.25, 24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, envMapIntensity: 0.35 }));
            ped.position.y = 0.78; ped.castShadow = true;
            const goldBand = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.09, 10, 32), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.18 }));
            goldBand.rotation.x = Math.PI / 2; goldBand.position.y = 1.38;
            g.add(darkRim, ped, goldBand);

            const clover = new THREE.Group();
            clover.position.y = 3.7;
            const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x052e16, roughness: 0.25, metalness: 0.25 });
            for (let i = 0; i < 4; i++) {
                const a = (i * Math.PI) / 2 + Math.PI / 4;
                const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 16), leafMat);
                leaf.scale.set(1, 1, 0.42);
                leaf.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0);
                leaf.castShadow = true;
                clover.add(leaf);
            }
            clover.rotation.y = -Math.PI / 2;
            g.add(clover);
            this.animatedObjects.push(t => {
                clover.rotation.y = -Math.PI / 2 + Math.sin(t * 1.1) * 0.45;
                clover.position.y = 3.7 + Math.sin(t * 2) * 0.16;
            });

            this.scene.add(g);
            this.addStaticCircle(41, 0, 2.8);
        }

        // 3. Danucem — Enterprise IT Operations Server Rack
        {
            const g = new THREE.Group();
            g.position.set(41, 0, 12);
            const rack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.4, 3.0), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 }));
            rack.position.y = 2.7; rack.castShadow = true;
            g.add(rack);

            for (let i = 0; i < 5; i++) {
                const slot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 2.4), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
                slot.position.set(-1.72, 1.0 + i * 0.86, 0);
                g.add(slot);
                const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.4), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0x22c55e }));
                led.position.set(-1.75, 1.0 + i * 0.86, -0.72);
                g.add(led);
            }
            this.scene.add(g);
            this.addStaticBox(41, 12, 2.0, 1.8);
        }

        this.addTriggerPad("work", 31, 0, 3.3, 0x10b981, "Work Experience", "section", "work");
        this.addLabel("work", "Work Experience", "evosoft · Szerencsejáték · Danucem", 41, 8.4, -3, "#34d399", "section", "work");
    }

    /* ---------- 7. WEST ZONE — ABOUT ME & EDUCATION CAMPUS (ACROSS THE WOODEN BRIDGE!) ---------- */
    buildAboutAndEducation() {
        // About Me Alpine & Dev Diorama (-39, -10)
        {
            const g = new THREE.Group();
            g.position.set(-39, 0, -10);

            const darkEdge = new THREE.Mesh(new THREE.CylinderGeometry(5.95, 6.1, 0.28, 28), new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.65 }));
            darkEdge.position.y = 0.14;
            const base = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.85, 0.55, 28), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65, envMapIntensity: 0.25 }));
            base.position.y = 0.45; base.receiveShadow = true;
            g.add(darkEdge, base);

            const mtnMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, flatShading: true, envMapIntensity: 0.25 });
            const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, flatShading: true, envMapIntensity: 0.35 });
            const m1 = new THREE.Mesh(new THREE.ConeGeometry(2.7, 5.4, 7), mtnMat);
            m1.position.set(-1.3, 3.3, -1.0); m1.castShadow = true;
            const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.15, 7), snowMat);
            c1.position.set(-1.3, 4.95, -1.0);
            const m2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.6, 6), mtnMat);
            m2.position.set(1.2, 2.4, -2.0); m2.castShadow = true;
            const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 6), snowMat);
            c2.position.set(1.2, 3.52, -2.0);
            g.add(m1, c1, m2, c2);

            const desk = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 1.4), new THREE.MeshStandardMaterial({ color: 0x7c4722, roughness: 0.65 }));
            desk.position.set(1.8, 1.9, 1.25); desk.rotation.y = Math.PI / 3;
            g.add(desk);

            const monTex = this.makeCanvasTexture(256, 150, (ctx, w, h) => {
                ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#8b5cf6"; ctx.fillRect(0, 0, w, 24);
                ctx.fillStyle = "#38bdf8"; ctx.font = "700 22px monospace"; ctx.fillText("train(neuralNet);", 14, 66);
                ctx.fillStyle = "#34d399"; ctx.fillText("accuracy: 99.5%", 14, 104);
                ctx.fillStyle = "#fbbf24"; ctx.fillText("// AI & Dev", 14, 136);
            }, true);
            const mon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.32, 0.14), new THREE.MeshStandardMaterial({ map: monTex, emissiveMap: monTex, emissive: 0x4466aa, emissiveIntensity: 0.5 }));
            mon.position.set(1.8, 3.05, 1.25); mon.rotation.y = Math.PI / 2 - 0.35; mon.castShadow = true;
            g.add(mon);

            this.scene.add(g);
            this.addStaticCircle(-39, -10, 5.6);

            this.addTriggerPad("about", -29, -8, 3.2, 0xa78bfa, "About Me", "section", "about");
            this.addLabel("about", "About Me", "Intro · AI & Hiking · VS Meme", -39, 7.4, -10, "#a78bfa", "section", "about");
        }

        // Education Campus (-39, +12): Classical Travertine University Facade + Graduation Cap
        {
            const g = new THREE.Group();
            g.position.set(-39, 0, 12);

            const stone = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.58, envMapIntensity: 0.3 });
            const navy = new THREE.MeshStandardMaterial({ color: 0x152850, roughness: 0.4, metalness: 0.25 });
            const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.2 });

            const darkPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.28, 6.75), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
            darkPlinth.position.y = 0.14;
            const steps = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.58, 6.4), stone);
            steps.position.y = 0.46; steps.receiveShadow = true;
            g.add(darkPlinth, steps);

            [[-2.3, -2.1], [2.3, -2.1], [-2.3, 2.1], [2.3, 2.1]].forEach(([cx, cz]) => {
                const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.9, 14), stone);
                col.position.set(cx, 2.65, cz); col.castShadow = true;
                g.add(col);
            });

            const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.6, 5.8), navy);
            roofSlab.position.y = 4.85; roofSlab.castShadow = true;
            g.add(roofSlab);

            const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 5.9), gold);
            goldTrim.position.y = 5.18;
            g.add(goldTrim);

            const cap = new THREE.Group();
            cap.position.y = 6.55;
            const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38 });
            const skull = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.28, 0.88, 18), capMat);
            const board = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 3.5), capMat);
            board.position.y = 0.5; board.rotation.y = Math.PI / 4; board.castShadow = true;
            const button = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), gold);
            button.position.y = 0.62;
            const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 1.4, 8), gold);
            tassel.position.set(1.35, -0.1, 0); tassel.rotation.z = -0.25;
            cap.add(skull, board, button, tassel);
            g.add(cap);

            this.animatedObjects.push(t => {
                cap.rotation.y = t * 0.65;
                cap.position.y = 6.55 + Math.sin(t * 2) * 0.2;
            });

            this.scene.add(g);
            this.addStaticBox(-39, 12, 3.9, 3.6);

            this.addTriggerPad("education", -29, 12, 3.2, 0xfbbf24, "Education", "section", "education");
            this.addLabel("education", "Education", "Óbuda University · Premontrei", -39, 8.8, 12, "#fbbf24", "section", "education");
        }
    }

    /* ---------- 8. SOUTHEAST ZONE — SKILLS ARENA ---------- */
    buildSkillsArena() {
        const center = { x: 29, z: 31 };
        const offsets = [
            { x: -4.5, z: -2.2, col: 0x38bdf8 },
            { x: 0.2,  z: -4.2, col: 0x34d399 },
            { x: 4.2,  z: -1.2, col: 0xfbbf24 },
            { x: 3.2,  z: 3.6,  col: 0xc084fc }
        ];
        const pedMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.4, metalness: 0.15, envMapIntensity: 0.35 });
        const pedRimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });

        offsets.forEach((o, idx) => {
            const px = center.x + o.x, pz = center.z + o.z;
            const g = new THREE.Group();
            g.position.set(px, 0, pz);

            const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.88, 0.24, 20), pedRimMat);
            rim.position.y = 0.12;
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.72, 0.86, 20), pedMat);
            ped.position.y = 0.56; ped.castShadow = true;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.08, 8, 28), new THREE.MeshBasicMaterial({ color: o.col }));
            ring.rotation.x = Math.PI / 2; ring.position.y = 1.02;
            g.add(rim, ped, ring);

            const sculpture = new THREE.Group();
            sculpture.position.y = 2.7;

            if (idx === 0) {
                const csTex = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                    const gr = ctx.createLinearGradient(0, 0, w, h);
                    gr.addColorStop(0, "#0f1e3a"); gr.addColorStop(1, "#1e3a8a");
                    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
                    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 16; ctx.strokeRect(10, 10, w - 20, h - 20);
                    ctx.fillStyle = "#ffffff"; ctx.font = "800 124px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.fillText("C#", w / 2, h / 2 + 6);
                }, true);
                const badge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 0.42), new THREE.MeshStandardMaterial({ map: csTex, roughness: 0.25, metalness: 0.3 }));
                badge.castShadow = true;
                sculpture.add(badge);
            } else if (idx === 1) {
                const gearMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.72, roughness: 0.22 });
                sculpture.add(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.24, 12, 24), gearMat));
                for (let k = 0; k < 8; k++) {
                    const a = (k / 8) * Math.PI * 2;
                    const t = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.36), gearMat);
                    t.position.set(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0); t.rotation.z = a;
                    sculpture.add(t);
                }
            } else if (idx === 2) {
                const srvMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 });
                for (let k = 0; k < 3; k++) {
                    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 1.3), srvMat);
                    blade.position.y = -0.6 + k * 0.6; blade.castShadow = true;
                    sculpture.add(blade);
                    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
                    dot.position.set(-0.65, -0.6 + k * 0.6, 0.68);
                    sculpture.add(dot);
                }
            } else {
                const nodeMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x581c87, roughness: 0.2, metalness: 0.3 });
                [[0, 0.85, 0], [-0.85, -0.1, 0.45], [0.85, -0.1, 0.45], [0, -0.1, -0.85], [0, -0.85, 0]].forEach(pt => {
                    const n = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), nodeMat);
                    n.position.set(pt[0], pt[1], pt[2]);
                    sculpture.add(n);
                });
                sculpture.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.96, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })));
            }

            g.add(sculpture);
            this.animatedObjects.push(t => {
                sculpture.rotation.y = t * (0.8 + idx * 0.12);
                sculpture.position.y = 2.7 + Math.sin(t * 2.1 + idx) * 0.2;
            });

            this.scene.add(g);
            this.addStaticCircle(px, pz, 1.85);
        });

        this.addTriggerPad("skills", 24, 25, 3.2, 0x60a5fa, "Skills Arena", "section", "skills");
        this.addLabel("skills", "Skills Arena", "C# · Automation · Ops · AI", 29, 6.4, 31, "#c084fc", "section", "skills");
    }

    /* ---------- 9. SOUTH ZONE — CONTACT LOUNGE ---------- */
    buildContactLounge() {
        const g = new THREE.Group();
        g.position.set(0, 0, 38);

        const darkFoot = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.4, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }));
        darkFoot.position.y = 0.15;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.15, 1.05, 24), new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.4, envMapIntensity: 0.35 }));
        base.position.y = 0.72; base.castShadow = true;
        g.add(darkFoot, base);

        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 6.0, 14), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8, roughness: 0.2 }));
        mast.position.y = 3.8; mast.castShadow = true;
        g.add(mast);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
        beacon.position.y = 7.0;
        g.add(beacon);

        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.07, 10, 32), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
        ring1.position.y = 7.0;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.06, 10, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ring2.position.y = 7.0;
        g.add(ring1, ring2);

        this.animatedObjects.push(t => {
            ring1.rotation.x = t * 1.1; ring1.rotation.y = t * 0.7;
            ring2.rotation.x = -t * 0.8; ring2.rotation.z = t * 0.9;
        });

        this.scene.add(g);
        this.addStaticCircle(0, 38, 3.3);

        this.addTriggerPad("contact", 0, 28, 3.3, 0xf472b6, "Contact Me", "section", "contact");
        this.addLabel("contact", "Contact Me", "Email · LinkedIn · GitHub", 0, 9.2, 38, "#f472b6", "section", "contact");
    }

    /* ---------- 10. FUN ZONE — BOWLING, SOCCER, STUNT RAMP & PROPS ---------- */
    buildFunZone() {
        const pinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 });

        [[0], [-0.65, 0.65], [-1.3, 0, 1.3], [-1.95, -0.65, 0.65, 1.95]].forEach((row, rIdx) => {
            row.forEach(dx => {
                const pin = new THREE.Group();
                const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.05, 14), pinMat);
                body.position.y = 0.52; body.castShadow = true;
                const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.35, 14), stripeMat);
                neck.position.y = 1.18;
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), pinMat);
                head.position.y = 1.48; head.castShadow = true;
                pin.add(body, neck, head);
                pin.position.set(-25 + dx, 0, 32.5 + rIdx * 1.15);
                this.scene.add(pin);
                this.bowlingPins.push(this.addDynamicProp(pin, { radius: 0.38, halfHeight: 0, mass: 0.35, bounciness: 0.55, kind: "pin" }));
            });
        });

        const bBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.82, 22, 22),
            new THREE.MeshStandardMaterial({ color: 0x6d28d9, metalness: 0.72, roughness: 0.14 })
        );
        bBall.position.set(-25, 0.82, 24.5); bBall.castShadow = true;
        this.scene.add(bBall);
        this.addDynamicProp(bBall, { radius: 0.82, halfHeight: 0.82, mass: 1.6, bounciness: 0.55, friction: 0.975, kind: "ball" });

        this.addLabel("bowling", "Bowling Alley", "Smash all 10 pins!", -25, 3.6, 34.5, "#fbbf24", "teleport", { x: -25, z: 18, heading: Math.PI });

        // Soccer Goal + Corner Flags + Ball
        const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.3, roughness: 0.25 });
        const goal = new THREE.Group();
        goal.position.set(-12.75, 0, 26.2);
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 12), postMat);
        lp.position.set(-2.6, 1.4, 0); lp.castShadow = true;
        const rp = lp.clone(); rp.position.x = 2.6;
        const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.4, 12), postMat);
        cb.rotation.z = Math.PI / 2; cb.position.set(0, 2.8, 0); cb.castShadow = true;
        const net = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.75, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45 }));
        net.position.set(0, 1.38, 0.85);
        goal.add(lp, rp, cb, net);
        this.scene.add(goal);
        this.addStaticCircle(-15.35, 26.2, 0.45);
        this.addStaticCircle(-10.15, 26.2, 0.45);
        this.goalBounds = { minX: -15.1, maxX: -10.4, minZ: 25.8, maxZ: 28.0 };

        [[-17.9, 13.6], [-7.6, 13.6], [-17.9, 26.4], [-7.6, 26.4]].forEach(([fx, fz]) => {
            const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), postMat);
            flagPole.position.set(fx, 0.7, fz);
            const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.04), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
            flag.position.set(fx + 0.22, 1.25, fz);
            this.scene.add(flagPole, flag);
        });

        const ballTex = this.makeCanvasTexture(256, 128, (ctx, w, h) => {
            ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#111827";
            for (let y = 0; y < 4; y++) {
                for (let x = 0; x < 8; x++) {
                    if ((x + y) % 2 === 0) {
                        ctx.beginPath(); ctx.arc(x * 32 + 16, y * 32 + 16, 11, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }
        }, true);
        const sBall = new THREE.Mesh(new THREE.SphereGeometry(0.88, 22, 22), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.4 }));
        sBall.position.set(-12.75, 0.88, 19.8); sBall.castShadow = true;
        this.scene.add(sBall);
        this.soccerBall = this.addDynamicProp(sBall, { radius: 0.88, halfHeight: 0.88, mass: 0.65, bounciness: 0.72, friction: 0.975, kind: "soccer" });

        // Stunt Jump Ramp + Golden Boost Hoop
        const rampTex = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
            ctx.fillStyle = "#141c2c"; ctx.fillRect(0, 0, w, h);
            const cols = ["#38bdf8", "#34d399", "#fbbf24", "#f43f5e"];
            for (let i = 0; i < 4; i++) {
                const y = 28 + i * 56;
                ctx.fillStyle = cols[i];
                ctx.beginPath();
                ctx.moveTo(w / 2, y); ctx.lineTo(w - 28, y + 36); ctx.lineTo(w - 28, y + 52);
                ctx.lineTo(w / 2, y + 18); ctx.lineTo(28, y + 52); ctx.lineTo(28, y + 36);
                ctx.closePath(); ctx.fill();
            }
        }, true);
        const rampSlope = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.35, 6.2), new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.42, envMapIntensity: 0.3 }));
        rampSlope.position.set(17, 0.85, -15); rampSlope.rotation.x = 0.29;
        rampSlope.castShadow = true; rampSlope.receiveShadow = true;
        this.scene.add(rampSlope);

        const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 12, 36), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
        hoop.position.set(17, 4.1, -20.5);
        this.scene.add(hoop);
        this.animatedObjects.push(t => { hoop.scale.setScalar(1 + Math.sin(t * 3) * 0.045); });
        this.ramps.push({ x: 17, z: -15, hw: 2.7, hd: 3.1, height: 1.9, dirZ: -1 });

        // Traffic Cones & Tech Crates
        const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
        const coneBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
        [[7.5, -10], [9.5, -10], [10.5, 7.5], [-10.5, 9.5], [14, -12], [20, -12], [10, 23], [-8, 22]].forEach(([cx, cz]) => {
            const cone = new THREE.Group();
            const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.85), coneBaseMat); b.position.y = 0.06;
            const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 12), coneMat); c.position.y = 0.58; c.castShadow = true;
            const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); s.position.y = 0.62;
            cone.add(b, c, s); cone.position.set(cx, 0, cz);
            this.scene.add(cone);
            this.addDynamicProp(cone, { radius: 0.45, halfHeight: 0, mass: 0.28, bounciness: 0.5, kind: "cone" });
        });

        ["C#", "AI", "ML", ".NET"].forEach((tag, i) => {
            const cols = ["#38bdf8", "#c084fc", "#34d399", "#fbbf24"];
            const tex = this.makeCanvasTexture(128, 128, (ctx, w, h) => {
                ctx.fillStyle = "#162032"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = cols[i]; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 42px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(tag, w / 2, h / 2 + 2);
            }, true);
            const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
            box.position.set(17.5 + (i % 2) * 1.25, 0.575 + Math.floor(i / 2) * 1.16, 13.5);
            box.castShadow = true;
            this.scene.add(box);
            this.addDynamicProp(box, { radius: 0.65, halfHeight: 0.575, mass: 0.55, bounciness: 0.45, kind: "crate" });
        });
    }

    /* ---------- 11. SEASONAL NATURE — PINES, SAKURA, OAKS, HIGH-CONTRAST FLOWERBEDS & STREETLAMPS ---------- */
    buildEnvironment() {
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a2912, roughness: 0.9, envMapIntensity: 0.18 });
        const mulchMat = new THREE.MeshStandardMaterial({ color: 0x332216, roughness: 0.95, envMapIntensity: 0.1 });
        const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.68, flatShading: true, envMapIntensity: 0.28 });

        // Shared seasonal foliage materials (deep lush forest contrast, never blends into winter snow!)
        this.pineMat1   = new THREE.MeshStandardMaterial({ color: 0x0b4a22, roughness: 0.88, flatShading: true, envMapIntensity: 0.12 });
        this.pineMat2   = new THREE.MeshStandardMaterial({ color: 0x156e31, roughness: 0.88, flatShading: true, envMapIntensity: 0.12 });
        this.sakuraMat1 = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.84, flatShading: true, envMapIntensity: 0.14 });
        this.sakuraMat2 = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.84, flatShading: true, envMapIntensity: 0.14 });
        this.oakMat1    = new THREE.MeshStandardMaterial({ color: 0x146628, roughness: 0.86, flatShading: true, envMapIntensity: 0.12 });
        this.oakMat2    = new THREE.MeshStandardMaterial({ color: 0x228b34, roughness: 0.86, flatShading: true, envMapIntensity: 0.12 });

        const spawnTree = (tx, tz, type, scale) => {
            const tree = new THREE.Group();
            // Dark soil/mulch base ring so every tree footprint stands out clearly against white winter snow!
            const soilRing = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.1, 12), mulchMat);
            soilRing.position.y = 0.05;
            tree.add(soilRing);

            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 1.85, 8), trunkMat);
            trunk.position.y = 0.92; trunk.castShadow = true;
            tree.add(trunk);

            if (type === "pine") {
                const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.7, 7), this.pineMat1); c1.position.y = 2.55; c1.castShadow = true;
                const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.2, 7), this.pineMat2); c2.position.y = 4.05; c2.castShadow = true;
                const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.5, 7), this.pineMat1);  c3.position.y = 5.2;  c3.castShadow = true;
                tree.add(c1, c2, c3);

                // Partial winter snow cap ONLY on upper tips (keeps rich dark evergreen body visible!)
                const sc1 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.85, 7), snowCapMat); sc1.position.y = 5.62;
                tree.add(sc1);
                this.seasonalSnowMeshes.push(sc1);
            } else if (type === "sakura") {
                [[0, 3.2, 0, 1.5], [-0.9, 2.7, 0.5, 1.05], [0.95, 2.8, -0.4, 1.1], [0.2, 2.6, 0.85, 0.95]].forEach(([x, y, z, r], i) => {
                    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 === 0 ? this.sakuraMat1 : this.sakuraMat2);
                    puff.position.set(x, y, z); puff.castShadow = true;
                    tree.add(puff);
                });
                // Partial snow dusting on top crown only
                const crownSnow = new THREE.Mesh(new THREE.SphereGeometry(1.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), snowCapMat);
                crownSnow.position.set(0, 3.68, 0);
                tree.add(crownSnow);
                this.seasonalSnowMeshes.push(crownSnow);
            } else {
                [[0, 3.3, 0, 1.55], [-0.95, 2.8, -0.4, 1.1], [0.9, 2.75, 0.55, 1.15], [0.1, 4.1, 0.1, 0.95]].forEach(([x, y, z, r], i) => {
                    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 === 0 ? this.oakMat1 : this.oakMat2);
                    puff.position.set(x, y, z); puff.castShadow = true;
                    tree.add(puff);
                });
                const crownSnow = new THREE.Mesh(new THREE.SphereGeometry(0.88, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.44), snowCapMat);
                crownSnow.position.set(0.1, 4.25, 0.1);
                tree.add(crownSnow);
                this.seasonalSnowMeshes.push(crownSnow);
            }

            tree.scale.setScalar(scale);
            tree.position.set(tx, 0, tz);
            this.scene.add(tree);
            // Tight trunk-matched collider so car never snags on empty air around foliage!
            this.addStaticCircle(tx, tz, 0.65 * scale);
            this.seasonalTrees.push({ group: tree, type });
        };

        const trees = [
            [-45, -26, "pine", 1.15], [-42, -32, "sakura", 1.05], [-34, -36, "pine", 1.0],
            [-32, -21, "sakura", 0.95], [-46, 0, "oak", 1.1], [-45, 24, "pine", 1.15],
            [-40, 32, "sakura", 1.05], [-35, 38, "oak", 1.0], [34, -34, "sakura", 1.1],
            [42, -28, "pine", 1.15], [47, -20, "oak", 1.05], [48, 8, "pine", 1.0],
            [46, 22, "sakura", 1.1], [42, 34, "oak", 1.05], [36, 42, "pine", 1.1],
            [14, 39, "sakura", 1.0], [-13, 41, "oak", 1.05], [28, -22, "pine", 0.95],
            [-27, -21, "sakura", 0.95], [27, -43, "oak", 1.1], [14.2, 13.0, "oak", 0.96],
            [-10.2, -18.5, "pine", 0.95], [10.6, -15.5, "sakura", 0.9]
        ];
        trees.forEach(([x, z, kind, sc]) => spawnTree(x, z, kind, sc));

        // High-Contrast Dark-Timber & Slate Flowerbeds (NEVER camouflaged in winter snow!)
        const planterWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.78, envMapIntensity: 0.22 });
        const planterCurbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, envMapIntensity: 0.2 });
        const soilMat = new THREE.MeshStandardMaterial({ color: 0x331f10, roughness: 0.95 });
        const hollyLeafMat = new THREE.MeshStandardMaterial({ color: 0x0f5c2a, roughness: 0.72, flatShading: true });
        const hollyBerryMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
        const flowerCols = [0xf43f5e, 0xfbbf24, 0xc084fc, 0xf472b6, 0x38bdf8];
        // Cleanly spaced slightly away from tight intersection turn corners!
        [[11.0, -7.2], [-11.0, -7.2], [11.0, 7.2], [-32.5, -1.5], [32.5, -18.5]].forEach(([fx, fz]) => {
            const fb = new THREE.Group();
            fb.position.set(fx, 0, fz);

            const darkBase = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.16, 1.3), planterCurbMat);
            darkBase.position.y = 0.08;
            const box = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.42, 1.14), planterWoodMat);
            box.position.y = 0.34; box.castShadow = true; box.receiveShadow = true;
            const soil = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.1, 0.88), soilMat);
            soil.position.y = 0.54;
            fb.add(darkBase, box, soil);

            // Warm-season colorful blooms (Spring / Summer / Autumn)
            for (let k = 0; k < 7; k++) {
                const fl = new THREE.Mesh(
                    new THREE.SphereGeometry(0.19, 8, 8),
                    new THREE.MeshStandardMaterial({ color: flowerCols[k % flowerCols.length], roughness: 0.38 })
                );
                fl.position.set(-0.9 + k * 0.3, 0.72 + (k % 2) * 0.08, (k % 2 === 0 ? -0.18 : 0.18));
                fb.add(fl);
                this.seasonalFlowerMeshes.push(fl);
            }

            // Winter evergreen holly shrubs + bright red berries + tiny snow dusting (100% visible in snow!)
            for (let k = 0; k < 3; k++) {
                const bx = -0.75 + k * 0.75;
                const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), hollyLeafMat);
                bush.position.set(bx, 0.74, 0);
                bush.castShadow = true;
                const berry = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), hollyBerryMat);
                berry.position.set(bx + 0.12, 0.94, 0.14);
                const frostDot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), snowCapMat);
                frostDot.scale.set(1.2, 0.45, 1.1);
                frostDot.position.set(bx - 0.06, 0.98, -0.05);
                fb.add(bush, berry, frostDot);
                this.seasonalWinterShrubMeshes.push(bush, berry, frostDot);
            }

            this.scene.add(fb);
            this.addStaticBox(fx, fz, 1.32, 0.62);
        });

        // Glowing Streetlamps (clear of all roads AND clear of the Stunt Ramp runway!)
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 });
        [[-5.5, -14], [5.5, -14], [-5.5, 16], [10.8, 10.6], [23.5, -5.2], [18, 5.2], [-27.5, -5.2], [-27.5, 5.2]].forEach(([lx, lz]) => {
            const lamp = new THREE.Group();
            lamp.position.set(lx, 0, lz);
            const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 10), poleMat);
            lampBase.position.y = 0.16;
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.8, 10), poleMat);
            pole.position.y = 2.4; pole.castShadow = true;
            const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffb74d, emissiveIntensity: 0.2, roughness: 0.2 });
            const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), bulbMat);
            bulb.position.y = 4.95;
            const glowMesh = new THREE.Mesh(
                new THREE.CircleGeometry(3.2, 24),
                new THREE.MeshBasicMaterial({ color: 0xffb74d, transparent: true, opacity: 0.12, depthWrite: false })
            );
            glowMesh.rotation.x = -Math.PI / 2; glowMesh.position.y = 0.03;
            lamp.add(lampBase, pole, bulb, glowMesh);
            this.scene.add(lamp);
            this.addStaticCircle(lx, lz, 0.32);
            this.lampLights.push({ bulbMat, glowMesh });
        });
    }

    /* ---------- 11B. MOTORSPORT RED-AND-WHITE PERIMETER SAFETY BARRIER (KORDON) ---------- */
    buildPerimeterBarrier() {
        const half = 56.0; // Playable map boundary wall (inner face ~55.5)
        const span = half * 2; // 112 units per side

        // Crisp alternating Red & White Racing Barrier Canvas Texture
        const barrierTex = this.makeCanvasTexture(512, 128, (ctx, w, h) => {
            const stripes = 8;
            const sw = w / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? "#dc2626" : "#f8fafc";
                ctx.fillRect(i * sw, 0, sw, h);
                // Bold interlocking Jersey barrier seam line
                ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
                ctx.fillRect(i * sw, 0, 3, h);
            }
            // Top & bottom motorsport warning trim line
            ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
            ctx.fillRect(0, 0, w, 10);
            ctx.fillRect(0, h - 16, w, 16);
        }, true);
        barrierTex.wrapS = THREE.RepeatWrapping;
        barrierTex.wrapT = THREE.ClampToEdgeWrapping;
        barrierTex.repeat.set(5, 1); // 40 crisp alternating red/white blocks per 112-unit wall!

        const barrierMat = new THREE.MeshStandardMaterial({
            map: barrierTex,
            roughness: 0.42,
            metalness: 0.12,
            envMapIntensity: 0.35
        });
        const rubberBaseMat = new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.85, envMapIntensity: 0.2 });
        const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.4, metalness: 0.7 });
        const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xdc2626, emissiveIntensity: 0.65, roughness: 0.2 });

        const sides = [
            { x: 0,     z: -half, rotY: 0 },            // North edge
            { x: 0,     z: half,  rotY: 0 },            // South edge
            { x: -half, z: 0,     rotY: Math.PI / 2 },  // West edge
            { x: half,  z: 0,     rotY: Math.PI / 2 }   // East edge
        ];

        const group = new THREE.Group();
        sides.forEach(s => {
            const sideG = new THREE.Group();
            sideG.position.set(s.x, 0, s.z);
            sideG.rotation.y = s.rotY;

            // Wide dark rubber foundation foot (stands out sharply in winter snow!)
            const foot = new THREE.Mesh(new THREE.BoxGeometry(span, 0.24, 1.08), rubberBaseMat);
            foot.position.y = 0.12;
            foot.receiveShadow = true;
            sideG.add(foot);

            // Main Red-and-White Racing Barrier Wall
            const wall = new THREE.Mesh(new THREE.BoxGeometry(span, 1.02, 0.68), barrierMat);
            wall.position.y = 0.74;
            wall.castShadow = true;
            wall.receiveShadow = true;
            sideG.add(wall);

            // Top sleek dark steel safety rail bar
            const topRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.14, 0.34), railSteelMat);
            topRail.position.y = 1.32;
            sideG.add(topRail);

            // Periodic vertical fence posts + glowing red track reflectors every 14 units
            for (let p = -half + 7; p <= half - 7; p += 14) {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.55, 0.24), railSteelMat);
                post.position.set(p, 0.78, 0);
                const ref = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.28), reflectorMat);
                ref.position.set(p, 1.56, 0);
                sideG.add(post, ref);
            }

            group.add(sideG);
        });

        // 4 Motorsport Corner Tire-Stack Bollards (Red & White) at (±56, ±56)
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.88 });
        const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
        const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
        [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(([cx, cz]) => {
            const corner = new THREE.Group();
            corner.position.set(cx, 0, cz);
            for (let t = 0; t < 3; t++) {
                const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.44, 16), t === 1 ? redStripeMat : tireMat);
                tire.position.y = 0.22 + t * 0.45;
                tire.castShadow = true;
                corner.add(tire);
            }
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.65, 12), whiteStripeMat);
            cap.position.y = 1.65;
            const topDot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), reflectorMat);
            topDot.position.y = 2.08;
            corner.add(cap, topDot);
            group.add(corner);
        });

        this.scene.add(group);
    }

    /* ---------- 12. FLUFFY CLOUDS & SINGLE-DRAW-CALL SEASONAL WEATHER (THREE.Points) ---------- */
    buildCloudsAndWeather() {
        const cloudCoords = [
            [-32, 22, -30, 1.2], [28, 24, -22, 1.0], [-18, 26, 26, 1.15],
            [35, 23, 28, 1.25], [0, 25, -44, 1.0]
        ];
        const sharedCloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.9, flatShading: true, envMapIntensity: 0.3 });
        this.sharedCloudMat = sharedCloudMat;
        cloudCoords.forEach(([x, y, z, s], idx) => {
            const c = new THREE.Group();
            [[0, 0, 0, 2.4], [-2.1, -0.3, 0.3, 1.7], [2.2, -0.2, -0.2, 1.85], [0.5, 0.6, 0.4, 1.5]].forEach(([px, py, pz, r]) => {
                const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), sharedCloudMat);
                p.position.set(px, py, pz);
                c.add(p);
            });
            c.scale.setScalar(s);
            c.position.set(x, y, z);
            this.scene.add(c);
            this.clouds.push({ group: c, speed: 0.45 + idx * 0.12 });
        });

        // Single GPU Draw Call for ALL 180 Weather Particles (replaces 165 individual meshes!)
        const count = 180;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        this.weatherData = [];
        for (let i = 0; i < count; i++) {
            positions[i * 3]     = (Math.random() - 0.5) * 98;
            positions[i * 3 + 1] = 1.2 + Math.random() * 19;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 98;
            colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = 1;
            this.weatherData.push({
                baseSpeed: 1.0 + Math.random() * 1.4,
                phase: Math.random() * Math.PI * 2
            });
        }

        const flakeTex = this.makeCanvasTexture(32, 32, (ctx, w, h) => {
            const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
            g.addColorStop(0, "rgba(255,255,255,1)");
            g.addColorStop(0.55, "rgba(255,255,255,0.9)");
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        }, true);

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        this.weatherGeo = geo;
        this.weatherPosArr = positions;
        this.weatherColArr = colors;
        this.weatherActiveCount = count;

        this.weatherMat = new THREE.PointsMaterial({
            size: 0.68,
            map: flakeTex,
            vertexColors: true,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
            sizeAttenuation: true
        });

        this.weatherPoints = new THREE.Points(geo, this.weatherMat);
        this.weatherPoints.frustumCulled = false;
        this.scene.add(this.weatherPoints);
    }

    /* ---------- 12B. ZERO-ALLOCATION OBJECT POOLS (EXHAUST, SKID MARKS, CONFETTI) ---------- */
    initParticlePools() {
        // Exhaust Pool (28 meshes, 1 shared geometry — ZERO allocations while driving!)
        const exhaustGeo = new THREE.SphereGeometry(0.2, 6, 6);
        for (let i = 0; i < 28; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.6, depthWrite: false });
            const m = new THREE.Mesh(exhaustGeo, mat);
            m.visible = false;
            this.scene.add(m);
            this.exhaustPool.push({ mesh: m, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.3 });
        }

        // Skid Mark Ring-Buffer Pool (72 meshes, 1 shared geometry)
        const skidGeo = new THREE.PlaneGeometry(0.36, 0.78);
        for (let i = 0; i < 72; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: 0x090b10, transparent: true, opacity: 0.42, depthWrite: false });
            const m = new THREE.Mesh(skidGeo, mat);
            m.rotation.x = -Math.PI / 2;
            m.visible = false;
            this.scene.add(m);
            this.skidPool.push({ mesh: m, mat, life: 0 });
        }

        // Confetti Pool (48 meshes, 1 shared geometry + 6 shared materials)
        const confettiGeo = new THREE.BoxGeometry(0.22, 0.22, 0.08);
        const confettiColors = [0x1e90ff, 0x38bdf8, 0x34d399, 0xfbbf24, 0xf43f5e, 0xffffff];
        const confettiMats = confettiColors.map(c => new THREE.MeshBasicMaterial({ color: c }));
        for (let i = 0; i < 48; i++) {
            const m = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
            m.visible = false;
            this.scene.add(m);
            this.confettiPool.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
        }
    }

    /* ---------- 13. UNIFIED SEASON + LIGHTING STATE ---------- */
    applyVisualState(theme, season) {
        this.theme = theme;
        this.season = season;
        const isDay = theme === "day";
        const isSunset = theme === "sunset";
        const isNight = theme === "night";
        const isWinter = season === "winter";
        const isSpring = season === "spring";
        const isSummer = season === "summer";
        const isAutumn = season === "autumn";

        this.buildEnvMap(theme, season);

        // Sky & Far Linear Fog (starts far at 74 so foreground has ZERO hazy washout!)
        let bgHex;
        if (isNight) {
            bgHex = isWinter ? 0x0c162b : 0x080d1a;
        } else if (isSunset) {
            bgHex = isWinter ? 0xd0929a : 0xe0763f;
        } else {
            bgHex = isWinter ? 0x8cc8f8 : (isAutumn ? 0x6cb8f0 : 0x3b9ff2);
        }
        this.scene.background = new THREE.Color(bgHex);
        this.scene.fog = new THREE.Fog(bgHex, 74, 185);

        // High-Contrast Lighting Calibration (vivid punch baked natively into Three.js — zero CSS filter overhead!)
        if (isDay) {
            this.hemiLight.color.setHex(isWinter ? 0xdbeeff : 0x8fd0ff);
            this.hemiLight.groundColor.setHex(isWinter ? 0x526f8f : (isAutumn ? 0x3e2a0f : 0x0e3615));
            this.hemiLight.intensity = isWinter ? 0.5 : 0.38;
            this.dirLight.color.setHex(isWinter ? 0xf7fbff : (isSummer ? 0xfff5d4 : 0xfff6e5));
            this.dirLight.intensity = isWinter ? 1.62 : 1.88;
            this.sunOffset.set(34, isSummer ? 58 : 48, 26);
            this.rimLight.color.setHex(isWinter ? 0x93c5fd : 0x38bdf8);
            this.rimLight.intensity = 0.34;
            this.renderer.toneMappingExposure = isWinter ? 0.96 : 1.06;
        } else if (isSunset) {
            this.hemiLight.color.setHex(0xffc996);
            this.hemiLight.groundColor.setHex(isWinter ? 0x47415c : 0x5c2510);
            this.hemiLight.intensity = 0.42;
            this.dirLight.color.setHex(0xffb86c);
            this.dirLight.intensity = 1.72;
            this.sunOffset.set(46, 24, 20);
            this.rimLight.color.setHex(0x818cf8);
            this.rimLight.intensity = 0.4;
            this.renderer.toneMappingExposure = 1.06;
        } else {
            this.hemiLight.color.setHex(0x60a5fa);
            this.hemiLight.groundColor.setHex(0x0b1224);
            this.hemiLight.intensity = 0.48;
            this.dirLight.color.setHex(0xbfe0ff);
            this.dirLight.intensity = 0.96;
            this.sunOffset.set(28, 46, 26);
            this.rimLight.color.setHex(0x1e90ff);
            this.rimLight.intensity = 0.72;
            this.renderer.toneMappingExposure = 1.1;
        }
        this.dirLight.position.set(
            this.dirLightTarget.position.x + this.sunOffset.x,
            this.sunOffset.y,
            this.dirLightTarget.position.z + this.sunOffset.z
        );

        // Skirt & Water/Ice seasonal tones
        if (isNight) {
            this.skirtMat.color.setHex(isWinter ? 0x16243a : 0x0b1220);
            this.waterMat.color.setHex(isWinter ? 0x4c79a8 : 0x073b59);
        } else if (isWinter) {
            this.skirtMat.color.setHex(isSunset ? 0xbfaabf : 0xd0e2f4);
            this.waterMat.color.setHex(0x3898d8);
        } else if (isAutumn) {
            this.skirtMat.color.setHex(isSunset ? 0x825322 : 0x576e20);
            this.waterMat.color.setHex(isSunset ? 0x9c552e : 0x035b8a);
        } else if (isSpring) {
            this.skirtMat.color.setHex(isSunset ? 0x5b7a2c : 0x208435);
            this.waterMat.color.setHex(isSunset ? 0xb56438 : 0x026aa7);
        } else {
            // Vivid Deep Lush Summer!
            this.skirtMat.color.setHex(isSunset ? 0x4c7226 : 0x1a752f);
            this.waterMat.color.setHex(isSunset ? 0xb86636 : 0x026aa7);
        }

        // Ice sheen in Winter (dark slate riverbanks so pond/river edge NEVER disappears in snow!)
        this.waterMat.roughness = isWinter ? 0.08 : 0.14;
        this.waterMat.metalness = isWinter ? 0.32 : 0.22;
        this.waterMat.envMapIntensity = isWinter ? 0.82 : 0.65;
        this.waterMat.opacity = isWinter ? 0.96 : 0.92;
        this.pondShoreMat.color.setHex(isWinter ? 0x3b4859 : (isAutumn ? 0x9e7e56 : 0xc8a97e));
        if (this.pondLilyGroup) this.pondLilyGroup.visible = !isWinter;

        // Rich Deep Seasonal Tree Canopies (high contrast in Winter — NEVER white-on-white!)
        if (isWinter) {
            this.pineMat1.color.setHex(0x0b3b22);
            this.pineMat2.color.setHex(0x165e36);
            this.sakuraMat1.color.setHex(0x475e78);
            this.sakuraMat2.color.setHex(0x6c88a6);
            this.oakMat1.color.setHex(0x334d44);
            this.oakMat2.color.setHex(0x527366);
        } else if (isSpring) {
            this.pineMat1.color.setHex(0x0c4f24);
            this.pineMat2.color.setHex(0x167834);
            this.sakuraMat1.color.setHex(0xe84896);
            this.sakuraMat2.color.setHex(0xf9a8d4);
            this.oakMat1.color.setHex(0x18732a);
            this.oakMat2.color.setHex(0x2fa338);
        } else if (isSummer) {
            this.pineMat1.color.setHex(0x0a451f);
            this.pineMat2.color.setHex(0x14692e);
            this.sakuraMat1.color.setHex(0x156e2b);
            this.sakuraMat2.color.setHex(0x289438);
            this.oakMat1.color.setHex(0x115e24);
            this.oakMat2.color.setHex(0x228832);
        } else {
            // Blazing Crimson & Amber Autumn!
            this.pineMat1.color.setHex(0x0e4422);
            this.pineMat2.color.setHex(0x185c30);
            this.sakuraMat1.color.setHex(0xc81e1e);
            this.sakuraMat2.color.setHex(0xea580c);
            this.oakMat1.color.setHex(0xd9480f);
            this.oakMat2.color.setHex(0xeb9800);
        }

        // Toggle Partial Snow Caps, Warm-Season Flowers, and Winter Holly Shrubs
        this.seasonalSnowMeshes.forEach(m => { m.visible = isWinter; });
        this.seasonalFlowerMeshes.forEach(m => { m.visible = !isWinter; });
        this.seasonalWinterShrubMeshes.forEach(m => { m.visible = isWinter; });

        // Rebuild high-contrast seasonal ground texture
        if (this.groundMat.map) this.groundMat.map.dispose();
        this.groundMat.map = this.drawGroundCanvas(theme, season);
        this.groundMat.needsUpdate = true;

        // Car headlights & Streetlamps / Bridge lanterns
        if (this.headlightBeams) this.headlightBeams.visible = !isDay;
        if (this.headlightSpot) this.headlightSpot.intensity = isNight ? 2.4 : (isSunset ? 1.0 : 0);

        this.lampLights.forEach(item => {
            item.bulbMat.emissiveIntensity = isNight ? 2.0 : (isSunset ? 1.25 : (isWinter ? 0.65 : 0.15));
            if (item.glowMesh) item.glowMesh.visible = !isDay || isWinter;
        });

        if (this.sharedCloudMat) {
            this.sharedCloudMat.color.setHex(isDay ? 0xffffff : (isSunset ? 0xffcba8 : 0x263554));
            this.sharedCloudMat.opacity = isNight ? 0.35 : 0.9;
        }

        // Update Single-Draw-Call Weather Points Buffer
        if (this.weatherGeo && this.weatherMat) {
            const springCols = [0xfbcfe8, 0xf472b6, 0xfef08a, 0xffffff];
            const summerCols = [0xfef08a, 0xfffbeb, 0xfde047, 0x38bdf8];
            const autumnCols = [0xea580c, 0xf59e0b, 0xdc2626, 0xfacc15];
            const tmpC = new THREE.Color();
            const active = isWinter ? 180 : (isAutumn ? 85 : (isSpring ? 75 : 38));
            this.weatherActiveCount = active;
            this.weatherGeo.setDrawRange(0, active);

            this.weatherMat.size = isWinter ? 0.68 : (isAutumn ? 0.62 : (isSpring ? 0.56 : 0.46));
            this.weatherMat.opacity = isWinter ? (isNight ? 0.85 : 0.92) : (isSummer ? 0.72 : 0.86);

            for (let i = 0; i < active; i++) {
                const hex = isWinter
                    ? 0xffffff
                    : (isSpring ? springCols[i % 4] : (isAutumn ? autumnCols[i % 4] : summerCols[i % 4]));
                tmpC.setHex(hex);
                this.weatherColArr[i * 3]     = tmpC.r;
                this.weatherColArr[i * 3 + 1] = tmpC.g;
                this.weatherColArr[i * 3 + 2] = tmpC.b;
            }
            this.weatherGeo.attributes.color.needsUpdate = true;
        }
    }

    applyTheme(mode) {
        this.applyVisualState(mode, this.season);
    }

    applySeason(season) {
        this.applyVisualState(this.theme, season);
    }

    /* ---------- POOLED ZERO-ALLOCATION EFFECTS & ANIMATIONS ---------- */
    spawnConfetti(x, y, z, count = 36) {
        const n = Math.min(count, this.confettiPool.length);
        for (let i = 0; i < n; i++) {
            const c = this.confettiPool[i];
            c.mesh.position.set(x, y, z);
            c.mesh.visible = true;
            const ang = Math.random() * Math.PI * 2, spd = 4 + Math.random() * 9;
            c.vx = Math.cos(ang) * spd;
            c.vy = 6 + Math.random() * 8;
            c.vz = Math.sin(ang) * spd;
            c.life = 1.6 + Math.random() * 0.9;
        }
    }

    spawnExhaust(worldPos, backVec, isBoost) {
        const p = this.exhaustPool[this.exhaustCursor];
        this.exhaustCursor = (this.exhaustCursor + 1) % this.exhaustPool.length;
        const col = isBoost ? (Math.random() > 0.45 ? 0xf97316 : 0x38bdf8) : 0xe2e8f0;
        p.mat.color.setHex(col);
        p.mat.opacity = isBoost ? 0.88 : 0.34;
        p.mesh.position.copy(worldPos);
        p.mesh.scale.setScalar(isBoost ? 1.25 : 0.72);
        p.mesh.visible = true;
        p.vx = backVec.x * (isBoost ? 7.5 : 2.2) + (Math.random() - 0.5) * 1.1;
        p.vy = 0.45 + Math.random() * 0.6;
        p.vz = backVec.z * (isBoost ? 7.5 : 2.2) + (Math.random() - 0.5) * 1.1;
        p.life = isBoost ? 0.34 : 0.28;
        p.maxLife = p.life;
    }

    spawnSkidMark(x, z, heading, yPos = 0.03) {
        const s = this.skidPool[this.skidCursor];
        this.skidCursor = (this.skidCursor + 1) % this.skidPool.length;
        s.mesh.position.set(x, yPos, z);
        s.mesh.rotation.z = heading;
        s.mat.opacity = 0.42;
        s.mesh.visible = true;
        s.life = 4.5;
    }

    resetDynamicProps() {
        this.dynamicProps.forEach(p => {
            p.mesh.position.copy(p.homePos);
            p.mesh.rotation.copy(p.homeRot);
            p.vx = p.vy = p.vz = p.rx = p.ry = p.rz = 0;
            p.fallen = false;
        });
        this.bowlingStrikeDone = false;
    }

    updateAnimations(elapsed, dt) {
        for (let i = 0; i < this.animatedObjects.length; i++) {
            this.animatedObjects[i](elapsed, dt);
        }

        for (let i = 0; i < this.clouds.length; i++) {
            const c = this.clouds[i];
            c.group.position.x += c.speed * dt;
            if (c.group.position.x > 65) c.group.position.x = -65;
        }

        // Single-Buffer Weather Points Physics (1 draw call!)
        if (this.weatherGeo) {
            const isWinter = this.season === "winter";
            const isSummer = this.season === "summer";
            const arr = this.weatherPosArr;
            const n = this.weatherActiveCount;
            for (let i = 0; i < n; i++) {
                const d = this.weatherData[i];
                const ix = i * 3;
                if (isWinter) {
                    arr[ix + 1] -= d.baseSpeed * 1.65 * dt;
                    arr[ix]     += Math.sin(elapsed * 1.3 + d.phase) * 0.95 * dt;
                    arr[ix + 2] += Math.cos(elapsed * 0.9 + d.phase) * 0.45 * dt;
                } else if (isSummer) {
                    arr[ix + 1] += Math.sin(elapsed * 1.8 + d.phase) * 0.45 * dt;
                    arr[ix]     += Math.cos(elapsed * 0.9 + d.phase) * 0.9 * dt;
                } else {
                    arr[ix + 1] -= d.baseSpeed * 0.85 * dt;
                    arr[ix]     += Math.sin(elapsed + d.phase) * 0.85 * dt;
                }
                if (arr[ix + 1] < 0.25) {
                    arr[ix + 1] = 15 + Math.random() * 6;
                    arr[ix]     = (Math.random() - 0.5) * 98;
                    arr[ix + 2] = (Math.random() - 0.5) * 98;
                }
            }
            this.weatherGeo.attributes.position.needsUpdate = true;
        }

        for (let i = 0; i < this.triggerPads.length; i++) {
            const pad = this.triggerPads[i];
            const wave = (elapsed * 0.9 + i * 0.35) % 1;
            const s = 1 + wave * 0.22;
            pad.pulse.scale.set(s, s, 1);
            pad.pulse.material.opacity = (1 - wave) * (pad.active ? 0.88 : 0.48);
            pad.fill.material.opacity = pad.active ? 0.38 : 0.18;
        }

        if (this.hornRingState > 0) {
            this.hornRingState = Math.max(0, this.hornRingState - dt * 2.1);
            const prog = 1 - this.hornRingState;
            this.hornRing.scale.setScalar(1 + prog * 6.5);
            this.hornRing.material.opacity = this.hornRingState * 0.85;
        }

        for (let i = 0; i < this.confettiPool.length; i++) {
            const c = this.confettiPool[i];
            if (c.life <= 0) continue;
            c.life -= dt;
            if (c.life <= 0) { c.mesh.visible = false; continue; }
            c.vy -= 18 * dt;
            c.mesh.position.x += c.vx * dt;
            c.mesh.position.y = Math.max(0.12, c.mesh.position.y + c.vy * dt);
            c.mesh.position.z += c.vz * dt;
            c.mesh.rotation.x += 6 * dt; c.mesh.rotation.y += 5 * dt;
        }

        for (let i = 0; i < this.exhaustPool.length; i++) {
            const p = this.exhaustPool[i];
            if (p.life <= 0) continue;
            p.life -= dt;
            if (p.life <= 0) { p.mesh.visible = false; continue; }
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            const r = p.life / p.maxLife;
            p.mesh.scale.setScalar(0.85 + (1 - r) * 1.45);
            p.mat.opacity = r * 0.72;
        }

        for (let i = 0; i < this.skidPool.length; i++) {
            const s = this.skidPool[i];
            if (s.life <= 0) continue;
            s.life -= dt;
            if (s.life <= 0) { s.mesh.visible = false; continue; }
            if (s.life < 1.2) s.mat.opacity = (s.life / 1.2) * 0.42;
        }
    }
}

window.PortfolioWorld = PortfolioWorld;
