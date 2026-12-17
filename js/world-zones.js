/* =========================================================
   HYPER-DETAILED ARCHITECTURAL ZONES, STREET FURNITURE,
   BRANDED SHOWCASES, LIVE SCOREBOARDS & SMASHABLE PROPS
   ========================================================= */
(function () {
    /* Shared helper: Ornate European Gooseneck Cast-Iron Streetlamp */
    function buildGooseneckLamp(world, lx, lz, facingRotY = 0) {
        const textures = world.textures;
        const lamp = new THREE.Group();
        lamp.position.set(lx, 0, lz);
        lamp.rotation.y = facingRotY;

        lamp.add(textures.createContactAO(0.75, 0.75, 0.48));

        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a2230, metalness: 0.78, roughness: 0.30 });
        const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.42, 8), ironMat);
        base1.position.y = 0.21; base1.castShadow = true;
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.22, 8), ironMat);
        collar.position.y = 0.52;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, 4.45, 10), ironMat);
        pole.position.y = 2.72; pole.castShadow = true;

        // Curved Gooseneck Bracket Arm using TubeGeometry!
        const armCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 4.75, 0),
            new THREE.Vector3(0.18, 5.25, 0),
            new THREE.Vector3(0.68, 5.38, 0),
            new THREE.Vector3(1.02, 5.10, 0)
        ]);
        const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.045, 7, false), ironMat);
        arm.castShadow = true;

        // Decorative iron scroll brace under neck
        const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 14, Math.PI), ironMat);
        scroll.position.set(0.24, 4.78, 0);
        scroll.rotation.z = -0.35;

        // Hexagonal European Lantern Hood & Glowing Warm Glass
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), ironMat);
        hood.position.set(1.02, 5.02, 0);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), ironMat);
        finial.position.set(1.02, 5.18, 0);

        const bulbMat = new THREE.MeshStandardMaterial({
            color: 0xfff7dc,
            emissive: 0xffb347,
            emissiveIntensity: 0.25,
            roughness: 0.18
        });
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.36, 6), bulbMat);
        glass.position.set(1.02, 4.74, 0);

        // Soft warm pool of light on the pavement below
        const glowMesh = new THREE.Mesh(
            new THREE.CircleGeometry(3.8, 24),
            new THREE.MeshBasicMaterial({
                map: textures.softSprite,
                color: 0xffb74d,
                transparent: true,
                opacity: 0.16,
                depthWrite: false
            })
        );
        glowMesh.rotation.x = -Math.PI / 2;
        glowMesh.position.set(1.02, 0.035, 0);

        lamp.add(base1, collar, pole, arm, scroll, hood, finial, glass, glowMesh);
        world.scene.add(lamp);
        world.addStaticCircle(lx, lz, 0.34);
        world.lampLights.push({ bulbMat, glowMesh });
    }

    /* Shared helper: Slatted Timber & Cast-Iron Park Bench */
    function buildParkBench(world, x, z, rotY) {
        const textures = world.textures;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        g.rotation.y = rotY;
        g.add(textures.createContactAO(1.15, 0.55, 0.45, true));

        const woodMat = new THREE.MeshStandardMaterial({
            map: textures.woodPlankAlbedo,
            bumpMap: textures.woodPlankBump,
            bumpScale: 0.02,
            color: 0x9a5a2c,
            roughness: 0.72
        });
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e2532, metalness: 0.75, roughness: 0.35 });

        // Cast-iron side legs + armrests
        [-0.82, 0.82].forEach(lx => {
            const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), ironMat);
            legF.position.set(lx, 0.23, 0.22);
            const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), ironMat);
            legB.position.set(lx, 0.46, -0.24);
            legB.rotation.x = -0.14;
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.54), ironMat);
            arm.position.set(lx, 0.64, 0.0);
            g.add(legF, legB, arm);
        });
        // Slatted seat & backrest planks
        for (let i = 0; i < 3; i++) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.055, 0.14), woodMat);
            slat.position.set(0, 0.46, -0.14 + i * 0.17);
            slat.castShadow = true;
            g.add(slat);
        }
        for (let i = 0; i < 2; i++) {
            const back = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 0.055), woodMat);
            back.position.set(0, 0.66 + i * 0.19, -0.26 - i * 0.03);
            back.rotation.x = -0.16;
            back.castShadow = true;
            g.add(back);
        }
        // Winter snow dusting on bench seat
        const snowDust = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.65 }));
        snowDust.position.set(0, 0.51, 0.02);
        g.add(snowDust);
        world.seasonalSnowMeshes.push(snowDust);

        world.scene.add(g);
        world.addStaticCircle(x, z, 0.85);
    }

    /* Shared helper: High-Contrast Stone & Timber Botanical Planter (lush in all 4 seasons!) */
    function buildBotanicalPlanter(world, x, z, rotY = 0) {
        const textures = world.textures;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        g.rotation.y = rotY;
        g.add(textures.createContactAO(1.55, 0.82, 0.48, true));

        const stoneBase = new THREE.MeshStandardMaterial({
            map: textures.stoneAlbedo,
            normalMap: textures.stoneNormal,
            normalScale: new THREE.Vector2(0.85, 0.85),
            color: 0x3b475a,
            roughness: 0.72
        });
        const timberMat = new THREE.MeshStandardMaterial({
            map: textures.woodPlankAlbedo,
            normalMap: textures.woodPlankNormal,
            normalScale: new THREE.Vector2(0.85, 0.85),
            color: 0x804724,
            roughness: 0.76
        });
        const soilMat = new THREE.MeshStandardMaterial({ color: 0x2e1c0f, roughness: 0.96 });
        const leafCardMat = new THREE.MeshStandardMaterial({ map: textures.leafClusterTex, alphaTest: 0.35, color: 0x186b28, roughness: 0.85, side: THREE.DoubleSide });
        const hollyCardMat = new THREE.MeshStandardMaterial({ map: textures.leafClusterSnowTex, alphaTest: 0.35, color: 0x164a2a, roughness: 0.85, side: THREE.DoubleSide });
        const berryMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.25 });

        const curb = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 1.38), stoneBase);
        curb.position.y = 0.09; curb.receiveShadow = true;
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.46, 1.18), timberMat);
        box.position.y = 0.36; box.castShadow = true; box.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.08, 1.28), stoneBase);
        rim.position.y = 0.61;
        const soil = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.10, 0.94), soilMat);
        soil.position.y = 0.60;
        g.add(curb, box, rim, soil);

        const makePlanterTuft = (mat, w, h) => {
            const tg = new THREE.Group();
            const p1 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
            const p2 = p1.clone(); p2.rotation.y = Math.PI * 0.5;
            tg.add(p1, p2);
            return tg;
        };

        // Warm-season layered organic leafy sprigs + sculpted multi-color blooms
        const bloomCols = [0xf43f5e, 0xfbbf24, 0xc084fc, 0xf472b6, 0x38bdf8, 0xfb923c];
        for (let k = 0; k < 5; k++) {
            const bx = -0.92 + k * 0.46;
            const foliage = makePlanterTuft(leafCardMat, 0.72, 0.68);
            foliage.position.set(bx, 0.90, (k % 2 === 0 ? -0.10 : 0.10));
            foliage.rotation.y = k * 0.6;
            g.add(foliage);
            world.seasonalFlowerMeshes.push(foliage);

            const blossom = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.13, 0),
                new THREE.MeshStandardMaterial({ color: bloomCols[k % bloomCols.length], roughness: 0.38 })
            );
            blossom.position.set(bx + 0.05, 1.06 + (k % 2) * 0.08, (k % 2 === 0 ? 0.14 : -0.14));
            g.add(blossom);
            world.seasonalFlowerMeshes.push(blossom);
        }

        // Winter snow-dusted organic evergreen holly sprigs + bright ruby berries (zero cartoon spheres!)
        for (let k = 0; k < 4; k++) {
            const bx = -0.84 + k * 0.56;
            const bush = makePlanterTuft(hollyCardMat, 0.82, 0.74);
            bush.position.set(bx, 0.92, (k % 2 === 0 ? -0.06 : 0.06));
            bush.rotation.y = k * 0.85;
            const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 7), berryMat);
            b1.position.set(bx + 0.14, 1.02, 0.18);
            const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 7), berryMat);
            b2.position.set(bx - 0.14, 0.96, -0.14);
            g.add(bush, b1, b2);
            world.seasonalWinterShrubMeshes.push(bush, b1, b2);
        }

        world.scene.add(g);
        world.addStaticBox(x, z, 1.38, 0.66);
    }

    /* Shared helper: Bruno Simon Classic Smashable Terracotta Brick Wall! */
    function buildBrickWall(world, cx, cz, rotY = 0, cols = 5, rows = 3) {
        const textures = world.textures;
        const brickMat = new THREE.MeshStandardMaterial({
            map: textures.brickAlbedo,
            normalMap: textures.brickNormal,
            normalScale: new THREE.Vector2(1.0, 1.0),
            color: 0xd96b43,
            roughness: 0.78
        });
        const bw = 0.94, bh = 0.48, bd = 0.48;
        const brickGeo = new THREE.BoxGeometry(bw, bh, bd);
        const cosR = Math.cos(rotY), sinR = Math.sin(rotY);

        for (let r = 0; r < rows; r++) {
            const rowCols = cols - (r % 2 === 1 ? 1 : 0);
            const startX = -((rowCols - 1) * (bw + 0.04)) / 2;
            for (let c = 0; c < rowCols; c++) {
                const lx = startX + c * (bw + 0.04);
                const wx = cx + lx * cosR;
                const wz = cz - lx * sinR;
                const brick = new THREE.Mesh(brickGeo, brickMat);
                brick.position.set(wx, bh / 2 + r * bh, wz);
                brick.rotation.y = rotY;
                brick.castShadow = true;
                brick.receiveShadow = true;
                world.scene.add(brick);
                world.addDynamicProp(brick, {
                    radius: 0.44,
                    halfHeight: bh / 2,
                    mass: 0.42,
                    bounciness: 0.36,
                    friction: 0.90,
                    kind: "brick"
                });
            }
        }
    }

    /* ---------- 1. START PLAZA (Beveled RÓBERT Monoliths, Steel Truss Archway, Citylight Portrait Kiosk) ---------- */
    function buildStartPlaza(world) {
        const textures = world.textures;

        // 1) Chamfered Studio Monolith Knockable Letters: R Ó B E R T
        const letters = ["R", "Ó", "B", "E", "R", "T"];
        const colors = ["#0ea5e9", "#38bdf8", "#818cf8", "#c084fc", "#34d399", "#fbbf24"];
        const spacing = 1.98;
        const startX = -((letters.length - 1) * spacing) / 2;
        const trimMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.72 });

        letters.forEach((ch, idx) => {
            const tex = textures.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const g = ctx.createLinearGradient(0, 0, w, h);
                g.addColorStop(0, "#16233c");
                g.addColorStop(1, "#0b1120");
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = colors[idx];
                ctx.lineWidth = 20;
                ctx.strokeRect(14, 14, w - 28, h - 28);
                ctx.strokeStyle = "rgba(255,255,255,0.22)";
                ctx.lineWidth = 3;
                ctx.strokeRect(30, 30, w - 60, h - 60);
                ctx.fillStyle = "#ffffff";
                ctx.font = "800 148px Poppins, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(ch, w / 2, h / 2 + 8);
            });
            const grp = new THREE.Group();
            const faceMat = new THREE.MeshStandardMaterial({
                map: tex,
                roughness: 0.24,
                metalness: 0.28,
                envMapIntensity: 0.85
            });
            const cube = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.76, 1.06), faceMat);
            cube.castShadow = true; cube.receiveShadow = true;
            const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.10, 1.14), trimMetal);
            capTop.position.y = 0.88;
            const capBot = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.10, 1.14), trimMetal);
            capBot.position.y = -0.88;
            grp.add(cube, capTop, capBot);
            grp.position.set(startX + idx * spacing, 0.93, -4.3);
            world.scene.add(grp);
            world.addDynamicProp(grp, { radius: 0.88, halfHeight: 0.93, mass: 0.68, bounciness: 0.48, kind: "letter" });
        });

        // 2) Architectural Steel-Truss Welcome Archway over North Avenue (z = -13.2)
        const arch = new THREE.Group();
        arch.position.set(0, 0, -13.2);
        const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65 });
        const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.62 });
        const stoneFoot = new THREE.MeshStandardMaterial({
            map: textures.stoneAlbedo, bumpMap: textures.stoneBump, bumpScale: 0.04, color: 0x64748b, roughness: 0.78
        });

        [-4.65, 4.65].forEach(x => {
            const ao = textures.createContactAO(1.1, 1.1, 0.52);
            ao.position.set(x, 0.03, 0);
            arch.add(ao);
            const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 1.15), stoneFoot);
            plinth.position.set(x, 0.425, 0); plinth.castShadow = true; plinth.receiveShadow = true;
            // Twin steel lattice truss column
            [-0.22, 0.22].forEach(oz => {
                const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.1, 10), steelMat);
                col.position.set(x, 3.2, oz); col.castShadow = true;
                arch.add(col);
            });
            for (let k = 0; k < 5; k++) {
                const rung = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.52), darkSteel);
                rung.position.set(x, 1.3 + k * 0.92, 0);
                arch.add(rung);
            }
            arch.add(plinth);
        });

        const bannerTex = textures.makeCanvasTexture(768, 144, (ctx, w, h) => {
            const grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, "#0284c7");
            grad.addColorStop(0.5, "#4f46e5");
            grad.addColorStop(1, "#059669");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = "rgba(255,255,255,0.45)";
            ctx.lineWidth = 6;
            ctx.strokeRect(8, 8, w - 16, h - 16);
            ctx.fillStyle = "#ffffff";
            ctx.font = "800 50px Poppins, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("PROJECTS PARK   ↑", w / 2, h / 2 + 2);
        });
        const signFrame = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.56, 0.56), darkSteel);
        signFrame.position.y = 5.65; signFrame.castShadow = true;
        const signFaceF = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 1.32), new THREE.MeshBasicMaterial({ map: bannerTex }));
        signFaceF.position.set(0, 5.65, 0.29);
        const signFaceB = signFaceF.clone(); signFaceB.rotation.y = Math.PI; signFaceB.position.z = -0.29;
        arch.add(signFrame, signFaceF, signFaceB);

        // 4 Downward Gantry Spotlights mounted under the arch
        [-2.8, -0.95, 0.95, 2.8].forEach(sx => {
            const spotBulb = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7dd3fc, emissiveIntensity: 0.7 });
            const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 10), spotBulb);
            lamp.position.set(sx, 4.82, 0);
            arch.add(lamp);
            world.lampLights.push({ bulbMat: spotBulb, glowMesh: null });
        });
        world.scene.add(arch);
        world.addStaticCircle(-4.65, -13.2, 0.65);
        world.addStaticCircle(4.65, -13.2, 0.65);

        // 3) Illuminated Glass Citylight Portrait Showcase Kiosk (SE Plaza Corner: 8.8, 7.6 — angled squarely toward Diorama camera!)
        const kiosk = new THREE.Group();
        kiosk.position.set(8.8, 0, 7.6);
        kiosk.rotation.y = 0.68;
        kiosk.add(textures.createContactAO(1.45, 0.75, 0.52, true));

        const kioskBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.36, 0.72), darkSteel);
        kioskBase.position.y = 0.18; kioskBase.castShadow = true;
        const kioskFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.15, 0.34), darkSteel);
        kioskFrame.position.y = 1.92; kioskFrame.castShadow = true;
        const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.92), steelMat);
        kioskRoof.position.set(0, 3.56, 0.12); kioskRoof.castShadow = true;

        const portraitTex = textures.makeFramedAssetTexture(
            world.data.profile.avatar,
            320, 440,
            (ctx, w, h) => {
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, "#0f1e3a"); g.addColorStop(1, "#0b1120");
                ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#38bdf8";
                ctx.beginPath(); ctx.arc(w / 2, 165, 76, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#ffffff";
                ctx.font = "800 52px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.fillText("TR", w / 2, 184);
                ctx.font = "800 26px Poppins, sans-serif";
                ctx.fillText("TAKÁCS RÓBERT", w / 2, 330);
                ctx.fillStyle = "#38bdf8"; ctx.font = "600 18px Poppins, sans-serif";
                ctx.fillText("Test Automation @ evosoft", w / 2, 368);
                ctx.fillStyle = "#94a3b8"; ctx.font = "500 15px Poppins, sans-serif";
                ctx.fillText("Óbuda University · CS BSc", w / 2, 400);
            },
            {
                pad: 16, headerH: 0, footerH: 118, bg: "#0b1120", fit: "cover", alignY: 0.22,
                afterDraw: (ctx, w, h) => {
                    ctx.fillStyle = "rgba(11,17,32,0.96)";
                    ctx.fillRect(0, h - 122, w, 122);
                    ctx.fillStyle = "#38bdf8";
                    ctx.fillRect(16, h - 122, w - 32, 3);
                    ctx.fillStyle = "#ffffff";
                    ctx.font = "800 25px Poppins, sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillText("TAKÁCS RÓBERT", w / 2, h - 82);
                    ctx.fillStyle = "#38bdf8";
                    ctx.font = "600 16px Poppins, sans-serif";
                    ctx.fillText("Test Automation @ evosoft", w / 2, h - 52);
                    ctx.fillStyle = "#cbd5e1";
                    ctx.font = "500 14px Poppins, sans-serif";
                    ctx.fillText("Budapest · CS Engineering BSc", w / 2, h - 24);
                }
            }
        );
        const posterMat = new THREE.MeshStandardMaterial({
            map: portraitTex,
            emissiveMap: portraitTex,
            emissive: 0xffffff,
            emissiveIntensity: 0.42,
            roughness: 0.16
        });
        const posterF = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 2.86), posterMat);
        posterF.position.set(0, 1.92, 0.18);
        const posterB = posterF.clone(); posterB.rotation.y = Math.PI; posterB.position.z = -0.18;
        kiosk.add(kioskBase, kioskFrame, kioskRoof, posterF, posterB);
        world.scene.add(kiosk);
        world.addStaticCircle(8.8, 7.6, 1.15);

        // 4) Handcrafted Wooden Multi-Arrow Wayfinding Signpost (SW Plaza Corner: -8.8, 7.6)
        const totem = new THREE.Group();
        totem.position.set(-8.8, 0, 7.6);
        totem.add(textures.createContactAO(0.75, 0.75, 0.48));
        const oakMat = new THREE.MeshStandardMaterial({
            map: textures.woodPlankAlbedo, bumpMap: textures.woodPlankBump, bumpScale: 0.03, color: 0x854d27, roughness: 0.78
        });
        const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.42, 8), stoneFoot);
        stoneBase.position.y = 0.21;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 4.1, 10), oakMat);
        post.position.y = 2.05; post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 6), darkSteel);
        cap.position.y = 4.22;
        totem.add(stoneBase, post, cap);

        [
            { text: "PROJECTS ↑",     y: 3.55, rot: 0.02,  col: "#38bdf8" },
            { text: "WORK →",         y: 2.95, rot: -0.34, col: "#34d399" },
            { text: "← BRIDGE · EDU", y: 2.35, rot: 0.34,  col: "#fbbf24" },
            { text: "↙ BOWL · GOAL",  y: 1.75, rot: 0.65,  col: "#f472b6" }
        ].forEach(s => {
            const stex = textures.makeCanvasTexture(280, 68, (ctx, w, h) => {
                ctx.fillStyle = "#0e1726"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = s.col; ctx.lineWidth = 7; ctx.strokeRect(4, 4, w - 8, h - 8);
                ctx.fillStyle = "#ffffff"; ctx.font = "700 28px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText(s.text, w / 2, h / 2 + 2);
            });
            const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.52, 0.14), new THREE.MeshStandardMaterial({ map: stex, roughness: 0.35 }));
            board.position.y = s.y; board.rotation.y = s.rot; board.castShadow = true;
            totem.add(board);
        });
        world.scene.add(totem);
        world.addStaticCircle(-8.8, 7.6, 0.48);

        // 5) Classic Red Fire Hydrant + Animated European Traffic Light + EV Supercharger + Brick Walls!
        const hyd = new THREE.Group();
        hyd.position.set(6.4, 0, -9.2);
        const hydMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.45 });
        const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.68, 10), hydMat); hb.position.y = 0.34; hb.castShadow = true;
        const hcap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), hydMat); hcap.position.y = 0.68;
        const hnoz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 }));
        hnoz.rotation.z = Math.PI / 2; hnoz.position.y = 0.50;
        hyd.add(hb, hcap, hnoz);
        world.scene.add(hyd);
        world.addStaticCircle(6.4, -9.2, 0.32);

        // Animated Authentic European Traffic Light cycling Green -> Yellow -> Red -> Red+Yellow (-6.6, -6.6)
        {
            const tl = new THREE.Group();
            tl.position.set(-6.6, 0, -6.6);
            tl.rotation.y = Math.PI * 0.25;
            const tlSteel = new THREE.MeshStandardMaterial({ color: 0x263142, metalness: 0.78, roughness: 0.32 });
            const tlPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.4, 10), tlSteel);
            tlPole.position.y = 2.2; tlPole.castShadow = true;
            const tlArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.35, 8), tlSteel);
            tlArm.rotation.z = Math.PI / 2; tlArm.position.set(0.62, 4.25, 0);
            const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.28, 0.38), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
            tlBox.position.set(1.22, 3.85, 0); tlBox.castShadow = true;
            const redMat = new THREE.MeshBasicMaterial({ color: 0x3f0a0a });
            const yelMat = new THREE.MeshBasicMaterial({ color: 0x3f2e06 });
            const grnMat = new THREE.MeshBasicMaterial({ color: 0x063f1e });
            const lRed = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), redMat); lRed.position.set(1.22, 4.22, 0.20);
            const lYel = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), yelMat); lYel.position.set(1.22, 3.85, 0.20);
            const lGrn = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), grnMat); lGrn.position.set(1.22, 3.48, 0.20);
            // Visor hoods over each lens
            [4.28, 3.91, 3.54].forEach(vy => {
                const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.20, 12, 1, true, 0, Math.PI), tlSteel);
                visor.rotation.z = Math.PI / 2; visor.rotation.y = Math.PI / 2; visor.position.set(1.22, vy, 0.24);
                tl.add(visor);
            });
            tl.add(tlPole, tlArm, tlBox, lRed, lYel, lGrn);
            world.scene.add(tl);
            world.addStaticCircle(-6.6, -6.6, 0.35);

            world.animatedObjects.push(t => {
                const cycle = t % 12.0;
                const isRed = cycle < 5.0;
                const isRedYel = cycle >= 5.0 && cycle < 6.0;
                const isGreen = cycle >= 6.0 && cycle < 10.5;
                const isYel = cycle >= 10.5;
                redMat.color.setHex(isRed || isRedYel ? 0xff2626 : 0x2b0a0a);
                yelMat.color.setHex(isYel || isRedYel ? 0xffc400 : 0x2b2006);
                grnMat.color.setHex(isGreen ? 0x10ff6a : 0x062614);
            });
        }

        // Sleek Modern EV Supercharger Station beside South Avenue (6.2, 10.4 — angled cleanly toward Diorama camera!)
        {
            const ev = new THREE.Group();
            ev.position.set(6.2, 0, 10.4);
            ev.rotation.y = 0.68;
            const evWhite = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.22, clearcoat: 0.85 });
            const evDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
            const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.72), evDark); base.position.y = 0.09;
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.05, 0.44), evWhite); pillar.position.y = 1.12; pillar.castShadow = true;
            const glowRing = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.10, 0.48), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
            glowRing.position.y = 2.04;
            const scrTex = textures.makeCanvasTexture(160, 120, (ctx, w, h) => {
                ctx.fillStyle = "#061520"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#34d399"; ctx.font = "800 22px Poppins, sans-serif"; ctx.textAlign = "center";
                ctx.fillText("EV CHARGE", w / 2, 38);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 32px monospace"; ctx.fillText("250 kW", w / 2, 82);
            });
            const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: scrTex }));
            scr.position.set(0, 1.42, 0.23);
            const cableCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.45, 1.45, 0), new THREE.Vector3(0.68, 0.95, 0.12), new THREE.Vector3(0.48, 0.48, 0.04)
            ]);
            const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 12, 0.032, 6, false), evDark);
            ev.add(base, pillar, glowRing, scr, cable);
            world.scene.add(ev);
            world.addStaticCircle(6.2, 10.4, 0.65);
        }

        // Two Bruno Simon Smashable Brick Walls (cleanly clear of bleachers & roads!)
        buildBrickWall(world, 10.8, -10.8, -0.35, 5, 3);
        buildBrickWall(world, -10.4, 31.2, 0.18, 4, 3);
    }

    /* ---------- 2. NORTH ZONE — MUSEUM-GRADE PROJECTS PARK ESPLANADE ---------- */
    function buildProjectsPark(world) {
        const textures = world.textures;

        const makePavilionPlinth = (x, z, accentHex, infoTitle, infoSub, infoMetric) => {
            const g = new THREE.Group();
            g.position.set(x, 0, z);
            g.add(textures.createContactAO(4.3, 4.3, 0.54));

            const darkSlate = new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.52, metalness: 0.25 });
            const travertine = new THREE.MeshStandardMaterial({
                map: textures.stoneAlbedo, bumpMap: textures.stoneBump, bumpScale: 0.035, color: 0xe2e6ee, roughness: 0.46
            });
            const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.82, 4.02, 0.28, 32), darkSlate);
            step1.position.y = 0.14; step1.receiveShadow = true;
            const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.68, 0.52, 32), travertine);
            step2.position.y = 0.52; step2.castShadow = true; step2.receiveShadow = true;
            const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.30, 0.16, 32), darkSlate);
            topDeck.position.y = 0.84;
            const glowRing = new THREE.Mesh(new THREE.TorusGeometry(3.34, 0.09, 10, 44), new THREE.MeshBasicMaterial({ color: accentHex }));
            glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.90;
            g.add(step1, step2, topDeck, glowRing);

            // 4 Brushed-Steel Architectural Museum Ground Uplight Fixtures aiming up at sculpture!
            const fixMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 });
            const upBulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: accentHex, emissiveIntensity: 0.4 });
            world.lampLights.push({ bulbMat: upBulbMat, glowMesh: null });
            for (let u = 0; u < 4; u++) {
                const ua = (u / 4) * Math.PI * 2 + Math.PI * 0.25;
                const fx = Math.cos(ua) * 3.05, fz = Math.sin(ua) * 3.05;
                const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 10), fixMetal);
                housing.position.set(fx, 1.00, fz);
                housing.lookAt(0, 2.8, 0);
                housing.rotateX(Math.PI / 2);
                const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), upBulbMat);
                lens.position.y = 0.125; lens.rotation.x = -Math.PI / 2;
                housing.add(lens);
                g.add(housing);
            }

            // Curved Architectural Museum Info Stand right in front-right of each plinth!
            const stand = new THREE.Group();
            stand.position.set(2.95, 0, 2.75);
            stand.rotation.y = -0.35;
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), darkSlate);
            leg.position.y = 0.675; leg.castShadow = true;
            const cardTex = textures.makeCanvasTexture(320, 176, (ctx, w, h) => {
                ctx.fillStyle = "#0c1424"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#" + accentHex.toString(16).padStart(6, "0");
                ctx.fillRect(0, 0, w, 14);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 28px Poppins, sans-serif";
                ctx.fillText(infoTitle, 18, 56);
                ctx.fillStyle = "#94a3b8"; ctx.font = "600 18px Poppins, sans-serif";
                ctx.fillText(infoSub, 18, 92);
                ctx.fillStyle = "#" + accentHex.toString(16).padStart(6, "0");
                ctx.font = "700 22px Poppins, sans-serif";
                ctx.fillText(infoMetric, 18, 142);
            });
            const plaque = new THREE.Mesh(
                new THREE.BoxGeometry(2.1, 1.15, 0.10),
                [darkSlate, darkSlate, darkSlate, darkSlate, new THREE.MeshBasicMaterial({ map: cardTex }), darkSlate]
            );
            plaque.position.set(0, 1.48, 0.06);
            plaque.rotation.x = -0.45;
            plaque.castShadow = true;
            stand.add(leg, plaque);
            g.add(stand);

            world.scene.add(g);
            world.addStaticCircle(x, z, 3.8);
            return g;
        };

        // 1. Tumor Growth Surrogate — TubeGeometry 3D Double Helix + Live ODE vs AI Curve Display
        {
            const p = world.data.projects[0];
            const plinth = makePavilionPlinth(p.monumentPos.x, p.monumentPos.z, 0x38bdf8, "Tumor ODE AI", "PyTorch Surrogate", "1,800× Speedup · 99.5%");

            const helix = new THREE.Group();
            helix.position.y = 1.2;
            const ptsA = [], ptsB = [];
            const rungMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.22 });
            const matA = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, roughness: 0.18, metalness: 0.35 });
            const matB = new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0x831843, roughness: 0.18, metalness: 0.35 });

            for (let i = 0; i <= 24; i++) {
                const t = i / 24;
                const y = t * 5.2;
                const ang = t * Math.PI * 3.4;
                const r = 1.22;
                ptsA.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
                ptsB.push(new THREE.Vector3(-Math.cos(ang) * r, y, -Math.sin(ang) * r));
                if (i % 2 === 1) {
                    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, r * 2, 8), rungMat);
                    rung.position.set(0, y, 0);
                    rung.rotation.z = Math.PI / 2;
                    rung.rotation.y = -ang;
                    helix.add(rung);
                    const n1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), matA);
                    n1.position.copy(ptsA[i]);
                    const n2 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), matB);
                    n2.position.copy(ptsB[i]);
                    helix.add(n1, n2);
                }
            }
            const strandA = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 48, 0.12, 10, false), matA);
            strandA.castShadow = true;
            const strandB = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 48, 0.12, 10, false), matB);
            strandB.castShadow = true;
            helix.add(strandA, strandB);
            plinth.add(helix);

            // Orbiting Neural Signal Orbs
            const pulseOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
            plinth.add(pulseOrb);

            world.animatedObjects.push(t => {
                helix.rotation.y = t * 0.78;
                pulseOrb.position.set(Math.cos(t * 2.2) * 2.15, 3.6 + Math.sin(t * 1.6) * 1.3, Math.sin(t * 2.2) * 2.15);
            });
            world.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.75, 0x0ea5e9, p.title, "project", p.id);
            world.addLabel(p.id, p.shortTitle, "Python · Neural Net", p.monumentPos.x, 7.6, p.monumentPos.z, "#38bdf8", "project", p.id);
        }

        // 2. Brain MRI Classification — Clinical Siemens-Style MRI Scanner + Operator Console + Holographic Brain
        {
            const p = world.data.projects[1];
            const plinth = makePavilionPlinth(p.monumentPos.x, p.monumentPos.z, 0x818cf8, "Brain MRI ML", "SVM + Image Vision", "94.4% CV Accuracy");

            const shellMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.1, clearcoat: 0.85 });
            const trimBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.3 });

            // Sculpted MRI Gantry Arch + Support Base
            const gantryBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.45), shellMat);
            gantryBase.position.set(0, 1.35, 0); gantryBase.castShadow = true;
            const gantry = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.48, 20, 40), shellMat);
            gantry.position.y = 3.35; gantry.castShadow = true;
            const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.08, 12, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            innerHalo.position.y = 3.35;
            const outerAccent = new THREE.Mesh(new THREE.TorusGeometry(2.48, 0.07, 10, 40), trimBlue);
            outerAccent.position.y = 3.35;
            plinth.add(gantryBase, gantry, innerHalo, outerAccent);

            // Sliding Motorized Patient Couch
            const bedPed = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 1.4), shellMat);
            bedPed.position.set(0, 1.38, 1.45);
            const bedTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.18, 3.2), trimBlue);
            bedTop.position.set(0, 1.98, 1.05); bedTop.castShadow = true;
            plinth.add(bedPed, bedTop);

            // Multi-lobed Translucent Holographic Brain + Sweeping Laser Scan Slice
            const brain = new THREE.Group();
            brain.position.y = 3.35;
            const brainMat = new THREE.MeshStandardMaterial({
                color: 0x818cf8, emissive: 0x3730a3, roughness: 0.26, metalness: 0.28, flatShading: true
            });
            [
                [-0.42, 0.16, 0.10, 0.56], [0.42, 0.16, 0.10, 0.56],
                [-0.36, 0.38, -0.34, 0.42], [0.36, 0.38, -0.34, 0.42],
                [-0.30, -0.18, 0.36, 0.40], [0.30, -0.18, 0.36, 0.40],
                [0, -0.36, -0.25, 0.34]
            ].forEach(([bx, by, bz, r]) => {
                const lobe = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), brainMat);
                lobe.position.set(bx, by, bz); lobe.castShadow = true;
                brain.add(lobe);
            });
            plinth.add(brain);

            const scanPlane = new THREE.Mesh(
                new THREE.CircleGeometry(1.54, 32),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.30, side: THREE.DoubleSide })
            );
            scanPlane.position.y = 3.35;
            plinth.add(scanPlane);

            world.animatedObjects.push(t => {
                brain.rotation.y = t * 0.72;
                brain.position.y = 3.35 + Math.sin(t * 2.0) * 0.15;
                scanPlane.position.z = Math.sin(t * 2.3) * 0.95;
                bedTop.position.z = 1.05 + Math.sin(t * 0.85) * 0.22;
            });

            world.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.75, 0x818cf8, p.title, "project", p.id);
            world.addLabel(p.id, p.shortTitle, "94.4% SVM Accuracy", p.monumentPos.x, 7.0, p.monumentPos.z, "#818cf8", "project", p.id);
        }

        // 3. Red Wine Quality ML — Oak Barrel, LatheGeometry Bordeaux Bottle & Crystal Wine Glass + 3D Histogram
        {
            const p = world.data.projects[2];
            const plinth = makePavilionPlinth(p.monumentPos.x, p.monumentPos.z, 0xf43f5e, "Red Wine ML", "11 Lab Features", "Test RMSE: 0.6658");

            // Smooth LatheGeometry Bordeaux Wine Bottle!
            const bottlePts = [
                new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.68, 0.0),
                new THREE.Vector2(0.70, 0.12), new THREE.Vector2(0.70, 2.35),
                new THREE.Vector2(0.65, 2.65), new THREE.Vector2(0.42, 2.95),
                new THREE.Vector2(0.24, 3.22), new THREE.Vector2(0.22, 4.18),
                new THREE.Vector2(0.26, 4.24), new THREE.Vector2(0.26, 4.34),
                new THREE.Vector2(0.18, 4.34)
            ];
            const bottleMat = new THREE.MeshPhysicalMaterial({
                color: 0x26040e, roughness: 0.10, metalness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.05
            });
            const bottle = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 28), bottleMat);
            bottle.position.set(-1.18, 0.92, 0.15);
            bottle.castShadow = true;

            const wineLabelTex = textures.makeCanvasTexture(256, 128, (ctx, w, h) => {
                ctx.fillStyle = "#fdf8f0"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "#9f1239"; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
                ctx.fillStyle = "#881337"; ctx.font = "800 28px Georgia, serif"; ctx.textAlign = "center";
                ctx.fillText("VINHO TINTO", w / 2, 52);
                ctx.fillStyle = "#334155"; ctx.font = "600 18px Poppins, sans-serif";
                ctx.fillText("ML RMSE 0.6658", w / 2, 92);
            });
            const bLabel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.715, 0.715, 1.05, 28, 1, true),
                new THREE.MeshStandardMaterial({ map: wineLabelTex, roughness: 0.65 })
            );
            bLabel.position.set(-1.18, 2.22, 0.15);
            const foil = new THREE.Mesh(
                new THREE.CylinderGeometry(0.25, 0.245, 0.56, 20),
                new THREE.MeshStandardMaterial({ color: 0xe11d48, metalness: 0.55, roughness: 0.24 })
            );
            foil.position.set(-1.18, 4.98, 0.15);
            plinth.add(bottle, bLabel, foil);

            // Smooth LatheGeometry Crystal Wine Goblet + Deep Ruby Wine Inside!
            const glassPts = [
                new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.42, 0.02),
                new THREE.Vector2(0.08, 0.10), new THREE.Vector2(0.055, 1.15),
                new THREE.Vector2(0.18, 1.28), new THREE.Vector2(0.54, 1.62),
                new THREE.Vector2(0.56, 2.02), new THREE.Vector2(0.46, 2.42)
            ];
            const crystalMat = new THREE.MeshPhysicalMaterial({
                color: 0xffffff, roughness: 0.06, metalness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.52, side: THREE.DoubleSide
            });
            const goblet = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 24), crystalMat);
            goblet.position.set(0.05, 0.92, 1.25);
            const wineLiquid = new THREE.Mesh(
                new THREE.SphereGeometry(0.49, 20, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
                new THREE.MeshPhysicalMaterial({ color: 0x9f1239, roughness: 0.1, clearcoat: 0.9 })
            );
            wineLiquid.position.set(0.05, 2.66, 1.25);
            plinth.add(goblet, wineLiquid);

            // Aged Oak Wine Barrel + Chemistry Erlenmeyer Flask (Lab + Vineyard storytelling!)
            const barrelOak = new THREE.MeshStandardMaterial({
                map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, color: 0x7c4520, roughness: 0.78
            });
            const barrelIron = new THREE.MeshStandardMaterial({ color: 0x1e242e, metalness: 0.85, roughness: 0.32 });
            const barrel = new THREE.Group();
            barrel.position.set(-1.32, 1.48, -1.35);
            const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 1.12, 16), barrelOak);
            bBody.castShadow = true;
            barrel.add(bBody);
            [-0.36, 0.0, 0.36].forEach(hy => {
                const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 16), barrelIron);
                hoop.position.y = hy;
                barrel.add(hoop);
            });
            plinth.add(barrel);

            const flask = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 16), crystalMat);
            flask.position.set(-0.22, 1.28, -1.45);
            const flaskLiq = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.32, 14), new THREE.MeshPhysicalMaterial({ color: 0xbe123c, roughness: 0.15 }));
            flaskLiq.position.set(-0.22, 1.10, -1.45);
            plinth.add(flask, flaskLiq);

            // Animated 3D ML Quality Histogram Bars
            const barCols = [0xfb7185, 0xf43f5e, 0xe11d48, 0xbe123c];
            const bars = [];
            [1.3, 2.2, 3.1, 4.0].forEach((h, i) => {
                const bar = new THREE.Mesh(
                    new THREE.BoxGeometry(0.48, h, 0.48),
                    new THREE.MeshStandardMaterial({ color: barCols[i], roughness: 0.25, metalness: 0.28 })
                );
                bar.position.set(0.52 + i * 0.58, 0.92 + h / 2, 0.35 - i * 0.30);
                bar.castShadow = true;
                plinth.add(bar);
                bars.push({ mesh: bar, baseH: h, phase: i * 0.8 });
            });
            world.animatedObjects.push(t => {
                bars.forEach(b => {
                    const s = 0.91 + Math.sin(t * 2.2 + b.phase) * 0.10;
                    b.mesh.scale.y = s;
                    b.mesh.position.y = 0.92 + (b.baseH * s) / 2;
                });
            });

            world.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.75, 0xf43f5e, p.title, "project", p.id);
            world.addLabel(p.id, p.shortTitle, "Python · Data Science", p.monumentPos.x, 6.4, p.monumentPos.z, "#fb7185", "project", p.id);
        }

        // 4. SetBro — Titanium Smartphone Monument + Olympic Squat/Barbell Rack + Chrome Dumbbell
        {
            const p = world.data.projects[3];
            const plinth = makePavilionPlinth(p.monumentPos.x, p.monumentPos.z, 0x34d399, "SetBro App", "C# · .NET 9 MAUI", "Android & Windows");

            const chrome = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.94, roughness: 0.12 });
            const rubber = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.72 });
            const emerald = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b, roughness: 0.26 });

            const phoneTex = textures.makeCanvasTexture(220, 400, (ctx, w, h) => {
                ctx.fillStyle = "#0b1120"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#10b981"; ctx.fillRect(0, 0, w, 68);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 32px Poppins, sans-serif";
                ctx.fillText("SetBro", 24, 46);
                [
                    { n: "Bench Press", s: "4 × 8 · 85 kg", c: "#34d399" },
                    { n: "Back Squat",  s: "4 × 6 · 115 kg", c: "#38bdf8" },
                    { n: "Pull-Ups",    s: "4 × 10 · BW", c: "#fbbf24" }
                ].forEach((ex, idx) => {
                    const y = 92 + idx * 96;
                    ctx.fillStyle = "#162032"; ctx.fillRect(16, y, w - 32, 76);
                    ctx.fillStyle = ex.c; ctx.fillRect(16, y, 7, 76);
                    ctx.fillStyle = "#ffffff"; ctx.font = "700 18px Poppins, sans-serif";
                    ctx.fillText(ex.n, 34, y + 32);
                    ctx.fillStyle = "#94a3b8"; ctx.font = "600 15px Poppins, sans-serif";
                    ctx.fillText(ex.s, 34, y + 58);
                });
            });
            const phone = new THREE.Mesh(
                new THREE.BoxGeometry(1.85, 3.35, 0.18),
                [chrome, chrome, chrome, chrome, new THREE.MeshBasicMaterial({ map: phoneTex }), rubber]
            );
            phone.position.set(-1.05, 2.75, -0.35);
            phone.rotation.y = 0.26;
            phone.castShadow = true;
            plinth.add(phone);

            // Mini Olympic Barbell Rack with Color-Coded Bumper Plates
            const rack = new THREE.Group();
            rack.position.set(1.05, 0.92, -0.65);
            [-0.75, 0.75].forEach(rx => {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), rubber);
                post.position.set(rx, 0.95, 0); post.castShadow = true;
                rack.add(post);
            });
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 12), chrome);
            bar.rotation.z = Math.PI / 2; bar.position.y = 1.65;
            rack.add(bar);
            [
                [-1.08, 0.52, 0x2563eb], [-0.94, 0.44, 0xfacc15],
                [ 1.08, 0.52, 0x2563eb], [ 0.94, 0.44, 0xfacc15]
            ].forEach(([px, rad, col]) => {
                const plate = new THREE.Mesh(
                    new THREE.CylinderGeometry(rad, rad, 0.12, 20),
                    new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
                );
                plate.rotation.z = Math.PI / 2; plate.position.set(px, 1.65, 0); plate.castShadow = true;
                rack.add(plate);
            });
            plinth.add(rack);

            // Cast-Iron Kettlebells + Weight Bench completing the SetBro Gym Pavilion!
            const kbMat = new THREE.MeshStandardMaterial({ color: 0x161b26, metalness: 0.65, roughness: 0.42 });
            [[-1.65, 1.15, 0.24, 0x34d399], [-1.15, 1.52, 0.19, 0x38bdf8]].forEach(([kx, kz, kr, ringCol]) => {
                const kb = new THREE.Mesh(new THREE.SphereGeometry(kr, 12, 10), kbMat);
                kb.position.set(kx, 0.92 + kr * 0.88, kz); kb.castShadow = true;
                const handleK = new THREE.Mesh(new THREE.TorusGeometry(kr * 0.62, kr * 0.16, 8, 14, Math.PI), kbMat);
                handleK.position.set(kx, 0.92 + kr * 1.62, kz);
                const kBand = new THREE.Mesh(new THREE.TorusGeometry(kr * 0.88, 0.025, 6, 14), new THREE.MeshBasicMaterial({ color: ringCol }));
                kBand.rotation.x = Math.PI / 2; kBand.position.set(kx, 0.92 + kr * 0.88, kz);
                plinth.add(kb, handleK, kBand);
            });
            const gymBench = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 1.48), rubber);
            gymBench.position.set(1.05, 1.44, 0.62); gymBench.castShadow = true;
            const benchLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.50, 1.05), chrome);
            benchLeg.position.set(1.05, 1.18, 0.62);
            plinth.add(gymBench, benchLeg);

            // Orbiting Chrome Dumbbell
            const db = new THREE.Group();
            db.position.set(0.85, 3.3, 0.75);
            db.rotation.z = 0.32;
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 2.1, 14), chrome);
            handle.rotation.z = Math.PI / 2; handle.castShadow = true;
            db.add(handle);
            [-0.86, -0.65, 0.65, 0.86].forEach((x, idx) => {
                const rad = (idx === 0 || idx === 3) ? 0.48 : 0.62;
                const plate = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.16, 20), idx % 2 === 0 ? emerald : rubber);
                plate.rotation.z = Math.PI / 2; plate.position.x = x; plate.castShadow = true;
                db.add(plate);
            });
            plinth.add(db);

            world.animatedObjects.push(t => {
                db.rotation.y = t * 0.92;
                db.position.y = 3.3 + Math.sin(t * 2.3) * 0.18;
            });

            world.addTriggerPad(p.id, p.padPos.x, p.padPos.z, 2.75, 0x10b981, p.title, "project", p.id);
            world.addLabel(p.id, p.shortTitle, "C# · .NET MAUI", p.monumentPos.x, 6.4, p.monumentPos.z, "#34d399", "project", p.id);
        }
    }

    /* ---------- 3. EAST ZONE — WORK EXPERIENCE CORPORATE CAMPUS + LIVE SPEED CAMERA TRAP ---------- */
    function buildWorkBoulevard(world) {
        const textures = world.textures;
        const windowGlowMats = [];
        world.buildingWindowMats = windowGlowMats;

        const makeOfficeWinMat = (hex = 0xffe4a8) => {
            const m = new THREE.MeshStandardMaterial({
                color: 0x1e3a5f,
                emissive: hex,
                emissiveIntensity: 0.12,
                roughness: 0.12,
                metalness: 0.65
            });
            windowGlowMats.push(m);
            return m;
        };

        // 1. evosoft Hungary Kft. — Glass-and-Steel R&D Building + Siemens SINAMICS Test Rig (41, -12)
        {
            const g = new THREE.Group();
            g.position.set(41, 0, -12);
            g.add(textures.createContactAO(3.6, 3.2, 0.56, true));

            const steel = new THREE.MeshStandardMaterial({
                color: 0x2b394d, bumpMap: textures.brushedBump, bumpScale: 0.02, roughness: 0.30, metalness: 0.72
            });
            const winMat = makeOfficeWinMat(0x7dd3fc);
            const cab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 7.2, 4.8), steel);
            cab.position.y = 3.6; cab.castShadow = true; cab.receiveShadow = true;
            g.add(cab);

            // Illuminated Top Architectural Accent Strip
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.24, 4.9), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
            stripe.position.y = 7.05;
            g.add(stripe);

            // True Recessed Architectural Curtain-Wall Glass Bays + Aluminum Mullions + Glass Entrance Canopy!
            const mullionMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.25 });
            const glassPaneMat = new THREE.MeshPhysicalMaterial({
                color: 0x16324f, emissive: 0x7dd3fc, emissiveIntensity: 0.16,
                roughness: 0.08, metalness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.04
            });
            world.buildingWindowMats.push(glassPaneMat);
            [-2.42, 2.42].forEach(wz => {
                const dir = Math.sign(wz);
                for (let row = 0; row < 2; row++) {
                    for (let col = 0; col < 3; col++) {
                        const wx = -1.5 + col * 1.5, wy = 2.6 + row * 2.2;
                        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.32), glassPaneMat);
                        pane.position.set(wx, wy, wz);
                        if (wz < 0) pane.rotation.y = Math.PI;
                        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 0.16), mullionMat);
                        sill.position.set(wx, wy - 0.68, wz + dir * 0.06);
                        const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.14), mullionMat);
                        frameL.position.set(wx - 0.61, wy, wz + dir * 0.05);
                        g.add(pane, sill, frameL);
                    }
                }
            });
            // Cantilevered Glass Entrance Canopy over West Front Entrance
            const canopyGlass = new THREE.Mesh(
                new THREE.BoxGeometry(1.35, 0.08, 3.1),
                new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.52 })
            );
            canopyGlass.position.set(-3.25, 2.55, 0);
            g.add(canopyGlass);

            // Branded Illuminated evosoft Logo Facade Banner (facing West toward road!)
            const evoTex = textures.makeFramedAssetTexture(
                "assets/evosoft.jpg", 320, 120,
                (ctx, w, h) => {
                    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = "#009999"; ctx.font = "800 50px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.fillText("evosoft", w / 2, h / 2);
                },
                { pad: 8, bg: "#ffffff", fit: "contain", scale: 1.2 }
            );
            const evoBoard = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, 1.45, 3.6),
                [steel, new THREE.MeshBasicMaterial({ map: evoTex }), steel, steel, steel, steel]
            );
            evoBoard.position.set(-2.66, 6.1, 0);
            g.add(evoBoard);

            // Siemens SINAMICS Live Test Automation Oscilloscope Screen
            const scrTex = textures.makeCanvasTexture(320, 190, (ctx, w, h) => {
                ctx.fillStyle = "#061523"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
                ctx.fillStyle = "#34d399"; ctx.font = "800 30px Poppins, sans-serif"; ctx.fillText("SINAMICS DRIVE", 22, 48);
                ctx.fillStyle = "#38bdf8"; ctx.font = "700 22px monospace"; ctx.fillText("C# SUITE: 148/148 ✓", 22, 92);
                // Sine waveform
                ctx.strokeStyle = "#34d399"; ctx.lineWidth = 3.5; ctx.beginPath();
                for (let x = 22; x < w - 22; x += 4) {
                    const y = 144 + Math.sin(x * 0.08) * 22;
                    if (x === 22) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
            });
            const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9), new THREE.MeshBasicMaterial({ map: scrTex }));
            screen.position.set(-2.62, 3.8, 0); screen.rotation.y = -Math.PI / 2;
            g.add(screen);

            // Industrial Cooling Louvers + Blinking Status LEDs
            for (let v = 0; v < 4; v++) {
                const louver = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
                louver.position.set(-2.62, 0.9 + v * 0.34, 0);
                g.add(louver);
            }
            const leds = [];
            [0x22c55e, 0x38bdf8, 0x22c55e].forEach((col, i) => {
                const led = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: col }));
                led.position.set(-2.64, 2.45, -0.8 + i * 0.8);
                g.add(led); leds.push(led);
            });

            // Rooftop Architectural Bitumen Membrane, 4-Sided Parapet Coping Walls, Access Hatch, Solar Panels & Servo Rotor!
            const roofBitMat = new THREE.MeshStandardMaterial({
                map: textures.rooftopBitumenAlbedo, normalMap: textures.rooftopBitumenNormal, normalScale: new THREE.Vector2(0.9, 0.9),
                color: 0xb0b8c4, roughness: 0.88
            });
            const parapetMat = new THREE.MeshStandardMaterial({ color: 0x38465a, metalness: 0.6, roughness: 0.36 });
            const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(5.04, 0.14, 4.64), roofBitMat);
            roofSlab.position.y = 7.22; roofSlab.receiveShadow = true;
            g.add(roofSlab);
            [[0, -2.36, 5.26, 0.34, 0.16], [0, 2.36, 5.26, 0.34, 0.16], [-2.56, 0, 0.16, 0.34, 4.86], [2.56, 0, 0.16, 0.34, 4.86]].forEach(([px, pz, sx, sy, sz]) => {
                const pw = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), parapetMat);
                pw.position.set(px, 7.36, pz); pw.castShadow = true;
                g.add(pw);
            });
            const roofHatch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.95), parapetMat);
            roofHatch.position.set(1.55, 7.46, 0.0); roofHatch.castShadow = true;
            g.add(roofHatch);

            const solarMat = new THREE.MeshPhysicalMaterial({ color: 0x0c2461, metalness: 0.65, roughness: 0.15, clearcoat: 0.9 });
            [-1.35, 1.35].forEach(sz => {
                const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.5), solarMat);
                panel.position.set(1.35, 7.62, sz); panel.rotation.z = 0.25;
                g.add(panel);
            });
            const rotor = new THREE.Group();
            rotor.position.set(-0.7, 7.75, 0);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.48, 20), new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.72, roughness: 0.22 }));
            const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 0.36), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.85, roughness: 0.2 }));
            const b2 = b1.clone(); b2.rotation.y = Math.PI / 2;
            rotor.add(hub, b1, b2);
            g.add(rotor);

            world.animatedObjects.push(t => {
                rotor.rotation.y = t * 2.4;
                leds.forEach((l, i) => { l.visible = Math.sin(t * 5 + i * 1.4) > -0.35; });
            });
            world.scene.add(g);
            world.addStaticBox(41, -12, 2.8, 2.6);
        }

        // 2. Szerencsejáték Zrt. — Emerald & Gold Architectural Pavilion + Kinetic Lottery Sphere (41, 0)
        {
            const g = new THREE.Group();
            g.position.set(41, 0, 0);
            g.add(textures.createContactAO(3.6, 3.6, 0.54));

            const darkRim = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 0.30, 28), new THREE.MeshStandardMaterial({ color: 0x16241b, roughness: 0.52 }));
            darkRim.position.y = 0.15;
            const ped = new THREE.Mesh(
                new THREE.CylinderGeometry(2.65, 3.05, 1.35, 28),
                new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, color: 0xe6ece8, roughness: 0.42 })
            );
            ped.position.y = 0.85; ped.castShadow = true; ped.receiveShadow = true;
            const goldBand = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.10, 10, 36), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.16 }));
            goldBand.rotation.x = Math.PI / 2; goldBand.position.y = 1.50;
            g.add(darkRim, ped, goldBand);

            // Branded Szerencsejáték Zrt. Plaque on Pedestal Front
            const szTex = textures.makeFramedAssetTexture(
                "assets/SzerencsejatekZrt.jpg", 256, 128,
                (ctx, w, h) => {
                    ctx.fillStyle = "#10200b"; ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = "#4ade80"; ctx.font = "800 22px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.fillText("SZERENCSEJÁTÉK ZRT.", w / 2, h / 2 + 6);
                },
                { pad: 4, bg: "#10200b", fit: "cover" }
            );
            const szSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.15), new THREE.MeshBasicMaterial({ map: szTex }));
            szSign.position.set(-2.95, 0.88, 0);
            szSign.rotation.y = -Math.PI / 2;
            g.add(szSign);

            // Rotating Sculpted 4-Leaf Jewel-Toned sRGB Emerald & Gold-Rimmed Clover!
            const clover = new THREE.Group();
            clover.position.y = 4.18;
            const goldRimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.92, roughness: 0.16 });
            const leafMat = new THREE.MeshPhysicalMaterial({
                map: textures.emeraldLacquerAlbedo,
                color: 0xffffff,
                emissive: 0x02280f,
                roughness: 0.24,
                metalness: 0.22,
                clearcoat: 0.65,
                clearcoatRoughness: 0.16,
                envMapIntensity: 0.45
            });
            for (let i = 0; i < 4; i++) {
                const a = (i * Math.PI) / 2 + Math.PI / 4;
                const lx = Math.cos(a) * 0.90, ly = Math.sin(a) * 0.90;
                const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 16), leafMat);
                leaf.scale.set(1, 1, 0.42);
                leaf.position.set(lx, ly, 0);
                leaf.castShadow = true;
                const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 8, 24), goldRimMat);
                rim.position.set(lx, ly, 0);
                clover.add(leaf, rim);
            }
            // Sculpted curved golden clover stem!
            const stemCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, -0.35, 0), new THREE.Vector3(0.08, -1.25, 0), new THREE.Vector3(0.45, -2.05, 0)
            ]);
            const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.11, 8, false), goldRimMat);
            const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), goldRimMat);
            clover.add(stem, centerGem);
            g.add(clover);

            // Kinetic Glass Lottery Sphere with Tumbling Balls!
            const globe = new THREE.Mesh(
                new THREE.SphereGeometry(0.82, 18, 14),
                new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.34 })
            );
            globe.position.set(-1.35, 2.32, 1.35);
            g.add(globe);
            const miniBalls = [];
            [0xf43f5e, 0xfbbf24, 0x38bdf8, 0x34d399, 0xc084fc].forEach((c, idx) => {
                const mb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.28 }));
                g.add(mb);
                miniBalls.push({ mesh: mb, phase: idx * 1.25 });
            });

            world.animatedObjects.push(t => {
                clover.rotation.y = t * 0.55;
                clover.position.y = 4.15 + Math.sin(t * 2) * 0.16;
                miniBalls.forEach(mb => {
                    const a = t * 2.8 + mb.phase;
                    mb.mesh.position.set(
                        -1.35 + Math.cos(a) * 0.42,
                        2.32 + Math.sin(a * 1.7) * 0.38,
                        1.35 + Math.sin(a) * 0.42
                    );
                });
            });
            world.scene.add(g);
            world.addStaticCircle(41, 0, 3.15);
        }

        // 3. Danucem Magyarország Kft. — Enterprise IT Operations Data Center + Scanning Satellite Dish (41, 12)
        {
            const g = new THREE.Group();
            g.position.set(41, 0, 12);
            g.add(textures.createContactAO(3.4, 3.0, 0.54, true));

            const concMat = new THREE.MeshStandardMaterial({
                normalMap: textures.corrugatedNormal, normalScale: new THREE.Vector2(1.1, 1.1),
                color: 0x3b485c, roughness: 0.56, metalness: 0.42
            });
            const rackMat = new THREE.MeshStandardMaterial({ color: 0x141c2b, roughness: 0.35, metalness: 0.72 });
            const bldg = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.8, 4.4), concMat);
            bldg.position.y = 2.9; bldg.castShadow = true; bldg.receiveShadow = true;
            g.add(bldg);

            // Industrial Rooftop Chilled-Water Piping (Blue & Yellow!) + Wooden Shipping Pallet beside Loading Bay
            const pipeBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.5 }));
            pipeBlue.rotation.x = Math.PI / 2; pipeBlue.position.set(1.2, 6.08, 0);
            const pipeYel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 10), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.5 }));
            pipeYel.rotation.x = Math.PI / 2; pipeYel.position.set(1.52, 6.06, 0);
            g.add(pipeBlue, pipeYel);

            // Danucem Branded Facade Sign
            const danTex = textures.makeFramedAssetTexture(
                "assets/Danucem_.jpg", 300, 110,
                (ctx, w, h) => {
                    ctx.fillStyle = "#e8e8e8"; ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = "#0f172a"; ctx.font = "800 38px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.fillText("DANUCEM", w / 2, h / 2 + 12);
                },
                { pad: 6, bg: "#e8e8e8", fit: "contain", scale: 1.2 }
            );
            const danSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.15), new THREE.MeshBasicMaterial({ map: danTex }));
            danSign.position.set(-2.33, 5.0, 0); danSign.rotation.y = -Math.PI / 2;
            g.add(danSign);

            // Recessed Glass Server Room Bay with 3 Detailed 42U Server Racks + Animated Blinking LEDs
            const bayBack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 3.4), rackMat);
            bayBack.position.set(-2.28, 2.2, 0);
            g.add(bayBack);
            const srvLeds = [];
            for (let col = -1; col <= 1; col++) {
                for (let row = 0; row < 5; row++) {
                    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.92), new THREE.MeshStandardMaterial({ color: 0x0b1120 }));
                    blade.position.set(-2.34, 0.95 + row * 0.62, col * 1.06);
                    g.add(blade);
                    const led = new THREE.Mesh(
                        new THREE.BoxGeometry(0.18, 0.10, 0.24),
                        new THREE.MeshBasicMaterial({ color: (row + col) % 2 === 0 ? 0x38bdf8 : 0x22c55e })
                    );
                    led.position.set(-2.36, 0.95 + row * 0.62, col * 1.06 - 0.26);
                    g.add(led);
                    srvLeds.push({ mesh: led, phase: row * 1.1 + col * 2.1 });
                }
            }

            // Dark sRGB Bitumen Membrane Roof + 4-Sided Parapet Coping + Safety Railings + Spinning HVAC Chiller Fan!
            const danRoofMat = new THREE.MeshStandardMaterial({
                map: textures.rooftopBitumenAlbedo, normalMap: textures.rooftopBitumenNormal, normalScale: new THREE.Vector2(1.0, 1.0),
                color: 0xa4acb8, roughness: 0.88
            });
            const copingMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.58, roughness: 0.38 });
            const safetyYel = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.3 });
            const roofMembrane = new THREE.Mesh(new THREE.BoxGeometry(4.44, 0.14, 4.24), danRoofMat);
            roofMembrane.position.y = 5.86; roofMembrane.receiveShadow = true;
            g.add(roofMembrane);
            [[0, -2.16, 4.66, 0.34, 0.16], [0, 2.16, 4.66, 0.34, 0.16], [-2.26, 0, 0.16, 0.34, 4.46], [2.26, 0, 0.16, 0.34, 4.46]].forEach(([px, pz, sx, sy, sz]) => {
                const pw = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), copingMat);
                pw.position.set(px, 6.00, pz); pw.castShadow = true;
                g.add(pw);
            });
            // Yellow industrial rooftop safety railing along West edge
            const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.8), safetyYel);
            railTop.position.set(-2.02, 6.54, 0);
            g.add(railTop);
            [-1.8, -0.6, 0.6, 1.8].forEach(rz => {
                const rp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), safetyYel);
                rp.position.set(-2.02, 6.28, rz);
                g.add(rp);
            });

            const hvacBox = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 1.45), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.44 }));
            hvacBox.position.set(-0.95, 6.26, 0.95); hvacBox.castShadow = true;
            const hvacGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 16), rackMat);
            hvacGrille.position.set(-0.95, 6.64, 0.95);
            const hvacFan = new THREE.Group();
            hvacFan.position.set(-0.95, 6.68, 0.95);
            for (let fb = 0; fb < 4; fb++) {
                const fBlade = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.025, 0.12), copingMat);
                fBlade.rotation.y = (fb / 4) * Math.PI;
                hvacFan.add(fBlade);
            }
            g.add(hvacBox, hvacGrille, hvacFan);

            // Wooden Shipping Pallet + Industrial Equipment Crates beside South Loading Bay!
            const palWood = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, color: 0x9c6738, roughness: 0.85 });
            const boxCard = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.88 });
            const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 1.15), palWood);
            pallet.position.set(-1.35, 0.07, 2.95); pallet.receiveShadow = true;
            const cb1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.54), boxCard); cb1.position.set(-1.62, 0.40, 2.92); cb1.castShadow = true;
            const cb2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.48), boxCard); cb2.position.set(-1.04, 0.36, 3.05); cb2.rotation.y = 0.22; cb2.castShadow = true;
            const cb3 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.44), boxCard); cb3.position.set(-1.42, 0.85, 2.94); cb3.rotation.y = -0.18; cb3.castShadow = true;
            g.add(pallet, cb1, cb2, cb3);

            // Rooftop Rotating Parabolic Communications Dish
            const dishGroup = new THREE.Group();
            dishGroup.position.set(0.6, 5.8, -0.8);
            const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10), rackMat);
            dishStem.position.y = 0.55;
            const dishHead = new THREE.Group();
            dishHead.position.y = 1.25;
            const dishBowl = new THREE.Mesh(
                new THREE.SphereGeometry(1.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
                new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.4, side: THREE.DoubleSide })
            );
            dishBowl.rotation.x = Math.PI * 0.72;
            const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), rackMat);
            feedHorn.rotation.x = Math.PI * 0.28;
            feedHorn.position.set(0, 0.3, -0.45);
            dishHead.add(dishBowl, feedHorn);
            dishGroup.add(dishStem, dishHead);
            g.add(dishGroup);

            world.animatedObjects.push(t => {
                dishHead.rotation.y = Math.sin(t * 0.55) * 1.1;
                hvacFan.rotation.y = t * 6.2;
                srvLeds.forEach(s => { s.mesh.visible = Math.sin(t * 6.5 + s.phase) > -0.25; });
            });
            world.scene.add(g);
            world.addStaticBox(41, 12, 2.5, 2.4);
        }

        // 4. Three Tall Branded Corporate Flagpoles (clear of Work trigger pad sightline!)
        const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 });
        [
            [36.8, -16.8, "#0284c7", "#ffffff", "evosoft"],
            [37.2, -6.2,  "#059669", "#fef08a", "SZJ ZRT"],
            [37.4, 16.4,  "#d97706", "#ffffff", "DANUCEM"]
        ].forEach(([fx, fz, bg, fg, label], idx) => {
            const fgGrp = new THREE.Group();
            fgGrp.position.set(fx, 0, fz);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 6.4, 8), poleMat);
            pole.position.y = 3.2; pole.castShadow = true;
            const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.18 }));
            finial.position.y = 6.45;
            const fTex = textures.makeCanvasTexture(192, 96, (ctx, w, h) => {
                ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "rgba(255,255,255,0.12)";
                for (let s = 0; s < 4; s++) ctx.fillRect(s * 48, 0, 22, h);
                ctx.fillStyle = fg; ctx.font = "800 30px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText(label, w / 2, h / 2 + 2);
            });
            // Double-faced flag planes so corporate typography reads cleanly left-to-right from BOTH sides (never mirrored!)
            const flagGroup = new THREE.Group();
            flagGroup.position.set(0, 5.75, 0);
            const fMat = new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.65 });
            const flagF = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.95, 8, 2), fMat);
            flagF.position.set(0.91, 0, 0.008);
            const flagB = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.95, 8, 2), fMat);
            flagB.position.set(0.91, 0, -0.008); flagB.rotation.y = Math.PI;
            flagGroup.add(flagF, flagB);
            fgGrp.add(pole, finial, flagGroup);
            world.scene.add(fgGrp);
            world.addStaticCircle(fx, fz, 0.28);
            world.animatedObjects.push(t => {
                flagGroup.rotation.y = Math.sin(t * 2.8 + idx) * 0.24 - 0.35;
            });
        });

        // 5. INTERACTIVE ROADSIDE SPEED CAMERA RADAR TRAP (East Avenue: x = 19.5, z = -4.9)!!
        const trap = new THREE.Group();
        trap.position.set(19.5, 0, -4.9);
        const trapMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
        const trapPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.6, 10), trapMetal);
        trapPole.position.y = 1.8; trapPole.castShadow = true;
        const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.88, 0.62), trapMetal);
        camBox.position.y = 3.6; camBox.castShadow = true;
        const flashLensMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const flashLens = new THREE.Mesh(new THREE.CircleGeometry(0.20, 14), flashLensMat);
        flashLens.position.set(0, 3.74, 0.32);

        // Live Updating Digital LED Speed Board mounted on the Speed Trap!
        const speedCanvas = document.createElement("canvas");
        speedCanvas.width = 256; speedCanvas.height = 128;
        const speedCtx = speedCanvas.getContext("2d");
        const speedTex = new THREE.CanvasTexture(speedCanvas);
        speedTex.encoding = THREE.sRGBEncoding;

        world.updateSpeedTrapBoard = (kmh, recordKmh) => {
            speedCtx.fillStyle = "#090f1c";
            speedCtx.fillRect(0, 0, 256, 128);
            speedCtx.strokeStyle = "#f59e0b";
            speedCtx.lineWidth = 6;
            speedCtx.strokeRect(4, 4, 248, 120);
            speedCtx.fillStyle = "#fbbf24";
            speedCtx.font = "700 22px Poppins, sans-serif";
            speedCtx.textAlign = "center";
            speedCtx.fillText("SPEED RADAR", 128, 34);
            speedCtx.fillStyle = kmh > 105 ? "#f43f5e" : "#34d399";
            speedCtx.font = "800 44px monospace";
            speedCtx.fillText(`${kmh} km/h`, 128, 84);
            speedCtx.fillStyle = "#94a3b8";
            speedCtx.font = "600 16px Poppins, sans-serif";
            speedCtx.fillText(`BEST: ${recordKmh} km/h`, 128, 112);
            speedTex.needsUpdate = true;
        };
        world.updateSpeedTrapBoard(0, 0);

        const speedSign = new THREE.Mesh(
            new THREE.BoxGeometry(2.1, 1.05, 0.14),
            [trapMetal, trapMetal, trapMetal, trapMetal, new THREE.MeshBasicMaterial({ map: speedTex }), trapMetal]
        );
        speedSign.position.set(0, 2.55, 0.14);
        speedSign.castShadow = true;

        // Bright camera flash halo sprite
        const flashHaloMat = new THREE.MeshBasicMaterial({
            map: textures.softSprite, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false
        });
        const flashHalo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), flashHaloMat);
        flashHalo.position.set(0, 3.74, 0.45);
        trap.add(trapPole, camBox, flashLens, speedSign, flashHalo);
        world.scene.add(trap);
        world.addStaticCircle(19.5, -4.9, 0.45);
        world.speedTrap = { x: 19.5, z: 0, flashTimer: 0, flashHaloMat, cooldown: 0, bestSpeed: 0 };

        world.addTriggerPad("work", 31, 0, 3.3, 0x10b981, "Work Experience", "section", "work");
        world.addLabel("work", "Work Experience", "evosoft · Szerencsejáték · Danucem", 41, 9.2, -3, "#34d399", "section", "work");

        // 6. ANIMATED AUTONOMOUS CAMPUS DELIVERY DRONE flying gently between evosoft & Projects Park!
        {
            const drone = new THREE.Group();
            const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.75), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.4 }));
            const dPkg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.55), new THREE.MeshStandardMaterial({ color: 0xc28a52, roughness: 0.85 }));
            dPkg.position.y = -0.34;
            const dLed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            dLed.position.set(0, 0.16, 0);
            drone.add(dBody, dPkg, dLed);
            const rotors = [];
            [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]].forEach(([rx, rz]) => {
                const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
                arm.position.set(rx * 0.5, 0.04, rz * 0.5); arm.rotation.y = Math.atan2(rx, rz);
                const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.07), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
                rotor.position.set(rx, 0.12, rz);
                drone.add(arm, rotor); rotors.push(rotor);
            });
            world.scene.add(drone);
            world.animatedObjects.push(t => {
                const a = t * 0.34;
                const x = 18 + Math.cos(a) * 18;
                const z = -19 + Math.sin(a * 2) * 8.5;
                drone.position.set(x, 7.6 + Math.sin(t * 2.2) * 0.45, z);
                drone.rotation.y = -a;
                drone.rotation.z = Math.cos(a) * 0.14;
                rotors.forEach((r, idx) => { r.rotation.y = t * (idx % 2 === 0 ? 28 : -28); });
            });
        }

        // 7. CORPORATE PARKING BAY WITH 2 DETAILED PARKED CAMPUS VEHICLES (x = 34.8 & 38.2, z = -21.2 — clean walkway from evosoft!)
        {
            const bayPad = new THREE.Mesh(
                new THREE.PlaneGeometry(7.2, 4.6),
                new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.85 })
            );
            bayPad.rotation.x = -Math.PI / 2; bayPad.position.set(36.5, 0.025, -21.2); bayPad.receiveShadow = true;
            world.scene.add(bayPad);
            const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.78 });
            [-3.3, 0, 3.3].forEach(lx => {
                const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 4.2), lineMat);
                ln.rotation.x = -Math.PI / 2; ln.position.set(36.5 + lx, 0.032, -21.2);
                world.scene.add(ln);
            });

            const buildParkedCar = (px, pz, rotY, paintHex, isSUV) => {
                const cg = new THREE.Group();
                cg.position.set(px, 0, pz); cg.rotation.y = rotY;
                cg.add(textures.createContactAO(1.15, 2.25, 0.65));

                const paint = new THREE.MeshPhysicalMaterial({ color: paintHex, metalness: 0.55, roughness: 0.20, clearcoat: 0.92, envMapIntensity: 0.82 });
                const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1526, roughness: 0.08, clearcoat: 1.0, metalness: 0.25 });
                const darkM = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.78 });
                const alloy = new THREE.MeshStandardMaterial({ color: 0xd4dce8, metalness: 0.88, roughness: 0.2 });

                const bodyH = isSUV ? 0.64 : 0.52;
                const body = new THREE.Mesh(new THREE.BoxGeometry(1.72, bodyH, 3.82), paint);
                body.position.y = 0.34 + bodyH * 0.5; body.castShadow = true; body.receiveShadow = true;
                const cabH = isSUV ? 0.58 : 0.46;
                const cabLen = isSUV ? 2.25 : 1.85;
                const cab = new THREE.Mesh(new THREE.BoxGeometry(1.48, cabH, cabLen), glass);
                cab.position.set(0, 0.34 + bodyH + cabH * 0.46, isSUV ? 0.22 : 0.14); cab.castShadow = true;
                const roof = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.07, cabLen - 0.18), paint);
                roof.position.set(0, 0.34 + bodyH + cabH * 0.94, isSUV ? 0.22 : 0.14);

                // Headlights & Taillights
                const hlMat = new THREE.MeshBasicMaterial({ color: 0xe6f4ff });
                const tlMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
                [-0.62, 0.62].forEach(lx => {
                    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.05), hlMat);
                    hl.position.set(lx, 0.62, -1.92);
                    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.05), tlMat);
                    tl.position.set(lx, 0.64, 1.92);
                    cg.add(hl, tl);
                });
                // 4 Wheels with alloy rims
                [[-0.86, -1.16], [0.86, -1.16], [-0.86, 1.16], [0.86, 1.16]].forEach(([wx, wz]) => {
                    const wr = isSUV ? 0.36 : 0.32;
                    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.24, 16), darkM);
                    tire.rotation.z = Math.PI / 2; tire.position.set(wx, wr, wz); tire.castShadow = true;
                    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, 0.26, 12), alloy);
                    rim.rotation.z = Math.PI / 2; rim.position.set(wx, wr, wz);
                    cg.add(tire, rim);
                });
                cg.add(body, cab, roof);
                world.scene.add(cg);
                world.addStaticBox(px, pz, 1.0, 2.05);
            };
            buildParkedCar(34.9, -21.2, 0.06, 0x9aa8ba, false);   // Metallic Silver Hatchback
            buildParkedCar(38.1, -21.2, -0.05, 0x162b4d, true);   // Deep Midnight-Blue SUV
        }
    }

    /* ---------- 4. WEST ZONE — ABOUT ME ALPINE STUDIO & NEO-CLASSICAL EDUCATION CAMPUS ---------- */
    function buildAboutAndEducation(world) {
        const textures = world.textures;

        /* === A) ABOUT ME: ALPINE MOUNTAIN PEAK, CRACKLING CAMPFIRE & TIMBER DEV STUDIO (-39, -10) === */
        {
            const g = new THREE.Group();
            g.position.set(-39, 0, -10);
            g.add(textures.createContactAO(6.6, 6.6, 0.54));

            const darkEdge = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.3, 0.28, 32), new THREE.MeshStandardMaterial({ color: 0x243042, roughness: 0.65 }));
            darkEdge.position.y = 0.14;
            const base = new THREE.Mesh(
                new THREE.CylinderGeometry(5.6, 6.0, 0.56, 32),
                new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, bumpMap: textures.stoneBump, bumpScale: 0.04, color: 0xb0bac8, roughness: 0.72 })
            );
            base.position.y = 0.46; base.receiveShadow = true;
            g.add(darkEdge, base);

            // Multi-Peaked Sculpted Alpine Mountain Range + COZY TIMBER A-FRAME ALPINE CABIN WITH RISING CHIMNEY SMOKE!
            const mtnMat = new THREE.MeshStandardMaterial({
                map: textures.graniteAlbedo,
                normalMap: textures.graniteNormal, normalScale: new THREE.Vector2(1.2, 1.2),
                color: 0xaab4c2, roughness: 0.90, flatShading: true
            });
            const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.55, flatShading: true });
            [
                [-1.75, 3.6, -1.6, 2.75, 5.8, 7, 1.15, 2.3],
                [ 1.05, 2.65, -2.5, 2.0, 4.0, 6, 0.82, 1.55]
            ].forEach(([mx, my, mz, mr, mh, seg, cr, ch]) => {
                const pk = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, seg), mtnMat);
                pk.position.set(mx, my, mz); pk.castShadow = true; pk.receiveShadow = true;
                const cap = new THREE.Mesh(new THREE.ConeGeometry(cr, ch, seg), snowMat);
                cap.position.set(mx, my + mh * 0.5 - ch * 0.48, mz);
                g.add(pk, cap);
            });

            // Cozy Timber-and-Glass Alpine A-Frame Hiking Cabin nestled at (-2.75, 0.74, 1.15)!
            const cabin = new THREE.Group();
            cabin.position.set(-2.75, 0.74, 1.15);
            cabin.rotation.y = 0.72;
            const cabWood = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, color: 0x7c4622, roughness: 0.78 });
            const cabRoofMat = new THREE.MeshStandardMaterial({ map: textures.roofTileAlbedo, normalMap: textures.roofTileNormal, roughness: 0.78 });
            const cabWinMat = new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffa726, emissiveIntensity: 1.15, roughness: 0.15 });
            world.buildingWindowMats.push(cabWinMat);

            const aShape = new THREE.Shape();
            aShape.moveTo(-1.35, 0); aShape.lineTo(1.35, 0); aShape.lineTo(0, 2.65); aShape.closePath();
            const cabGeo = new THREE.ExtrudeGeometry(aShape, { depth: 2.35, bevelEnabled: false });
            cabGeo.center();
            const cabCore = new THREE.Mesh(cabGeo, cabWood);
            cabCore.position.y = 1.32; cabCore.castShadow = true; cabCore.receiveShadow = true;
            // Steep pitched tiled roof planes overhanging the A-frame
            [-0.78, 0.78].forEach(rx => {
                const roofP = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 2.75), cabRoofMat);
                roofP.position.set(rx, 1.36, 0); roofP.rotation.z = Math.sign(rx) * 0.47; roofP.castShadow = true;
                cabin.add(roofP);
            });
            // Warm glowing panoramic Swiss chalet window with dark timber cross-mullion bars!
            const cabGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.12), cabWinMat);
            cabGlass.position.set(0, 0.88, 1.19);
            const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.16, 0.06), cabWood);
            mulV.position.set(0, 0.88, 1.21);
            const mulH = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.06), cabWood);
            mulH.position.set(0, 0.92, 1.21);
            const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, normalMap: textures.stoneNormal, color: 0x94a3b8 }));
            chimney.position.set(0.65, 2.35, -0.45); chimney.castShadow = true;
            cabin.add(cabCore, cabGlass, mulV, mulH, chimney);

            // Gently rising animated chimney wood-smoke puffs!
            const smokePuffs = [];
            const smokeMat = new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xe2e8f0, transparent: true, opacity: 0.42, depthWrite: false });
            for (let s = 0; s < 5; s++) {
                const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), smokeMat);
                cabin.add(sp); smokePuffs.push({ mesh: sp, phase: s * 0.2 });
            }
            world.animatedObjects.push(t => {
                smokePuffs.forEach(s => {
                    const p = (t * 0.38 + s.phase) % 1;
                    s.mesh.position.set(0.65 + Math.sin(t + s.phase * 6) * 0.25 + p * 0.55, 3.12 + p * 2.1, -0.45 + p * 0.3);
                    s.mesh.scale.setScalar(0.55 + p * 1.45);
                });
            });
            g.add(cabin);

            // Cozy Crackling Stone Campfire Ring with Flickering Flame & Rising Ember Sparks!
            const fireGroup = new THREE.Group();
            fireGroup.position.set(-1.1, 0.74, 2.85);
            for (let s = 0; s < 8; s++) {
                const a = (s / 8) * Math.PI * 2;
                const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mtnMat);
                st.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
                fireGroup.add(st);
            }
            const logMat = new THREE.MeshStandardMaterial({ color: 0x4a2912, roughness: 0.9 });
            for (let l = 0; l < 3; l++) {
                const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 6), logMat);
                log.rotation.z = Math.PI / 2; log.rotation.y = l * 1.05; log.position.y = 0.12;
                fireGroup.add(log);
            }
            const flameOuter = new THREE.Mesh(
                new THREE.ConeGeometry(0.32, 0.88, 7),
                new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
            );
            flameOuter.position.y = 0.52;
            const flameInner = new THREE.Mesh(
                new THREE.ConeGeometry(0.18, 0.54, 6),
                new THREE.MeshBasicMaterial({ color: 0xfef08a })
            );
            flameInner.position.y = 0.40;
            const fireGlow = new THREE.Mesh(
                new THREE.CircleGeometry(2.2, 20),
                new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xff7b29, transparent: true, opacity: 0.34, depthWrite: false })
            );
            fireGlow.rotation.x = -Math.PI / 2; fireGlow.position.y = 0.03;
            fireGroup.add(flameOuter, flameInner, fireGlow);
            g.add(fireGroup);

            world.animatedObjects.push(t => {
                const fl = 0.85 + Math.sin(t * 14) * 0.15 + Math.cos(t * 23) * 0.10;
                flameOuter.scale.set(0.92 + Math.sin(t * 11) * 0.12, fl, 0.92 + Math.cos(t * 13) * 0.12);
                flameInner.scale.setScalar(0.88 + Math.sin(t * 17) * 0.18);
                fireGlow.material.opacity = (world.theme === "night" ? 0.58 : 0.28) * fl;
            });

            // Modern Timber Developer Desk + Dual Curved Ultrawide Monitors + Steaming Coffee Mug
            const deskWood = new THREE.MeshStandardMaterial({
                map: textures.woodPlankAlbedo, color: 0x854921, roughness: 0.65
            });
            const deskGrp = new THREE.Group();
            deskGrp.position.set(1.95, 0.74, 1.35);
            deskGrp.rotation.y = Math.PI / 2 - 0.38;
            const dTop = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 1.35), deskWood);
            dTop.position.y = 1.15; dTop.castShadow = true;
            [-1.2, 1.2].forEach(lx => {
                const dl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.1), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
                dl.position.set(lx, 0.575, 0);
                deskGrp.add(dl);
            });
            const monTex = textures.makeCanvasTexture(320, 160, (ctx, w, h) => {
                ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#8b5cf6"; ctx.fillRect(0, 0, w, 24);
                ctx.fillStyle = "#38bdf8"; ctx.font = "700 22px monospace"; ctx.fillText("model.fit(X_train);", 16, 64);
                ctx.fillStyle = "#34d399"; ctx.fillText("val_acc: 0.995 ✓", 16, 100);
                ctx.fillStyle = "#fbbf24"; ctx.fillText("// C# · Python · AI", 16, 136);
            });
            const mon = new THREE.Mesh(
                new THREE.BoxGeometry(2.35, 1.25, 0.12),
                new THREE.MeshStandardMaterial({ map: monTex, emissiveMap: monTex, emissive: 0x6080cc, emissiveIntensity: 0.55 })
            );
            mon.position.set(0, 2.02, -0.2); mon.castShadow = true;
            const kbd = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.38), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
            kbd.position.set(0, 1.27, 0.25);
            const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
            mug.position.set(0.95, 1.35, 0.25);
            deskGrp.add(dTop, mon, kbd, mug);
            g.add(deskGrp);

            // Real Illuminated Studio Photo Gallery Wall (aboutme.jpg + vs.jpg meme!)
            const galTex = textures.makeFramedAssetTexture(
                world.data.profile.aboutPhoto, 256, 300,
                (ctx, w, h) => {
                    ctx.fillStyle = "#162032"; ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = "#a78bfa"; ctx.font = "800 28px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.fillText("ABOUT ME", w / 2, h / 2);
                },
                { pad: 10, bg: "#162032", fit: "cover", alignY: 0.2 }
            );
            const memeTex = textures.makeFramedAssetTexture(
                world.data.profile.memePhoto, 240, 180,
                (ctx, w, h) => {
                    ctx.fillStyle = "#162032"; ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = "#38bdf8"; ctx.font = "700 24px monospace";
                    ctx.textAlign = "center"; ctx.fillText("VS SAID NO", w / 2, h / 2);
                },
                { pad: 8, bg: "#0f172a", fit: "cover" }
            );
            const frmMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
            const galFrame = new THREE.Mesh(
                new THREE.BoxGeometry(1.75, 2.05, 0.14),
                [frmMat, frmMat, frmMat, frmMat, new THREE.MeshBasicMaterial({ map: galTex }), frmMat]
            );
            galFrame.position.set(2.95, 2.15, -1.65);
            galFrame.rotation.y = Math.PI / 2 - 0.55;
            galFrame.castShadow = true;

            const memeFrame = new THREE.Mesh(
                new THREE.BoxGeometry(1.55, 1.18, 0.12),
                [frmMat, frmMat, frmMat, frmMat, new THREE.MeshBasicMaterial({ map: memeTex }), frmMat]
            );
            memeFrame.position.set(1.25, 1.65, 3.65);
            memeFrame.rotation.y = 0.28;
            memeFrame.castShadow = true;
            g.add(galFrame, memeFrame);

            world.scene.add(g);
            world.addStaticCircle(-39, -10, 5.8);
            world.addTriggerPad("about", -29, -8, 3.2, 0xa78bfa, "About Me", "section", "about");
            world.addLabel("about", "About Me", "Intro · AI & Hiking · Studio", -39, 7.6, -10, "#a78bfa", "section", "about");
        }

        /* === B) EDUCATION CAMPUS: NEO-CLASSICAL ÓBUDA UNIVERSITY + WORKING CLOCK PEDIMENT (-39, +12) === */
        {
            const g = new THREE.Group();
            g.position.set(-39, 0, 12);
            g.add(textures.createContactAO(4.8, 4.4, 0.56, true));

            const travertine = new THREE.MeshStandardMaterial({
                map: textures.stoneAlbedo, bumpMap: textures.stoneBump, bumpScale: 0.04, color: 0xebe3d2, roughness: 0.56
            });
            const navy = new THREE.MeshStandardMaterial({ color: 0x152850, roughness: 0.40, metalness: 0.25 });
            const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.18 });
            const winWarm = new THREE.MeshStandardMaterial({ color: 0x2a3b58, emissive: 0xffd080, emissiveIntensity: 0.32, roughness: 0.18, metalness: 0.4 });
            world.buildingWindowMats.push(winWarm);

            // Grand Stepped Classical Entrance
            const step1 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 7.4), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
            step1.position.y = 0.14;
            const step2 = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.42, 6.9), travertine);
            step2.position.y = 0.48; step2.receiveShadow = true;
            const step3 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 6.4), travertine);
            step3.position.y = 0.82; step3.receiveShadow = true;
            g.add(step1, step2, step3);

            // Main Classical Hall Body + Warm Arched Windows
            const hall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.0, 5.2), travertine);
            hall.position.set(-0.6, 2.95, 0); hall.castShadow = true; hall.receiveShadow = true;
            g.add(hall);
            [-1.4, 0, 1.4].forEach(wz => {
                const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.88), winWarm);
                win.position.set(1.82, 3.0, wz);
                g.add(win);
            });

            // 6 Fluted Ionic Columns along Front East Portico & Corners
            [[2.75, -2.35], [2.75, -0.8], [2.75, 0.8], [2.75, 2.35], [-2.75, -2.35], [-2.75, 2.35]].forEach(([cx, cz]) => {
                const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 0.76), travertine);
                cBase.position.set(cx, 1.12, cz);
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 3.65, 16), travertine);
                shaft.position.set(cx, 3.05, cz); shaft.castShadow = true;
                const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.26, 0.82), travertine);
                cap.position.set(cx, 4.95, cz);
                g.add(cBase, shaft, cap);
            });

            // Entablature Roof Slab + Carved Triangular Pediment with REAL-TIME WORKING CLOCK!
            const architrave = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.56, 6.2), navy);
            architrave.position.y = 5.34; architrave.castShadow = true;
            const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(7.05, 0.14, 6.35), gold);
            goldTrim.position.y = 5.66;
            g.add(architrave, goldTrim);

            // Triangular Classical Pediment + Authentic Overlapping Clay/Slate Tiled Roof Slopes + Oak Portico Doors!
            const pedShape = new THREE.Shape();
            pedShape.moveTo(-3.1, 0); pedShape.lineTo(3.1, 0); pedShape.lineTo(0, 1.65); pedShape.closePath();
            const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 6.6, bevelEnabled: false });
            pedGeo.center();
            const pediment = new THREE.Mesh(pedGeo, travertine);
            pediment.rotation.y = Math.PI / 2;
            pediment.position.set(0, 6.45, 0);
            pediment.castShadow = true;
            g.add(pediment);

            const uniRoofMat = new THREE.MeshStandardMaterial({
                map: textures.roofTileAlbedo, normalMap: textures.roofTileNormal, normalScale: new THREE.Vector2(1.1, 1.1),
                color: 0x8f5b4a, roughness: 0.78
            });
            [-1.62, 1.62].forEach(rz => {
                const rSlope = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.18, 3.65), uniRoofMat);
                rSlope.position.set(0, 6.52, rz);
                rSlope.rotation.x = Math.sign(rz) * 0.49;
                rSlope.castShadow = true;
                g.add(rSlope);
            });

            // Carved Oak Double Entrance Doors + Brass Wall Sconces inside the Portico
            const oakDoor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 1.55), new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, color: 0x5c3318, roughness: 0.68 }));
            oakDoor.position.set(1.83, 2.2, 0);
            g.add(oakDoor);
            [-1.12, 1.12].forEach(sz => {
                const sconceMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffa726, emissiveIntensity: 1.1 });
                const sc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), sconceMat);
                sc.position.set(1.92, 2.85, sz);
                g.add(sc);
                world.lampLights.push({ bulbMat: sconceMat, glowMesh: null });
            });

            // Real-Time Working Analog Clock mounted right inside the Pediment!
            const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 24), new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
            clockFace.rotation.z = Math.PI / 2;
            clockFace.position.set(3.32, 6.32, 0);
            const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.06, 8, 24), gold);
            clockRim.rotation.y = Math.PI / 2; clockRim.position.set(3.38, 6.32, 0);
            const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), navy);
            hourHand.geometry.translate(0, 0.12, 0);
            hourHand.position.set(3.40, 6.32, 0);
            const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), navy);
            minHand.geometry.translate(0, 0.18, 0);
            minHand.position.set(3.42, 6.32, 0);
            g.add(clockFace, clockRim, hourHand, minHand);

            // Branded Óbuda University & Premontrei Banners flanking the front steps!
            const oeTex = textures.makeFramedAssetTexture(
                "assets/oe.jpg", 200, 140,
                (ctx, w, h) => { ctx.fillStyle = "#152850"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fbbf24"; ctx.font = "800 28px Poppins, sans-serif"; ctx.textAlign = "center"; ctx.fillText("ÓBUDA UNI", w / 2, h / 2 + 8); },
                { pad: 4, bg: "#152850", fit: "contain", scale: 1.15 }
            );
            const prTex = textures.makeFramedAssetTexture(
                "assets/premo.png", 200, 140,
                (ctx, w, h) => { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#152850"; ctx.font = "800 26px Poppins, sans-serif"; ctx.textAlign = "center"; ctx.fillText("PREMONTREI", w / 2, h / 2 + 8); },
                { pad: 10, bg: "#ffffff", fit: "contain", scale: 0.9 }
            );
            [[3.9, -2.5, oeTex], [3.9, 2.5, prTex]].forEach(([bx, bz, tex]) => {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 8), navy);
                post.position.set(bx, 1.4, bz);
                const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.02), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
                sign.position.set(bx + 0.08, 2.15, bz); sign.rotation.y = Math.PI / 2;
                g.add(post, sign);
            });

            // Floating Graduation Mortarboard (rich midnight academic velvet + gold rim & swinging tassel!)
            const cap = new THREE.Group();
            cap.position.y = 8.45;
            const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.74, metalness: 0.12 });
            const skull = new THREE.Mesh(new THREE.CylinderGeometry(1.10, 1.26, 0.85, 20), capMat);
            const board = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.16, 3.45), capMat);
            board.position.y = 0.48; board.rotation.y = Math.PI / 4; board.castShadow = true;
            const goldRim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.06, 3.52), gold);
            goldRim.position.y = 0.43; goldRim.rotation.y = Math.PI / 4;
            const btn = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), gold); btn.position.y = 0.60;
            const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1.45, 8), gold);
            tassel.position.set(1.38, -0.1, 0); tassel.rotation.z = -0.25;
            cap.add(skull, board, goldRim, btn, tassel);
            g.add(cap);

            world.animatedObjects.push(t => {
                cap.rotation.y = t * 0.62;
                cap.position.y = 8.45 + Math.sin(t * 2.0) * 0.22;
                const now = new Date();
                const mAng = -(now.getMinutes() / 60) * Math.PI * 2;
                const hAng = -(((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2;
                minHand.rotation.x = mAng;
                hourHand.rotation.x = hAng;
            });

            world.scene.add(g);
            world.addStaticBox(-39, 12, 4.2, 3.8);
            world.addTriggerPad("education", -29, 12, 3.2, 0xfbbf24, "Education", "section", "education");
            world.addLabel("education", "Education", "Óbuda University · Premontrei", -39, 10.6, 12, "#fbbf24", "section", "education");
        }
    }

    /* ---------- 5. SOUTHEAST ZONE — SKILLS ARENA (Clean Amphitheater Semicircle + 3D Neural Net!) ---------- */
    function buildSkillsArena(world) {
        const textures = world.textures;
        const center = { x: 33.8, z: 35.8 };
        const offsets = [
            { x: -4.2, z: -3.2, col: 0x38bdf8 },
            { x:  1.2, z: -4.8, col: 0x34d399 },
            { x:  4.6, z: -0.6, col: 0xfbbf24 },
            { x:  1.8, z:  4.2, col: 0xc084fc }
        ];
        const pedMat = new THREE.MeshStandardMaterial({
            map: textures.stoneAlbedo, bumpMap: textures.stoneBump, bumpScale: 0.03, color: 0xdce4ee, roughness: 0.42
        });
        const pedRimMat = new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.52 });

        // Helper: Sculpted Toothed Mechanical Gear
        const makeGear = (radius, teeth, mat) => {
            const grp = new THREE.Group();
            const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.22, 10, 24), mat);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.35, radius * 0.35, radius * 0.34, 14), mat);
            hub.rotation.x = Math.PI / 2;
            grp.add(rim, hub);
            for (let k = 0; k < teeth; k++) {
                const a = (k / teeth) * Math.PI * 2;
                const tMesh = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.32, radius * 0.34, radius * 0.34), mat);
                tMesh.position.set(Math.cos(a) * (radius * 1.18), Math.sin(a) * (radius * 1.18), 0);
                tMesh.rotation.z = a;
                grp.add(tMesh);
            }
            return grp;
        };

        offsets.forEach((o, idx) => {
            const px = center.x + o.x, pz = center.z + o.z;
            const g = new THREE.Group();
            g.position.set(px, 0, pz);
            g.add(textures.createContactAO(2.15, 2.15, 0.52));

            const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.98, 0.24, 24), pedRimMat); rim.position.y = 0.12;
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.78, 0.88, 24), pedMat); ped.position.y = 0.58; ped.castShadow = true;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: o.col }));
            ring.rotation.x = Math.PI / 2; ring.position.y = 1.04;
            g.add(rim, ped, ring);

            const sculpture = new THREE.Group();
            sculpture.position.y = 2.85;

            if (idx === 0) {
                // C# Emblem inside Counter-Rotating Cyan Gyro Rings
                const csTex = textures.makeCanvasTexture(256, 256, (ctx, w, h) => {
                    const gr = ctx.createLinearGradient(0, 0, w, h);
                    gr.addColorStop(0, "#0f1e3a"); gr.addColorStop(1, "#1e3a8a");
                    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
                    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 16; ctx.strokeRect(10, 10, w - 20, h - 20);
                    ctx.fillStyle = "#ffffff"; ctx.font = "800 124px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("C#", w / 2, h / 2 + 6);
                });
                const badge = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.95, 0.36), new THREE.MeshStandardMaterial({ map: csTex, roughness: 0.22, metalness: 0.35 }));
                badge.castShadow = true;
                const gyro = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
                sculpture.add(badge, gyro);
                world.animatedObjects.push(t => { gyro.rotation.x = t * 1.4; gyro.rotation.y = t * 0.9; });
            } else if (idx === 1) {
                // 3 Truly Interlocking Meshing Gears!
                const g1 = makeGear(0.76, 10, new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.78, roughness: 0.20 }));
                g1.position.set(-0.45, -0.2, 0);
                const g2 = makeGear(0.52, 8, new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.18 }));
                g2.position.set(0.84, 0.38, 0);
                const g3 = makeGear(0.42, 6, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 }));
                g3.position.set(-0.18, 0.98, 0);
                sculpture.add(g1, g2, g3);
                world.animatedObjects.push(t => {
                    g1.rotation.z = t * 1.2;
                    g2.rotation.z = -t * 1.5 + 0.3;
                    g3.rotation.z = -t * 2.0;
                });
            } else if (idx === 2) {
                // IT Operations: Blade Stack + Orbiting Fiber-Optic Network Globe
                const srvMat = new THREE.MeshStandardMaterial({ color: 0x2a3647, metalness: 0.72, roughness: 0.28 });
                for (let k = 0; k < 3; k++) {
                    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 1.25), srvMat);
                    blade.position.y = -0.68 + k * 0.56; blade.castShadow = true;
                    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
                    dot.position.set(-0.68, -0.68 + k * 0.56, 0.65);
                    sculpture.add(blade, dot);
                }
                const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true }));
                globe.position.y = 1.28;
                sculpture.add(globe);
            } else {
                // AI Tools: Multi-Layer 3D Glowing Neural Network with True 3D Synaptic Filament Tubes!
                const nodeMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x6b21a8, emissiveIntensity: 0.75, roughness: 0.18, metalness: 0.3 });
                const layers = [
                    [[-0.95, 0.58, 0], [-0.95, -0.58, 0]],
                    [[0, 0.82, 0.50], [0, 0, -0.58], [0, -0.82, 0.50]],
                    [[0.95, 0.38, 0], [0.95, -0.38, 0]]
                ];
                layers.forEach(lay => lay.forEach(pt => {
                    const n = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), nodeMat);
                    n.position.set(pt[0], pt[1], pt[2]); n.castShadow = true;
                    sculpture.add(n);
                }));
                const synMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 });
                for (let l = 0; l < layers.length - 1; l++) {
                    layers[l].forEach(p1 => layers[l + 1].forEach(p2 => {
                        const v1 = new THREE.Vector3(...p1), v2 = new THREE.Vector3(...p2);
                        const dist = v1.distanceTo(v2);
                        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, dist, 6), synMat);
                        tube.position.copy(v1).add(v2).multiplyScalar(0.5);
                        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
                        sculpture.add(tube);
                    }));
                }
            }

            g.add(sculpture);
            world.animatedObjects.push(t => {
                sculpture.rotation.y = t * (0.65 + idx * 0.10);
                sculpture.position.y = 2.85 + Math.sin(t * 2.0 + idx) * 0.18;
            });
            world.scene.add(g);
            world.addStaticCircle(px, pz, 1.9);
        });

        world.addTriggerPad("skills", 24, 25, 3.2, 0x60a5fa, "Skills Arena", "section", "skills");
        world.addLabel("skills", "Skills Arena", "C# · Automation · Ops · AI", 33.8, 6.8, 35.8, "#c084fc", "section", "skills");
    }

    /* ---------- 6. SOUTH ZONE — COZY CONTACT LOUNGE WITH CATENARY EDISON STRING LIGHTS ---------- */
    function buildContactLounge(world) {
        const textures = world.textures;
        const g = new THREE.Group();
        g.position.set(0, 0, 38);
        g.add(textures.createContactAO(4.2, 4.2, 0.54));

        // Central Communications Spire with Rotating Dish
        const darkFoot = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.55, 0.30, 28), new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.52 }));
        darkFoot.position.y = 0.15;
        const base = new THREE.Mesh(
            new THREE.CylinderGeometry(2.7, 3.25, 1.05, 28),
            new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, color: 0xe2e8f0, roughness: 0.42 })
        );
        base.position.y = 0.72; base.castShadow = true;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.40, 6.2, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.18 }));
        mast.position.y = 3.9; mast.castShadow = true;
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
        beacon.position.y = 7.2;
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 10, 36), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
        ring1.position.y = 7.2;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.065, 10, 36), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ring2.position.y = 7.2;
        g.add(darkFoot, base, mast, beacon, ring1, ring2);

        // Cozy Warm Catenary Edison Festoon String Lights between 4 Perimeter Timber Posts!!
        const timberMat = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, color: 0x6b3a1e, roughness: 0.8 });
        const wireMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
        const edisonBulbMat = new THREE.MeshStandardMaterial({
            color: 0xfff3c4, emissive: 0xffa726, emissiveIntensity: 0.85, roughness: 0.18
        });
        world.lampLights.push({ bulbMat: edisonBulbMat, glowMesh: null });

        const postPts = [[-5.6, -4.0], [5.6, -4.0], [5.6, 4.2], [-5.6, 4.2]];
        postPts.forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.85, 8), timberMat);
            p.position.set(px, 1.92, pz); p.castShadow = true;
            g.add(p);
            world.addStaticCircle(px, 38 + pz, 0.30);
        });
        const spans = [[0, 1], [1, 2], [2, 3], [3, 0]];
        spans.forEach(([a, b]) => {
            const pA = new THREE.Vector3(postPts[a][0], 3.7, postPts[a][1]);
            const pB = new THREE.Vector3(postPts[b][0], 3.7, postPts[b][1]);
            const mid = pA.clone().lerp(pB, 0.5);
            mid.y -= 0.72; // Natural catenary sag!
            const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
            const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.025, 5, false), wireMat);
            g.add(wire);
            for (let k = 1; k <= 6; k++) {
                const bp = curve.getPoint(k / 7);
                const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), edisonBulbMat);
                bulb.position.set(bp.x, bp.y - 0.12, bp.z);
                // Warm soft glowing volumetric halo sprite around each Edison festoon bulb!
                const halo = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.95, 0.95),
                    new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xffb74d, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide })
                );
                halo.position.set(bp.x, bp.y - 0.12, bp.z);
                g.add(bulb, halo);
            }
        });

        // Physical Bistro Café Tables with Striped European Parasols, Chairs & Warm Table Candles!
        [[-4.4, 1.4, "#db2777", "#fdf2f8"], [4.4, 1.4, "#0284c7", "#f0f9ff"]].forEach(([tx, tz, c1, c2]) => {
            const tbl = new THREE.Group();
            tbl.position.set(tx, 0, tz);
            const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 0.85, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
            stand.position.y = 0.42;
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.08, 18), timberMat);
            top.position.y = 0.86; top.castShadow = true;
            const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
            pPole.position.y = 1.6;
            const stripeTex = textures.makeCanvasTexture(256, 64, (ctx, w, h) => {
                for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 === 0 ? c1 : c2; ctx.fillRect((w / 8) * i, 0, w / 8 + 1, h); }
            });
            const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.55, 12), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.65 }));
            canopy.position.y = 2.75; canopy.castShadow = true;
            // Warm flickering bistro table candle
            const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 8), edisonBulbMat);
            candle.position.set(0.28, 0.96, 0.22);
            // Twin wooden café chairs flanking the table
            [-1.05, 1.05].forEach(cx => {
                const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), timberMat);
                seat.position.set(cx, 0.48, 0);
                const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.44), timberMat);
                back.position.set(cx + Math.sign(cx) * 0.20, 0.72, 0);
                const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
                cLeg.position.set(cx, 0.23, 0);
                tbl.add(seat, back, cLeg);
            });
            tbl.add(stand, top, pPole, canopy, candle);
            g.add(tbl);
            world.addStaticCircle(tx, 38 + tz, 0.85);
        });

        // Iconic Classic Mailbox (Email Totem) at West Entrance of Lounge (-4.4, -3.2)
        const mb = new THREE.Group();
        mb.position.set(-4.4, 0, -3.2);
        const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.16), timberMat); mbPost.position.y = 0.72;
        const mbBox = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 14, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.45, roughness: 0.3 }));
        mbBox.rotation.z = Math.PI / 2; mbBox.rotation.y = Math.PI / 2; mbBox.position.y = 1.52;
        const mbFlag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.16), new THREE.MeshStandardMaterial({ color: 0xf43f5e }));
        mbFlag.position.set(0.36, 1.72, 0.15);
        mb.add(mbPost, mbBox, mbFlag);
        g.add(mb);

        // Cozy Circular Stone Lounge Firepit + Charred Logs + Multi-Tongue Flame + Rising Sparks (4.2, -3.1)!
        const pitGrp = new THREE.Group();
        pitGrp.position.set(4.2, 0, -3.1);
        const pitStone = new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, normalMap: textures.stoneNormal, color: 0x8b95a6, roughness: 0.82 });
        const pitRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.22, 8, 18), pitStone);
        pitRing.rotation.x = Math.PI / 2; pitRing.position.y = 0.20; pitRing.castShadow = true;
        const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 14), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
        emberBed.position.y = 0.12;
        const charredMat = new THREE.MeshStandardMaterial({ color: 0x26150a, roughness: 0.95 });
        for (let l = 0; l < 4; l++) {
            const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.92, 6), charredMat);
            log.position.set(0, 0.22, 0); log.rotation.z = Math.PI * 0.42; log.rotation.y = l * 0.78;
            pitGrp.add(log);
        }
        const pitFlame1 = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.82, 7), new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.90 }));
        pitFlame1.position.set(0, 0.54, 0);
        const pitFlame2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.52, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        pitFlame2.position.set(0.08, 0.46, 0.06);
        const pitSparks = [];
        for (let sp = 0; sp < 4; sp++) {
            const sk = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffb74d }));
            pitGrp.add(sk); pitSparks.push({ mesh: sk, ph: sp * 0.25 });
        }
        const pitGlow = new THREE.Mesh(
            new THREE.CircleGeometry(2.8, 20),
            new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xff7b29, transparent: true, opacity: 0.36, depthWrite: false })
        );
        pitGlow.rotation.x = -Math.PI / 2; pitGlow.position.y = 0.04;
        pitGrp.add(pitRing, emberBed, pitFlame1, pitFlame2, pitGlow);
        g.add(pitGrp);
        world.animatedObjects.push(t => {
            const fl = 0.84 + Math.sin(t * 15) * 0.16 + Math.cos(t * 23) * 0.08;
            pitFlame1.scale.set(0.92 + Math.sin(t * 11) * 0.10, fl, 0.92 + Math.cos(t * 13) * 0.10);
            pitFlame2.scale.setScalar(0.86 + Math.sin(t * 19) * 0.16);
            pitGlow.material.opacity = (world.theme === "night" ? 0.62 : 0.28) * fl;
            pitSparks.forEach(s => {
                const p = (t * 0.85 + s.ph) % 1;
                s.mesh.position.set(Math.sin(t * 3 + s.ph * 12) * 0.28, 0.45 + p * 1.35, Math.cos(t * 2.6 + s.ph * 9) * 0.28);
                s.mesh.scale.setScalar(1.0 - p * 0.75);
            });
        });

        world.animatedObjects.push(t => {
            ring1.rotation.x = t * 1.1; ring1.rotation.y = t * 0.7;
            ring2.rotation.x = -t * 0.8; ring2.rotation.z = t * 0.9;
        });

        world.scene.add(g);
        world.addStaticCircle(0, 38, 3.35);
        world.addTriggerPad("contact", 0, 28, 3.3, 0xf472b6, "Contact Me", "section", "contact");
        world.addLabel("contact", "Contact Me", "Email · LinkedIn · GitHub", 0, 9.4, 38, "#f472b6", "section", "contact");
    }

    /* ---------- 7. FUN ZONE — PRO BOWLING WITH LIVE SCOREBOARD, SOCCER STADIUM, STUNT PARK & SMASHABLES ---------- */
    function buildFunZone(world) {
        const textures = world.textures;

        /* === A) PRO BOWLING ALLEY WITH LATHE PINS & LIVE DIGITAL SCOREBOARD === */
        const pinPts = [
            new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.24, 0.0),
            new THREE.Vector2(0.32, 0.46), new THREE.Vector2(0.28, 0.78),
            new THREE.Vector2(0.15, 1.14), new THREE.Vector2(0.16, 1.32),
            new THREE.Vector2(0.22, 1.48), new THREE.Vector2(0.16, 1.66),
            new THREE.Vector2(0.0, 1.72)
        ];
        const pinGeo = new THREE.LatheGeometry(pinPts, 16);
        const pinTex = textures.makeCanvasTexture(64, 128, (ctx, w, h) => {
            ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#dc2626";
            ctx.fillRect(0, 32, w, 10);
            ctx.fillRect(0, 48, w, 8);
        });
        const pinMat = new THREE.MeshPhysicalMaterial({ map: pinTex, roughness: 0.18, clearcoat: 0.85 });

        [[0], [-0.68, 0.68], [-1.36, 0, 1.36], [-2.04, -0.68, 0.68, 2.04]].forEach((row, rIdx) => {
            row.forEach(dx => {
                const pin = new THREE.Mesh(pinGeo, pinMat);
                pin.position.set(-25 + dx, 0, 32.5 + rIdx * 1.18);
                pin.castShadow = true;
                world.scene.add(pin);
                world.bowlingPins.push(world.addDynamicProp(pin, {
                    radius: 0.36, halfHeight: 0, mass: 0.34, bounciness: 0.52, kind: "pin"
                }));
            });
        });

        // Bowling Alley Backstop Hood + LIVE UPDATING DIGITAL SCOREBOARD!
        const hoodMat = new THREE.MeshStandardMaterial({ color: 0x162032, metalness: 0.55, roughness: 0.38 });
        const hood = new THREE.Group();
        hood.position.set(-25, 0, 39.2);
        const hBack = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.8, 1.4), hoodMat);
        hBack.position.y = 1.4; hBack.castShadow = true;
        hood.add(hBack);

        const bowlCanvas = document.createElement("canvas");
        bowlCanvas.width = 384; bowlCanvas.height = 128;
        const bowlCtx = bowlCanvas.getContext("2d");
        const bowlTex = new THREE.CanvasTexture(bowlCanvas);
        bowlTex.encoding = THREE.sRGBEncoding;

        world.updateBowlingBoard = (knocked) => {
            bowlCtx.fillStyle = "#090f1d"; bowlCtx.fillRect(0, 0, 384, 128);
            bowlCtx.strokeStyle = knocked >= 8 ? "#34d399" : "#fbbf24";
            bowlCtx.lineWidth = 8; bowlCtx.strokeRect(6, 6, 372, 116);
            bowlCtx.fillStyle = "#fbbf24"; bowlCtx.font = "800 28px Poppins, sans-serif";
            bowlCtx.textAlign = "center";
            bowlCtx.fillText(knocked >= 8 ? "★ STRIKE!! ★" : "BOWLING LANE 01", 192, 44);
            bowlCtx.fillStyle = knocked >= 8 ? "#34d399" : "#ffffff";
            bowlCtx.font = "800 46px monospace";
            bowlCtx.fillText(`PINS: ${knocked} / 10`, 192, 100);
            bowlTex.needsUpdate = true;
        };
        world.updateBowlingBoard(0);

        const bowlFaceMat = new THREE.MeshBasicMaterial({ map: bowlTex });
        const bowlBoard = new THREE.Mesh(
            new THREE.BoxGeometry(5.6, 1.85, 0.35),
            [hoodMat, hoodMat, hoodMat, hoodMat, bowlFaceMat, bowlFaceMat]
        );
        bowlBoard.position.set(0, 3.65, -0.3);
        bowlBoard.castShadow = true;
        hood.add(bowlBoard);
        world.scene.add(hood);
        world.addStaticBox(-25, 39.2, 4.1, 0.8);

        // Overhead Illuminated Neon BOWLING Entrance Gantry + Ball-Return Rail & Spare Balls!
        const bGantry = new THREE.Group();
        bGantry.position.set(-25, 0, 21.8);
        [-4.1, 4.1].forEach(gx => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.4, 10), hoodMat);
            col.position.set(gx, 2.2, 0); col.castShadow = true;
            bGantry.add(col);
        });
        const marqTex = textures.makeCanvasTexture(512, 96, (ctx, w, h) => {
            ctx.fillStyle = "#0e1526"; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 7; ctx.strokeRect(6, 6, w - 12, h - 12);
            ctx.fillStyle = "#fef08a"; ctx.font = "800 44px Poppins, sans-serif";
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText("★  STRIKE BOWLING  ★", w / 2, h / 2 + 2);
        });
        const marqBox = new THREE.Mesh(
            new THREE.BoxGeometry(8.6, 1.15, 0.36),
            [hoodMat, hoodMat, hoodMat, hoodMat, new THREE.MeshBasicMaterial({ map: marqTex }), new THREE.MeshBasicMaterial({ map: marqTex })]
        );
        marqBox.position.y = 4.65; marqBox.castShadow = true;
        bGantry.add(marqBox);
        // Hanging warm Edison lane lamps under marquee
        const laneBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffb74d, emissiveIntensity: 0.9 });
        world.lampLights.push({ bulbMat: laneBulbMat, glowMesh: null });
        [-2.2, 0, 2.2].forEach(lx => {
            const lb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), laneBulbMat);
            lb.position.set(lx, 3.96, 0);
            bGantry.add(lb);
        });
        // Side Mechanical Ball Return Rack + 2 Glossy Spare Bowling Balls
        const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 2.2), hoodMat);
        rackBase.position.set(-4.35, 0.31, 3.2); rackBase.castShadow = true;
        [0xe11d48, 0x0ea5e9].forEach((bc, bi) => {
            const sb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), new THREE.MeshPhysicalMaterial({ color: bc, roughness: 0.12, clearcoat: 1.0 }));
            sb.position.set(-4.35, 0.84, 2.65 + bi * 0.72);
            bGantry.add(sb);
        });
        bGantry.add(rackBase);
        world.scene.add(bGantry);
        world.addStaticCircle(-29.1, 21.8, 0.35);
        world.addStaticCircle(-20.9, 21.8, 0.35);

        // Glossy Marbled Bowling Ball
        const bBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.84, 24, 24),
            new THREE.MeshPhysicalMaterial({ color: 0x6d28d9, metalness: 0.65, roughness: 0.12, clearcoat: 1.0 })
        );
        bBall.position.set(-25, 0.84, 24.5); bBall.castShadow = true;
        world.scene.add(bBall);
        world.addDynamicProp(bBall, { radius: 0.84, halfHeight: 0.84, mass: 1.65, bounciness: 0.52, friction: 0.975, kind: "ball" });
        world.addLabel("bowling", "Bowling Alley", "Smash all 10 pins!", -25, 5.6, 38.8, "#fbbf24", "teleport", { x: -25, z: 18, heading: Math.PI });

        /* === B) MINI SOCCER STADIUM (Floodlights, Wooden Bleachers, Goal Net & Live Goal Counter!) === */
        const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.22 });
        const goal = new THREE.Group();
        goal.position.set(-12.75, 0, 26.2);
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.9, 12), postMat); lp.position.set(-2.65, 1.45, 0); lp.castShadow = true;
        const rp = lp.clone(); rp.position.x = 2.65;
        const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 5.5, 12), postMat);
        cb.rotation.z = Math.PI / 2; cb.position.set(0, 2.9, 0); cb.castShadow = true;
        const net = new THREE.Mesh(new THREE.BoxGeometry(5.3, 2.85, 1.75, 10, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.48 }));
        net.position.set(0, 1.42, 0.9);
        goal.add(lp, rp, cb, net);

        // Live Goal Counter Scoreboard mounted above the Soccer Goal!
        const goalCanvas = document.createElement("canvas");
        goalCanvas.width = 256; goalCanvas.height = 96;
        const goalCtx = goalCanvas.getContext("2d");
        const goalTex = new THREE.CanvasTexture(goalCanvas);
        goalTex.encoding = THREE.sRGBEncoding;
        world.goalsScored = 0;
        world.updateSoccerBoard = (goals) => {
            goalCtx.fillStyle = "#091812"; goalCtx.fillRect(0, 0, 256, 96);
            goalCtx.strokeStyle = "#34d399"; goalCtx.lineWidth = 6; goalCtx.strokeRect(4, 4, 248, 88);
            goalCtx.fillStyle = "#34d399"; goalCtx.font = "800 22px Poppins, sans-serif";
            goalCtx.textAlign = "center"; goalCtx.fillText("MINI STADIUM", 128, 32);
            goalCtx.fillStyle = "#ffffff"; goalCtx.font = "800 38px monospace";
            goalCtx.fillText(`GOALS: ${goals}`, 128, 76);
            goalTex.needsUpdate = true;
        };
        world.updateSoccerBoard(0);
        const goalFaceMat = new THREE.MeshBasicMaterial({ map: goalTex });
        const gBoard = new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 1.05, 0.22),
            [hoodMat, hoodMat, hoodMat, hoodMat, goalFaceMat, goalFaceMat]
        );
        gBoard.position.set(0, 3.72, 0.1);
        goal.add(gBoard);
        world.scene.add(goal);
        world.addStaticCircle(-15.4, 26.2, 0.45);
        world.addStaticCircle(-10.1, 26.2, 0.45);
        world.goalBounds = { minX: -15.1, maxX: -10.4, minZ: 25.8, maxZ: 28.0 };

        // 4 Mini Stadium Floodlight Towers + Fluttering Corner Flags
        const flPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
        const cornerFlags = [];
        [[-18.2, 13.4], [-7.3, 13.4], [-18.2, 26.6], [-7.3, 26.6]].forEach(([fx, fz], idx) => {
            const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6), postMat);
            flagPole.position.set(fx, 0.72, fz);
            const flag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.04), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
            flag.position.set(fx + 0.24, 1.28, fz);
            world.scene.add(flagPole, flag);
            cornerFlags.push({ mesh: flag, idx });

            // Floodlight tower slightly outside pitch corners
            const tx = fx + (fx < -12 ? -0.9 : 0.9);
            const tz = fz + (fz < 20 ? -0.8 : 0.8);
            const ft = new THREE.Group();
            ft.position.set(tx, 0, tz);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), flPoleMat);
            pole.position.y = 2.7; pole.castShadow = true;
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.46, 0.28), flPoleMat);
            head.position.y = 5.45;
            head.lookAt(-12.75 - tx, 1.5, 20 - tz);
            const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.3 });
            const face = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.34), bulbMat);
            face.position.z = 0.15;
            head.add(face);
            const pitchGlow = new THREE.Mesh(
                new THREE.CircleGeometry(4.4, 24),
                new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xe0f2fe, transparent: true, opacity: 0.22, depthWrite: false })
            );
            pitchGlow.rotation.x = -Math.PI / 2;
            pitchGlow.position.set((-12.75 - tx) * 0.48, 0.045, (20 - tz) * 0.48);
            ft.add(pole, head, pitchGlow);
            world.scene.add(ft);
            world.addStaticCircle(tx, tz, 0.32);
            world.lampLights.push({ bulbMat, glowMesh: pitchGlow });
        });

        // Mini Stadium Perimeter Sponsor Ad-Boards + Covered Polycarbonate Team Dugout!
        const stadiumAdTex = textures.makeCanvasTexture(512, 64, (ctx, w, h) => {
            ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#34d399"; ctx.fillRect(0, 0, w, 6); ctx.fillRect(0, h - 6, w, 6);
            ctx.fillStyle = "#ffffff"; ctx.font = "800 24px Poppins, sans-serif";
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText("EVOSOFT  ·  C# .NET  ·  ÓBUDA UNI  ·  AI", w / 2, h / 2 + 1);
        });
        const adBoardMat = new THREE.MeshBasicMaterial({ map: stadiumAdTex });
        const westAd = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 11.4), [adBoardMat, flPoleMat, flPoleMat, flPoleMat, flPoleMat, flPoleMat]);
        westAd.position.set(-18.6, 0.36, 20.0); westAd.castShadow = true;
        world.scene.add(westAd);

        const dugout = new THREE.Group();
        dugout.position.set(-19.55, 0, 18.6);
        const dgFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 3.2), flPoleMat);
        dgFrame.position.set(-0.35, 0.68, 0);
        const dgRoof = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.08, 3.3),
            new THREE.MeshPhysicalMaterial({ color: 0x1b3b64, roughness: 0.12, clearcoat: 0.9, transparent: true, opacity: 0.42 })
        );
        dgRoof.position.set(0.05, 1.48, 0); dgRoof.rotation.z = -0.18;
        const dgSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 2.95), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
        dgSeat.position.set(0.05, 0.48, 0);
        dugout.add(dgFrame, dgRoof, dgSeat);
        world.scene.add(dugout);
        world.animatedObjects.push(t => {
            cornerFlags.forEach(cf => { cf.mesh.rotation.y = Math.sin(t * 4.2 + cf.idx) * 0.25; });
        });

        // 3-Tier Wooden Spectator Bleachers along East Sideline (-6.0, 20.0)
        const bleacherWood = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, color: 0x9c6234, roughness: 0.75 });
        const bleachers = new THREE.Group();
        bleachers.position.set(-5.8, 0, 21.8);
        for (let r = 0; r < 3; r++) {
            const tier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 6.2), bleacherWood);
            tier.position.set(r * 0.58, 0.48 + r * 0.46, 0); tier.castShadow = true; tier.receiveShadow = true;
            const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44 + r * 0.46, 0.14), flPoleMat);
            frame.position.set(r * 0.58, (0.44 + r * 0.46) / 2, -2.6);
            const frame2 = frame.clone(); frame2.position.z = 2.6;
            bleachers.add(tier, frame, frame2);
        }
        world.scene.add(bleachers);
        world.addStaticBox(-5.3, 21.8, 1.15, 3.2);

        // Classic Paneled Soccer Ball
        const ballTex = textures.makeCanvasTexture(256, 128, (ctx, w, h) => {
            ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#111827";
            for (let y = 0; y < 4; y++) {
                for (let x = 0; x < 8; x++) {
                    if ((x + y) % 2 === 0) {
                        ctx.beginPath(); ctx.arc(x * 32 + 16, y * 32 + 16, 11, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }
        });
        const sBall = new THREE.Mesh(new THREE.SphereGeometry(0.88, 24, 24), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.36 }));
        sBall.position.set(-12.75, 0.88, 19.8); sBall.castShadow = true;
        world.scene.add(sBall);
        world.soccerBall = world.addDynamicProp(sBall, { radius: 0.88, halfHeight: 0.88, mass: 0.62, bounciness: 0.72, friction: 0.975, kind: "soccer" });

        /* === C) SCAFFOLDED TIMBER & STEEL STUNT JUMP RAMP + GOLDEN BOOST HOOP (17, -15) === */
        const rampTex = textures.makeCanvasTexture(256, 256, (ctx, w, h) => {
            ctx.fillStyle = "#1a2232"; ctx.fillRect(0, 0, w, h);
            const cols = ["#38bdf8", "#34d399", "#fbbf24", "#f43f5e"];
            for (let i = 0; i < 4; i++) {
                const y = 26 + i * 56;
                ctx.fillStyle = cols[i];
                ctx.beginPath();
                ctx.moveTo(w / 2, y); ctx.lineTo(w - 26, y + 36); ctx.lineTo(w - 26, y + 52);
                ctx.lineTo(w / 2, y + 18); ctx.lineTo(26, y + 52); ctx.lineTo(26, y + 36);
                ctx.closePath(); ctx.fill();
            }
            // Side hazard striping
            ctx.fillStyle = "#fbbf24";
            for (let y = 0; y < h; y += 32) {
                ctx.fillRect(0, y, 16, 16);
                ctx.fillRect(w - 16, y, 16, 16);
            }
        });
        const rampGrp = new THREE.Group();
        rampGrp.position.set(17, 0, -15);
        const rampSlope = new THREE.Mesh(
            new THREE.BoxGeometry(5.6, 0.34, 6.4),
            new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.44, metalness: 0.15 })
        );
        rampSlope.position.set(0, 0.92, 0);
        rampSlope.rotation.x = 0.295;
        rampSlope.castShadow = true; rampSlope.receiveShadow = true;
        rampGrp.add(rampSlope);

        // Steel Scaffolding Support Struts under the Stunt Ramp!
        const scaffMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
        [[-2.5, -2.5, 1.78], [2.5, -2.5, 1.78], [-2.5, -0.4, 1.15], [2.5, -0.4, 1.15]].forEach(([sx, sz, sh]) => {
            const strut = new THREE.Mesh(new THREE.BoxGeometry(0.24, sh, 0.24), scaffMat);
            strut.position.set(sx, sh / 2, sz); strut.castShadow = true;
            rampGrp.add(strut);
        });
        // Yellow/Black Side Guide Rails
        [-2.78, 2.78].forEach(rx => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 6.4), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
            rail.position.set(rx, 1.18, 0); rail.rotation.x = 0.295;
            rampGrp.add(rail);
        });
        world.scene.add(rampGrp);

        // Suspended Golden Energy Boost Hoop
        const hoopGroup = new THREE.Group();
        hoopGroup.position.set(17, 4.15, -20.5);
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.17, 14, 40), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, metalness: 0.85, roughness: 0.2 }));
        const innerHoop = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.06, 10, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        hoopGroup.add(hoop, innerHoop);
        world.scene.add(hoopGroup);
        world.animatedObjects.push(t => {
            hoopGroup.scale.setScalar(1 + Math.sin(t * 3.2) * 0.045);
            innerHoop.rotation.z = t * 2.2;
        });
        world.ramps.push({ x: 17, z: -15, hw: 2.8, hd: 3.2, height: 1.98, dirZ: -1 });

        /* === D) TRAFFIC CONES, STRIPED BARRELS, TECH SHIPPING CRATES & PONDSIDE BEACH BALL === */
        const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 });
        const coneBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
        [[7.5, -10], [9.5, -10], [10.5, 7.5], [-10.5, 9.5], [14, -12], [20, -12], [10, 23], [-8, 22]].forEach(([cx, cz]) => {
            const cone = new THREE.Group();
            const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.85), coneBaseMat); b.position.y = 0.06;
            const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 14), coneMat); c.position.y = 0.58; c.castShadow = true;
            const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.24, 14), new THREE.MeshStandardMaterial({ color: 0xffffff })); s.position.y = 0.62;
            cone.add(b, c, s); cone.position.set(cx, 0, cz);
            world.scene.add(cone);
            world.addDynamicProp(cone, { radius: 0.45, halfHeight: 0, mass: 0.28, bounciness: 0.5, kind: "cone" });
        });

        // Striped Motorsport Safety Barrels!
        const barrelTex = textures.makeCanvasTexture(128, 128, (ctx, w, h) => {
            ctx.fillStyle = "#ea580c"; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 28, w, 24); ctx.fillRect(0, 76, w, 24);
        });
        const barrelMat = new THREE.MeshStandardMaterial({ map: barrelTex, roughness: 0.42 });
        [[14.2, 5.4], [15.3, 5.4], [14.75, 6.4], [-11.8, -8.8], [-12.8, -8.8]].forEach(([bx, bz]) => {
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 1.15, 16), barrelMat);
            bar.position.set(bx, 0.575, bz); bar.castShadow = true;
            world.scene.add(bar);
            world.addDynamicProp(bar, { radius: 0.48, halfHeight: 0.575, mass: 0.45, bounciness: 0.48, kind: "barrel" });
        });

        // Stackable Tech Shipping Crates (C#, AI, ML, .NET, QA, V8 — aligned cleanly to terrain!)
        ["C#", "AI", "ML", ".NET", "QA", "V8"].forEach((tag, i) => {
            const cols = ["#38bdf8", "#c084fc", "#34d399", "#fbbf24", "#f43f5e", "#fb923c"];
            const tex = textures.makeCanvasTexture(128, 128, (ctx, w, h) => {
                ctx.fillStyle = "#162032"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = cols[i]; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 40px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(tag, w / 2, h / 2 + 2);
            });
            const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38 }));
            const colIdx = i % 3;
            const rowIdx = Math.floor(i / 3);
            const cx = 16.4 + colIdx * 1.28;
            const cz = 13.8;
            const baseH = Math.max(0, world.getTerrainHeight(cx, cz));
            box.position.set(cx, baseH + 0.56 + rowIdx * 1.14, cz);
            box.castShadow = true;
            world.scene.add(box);
            world.addDynamicProp(box, { radius: 0.62, halfHeight: 0.56, mass: 0.52, bounciness: 0.44, kind: "crate" });
        });

        // Colorful Pondside Beach Ball!
        const beachTex = textures.makeCanvasTexture(180, 90, (ctx, w, h) => {
            const cols = ["#ef4444", "#ffffff", "#38bdf8", "#ffffff", "#facc15", "#ffffff"];
            cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect((w / 6) * i, 0, w / 6 + 1, h); });
        });
        const beachBall = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 20), new THREE.MeshPhysicalMaterial({ map: beachTex, roughness: 0.2, clearcoat: 0.8 }));
        beachBall.position.set(-12.2, 0.72, 8.8); beachBall.castShadow = true;
        world.scene.add(beachBall);
        world.addDynamicProp(beachBall, { radius: 0.72, halfHeight: 0.72, mass: 0.25, bounciness: 0.82, friction: 0.96, kind: "ball" });
    }

    /* ---------- 8. STREET FURNITURE & PERIMETER MOTORSPORT BARRIER WITH SPONSOR BOARDS ---------- */
    function buildStreetFurnitureAndBarrier(world) {
        const textures = world.textures;

        // 1) Ornate European Gooseneck Streetlamps lining avenues & plazas
        [
            [-5.6, -14.5, 0], [5.6, -14.5, Math.PI],
            [-5.6, 15.8, 0],  [5.6, 19.5, Math.PI],
            [11.8, -5.0, -Math.PI / 2], [23.8, -5.0, -Math.PI / 2], [17.8, 5.0, Math.PI / 2],
            [-26.2, -5.0, -Math.PI / 2], [-26.2, 5.0, Math.PI / 2],
            [-14.2, -23.4, Math.PI / 2], [14.2, -23.4, Math.PI / 2],
            [27.2, -9.2, 0], [27.2, 9.2, 0]
        ].forEach(([lx, lz, rot]) => buildGooseneckLamp(world, lx, lz, rot));

        // 2) Botanical Stone-and-Timber Planters around key junctions & plazas
        [
            [11.2, -7.2, 0], [-11.2, -7.2, 0], [11.6, 7.2, 0],
            [-32.8, -1.6, Math.PI / 2], [32.8, -18.5, 0],
            [-14.2, -29.8, 0], [14.2, -29.8, 0], [0, -30.5, 0]
        ].forEach(([fx, fz, rot]) => buildBotanicalPlanter(world, fx, fz, rot));

        // 3) Wooden Park Benches overlooking scenic spots!
        [
            [-8.4, -10.4, 0.35],          // North Plaza Corner
            [8.4, -10.4, -0.35],          // North-East Plaza
            [-33.6, 12.0, Math.PI / 2],   // Education University Courtyard
            [35.2, 4.2, -Math.PI / 2],    // Work Boulevard Terrace
            [-7.2, 34.0, 0.45],           // Contact Lounge Overlook
            [7.2, 34.0, -0.45]
        ].forEach(([bx, bz, rot]) => buildParkBench(world, bx, bz, rot));

        // 3B) SE PLAZA SCULPTED STONE FOUNTAIN COURTYARD & BICYCLE RACK (14.4, 8.6 — fills foreground with European charm!)
        {
            const fg = new THREE.Group();
            fg.position.set(14.4, 0, 8.6);
            fg.add(textures.createContactAO(3.6, 3.6, 0.52));

            const stoneF = new THREE.MeshStandardMaterial({
                map: textures.stoneAlbedo, bumpMap: textures.stoneBump, bumpScale: 0.04, color: 0xdbe2ec, roughness: 0.55
            });
            const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
            const fWaterMat = new THREE.MeshPhysicalMaterial({
                color: 0x1cb5d8, roughness: 0.12, metalness: 0.18, clearcoat: 0.9, transparent: true, opacity: 0.88
            });

            // Circular cobblestone patio pad under the fountain
            const patio = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.55, 0.12, 28), stoneF);
            patio.position.y = 0.06; patio.receiveShadow = true;
            // Lower stone basin wall + water pool
            const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.28, 0.62, 24), stoneF);
            basinOuter.position.y = 0.40; basinOuter.castShadow = true; basinOuter.receiveShadow = true;
            const basinRim = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.14, 10, 28), stoneF);
            basinRim.rotation.x = Math.PI / 2; basinRim.position.y = 0.72;
            const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.98, 0.12, 24), fWaterMat);
            pool.position.y = 0.58;
            // Two-tier carved pedestal spire
            const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 1.15, 16), stoneF); col1.position.y = 1.15; col1.castShadow = true;
            const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.45, 0.34, 20), stoneF); bowl1.position.y = 1.75; bowl1.castShadow = true;
            const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.28, 0.78, 14), stoneF); col2.position.y = 2.25;
            const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), stoneF); topFinial.position.y = 2.68;
            fg.add(patio, basinOuter, basinRim, pool, col1, bowl1, col2, topFinial);

            // Animated shimmering water jet plumes (turn into frozen crystal icicles in Winter!)
            const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
            const jets = [];
            for (let j = 0; j < 6; j++) {
                const a = (j / 6) * Math.PI * 2;
                const jCurve = new THREE.QuadraticBezierCurve3(
                    new THREE.Vector3(0, 2.75, 0),
                    new THREE.Vector3(Math.cos(a) * 0.78, 3.25, Math.sin(a) * 0.78),
                    new THREE.Vector3(Math.cos(a) * 1.38, 0.65, Math.sin(a) * 1.38)
                );
                const jetMesh = new THREE.Mesh(new THREE.TubeGeometry(jCurve, 12, 0.045, 6, false), jetMat);
                fg.add(jetMesh);
                jets.push(jetMesh);
            }
            const splashRing = new THREE.Mesh(
                new THREE.RingGeometry(1.15, 1.55, 24),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
            );
            splashRing.rotation.x = -Math.PI / 2; splashRing.position.y = 0.66;
            fg.add(splashRing);

            world.animatedObjects.push(t => {
                const frozen = world.season === "winter";
                fWaterMat.color.setHex(frozen ? 0x93c5fd : 0x1cb5d8);
                jets.forEach((jm, idx) => {
                    jm.scale.y = frozen ? 0.85 : (0.94 + Math.sin(t * 9 + idx) * 0.08);
                    jm.material.opacity = frozen ? 0.82 : (0.55 + Math.sin(t * 7 + idx) * 0.22);
                });
                splashRing.visible = !frozen;
                if (!frozen) splashRing.scale.setScalar(0.92 + Math.sin(t * 6) * 0.10);
            });

            // Modern Steel Bike Rack + 2 Sculpted Bicycles right beside the Fountain Courtyard!
            const bikeRack = new THREE.Group();
            bikeRack.position.set(-2.9, 0, 2.6);
            bikeRack.rotation.y = 0.4;
            const bikeColors = [0x0ea5e9, 0xf43f5e];
            [-0.45, 0.45].forEach((bx, bi) => {
                const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 16, Math.PI), darkTrim);
                hoop.position.set(bx, 0.05, 0);
                bikeRack.add(hoop);
                // Miniature stylized bicycle leaning in rack
                const bMat = new THREE.MeshStandardMaterial({ color: bikeColors[bi], metalness: 0.6, roughness: 0.28 });
                const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 14), darkTrim);
                w1.rotation.y = Math.PI / 2; w1.position.set(bx + 0.12, 0.28, -0.34);
                const w2 = w1.clone(); w2.position.z = 0.36;
                const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.72), bMat);
                frame.position.set(bx + 0.12, 0.52, 0.02); frame.rotation.x = 0.15;
                const hbar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), darkTrim);
                hbar.position.set(bx + 0.12, 0.70, -0.26);
                bikeRack.add(w1, w2, frame, hbar);
            });
            fg.add(bikeRack);

            // Artisanal Street Espresso & Pastry Cart framed cleanly inside Start Plaza view + Chalkboard Menu & Bistro Stools!
            const cart = new THREE.Group();
            cart.position.set(-1.45, 0, 3.35);
            cart.rotation.y = 0.62;
            const cWood = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, color: 0x7c4420, roughness: 0.72 });
            const cBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 0.92), cWood); cBody.position.y = 0.76; cBody.castShadow = true;
            const cCounter = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.09, 1.05), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
            cCounter.position.y = 1.24;
            [-0.65, 0.65].forEach(wx => {
                const wh = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16), darkTrim);
                wh.position.set(wx, 0.30, 0.48);
                const wh2 = wh.clone(); wh2.position.z = -0.48;
                cart.add(wh, wh2);
            });
            [-0.78, 0.78].forEach(px => {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 6), darkTrim);
                pole.position.set(px, 1.85, 0);
                cart.add(pole);
            });
            const awningTex = textures.makeCanvasTexture(128, 64, (ctx, w, h) => {
                for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 === 0 ? "#b91c1c" : "#fefce8"; ctx.fillRect((w / 8) * i, 0, w / 8 + 1, h); }
            });
            const awning = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.10, 1.35), new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.68 }));
            awning.position.set(0, 2.48, 0.06); awning.rotation.x = 0.15; awning.castShadow = true;
            // Chrome Espresso Machine, Glass Pastry Dome, Rising Steam & Wooden A-Frame Chalkboard Menu!
            const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.36), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 }));
            espresso.position.set(-0.42, 1.48, 0);
            const pastryDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.48 }));
            pastryDome.position.set(0.38, 1.29, 0.05);
            const cartBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffa726, emissiveIntensity: 1.2 });
            const cartBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), cartBulbMat);
            cartBulb.position.set(0, 2.32, 0.25);
            world.lampLights.push({ bulbMat: cartBulbMat, glowMesh: null });

            // A-Frame Chalkboard Menu right beside the Espresso Cart
            const menuTex = textures.makeCanvasTexture(128, 160, (ctx, w, h) => {
                ctx.fillStyle = "#182028"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "#8d5228"; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
                ctx.fillStyle = "#fef08a"; ctx.font = "800 20px Poppins, sans-serif"; ctx.textAlign = "center";
                ctx.fillText("CAFE", w / 2, 42);
                ctx.fillStyle = "#ffffff"; ctx.font = "600 15px Poppins, sans-serif";
                ctx.fillText("Espresso", w / 2, 78);
                ctx.fillText("Cappuccino", w / 2, 106);
                ctx.fillStyle = "#34d399"; ctx.fillText("C# Fuel", w / 2, 136);
            });
            const aBoard = new THREE.Mesh(
                new THREE.BoxGeometry(0.56, 0.82, 0.06),
                [cWood, cWood, cWood, cWood, new THREE.MeshBasicMaterial({ map: menuTex }), cWood]
            );
            aBoard.position.set(1.38, 0.42, 0.35); aBoard.rotation.x = -0.18; aBoard.rotation.y = -0.25; aBoard.castShadow = true;

            // Twin Bar Stools in front of counter
            [-0.45, 0.45].forEach(sx => {
                const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.56, 8), darkTrim);
                sLeg.position.set(sx, 0.28, 0.92);
                const sTop = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.06, 12), cWood);
                sTop.position.set(sx, 0.58, 0.92); sTop.castShadow = true;
                cart.add(sLeg, sTop);
            });

            // Rising hot espresso steam wisp
            const coffeeSteam = new THREE.Mesh(
                new THREE.PlaneGeometry(0.42, 0.42),
                new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false })
            );
            coffeeSteam.position.set(-0.42, 1.85, 0);
            world.animatedObjects.push(t => {
                const p = (t * 0.75) % 1;
                coffeeSteam.position.y = 1.72 + p * 0.58;
                coffeeSteam.scale.setScalar(0.55 + p * 0.85);
                coffeeSteam.material.opacity = (1 - p) * 0.42;
            });

            cart.add(cBody, cCounter, awning, espresso, pastryDome, cartBulb, aBoard, coffeeSteam);
            fg.add(cart);

            world.scene.add(fg);
            world.addStaticCircle(14.4, 8.6, 2.6);
        }

        // 3C) NW LAKESIDE CEDAR OVERLOOK GAZEBO + STEPPING STONES TO PIER (-10.2, -13.8)
        {
            const gz = new THREE.Group();
            gz.position.set(-10.2, 0, -13.8);
            gz.add(textures.createContactAO(2.2, 2.2, 0.5));
            const cedarMat = new THREE.MeshStandardMaterial({
                map: textures.woodPlankAlbedo, bumpMap: textures.woodPlankBump, bumpScale: 0.025, color: 0x8d5228, roughness: 0.76
            });
            const roofShingle = new THREE.MeshStandardMaterial({
                map: textures.roofTileAlbedo, normalMap: textures.roofTileNormal, normalScale: new THREE.Vector2(1.0, 1.0),
                color: 0x7c5442, roughness: 0.78
            });
            const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.98, 0.28, 6), cedarMat);
            deck.position.y = 0.14; deck.receiveShadow = true; deck.castShadow = true;
            gz.add(deck);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 2.55, 8), cedarMat);
                post.position.set(Math.cos(a) * 1.55, 1.45, Math.sin(a) * 1.55); post.castShadow = true;
                gz.add(post);
            }
            const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.25, 6), roofShingle);
            roof.position.y = 3.28; roof.castShadow = true;
            const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(2.22, 0.78, 6), new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.65 }));
            roofSnow.position.y = 3.55;
            world.seasonalSnowMeshes.push(roofSnow);
            const gBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffa726, emissiveIntensity: 0.65 });
            const gLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), gBulbMat);
            gLantern.position.y = 2.45;
            world.lampLights.push({ bulbMat: gBulbMat, glowMesh: null });
            gz.add(roof, roofSnow, gLantern);
            world.scene.add(gz);
            world.addStaticCircle(-10.2, -13.8, 1.9);

            // Stone stepping stones connecting North Avenue -> Gazebo -> Pier
            const stepStone = new THREE.MeshStandardMaterial({ color: 0x9aa5b5, roughness: 0.85 });
            [[-5.6, -13.8], [-6.9, -13.9], [-8.1, -13.8], [-12.1, -13.9]].forEach(([sx, sz]) => {
                const st = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 10), stepStone);
                st.position.set(sx, 0.04, sz); st.receiveShadow = true;
                world.scene.add(st);
            });
        }

        // 3D) NE MEADOW PICNIC GROVE (15.8, -6.8) + SPLIT-RAIL TIMBER PARK FENCES + ROAD INFRASTRUCTURE
        {
            const pg = new THREE.Group();
            pg.position.set(15.8, 0, -6.8);
            pg.rotation.y = 0.25;
            const pWood = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, color: 0x8a5028, roughness: 0.78 });
            const tblTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.05), pWood); tblTop.position.y = 0.78; tblTop.castShadow = true;
            const clothTex = textures.makeCanvasTexture(64, 64, (ctx, w, h) => {
                for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
                    ctx.fillStyle = (x + y) % 2 === 0 ? "#dc2626" : "#ffffff";
                    ctx.fillRect(x * 16, y * 16, 16, 16);
                }
            });
            const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.75 }));
            cloth.position.y = 0.79;
            [-0.78, 0.78].forEach(bz => {
                const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.34), pWood);
                bench.position.set(0, 0.44, bz); bench.castShadow = true;
                pg.add(bench);
            });
            [-0.75, 0.75].forEach(lx => {
                const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 1.65), pWood);
                leg.position.set(lx, 0.38, 0);
                pg.add(leg);
            });
            pg.add(tblTop, cloth);
            world.scene.add(pg);
            world.addStaticCircle(15.8, -6.8, 1.25);

            // Rustic Cedar Split-Rail Park Fences framing scenic meadows & riverbanks
            const buildSplitFence = (x1, z1, x2, z2, panels) => {
                const fg2 = new THREE.Group();
                const dx = x2 - x1, dz = z2 - z1;
                const segLen = Math.hypot(dx, dz) / panels;
                const ang = Math.atan2(-dz, dx);
                for (let i = 0; i <= panels; i++) {
                    const t = i / panels;
                    const px = x1 + dx * t, pz = z1 + dz * t;
                    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.14), pWood);
                    post.position.set(px, 0.48, pz); post.castShadow = true;
                    fg2.add(post);
                    if (i < panels) {
                        const mx = px + (dx / panels) * 0.5, mz = pz + (dz / panels) * 0.5;
                        [0.36, 0.72].forEach(ry => {
                            const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.06, 0.09, 0.06), pWood);
                            rail.position.set(mx, ry, mz); rail.rotation.y = ang;
                            fg2.add(rail);
                        });
                    }
                }
                world.scene.add(fg2);
            };
            buildSplitFence(-12.5, 11.4, -7.2, 11.4, 3);
            buildSplitFence(12.2, -5.2, 19.6, -5.2, 4);
            buildSplitFence(-26.5, -18.5, -22.5, -21.2, 3);

            // Yellow-and-Black Asphalt Speed Bumps before Projects Archway & Work Boulevard!
            const bumpTex = textures.makeCanvasTexture(256, 32, (ctx, w, h) => {
                for (let i = 0; i < 8; i++) {
                    ctx.fillStyle = i % 2 === 0 ? "#facc15" : "#111827";
                    ctx.fillRect((w / 8) * i, 0, w / 8, h);
                }
            });
            const bumpMat = new THREE.MeshStandardMaterial({ map: bumpTex, roughness: 0.65 });
            [[0, -11.4, 6.8, 0], [25.6, 0, 6.0, Math.PI / 2]].forEach(([bx, bz, bw, rot]) => {
                const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, bw, 10, 1, false, 0, Math.PI), bumpMat);
                sb.rotation.z = Math.PI / 2;
                sb.rotation.y = rot;
                sb.position.set(bx, 0.01, bz);
                sb.receiveShadow = true;
                world.scene.add(sb);
            });

            // Authentic European Roadside Speed Limit & Zone Signs ("50" / "P" — true 3D aluminum backing, never mirrored!)
            const signPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 });
            const signBackMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.45 });
            const makeRoadSign = (sx, sz, rotY, type) => {
                const sg = new THREE.Group();
                sg.position.set(sx, 0, sz); sg.rotation.y = rotY;
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.6, 8), signPoleMat);
                pole.position.y = 1.3; pole.castShadow = true;
                const tex = textures.makeCanvasTexture(128, 128, (ctx, w, h) => {
                    ctx.clearRect(0, 0, w, h);
                    if (type === "speed") {
                        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
                        ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 14; ctx.stroke();
                        ctx.fillStyle = "#0f172a"; ctx.font = "800 54px Poppins, sans-serif";
                        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("50", 64, 68);
                    } else {
                        ctx.fillStyle = "#1d4ed8"; ctx.beginPath(); ctx.roundRect(8, 8, 112, 112, 14); ctx.fill();
                        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6; ctx.stroke();
                        ctx.fillStyle = "#ffffff"; ctx.font = "800 72px Poppins, sans-serif";
                        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("P", 64, 68);
                    }
                });
                const backPlate = type === "speed"
                    ? new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 20), signBackMat)
                    : new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.04), signBackMat);
                if (type === "speed") backPlate.rotation.x = Math.PI / 2;
                backPlate.position.set(0, 2.45, 0.04); backPlate.castShadow = true;

                const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
                frontFace.position.set(0, 2.45, 0.068);
                sg.add(pole, backPlate, frontFace);
                world.scene.add(sg);
                world.addStaticCircle(sx, sz, 0.25);
            };
            makeRoadSign(4.9, -10.8, 0, "speed");
            makeRoadSign(13.6, 4.4, Math.PI / 2, "speed");
            makeRoadSign(-4.9, -22.8, 0, "parking");
            makeRoadSign(27.2, 4.4, Math.PI / 2, "parking");

            // Lush Alpha-Cutout Multi-Sprig Organic Shrubs (auto-swaps to snow-dusted foliage + translucent lighting!)
            world.shrubMat = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({
                map: textures.leafClusterTex, alphaTest: 0.34, color: 0x145e24,
                roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.12
            }));
            const shrubDepthMat = new THREE.MeshDepthMaterial({
                depthPacking: THREE.RGBADepthPacking, map: textures.leafClusterTex, alphaTest: 0.36
            });
            const sGeo1 = new THREE.PlaneGeometry(1.38, 1.24);
            const p1 = sGeo1.attributes.position, u1 = sGeo1.attributes.uv, idx1 = sGeo1.index;
            const spArr = [], snArr = [], suArr = [], siArr = [];
            [0, Math.PI * 0.5].forEach((a, k) => {
                const cosA = Math.cos(a), sinA = Math.sin(a), off = k * 4;
                for (let v = 0; v < 4; v++) {
                    const x = p1.getX(v), y = p1.getY(v);
                    spArr.push(x * cosA, y, x * sinA); snArr.push(0, 0.88, 0.48); suArr.push(u1.getX(v), u1.getY(v));
                }
                for (let j = 0; j < idx1.count; j++) siArr.push(idx1.getX(j) + off);
            });
            const shrubCardGeo = new THREE.BufferGeometry();
            shrubCardGeo.setAttribute("position", new THREE.Float32BufferAttribute(spArr, 3));
            shrubCardGeo.setAttribute("normal", new THREE.Float32BufferAttribute(snArr, 3));
            shrubCardGeo.setAttribute("uv", new THREE.Float32BufferAttribute(suArr, 2));
            shrubCardGeo.setIndex(siArr);

            [
                [10.2, 10.6, 0.88], [17.8, 9.2, 0.84], [16.5, 11.6, 0.78],
                [-10.6, 5.8, 0.78], [-11.8, 6.8, 0.68], [7.2, -16.8, 0.82], [-7.4, -17.2, 0.78],
                [24.5, -15.5, 0.90], [25.8, 12.2, 0.86], [-25.5, 14.5, 0.82], [-32.5, 4.8, 0.84],
                [9.5, 34.2, 0.88], [-9.5, 34.2, 0.88]
            ].forEach(([sx, sz, sr], bi) => {
                const bg = new THREE.Group();
                bg.position.set(sx, world.getTerrainHeight(sx, sz), sz);
                bg.add(textures.createContactAO(sr * 1.15, sr * 1.15, 0.46));
                const offsets = [[0, 0.50, 0, 1.05], [0.46, 0.40, 0.24, 0.82], [-0.42, 0.38, -0.22, 0.80], [0.14, 0.42, -0.44, 0.78], [-0.22, 0.44, 0.40, 0.78]];
                offsets.forEach(([ox, oy, oz, osc], k) => {
                    const card = new THREE.Mesh(shrubCardGeo, world.shrubMat);
                    card.position.set(ox * sr, oy * sr, oz * sr);
                    card.rotation.set(((bi + k) % 3 - 1) * 0.20, (bi * 1.7 + k * 1.3), ((bi - k) % 3 - 1) * 0.16);
                    card.scale.setScalar(sr * osc);
                    card.castShadow = true;
                    card.customDepthMaterial = shrubDepthMat;
                    bg.add(card);
                });
                world.scene.add(bg);
            });

            // 3E) EUROPEAN GLASS CAMPUS SHUTTLE STOP (West Side of North Avenue: -6.1, -19.5) + ILLUMINATED WALKWAY BOLLARDS!
            const stop = new THREE.Group();
            stop.position.set(-6.1, 0, -19.5);
            stop.rotation.y = Math.PI / 2;
            stop.add(textures.createContactAO(1.85, 0.95, 0.48, true));
            const stSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.76, roughness: 0.28 });
            const stGlass = new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.42 });
            const stFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.10, 1.45), new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, color: 0xb0bac8, roughness: 0.75 }));
            stFloor.position.y = 0.05; stFloor.receiveShadow = true;
            const stRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.65), stSteel);
            stRoof.position.set(0, 2.45, 0.08); stRoof.castShadow = true;
            const stBack = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.25, 0.06), stGlass);
            stBack.position.set(0, 1.25, -0.58);
            [-1.55, 0, 1.55].forEach(px => {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.4, 0.10), stSteel);
                post.position.set(px, 1.22, -0.58); post.castShadow = true;
                stop.add(post);
            });
            const stBench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.42), pWood);
            stBench.position.set(-0.35, 0.52, -0.25); stBench.castShadow = true;
            // Illuminated Timetable / Campus Map Lightbox on right side of Bus Shelter
            const mapTex = textures.makeCanvasTexture(128, 192, (ctx, w, h) => {
                ctx.fillStyle = "#0b1426"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#0ea5e9"; ctx.fillRect(0, 0, w, 34);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 18px Poppins, sans-serif"; ctx.textAlign = "center";
                ctx.fillText("CAMPUS BUS", w / 2, 23);
                ctx.fillStyle = "#34d399"; ctx.font = "700 14px monospace";
                ctx.fillText("101 ÓBUDA UNI", w / 2, 68);
                ctx.fillStyle = "#fbbf24"; ctx.fillText("202 EVOSOFT", w / 2, 102);
                ctx.fillStyle = "#f472b6"; ctx.fillText("303 PROJECTS", w / 2, 136);
                ctx.fillStyle = "#94a3b8"; ctx.fillText("NEXT: 2 MIN", w / 2, 172);
            });
            const mapBox = new THREE.Mesh(
                new THREE.BoxGeometry(0.14, 1.48, 1.05),
                [new THREE.MeshBasicMaterial({ map: mapTex }), new THREE.MeshBasicMaterial({ map: mapTex }), stSteel, stSteel, stSteel, stSteel]
            );
            mapBox.position.set(1.55, 1.25, -0.02); mapBox.castShadow = true;
            const stBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffe0a0, emissiveIntensity: 0.7 });
            const stStrip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 0.14), stBulbMat);
            stStrip.position.set(0, 2.36, 0.10);
            world.lampLights.push({ bulbMat: stBulbMat, glowMesh: null });
            stop.add(stFloor, stRoof, stBack, stBench, mapBox, stStrip);
            world.scene.add(stop);
            world.addStaticBox(-6.1, -19.5, 0.85, 1.8);

            // Sleek Illuminated Architectural Bollards framing Start Plaza corners & Work Boulevard!
            const bolMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.32 });
            const bolBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb74d, emissiveIntensity: 0.5 });
            world.lampLights.push({ bulbMat: bolBulbMat, glowMesh: null });
            [[-7.4, -7.4], [7.4, -7.4], [-7.4, 7.4], [7.4, 7.4], [35.2, -14.8], [35.2, -4.4], [35.2, 8.8]].forEach(([bx, bz]) => {
                const bg = new THREE.Group();
                bg.position.set(bx, 0, bz);
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.76, 10), bolMat);
                shaft.position.y = 0.38; shaft.castShadow = true;
                const band = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.12, 10), bolBulbMat);
                band.position.y = 0.64;
                const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), bolMat);
                cap.position.y = 0.78;
                bg.add(shaft, band, cap);
                world.scene.add(bg);
            });

            // Sleek European Timber-and-Steel Public Recycling Bins + Street-Name Corner Signpost!
            const binMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.34 });
            [[-9.2, -9.2], [35.2, -9.2]].forEach(([tx, tz]) => {
                const bin = new THREE.Group();
                bin.position.set(tx, 0, tz);
                bin.add(textures.createContactAO(0.45, 0.45, 0.42));
                const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.82, 12), pWood);
                body.position.y = 0.44; body.castShadow = true;
                const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12), binMetal);
                lid.position.y = 0.96; lid.castShadow = true;
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.025, 6, 14), binMetal);
                ring.rotation.x = Math.PI / 2; ring.position.y = 0.74;
                bin.add(body, lid, ring);
                world.scene.add(bin);
                world.addStaticCircle(tx, tz, 0.36);
            });

            // Classic Budapest-Style Blue Enamel Corner Street-Name Post at Start Plaza NE (7.9, -7.9)!
            const stPost = new THREE.Group();
            stPost.position.set(7.9, 0, -7.9);
            const spShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 3.1, 8), bolMat);
            spShaft.position.y = 1.55; spShaft.castShadow = true;
            const makeStreetPlate = (label) => textures.makeCanvasTexture(192, 48, (ctx, w, h) => {
                ctx.fillStyle = "#1d4ed8"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
                ctx.fillStyle = "#ffffff"; ctx.font = "800 18px Poppins, sans-serif";
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText(label, w / 2, h / 2 + 1);
            });
            const pl1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.30, 0.05), new THREE.MeshBasicMaterial({ map: makeStreetPlate("PROJECTS AVE") }));
            pl1.position.set(0.45, 2.95, 0);
            const pl2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.30, 0.05), new THREE.MeshBasicMaterial({ map: makeStreetPlate("WORK BLVD") }));
            pl2.position.set(0, 2.62, 0.45); pl2.rotation.y = Math.PI / 2;
            stPost.add(spShaft, pl1, pl2);
            world.scene.add(stPost);
            world.addStaticCircle(7.9, -7.9, 0.25);
        }

        // 4) Motorsport FIA Red-and-White Perimeter Barrier + Trackside Sponsor Boards (±56)
        const half = 56.0, span = half * 2;
        const barrierTex = textures.makeCanvasTexture(512, 128, (ctx, w, h) => {
            const stripes = 8, sw = w / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? "#dc2626" : "#f8fafc";
                ctx.fillRect(i * sw, 0, sw, h);
                ctx.fillStyle = "rgba(15,23,42,0.34)";
                ctx.fillRect(i * sw, 0, 3, h);
            }
            ctx.fillStyle = "rgba(15,23,42,0.28)";
            ctx.fillRect(0, 0, w, 10);
            ctx.fillRect(0, h - 16, w, 16);
        }, { repeat: [5, 1] });

        const barrierMat = new THREE.MeshStandardMaterial({
            map: barrierTex, bumpMap: textures.stoneBump, bumpScale: 0.02, roughness: 0.46, metalness: 0.1
        });
        const rubberBaseMat = new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.85 });
        const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.38, metalness: 0.72 });
        const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xdc2626, emissiveIntensity: 0.7, roughness: 0.2 });

        const sponsorConfigs = [
            { text: "TAKÁCS RÓBERT · 3D PORTFOLIO", bg: "#0f172a", fg: "#38bdf8" },
            { text: "KOENIGSEGG AGERA RS · V8", bg: "#991b1b", fg: "#ffffff" },
            { text: "EVOSOFT · C# TEST AUTOMATION", bg: "#064e3b", fg: "#34d399" },
            { text: "ÓBUDA UNIVERSITY · CS BSc", bg: "#152850", fg: "#fbbf24" }
        ];

        const group = new THREE.Group();
        [
            { x: 0, z: -half, rotY: 0 },
            { x: 0, z:  half, rotY: Math.PI },
            { x: -half, z: 0, rotY: Math.PI / 2 },
            { x:  half, z: 0, rotY: -Math.PI / 2 }
        ].forEach((s, sIdx) => {
            const sideG = new THREE.Group();
            sideG.position.set(s.x, 0, s.z);
            sideG.rotation.y = s.rotY;

            const foot = new THREE.Mesh(new THREE.BoxGeometry(span, 0.24, 1.12), rubberBaseMat);
            foot.position.y = 0.12; foot.receiveShadow = true;
            const wall = new THREE.Mesh(new THREE.BoxGeometry(span, 1.05, 0.70), barrierMat);
            wall.position.y = 0.74; wall.castShadow = true; wall.receiveShadow = true;
            const topRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.14, 0.34), railSteelMat);
            topRail.position.y = 1.34;
            sideG.add(foot, wall, topRail);

            for (let p = -half + 7; p <= half - 7; p += 14) {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.58, 0.24), railSteelMat);
                post.position.set(p, 0.79, 0);
                const ref = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.28), reflectorMat);
                ref.position.set(p, 1.60, 0);
                sideG.add(post, ref);
            }

            // Trackside Sponsor Billboards perched above the barrier!
            [-26, 26].forEach((bx, bi) => {
                const cfg = sponsorConfigs[(sIdx + bi) % sponsorConfigs.length];
                const bTex = textures.makeCanvasTexture(512, 96, (ctx, w, h) => {
                    ctx.fillStyle = cfg.bg; ctx.fillRect(0, 0, w, h);
                    ctx.strokeStyle = cfg.fg; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
                    ctx.fillStyle = "#ffffff"; ctx.font = "800 28px Poppins, sans-serif";
                    ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.fillText(cfg.text, w / 2, h / 2 + 2);
                });
                const bMesh = new THREE.Mesh(
                    new THREE.BoxGeometry(11.5, 1.45, 0.22),
                    [railSteelMat, railSteelMat, railSteelMat, railSteelMat, new THREE.MeshBasicMaterial({ map: bTex }), railSteelMat]
                );
                bMesh.position.set(bx, 2.08, 0.18);
                bMesh.castShadow = true;
                sideG.add(bMesh);
            });

            group.add(sideG);
        });

        // 4 Motorsport Corner Tire-Stack Bollards
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.88 });
        const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
        [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(([cx, cz]) => {
            const corner = new THREE.Group();
            corner.position.set(cx, 0, cz);
            for (let t = 0; t < 3; t++) {
                const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.44, 18), t === 1 ? redMat : tireMat);
                tire.position.y = 0.22 + t * 0.45; tire.castShadow = true;
                corner.add(tire);
            }
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.65, 14), whiteMat); cap.position.y = 1.65;
            const topDot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), reflectorMat); topDot.position.y = 2.08;
            corner.add(cap, topDot);
            group.add(corner);
        });
        world.scene.add(group);
    }

    window.WorldZones = {
        buildStartPlaza,
        buildProjectsPark,
        buildWorkBoulevard,
        buildAboutAndEducation,
        buildSkillsArena,
        buildContactLounge,
        buildFunZone,
        buildStreetFurnitureAndBarrier
    };
})();
