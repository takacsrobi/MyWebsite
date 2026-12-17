/* =========================================================
   LIFELIKE SEASONAL 3D PORTFOLIO WORLD ORCHESTRATOR
   Combines Procedural PBR Materials, Custom GLSL Shaders,
   Photorealistic Koenigsegg Agera RS, Sculpted Terrain,
   Architectural Zones & Zero-Allocation Particle Pools
   ========================================================= */
class PortfolioWorld {
    constructor(scene, renderer, data) {
        this.scene = scene;
        this.renderer = renderer;
        this.data = data;
        this.theme = "day"; // "day" | "sunset" | "night"
        this.autoSeason = PortfolioWorld.detectCurrentSeason();
        this.season = this.autoSeason;

        this.textures = new window.ProceduralTextures(renderer);
        this.pmremGenerator = new THREE.PMREMGenerator(renderer);
        this.pmremGenerator.compileEquirectangularShader();
        this.envRT = null;

        this.animatedObjects = [];
        this.staticColliders = [];
        this.dynamicProps = [];
        this.triggerPads = [];
        this.worldLabels = [];
        this.lampLights = [];
        this.buildingWindowMats = [];
        this.ramps = [];
        this.bridges = [];

        this.confettiPool = [];
        this.skidPool = [];
        this.skidCursor = 0;
        this.exhaustPool = [];
        this.exhaustCursor = 0;
        this.dustPool = [];
        this.dustCursor = 0;

        this.clouds = [];
        this.weatherPoints = null;
        this.weatherData = [];

        // Seasonal material / mesh registries
        this.seasonalTrees = [];
        this.seasonalSnowMeshes = [];
        this.seasonalFlowerMeshes = [];
        this.seasonalWinterShrubMeshes = [];
        this.pondLilyGroup = null;
        this.pondDuckGroup = null;
        this.winterPondGroup = null;

        this.bowlingPins = [];
        this.bowlingStrikeDone = false;
        this.lastKnockedPins = 0;
        this.soccerBall = null;
        this.goalBounds = null;
        this.goalScoredCooldown = 0;
        this.goalsScored = 0;
        this.speedTrap = null;

        this.sunOffset = new THREE.Vector3(36, 48, 28);

        this.buildLightsAndSky();
        window.WorldNature.buildTerrainAndHorizon(this);
        window.WorldNature.buildWaterWaterfallAndBridge(this);
        this.buildCar();
        window.WorldZones.buildStartPlaza(this);
        window.WorldZones.buildProjectsPark(this);
        window.WorldZones.buildWorkBoulevard(this);
        window.WorldZones.buildAboutAndEducation(this);
        window.WorldZones.buildSkillsArena(this);
        window.WorldZones.buildContactLounge(this);
        window.WorldZones.buildFunZone(this);
        window.WorldZones.buildStreetFurnitureAndBarrier(this);
        window.WorldNature.buildNatureAndWildlife(this);
        this.buildCloudsAndWeather();
        this.initParticlePools();
        this.normalizeSceneMaterialsForLinearHDR();
        this.applyVisualState(this.theme, this.season);
    }

    /**
     * Three.js r128 treats MeshStandardMaterial/MeshPhysicalMaterial hex colors as raw linear,
     * which causes untextured materials to appear washed-out/pastel under our Linear-HDR ACES+Gamma pipeline.
     * Converting untextured architectural/prop PBR materials via convertSRGBToLinear() unlocks true photorealistic depth!
     */
    normalizeSceneMaterialsForLinearHDR() {
        const skipMats = new Set([
            this.groundMat, this.skirtMat, this.waterMat, this.grassMat, this.reedMat,
            this.pineMat1, this.pineMat2, this.oakMat1, this.oakMat2, this.sakuraMat1, this.sakuraMat2,
            this.willowMat, this.willowCurtainMat, this.shrubMat, this.horizonForestMat,
            this.sharedCloudMat, this.roadStudMat
        ]);
        const carMats = new Set();
        if (this.carGroup) {
            this.carGroup.traverse(obj => {
                if (!obj.material) return;
                (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => carMats.add(m));
            });
        }
        this.scene.traverse(obj => {
            if (!obj.isMesh || !obj.material) return;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach(mat => {
                if (!mat || mat.userData.linearFixed || skipMats.has(mat) || carMats.has(mat)) return;
                if (!(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) return;
                mat.userData.linearFixed = true;
                if (!mat.map) {
                    mat.color.convertSRGBToLinear();
                    if (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.001)) {
                        mat.emissive.convertSRGBToLinear();
                    }
                    if (mat.roughness > 0.42 && mat.envMapIntensity >= 0.85) {
                        mat.envMapIntensity = 0.40;
                    }
                    mat.needsUpdate = true;
                }
            });
        });
    }

    static detectCurrentSeason() {
        const m = new Date().getMonth(); // 0=Jan .. 11=Dec
        if (m === 11 || m <= 1) return "winter";
        if (m >= 2 && m <= 4)   return "spring";
        if (m >= 5 && m <= 7)   return "summer";
        return "autumn";
    }

    getTerrainHeight(x, z) {
        return window.WorldNature.getTerrainHeight(x, z);
    }

    /* ---------- COLLIDER, LABEL & BRUNO-SIMON STYLE PARKING BAY HELPERS ---------- */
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
        group.position.set(x, 0.045, z);

        // Outer crisp architectural ring
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(radius - 0.22, radius, 48),
            new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.94 })
        );
        ring.rotation.x = -Math.PI / 2;
        group.add(ring);

        // Soft glowing translucent interior disk
        const fill = new THREE.Mesh(
            new THREE.CircleGeometry(radius - 0.24, 44),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.20, depthWrite: false })
        );
        fill.rotation.x = -Math.PI / 2;
        group.add(fill);

        // 4 Bruno-Simon style illuminated parking-bay corner L-brackets
        const brMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
        const bDist = radius * 0.72;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
            const leg1 = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.14), brMat);
            leg1.rotation.x = -Math.PI / 2;
            leg1.position.set(sx * bDist - sx * 0.26, 0.015, sz * bDist);
            const leg2 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.68), brMat);
            leg2.rotation.x = -Math.PI / 2;
            leg2.position.set(sx * bDist, 0.015, sz * bDist - sz * 0.26);
            group.add(leg1, leg2);
        });

        // Expanding animated sonar pulse ring
        const pulse = new THREE.Mesh(
            new THREE.RingGeometry(radius, radius + 0.24, 48),
            new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })
        );
        pulse.rotation.x = -Math.PI / 2;
        pulse.position.y = 0.012;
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
            fallen: false,
            awake: !(opts.kind === "brick" || opts.kind === "crate")
        };
        this.dynamicProps.push(prop);
        return prop;
    }

    /* ---------- 1. CINEMATIC 2048px SHADOW LIGHTING + PROCEDURAL ATMOSPHERIC SKY DOME ---------- */
    buildLightsAndSky() {
        this.hemiLight = new THREE.HemisphereLight(0x8fd0ff, 0x16421d, 0.48);
        this.scene.add(this.hemiLight);

        this.dirLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
        this.dirLight.position.copy(this.sunOffset);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = 2048;
        this.dirLight.shadow.mapSize.height = 2048;
        const d = 42;
        this.dirLight.shadow.camera.left = -d;
        this.dirLight.shadow.camera.right = d;
        this.dirLight.shadow.camera.top = d;
        this.dirLight.shadow.camera.bottom = -d;
        this.dirLight.shadow.camera.near = 6;
        this.dirLight.shadow.camera.far = 148;
        this.dirLight.shadow.bias = -0.00035;
        this.dirLight.shadow.normalBias = 0.032;

        this.dirLightTarget = new THREE.Object3D();
        this.scene.add(this.dirLightTarget);
        this.dirLight.target = this.dirLightTarget;
        this.scene.add(this.dirLight);

        // Cool atmospheric fill rim light from opposite azimuth for rich sculptural contrast
        this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.42);
        this.rimLight.position.set(-36, 24, -30);
        this.scene.add(this.rimLight);

        // Procedural Atmospheric Sky Dome (Rayleigh + Mie Sun + Stars + Winter Aurora)
        const sky = window.WorldShaders.createSkyDome();
        this.skyDome = sky.mesh;
        this.skyUniforms = sky.uniforms;
        this.scene.add(this.skyDome);
    }

    buildEnvMap(theme, season) {
        const isWinter = season === "winter";
        const isAutumn = season === "autumn";
        const tex = this.textures.makeCanvasTexture(512, 256, (ctx, W, H) => {
            const grad = ctx.createLinearGradient(0, 0, 0, H);
            if (theme === "day") {
                if (isWinter) {
                    grad.addColorStop(0.0, "#1746a8");
                    grad.addColorStop(0.38, "#6cb9f6");
                    grad.addColorStop(0.5, "#eef6ff");
                    grad.addColorStop(0.55, "#4c5c70");
                    grad.addColorStop(1.0, "#1c2432");
                } else if (isAutumn) {
                    grad.addColorStop(0.0, "#1c5bbf");
                    grad.addColorStop(0.38, "#7ab8e8");
                    grad.addColorStop(0.5, "#fde6c4");
                    grad.addColorStop(0.56, "#3a3532");
                    grad.addColorStop(1.0, "#18161a");
                } else {
                    // Realistic dark tarmac / neutral earth ground bounce (prevents green tint on chrome rims & bodywork!)
                    grad.addColorStop(0.0, "#0b50c7");
                    grad.addColorStop(0.38, "#3da3f5");
                    grad.addColorStop(0.5, "#dcf4ff");
                    grad.addColorStop(0.56, "#2c3442");
                    grad.addColorStop(1.0, "#121620");
                }
            } else if (theme === "sunset") {
                grad.addColorStop(0.0, "#1b2452");
                grad.addColorStop(0.34, "#cf4f50");
                grad.addColorStop(0.5, "#ffb15c");
                grad.addColorStop(0.56, isWinter ? "#463f54" : "#3a2822");
                grad.addColorStop(1.0, "#161010");
            } else {
                grad.addColorStop(0.0, "#02050d");
                grad.addColorStop(0.42, "#0b1736");
                grad.addColorStop(0.5, "#1d4ed8");
                grad.addColorStop(0.56, "#090f1d");
                grad.addColorStop(1.0, "#02040a");
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);

            // Crisp studio-like sun/moon specular highlight for clearcoat hypercar reflections!
            const sx = W * 0.72, sy = H * (theme === "sunset" ? 0.42 : 0.25);
            const sunGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 58);
            sunGrad.addColorStop(0, theme === "night" ? "#bfdbfe" : "#ffffff");
            sunGrad.addColorStop(0.28, theme === "sunset" ? "rgba(255,198,108,0.92)" : "rgba(255,255,255,0.82)");
            sunGrad.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = sunGrad;
            ctx.beginPath(); ctx.arc(sx, sy, 58, 0, Math.PI * 2); ctx.fill();

            // Secondary subtle sky bounce strip for gleaming bodywork horizons
            const strip = ctx.createLinearGradient(0, H * 0.44, 0, H * 0.52);
            strip.addColorStop(0, "rgba(255,255,255,0)");
            strip.addColorStop(0.5, theme === "night" ? "rgba(56,189,248,0.35)" : "rgba(255,248,230,0.45)");
            strip.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = strip;
            ctx.fillRect(0, H * 0.44, W, H * 0.08);
        }, { srgb: true });

        tex.mapping = THREE.EquirectangularReflectionMapping;
        if (this.envRT) this.envRT.dispose();
        this.envRT = this.pmremGenerator.fromEquirectangular(tex);
        this.scene.environment = this.envRT.texture;
        tex.dispose();
    }

    updateShadowCenter(x, z) {
        const sx = Math.round(x * 0.5) * 2.0;
        const sz = Math.round(z * 0.5) * 2.0;
        if (this.dirLightTarget.position.x !== sx || this.dirLightTarget.position.z !== sz) {
            this.dirLightTarget.position.set(sx, 0, sz);
            this.dirLight.position.set(sx + this.sunOffset.x, this.sunOffset.y, sz + this.sunOffset.z);
        }
        if (this.skyDome) {
            this.skyDome.position.set(x, 0, z);
        }
        if (this.grassUniforms) {
            this.grassUniforms.uCarPos.value.set(x, 0, z);
        }
    }

    /* ---------- 2. PHOTOREALISTIC KOENIGSEGG AGERA RS ---------- */
    buildCar() {
        const rig = window.buildHypercar(this.textures);
        this.carGroup = rig.carGroup;
        this.carBody = rig.carBody;
        this.carAO = rig.aoPlane;
        this.wheelMeshes = rig.wheelMeshes;
        this.frontWheelPivots = rig.frontWheelPivots;
        this.steeringWheelPivot = rig.steeringWheelPivot;
        this.activeWingPivot = rig.activeWingPivot;
        this.headlightBeams = rig.headlightBeams;
        this.headlightBeamMat = rig.headlightBeamMat;
        this.headlightRoadPoolMat = rig.headlightRoadPoolMat;
        this.headlightSpot = rig.headlightSpot;
        this.brakeLightMat = rig.brakeLightMat;
        this.reverseLightMat = rig.reverseLightMat;
        this.tailGlowMesh = rig.tailGlowMesh;
        this.rotorMat = rig.rotorMat;
        this.engineBayLedMat = rig.engineBayLedMat;
        this.flameGroup = rig.flameGroup;
        this.outerFlame = rig.outerFlame;
        this.innerFlame = rig.innerFlame;
        this.hornRing = rig.hornRing;
        this.hornRingState = 0;
        this.scene.add(this.carGroup);
    }

    /* ---------- 3. LAYERED VOLUMETRIC CLOUDS & SINGLE-DRAW-CALL WEATHER ---------- */
    buildCloudsAndWeather() {
        const cloudCoords = [
            [-42, 28, -38, 1.45], [32, 31, -28, 1.25], [-24, 34, 32, 1.35],
            [44, 29, 34, 1.45],   [0, 32, -52, 1.3],   [-56, 30, 8, 1.2],
            [56, 33, -6, 1.35]
        ];
        this.sharedCloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.96,
            metalness: 0.0,
            transparent: true,
            opacity: 0.88,
            envMapIntensity: 0.22
        });
        cloudCoords.forEach(([x, y, z, s], idx) => {
            const c = new THREE.Group();
            [
                [0, 0, 0, 2.7], [-2.5, -0.38, 0.3, 1.95], [2.5, -0.28, -0.25, 2.1],
                [0.6, 0.72, 0.42, 1.75], [-0.9, 0.55, -0.5, 1.6], [3.9, -0.62, 0.1, 1.35],
                [-3.7, -0.65, -0.2, 1.3]
            ].forEach(([px, py, pz, r]) => {
                const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), this.sharedCloudMat);
                p.position.set(px, py, pz);
                p.scale.set(1.28, 0.72, 1.04);
                c.add(p);
            });
            c.scale.setScalar(s);
            c.position.set(x, y, z);
            this.scene.add(c);
            this.clouds.push({ group: c, speed: 0.42 + idx * 0.09 });
        });

        // Single GPU Draw Call for 260 Seasonal Weather Particles (Snow / Petals / Leaves / Pollen)
        const count = 260;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        this.weatherData = [];
        for (let i = 0; i < count; i++) {
            positions[i * 3]     = (Math.random() - 0.5) * 108;
            positions[i * 3 + 1] = 1.0 + Math.random() * 21;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 108;
            colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = 1;
            this.weatherData.push({
                baseSpeed: 0.95 + Math.random() * 1.45,
                phase: Math.random() * Math.PI * 2
            });
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        this.weatherGeo = geo;
        this.weatherPosArr = positions;
        this.weatherColArr = colors;
        this.weatherActiveCount = count;

        this.weatherMat = new THREE.PointsMaterial({
            size: 0.65,
            map: this.textures.softSprite,
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            sizeAttenuation: true
        });
        this.weatherPoints = new THREE.Points(geo, this.weatherMat);
        this.weatherPoints.frustumCulled = false;
        this.scene.add(this.weatherPoints);
    }

    /* ---------- 4. ZERO-ALLOCATION PARTICLE POOLS (SOFT BILLOWING SMOKE SPRITES, SKIDS, CONFETTI) ---------- */
    initParticlePools() {
        // Soft Feathered Billowing Exhaust Vapor / Boost Flame Sprites (zero round geometric balls!)
        for (let i = 0; i < 32; i++) {
            const mat = new THREE.SpriteMaterial({
                map: this.textures.softSprite, color: 0xe2e8f0, transparent: true, opacity: 0.55, depthWrite: false
            });
            const m = new THREE.Sprite(mat);
            m.visible = false;
            this.scene.add(m);
            this.exhaustPool.push({ mesh: m, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.32, baseScale: 0.55 });
        }

        // Soft Feathered Tire Drift Smoke / Winter Snow Rooster-Tail / Meadow Dust Sprites!
        for (let i = 0; i < 42; i++) {
            const mat = new THREE.SpriteMaterial({
                map: this.textures.softSprite, color: 0xf1f5f9, transparent: true, opacity: 0.45, depthWrite: false
            });
            const m = new THREE.Sprite(mat);
            m.visible = false;
            this.scene.add(m);
            this.dustPool.push({ mesh: m, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.48, baseScale: 0.72 });
        }

        // Skid Mark Ring-Buffer Pool
        const skidGeo = new THREE.PlaneGeometry(0.38, 0.84);
        for (let i = 0; i < 88; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: 0x090b10, transparent: true, opacity: 0.42, depthWrite: false });
            const m = new THREE.Mesh(skidGeo, mat);
            m.rotation.x = -Math.PI / 2;
            m.visible = false;
            this.scene.add(m);
            this.skidPool.push({ mesh: m, mat, life: 0 });
        }

        // Confetti Celebration Pool
        const confettiGeo = new THREE.BoxGeometry(0.24, 0.24, 0.08);
        const confettiColors = [0x1e90ff, 0x38bdf8, 0x34d399, 0xfbbf24, 0xf43f5e, 0xffffff];
        const confettiMats = confettiColors.map(c => new THREE.MeshBasicMaterial({ color: c }));
        for (let i = 0; i < 56; i++) {
            const m = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
            m.visible = false;
            this.scene.add(m);
            this.confettiPool.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
        }
    }

    /* ---------- 5. UNIFIED SEASON + LIGHTING STATE ---------- */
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

        // Fog + Sky Dome Atmospheric Calibration
        let fogHex;
        if (isNight) {
            fogHex = isWinter ? 0x0c1930 : 0x070d1c;
            this.skyUniforms.uTopColor.value.setHex(0x020612);
            this.skyUniforms.uMidColor.value.setHex(isWinter ? 0x0b1c3b : 0x09142b);
            this.skyUniforms.uHorizonColor.value.setHex(fogHex);
            this.skyUniforms.uSunColor.value.setHex(0xbfe0ff);
            this.skyUniforms.uSunIntensity.value = 0.35;
            this.skyUniforms.uStarOpacity.value = 1.0;
            this.skyUniforms.uAuroraOpacity.value = isWinter ? 1.0 : 0.18;
        } else if (isSunset) {
            fogHex = isWinter ? 0xc88d9c : 0xe27b48;
            this.skyUniforms.uTopColor.value.setHex(0x1e2759);
            this.skyUniforms.uMidColor.value.setHex(0xc84f58);
            this.skyUniforms.uHorizonColor.value.setHex(0xffb468);
            this.skyUniforms.uSunColor.value.setHex(0xffd084);
            this.skyUniforms.uSunIntensity.value = 1.35;
            this.skyUniforms.uStarOpacity.value = 0.22;
            this.skyUniforms.uAuroraOpacity.value = 0.0;
        } else {
            fogHex = isWinter ? 0xaed4f5 : (isAutumn ? 0x9acaf0 : 0x8cccf8);
            this.skyUniforms.uTopColor.value.setHex(isWinter ? 0x164cb8 : 0x0f56d4);
            this.skyUniforms.uMidColor.value.setHex(isWinter ? 0x6ab4f0 : 0x4ca9f5);
            this.skyUniforms.uHorizonColor.value.setHex(isWinter ? 0xdcf0ff : (isAutumn ? 0xf7e3c6 : 0xd2f0ff));
            this.skyUniforms.uSunColor.value.setHex(0xfff5d4);
            this.skyUniforms.uSunIntensity.value = 1.15;
            this.skyUniforms.uStarOpacity.value = 0.0;
            this.skyUniforms.uAuroraOpacity.value = 0.0;
        }
        // Convert sRGB fog & background colors to Linear space when HDR PostFX pipeline is active!
        const fogCol = new THREE.Color(fogHex);
        if (this.postFX && this.postFX.enabled) fogCol.convertSRGBToLinear();
        this.scene.background = fogCol.clone();
        this.scene.fog = new THREE.Fog(fogCol, 88, 228);

        // Warm/Cool Sculptural Sun + Rich Crisp Shadow Contrast Calibration
        if (isDay) {
            this.hemiLight.color.setHex(isWinter ? 0xaed4ff : 0x88cbff);
            this.hemiLight.groundColor.setHex(isWinter ? 0x3b587c : (isAutumn ? 0x472d12 : 0x103518));
            this.hemiLight.intensity = isWinter ? 0.44 : 0.36;
            // Warm golden low-angle sun gives snow & grass sculptural warm highlights + deep alpine blue shadows!
            this.dirLight.color.setHex(isWinter ? 0xffe8c6 : (isSummer ? 0xffefd0 : 0xfff2da));
            this.dirLight.intensity = isWinter ? 1.88 : 2.08;
            this.sunOffset.set(isWinter ? 44 : 38, isWinter ? 34 : (isSummer ? 50 : 44), isWinter ? 28 : 26);
            this.rimLight.color.setHex(isWinter ? 0x7cb8ff : 0x38bdf8);
            this.rimLight.intensity = isWinter ? 0.38 : 0.32;
            this.renderer.toneMappingExposure = isWinter ? 0.94 : 1.03;
        } else if (isSunset) {
            this.hemiLight.color.setHex(0xffc792);
            this.hemiLight.groundColor.setHex(isWinter ? 0x453e5e : 0x5c2612);
            this.hemiLight.intensity = 0.46;
            this.dirLight.color.setHex(0xffaa58);
            this.dirLight.intensity = 1.92;
            this.sunOffset.set(50, 22, 20);
            this.rimLight.color.setHex(0x818cf8);
            this.rimLight.intensity = 0.46;
            this.renderer.toneMappingExposure = 1.06;
        } else {
            this.hemiLight.color.setHex(0x60a5fa);
            this.hemiLight.groundColor.setHex(0x0b1326);
            this.hemiLight.intensity = 0.52;
            this.dirLight.color.setHex(0xbfe0ff);
            this.dirLight.intensity = 1.05;
            this.sunOffset.set(28, 46, 26);
            this.rimLight.color.setHex(0x1e90ff);
            this.rimLight.intensity = 0.72;
            this.renderer.toneMappingExposure = 1.12;
        }
        const sunDirNorm = this.sunOffset.clone().normalize();
        this.skyUniforms.uSunDir.value.copy(sunDirNorm);
        this.dirLight.position.set(
            this.dirLightTarget.position.x + this.sunOffset.x,
            this.sunOffset.y,
            this.dirLightTarget.position.z + this.sunOffset.z
        );

        // Water / Frozen Ice Shader Uniforms
        if (this.waterUniforms) {
            this.waterUniforms.uIceAmount.value = isWinter ? 1.0 : 0.0;
            this.waterUniforms.uNightFactor.value = isNight ? 1.0 : 0.0;
            this.waterUniforms.uSunDir.value.copy(sunDirNorm);
            this.waterUniforms.uSunColor.value.copy(this.dirLight.color);
            this.waterUniforms.uSkyColor.value.setHex(isNight ? 0x1e3a6d : (isSunset ? 0xffa66b : 0x7cc8ff));
            this.waterUniforms.uShallowColor.value.setHex(isNight ? 0x0b4c6e : (isSunset ? 0x2692ad : 0x1cb8db));
            this.waterUniforms.uDeepColor.value.setHex(isNight ? 0x041b30 : (isSunset ? 0x0e4260 : 0x064f7c));
        }
        if (this.waterfallUniforms) {
            this.waterfallUniforms.uIceAmount.value = isWinter ? 1.0 : 0.0;
        }

        // Outer Horizon Rolling Hills seasonal colors (tinted cleanly over sRGB hillsideAlbedo!)
        if (isNight) {
            this.skirtMat.color.setHex(isWinter ? 0x263f64 : 0x16253c);
        } else if (isWinter) {
            this.skirtMat.color.setHex(isSunset ? 0xcab0c0 : 0xdce8f4);
        } else if (isAutumn) {
            this.skirtMat.color.setHex(isSunset ? 0x986430 : 0x768436);
        } else if (isSpring) {
            this.skirtMat.color.setHex(isSunset ? 0x6a8a38 : 0x389444);
        } else {
            this.skirtMat.color.setHex(isSunset ? 0x5c8032 : 0x30823c);
        }

        if (this.pondLilyGroup) this.pondLilyGroup.visible = !isWinter;

        // Subtle forest sky-wrap fill on evergreens so backlit needles stay lush emerald in Chase Cam!
        const pineEmissive = isNight ? 0x020a06 : (isSunset ? 0x0e1a0c : 0x082210);
        this.pineMat1.emissive.setHex(pineEmissive);
        this.pineMat2.emissive.setHex(pineEmissive);
        this.pineMat1.emissiveIntensity = isNight ? 0.15 : 0.36;
        this.pineMat2.emissiveIntensity = isNight ? 0.15 : 0.36;

        // Rich Deep Seasonal Tree Canopies (balanced sunlit pine needles & snow-dusted alpine evergreens!)
        if (isWinter) {
            this.pineMat1.color.setHex(0x16522e);
            this.pineMat2.color.setHex(0x227040);
            this.sakuraMat1.color.setHex(0x3a4a5a);
            this.sakuraMat2.color.setHex(0x526578);
            this.oakMat1.color.setHex(0x284038);
            this.oakMat2.color.setHex(0x3e5c52);
        } else if (isSpring) {
            this.pineMat1.color.setHex(0x145828);
            this.pineMat2.color.setHex(0x227a38);
            this.sakuraMat1.color.setHex(0xd93680);
            this.sakuraMat2.color.setHex(0xf47eb6);
            this.oakMat1.color.setHex(0x186b26);
            this.oakMat2.color.setHex(0x2c9234);
        } else if (isSummer) {
            this.pineMat1.color.setHex(0x124e24);
            this.pineMat2.color.setHex(0x1e7034);
            this.sakuraMat1.color.setHex(0x166628);
            this.sakuraMat2.color.setHex(0x268836);
            this.oakMat1.color.setHex(0x145c24);
            this.oakMat2.color.setHex(0x248030);
        } else {
            // Blazing Crimson & Amber Autumn!
            this.pineMat1.color.setHex(0x144e26);
            this.pineMat2.color.setHex(0x206834);
            this.sakuraMat1.color.setHex(0xb81a1a);
            this.sakuraMat2.color.setHex(0xd9500a);
            this.oakMat1.color.setHex(0xc9420c);
            this.oakMat2.color.setHex(0xe08d00);
        }

        // Toggle Snow Caps, Flowers, Winter Holly & Update Instanced Grass Colors
        this.seasonalSnowMeshes.forEach(m => { m.visible = isWinter; });
        this.seasonalFlowerMeshes.forEach(m => { m.visible = !isWinter; });
        this.seasonalWinterShrubMeshes.forEach(m => { m.visible = isWinter; });
        window.WorldNature.updateSeasonalGrass(this, theme, season);

        // Rebuild high-detail 2048px seasonal ground albedo + PBR roughness map
        if (this.groundMat.map) this.groundMat.map.dispose();
        this.groundMat.map = window.WorldNature.drawRichGroundCanvas(this.textures, theme, season);
        if (this.groundMat.roughnessMap) this.groundMat.roughnessMap.dispose();
        this.groundMat.roughnessMap = window.WorldNature.drawGroundRoughnessMap(this.textures, theme, season);
        this.groundMat.roughness = 1.0;
        this.groundMat.envMapIntensity = isNight ? 0.46 : (isWinter ? 0.34 : 0.30);
        this.groundMat.needsUpdate = true;

        if (this.postFX) {
            this.postFX.setThemeProfile(theme, season, this.renderer.toneMappingExposure);
        }

        // Car headlights, V8 engine-bay LED, streetlamps, road studs & building windows
        if (this.headlightBeams) this.headlightBeams.visible = !isDay;
        if (this.headlightBeamMat) this.headlightBeamMat.opacity = isNight ? 0.24 : 0.08;
        if (this.headlightRoadPoolMat) this.headlightRoadPoolMat.opacity = isNight ? 0.26 : 0.10;
        if (this.headlightSpot) this.headlightSpot.intensity = isNight ? 2.6 : (isSunset ? 1.15 : 0);
        if (this.tailGlowMesh) this.tailGlowMesh.material.opacity = isNight ? 0.34 : (isSunset ? 0.16 : 0.0);
        if (this.engineBayLedMat) this.engineBayLedMat.opacity = isNight ? 0.92 : (isSunset ? 0.5 : 0.0);
        if (this.roadStudMat) this.roadStudMat.emissiveIntensity = isNight ? 1.5 : (isSunset ? 0.8 : 0.15);

        this.lampLights.forEach(item => {
            item.bulbMat.emissiveIntensity = isNight ? 2.2 : (isSunset ? 1.35 : (isWinter ? 0.72 : 0.18));
            if (item.glowMesh) item.glowMesh.visible = !isDay || isWinter;
        });

        this.buildingWindowMats.forEach(m => {
            m.emissiveIntensity = isNight ? 1.25 : (isSunset ? 0.65 : 0.12);
        });

        if (this.sharedCloudMat) {
            this.sharedCloudMat.color.setHex(isDay ? 0xffffff : (isSunset ? 0xffcfa8 : 0x243454));
            this.sharedCloudMat.opacity = isNight ? 0.35 : 0.92;
        }
        if (this.cloudUniforms) {
            this.cloudUniforms.uStrength.value = isNight ? 0.0 : (isSunset ? 0.14 : 0.17);
        }

        if (this.fireflyMat) {
            this.fireflyMat.color.setHex(isNight ? 0xfde047 : (isSunset ? 0xffb74d : 0xf472b6));
            this.fireflyMat.size = isNight ? 0.62 : 0.48;
        }

        // Update Seasonal Weather Particles Buffer
        if (this.weatherGeo && this.weatherMat) {
            const springCols = [0xfbcfe8, 0xf472b6, 0xfef08a, 0xffffff];
            const summerCols = [0xfef08a, 0xfffbeb, 0xfde047, 0x38bdf8];
            const autumnCols = [0xea580c, 0xf59e0b, 0xdc2626, 0xfacc15];
            const tmpC = new THREE.Color();
            const active = isWinter ? 240 : (isAutumn ? 110 : (isSpring ? 95 : 46));
            this.weatherActiveCount = active;
            this.weatherGeo.setDrawRange(0, active);

            this.weatherMat.size = isWinter ? 0.64 : (isAutumn ? 0.62 : (isSpring ? 0.54 : 0.44));
            this.weatherMat.opacity = isWinter ? (isNight ? 0.85 : 0.92) : (isSummer ? 0.68 : 0.86);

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

    applyTheme(mode) { this.applyVisualState(mode, this.season); }
    applySeason(season) { this.applyVisualState(this.theme, season); }

    /* ---------- POOLED ZERO-ALLOCATION EFFECTS ---------- */
    spawnConfetti(x, y, z, count = 42) {
        const n = Math.min(count, this.confettiPool.length);
        for (let i = 0; i < n; i++) {
            const c = this.confettiPool[i];
            c.mesh.position.set(x, y, z);
            c.mesh.visible = true;
            const ang = Math.random() * Math.PI * 2, spd = 4 + Math.random() * 9.5;
            c.vx = Math.cos(ang) * spd;
            c.vy = 6.5 + Math.random() * 8.5;
            c.vz = Math.sin(ang) * spd;
            c.life = 1.65 + Math.random() * 0.95;
        }
    }

    spawnExhaust(worldPos, backVec, isBoost, isColdIdle = false) {
        const p = this.exhaustPool[this.exhaustCursor];
        this.exhaustCursor = (this.exhaustCursor + 1) % this.exhaustPool.length;
        const col = isBoost ? (Math.random() > 0.45 ? 0xf97316 : 0x38bdf8) : (isColdIdle ? 0xf1f7ff : 0xe2e8f0);
        p.mat.color.setHex(col);
        p.mat.opacity = isBoost ? 0.85 : (isColdIdle ? 0.28 : 0.38);
        p.baseScale = isBoost ? 0.85 : (isColdIdle ? 0.44 : 0.52);
        p.mesh.position.copy(worldPos);
        p.mesh.scale.set(p.baseScale, p.baseScale, 1);
        p.mesh.visible = true;
        p.vx = backVec.x * (isBoost ? 8.2 : (isColdIdle ? 0.75 : 2.2)) + (Math.random() - 0.5) * (isColdIdle ? 0.45 : 1.1);
        p.vy = isColdIdle ? (0.85 + Math.random() * 0.55) : (0.45 + Math.random() * 0.6);
        p.vz = backVec.z * (isBoost ? 8.2 : (isColdIdle ? 0.75 : 2.2)) + (Math.random() - 0.5) * (isColdIdle ? 0.45 : 1.1);
        p.life = isBoost ? 0.34 : (isColdIdle ? 0.68 : 0.28);
        p.maxLife = p.life;
    }

    spawnTireDust(x, y, z, vx, vz, isDrift, isOffroad) {
        const d = this.dustPool[this.dustCursor];
        this.dustCursor = (this.dustCursor + 1) % this.dustPool.length;
        const isWinter = this.season === "winter";
        let col = 0xe2e8f0;
        if (isOffroad) {
            col = isWinter ? 0xffffff : (this.season === "autumn" ? 0xb4783c : 0x8fa878);
        } else if (isDrift) {
            col = isWinter ? 0xe8f4ff : 0xdbe4ef;
        }
        d.mat.color.setHex(col);
        d.mat.opacity = isDrift ? 0.52 : 0.38;
        d.baseScale = isDrift ? 0.78 : 0.62;
        d.mesh.position.set(x, y + 0.22, z);
        d.mesh.scale.set(d.baseScale, d.baseScale, 1);
        d.mesh.visible = true;
        d.vx = vx * 0.18 + (Math.random() - 0.5) * 1.8;
        d.vy = 0.9 + Math.random() * 1.1;
        d.vz = vz * 0.18 + (Math.random() - 0.5) * 1.8;
        d.life = isDrift ? 0.52 : 0.38;
        d.maxLife = d.life;
    }

    spawnSkidMark(x, z, heading, yPos = 0.032) {
        const s = this.skidPool[this.skidCursor];
        this.skidCursor = (this.skidCursor + 1) % this.skidPool.length;
        s.mesh.position.set(x, yPos, z);
        s.mesh.rotation.z = heading;
        s.mat.color.setHex(this.season === "winter" ? 0x1e2b3c : 0x090b10);
        s.mat.opacity = 0.44;
        s.mesh.visible = true;
        s.life = 5.2;
    }

    resetDynamicProps() {
        this.dynamicProps.forEach(p => {
            p.mesh.position.copy(p.homePos);
            p.mesh.rotation.copy(p.homeRot);
            p.vx = p.vy = p.vz = p.rx = p.ry = p.rz = 0;
            p.fallen = false;
            p.awake = !(p.kind === "brick" || p.kind === "crate");
        });
        this.bowlingStrikeDone = false;
        this.lastKnockedPins = 0;
        if (this.updateBowlingBoard) this.updateBowlingBoard(0);
    }

    updateAnimations(elapsed, dt) {
        if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
        if (this.waterUniforms) this.waterUniforms.uTime.value = elapsed;
        if (this.waterfallUniforms) this.waterfallUniforms.uTime.value = elapsed;
        if (this.grassUniforms) this.grassUniforms.uTime.value = elapsed;
        if (this.cloudUniforms) this.cloudUniforms.uTime.value = elapsed;

        for (let i = 0; i < this.animatedObjects.length; i++) {
            this.animatedObjects[i](elapsed, dt);
        }

        // Speed camera flash decay
        if (this.speedTrap) {
            if (this.speedTrap.cooldown > 0) this.speedTrap.cooldown -= dt;
            if (this.speedTrap.flashTimer > 0) {
                this.speedTrap.flashTimer = Math.max(0, this.speedTrap.flashTimer - dt * 3.8);
                this.speedTrap.flashHaloMat.opacity = this.speedTrap.flashTimer;
            }
        }

        for (let i = 0; i < this.clouds.length; i++) {
            const c = this.clouds[i];
            c.group.position.x += c.speed * dt;
            if (c.group.position.x > 78) c.group.position.x = -78;
        }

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
                    arr[ix]     += Math.sin(elapsed * 1.3 + d.phase) * 1.05 * dt;
                    arr[ix + 2] += Math.cos(elapsed * 0.9 + d.phase) * 0.5 * dt;
                } else if (isSummer) {
                    arr[ix + 1] += Math.sin(elapsed * 1.8 + d.phase) * 0.45 * dt;
                    arr[ix]     += Math.cos(elapsed * 0.9 + d.phase) * 0.9 * dt;
                } else {
                    arr[ix + 1] -= d.baseSpeed * 0.85 * dt;
                    arr[ix]     += Math.sin(elapsed + d.phase) * 0.88 * dt;
                }
                if (arr[ix + 1] < 0.25) {
                    arr[ix + 1] = 16 + Math.random() * 6;
                    arr[ix]     = (Math.random() - 0.5) * 108;
                    arr[ix + 2] = (Math.random() - 0.5) * 108;
                }
            }
            this.weatherGeo.attributes.position.needsUpdate = true;
        }

        for (let i = 0; i < this.triggerPads.length; i++) {
            const pad = this.triggerPads[i];
            const wave = (elapsed * 0.9 + i * 0.35) % 1;
            const s = 1 + wave * 0.24;
            pad.pulse.scale.set(s, s, 1);
            pad.pulse.material.opacity = (1 - wave) * (pad.active ? 0.92 : 0.48);
            pad.fill.material.opacity = pad.active ? 0.38 : 0.18;
        }

        if (this.hornRingState > 0) {
            this.hornRingState = Math.max(0, this.hornRingState - dt * 2.1);
            const prog = 1 - this.hornRingState;
            this.hornRing.scale.setScalar(1 + prog * 6.8);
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
            const sc = (p.baseScale || 0.55) * (0.9 + (1 - r) * 1.9);
            p.mesh.scale.set(sc, sc, 1);
            p.mat.opacity = r * 0.64;
        }

        for (let i = 0; i < this.dustPool.length; i++) {
            const d = this.dustPool[i];
            if (d.life <= 0) continue;
            d.life -= dt;
            if (d.life <= 0) { d.mesh.visible = false; continue; }
            d.mesh.position.x += d.vx * dt;
            d.mesh.position.y += d.vy * dt;
            d.mesh.position.z += d.vz * dt;
            d.vy -= 1.6 * dt;
            const r = d.life / d.maxLife;
            const sc = (d.baseScale || 0.72) * (1.0 + (1 - r) * 2.2);
            d.mesh.scale.set(sc, sc, 1);
            d.mat.opacity = r * 0.46;
        }

        for (let i = 0; i < this.skidPool.length; i++) {
            const s = this.skidPool[i];
            if (s.life <= 0) continue;
            s.life -= dt;
            if (s.life <= 0) { s.mesh.visible = false; continue; }
            if (s.life < 1.2) s.mat.opacity = (s.life / 1.2) * 0.44;
        }
    }
}

window.PortfolioWorld = PortfolioWorld;
