/* =========================================================
   PHOTOREALISTIC KOENIGSEGG AGERA RS BUILDER
   Clearcoat Metallic Lacquer, Woven 2x2 Carbon, Visible V8
   Engine Bay, Turning Cockpit Steering Wheel, Curved
   Swan-Neck Active Airbrake Wing & Afterburner Flames
   ========================================================= */
(function () {
    window.buildHypercar = function buildHypercar(textures) {
        const carGroup = new THREE.Group();
        carGroup.position.set(0, 0, 7);

        /* Soft ground-hugging contact AO shadow */
        const aoPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(3.25, 5.5),
            new THREE.MeshBasicMaterial({
                map: textures.contactAO,
                transparent: true,
                opacity: 0.82,
                depthWrite: false
            })
        );
        aoPlane.rotation.x = -Math.PI / 2;
        aoPlane.position.y = 0.032;
        carGroup.add(aoPlane);

        const carBody = new THREE.Group();
        carGroup.add(carBody);

        /* ---------- PHYSICAL AUTOMOTIVE MATERIALS (True Linear-HDR Swedish Crimson & Jet Carbon!) ---------- */
        const crimsonPaint = new THREE.MeshPhysicalMaterial({
            color: 0x460102,
            emissive: 0x050000,
            roughness: 0.16,
            metalness: 0.36,
            clearcoat: 1.0,
            clearcoatRoughness: 0.06,
            envMapIntensity: 0.50
        });

        const carbonMat = new THREE.MeshPhysicalMaterial({
            map: textures.carbonAlbedo,
            normalMap: textures.carbonNormal,
            normalScale: new THREE.Vector2(0.75, 0.75),
            color: 0x1a1e26,
            roughness: 0.28,
            metalness: 0.22,
            clearcoat: 0.85,
            clearcoatRoughness: 0.10,
            envMapIntensity: 0.52
        });

        const matteCarbonMat = new THREE.MeshStandardMaterial({
            map: textures.carbonAlbedo,
            bumpMap: textures.carbonBump,
            bumpScale: 0.018,
            color: 0x12151c,
            roughness: 0.62,
            metalness: 0.16,
            envMapIntensity: 0.36
        });

        const pinstripeMat = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.2,
            metalness: 0.45
        });

        const canopyGlass = new THREE.MeshPhysicalMaterial({
            color: 0x03060c,
            roughness: 0.04,
            metalness: 0.18,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
            transparent: true,
            opacity: 0.70,
            envMapIntensity: 1.25
        });

        const engineGlass = new THREE.MeshPhysicalMaterial({
            color: 0x0b1220,
            roughness: 0.07,
            metalness: 0.2,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.44,
            envMapIntensity: 1.2
        });

        const gunmetalMat = new THREE.MeshStandardMaterial({
            color: 0x1b202b,
            roughness: 0.3,
            metalness: 0.72,
            envMapIntensity: 0.85
        });

        const chromeMat = new THREE.MeshStandardMaterial({
            color: 0xd4dce8,
            roughness: 0.14,
            metalness: 0.92,
            envMapIntensity: 1.15
        });

        const titaniumMat = new THREE.MeshStandardMaterial({
            color: 0xa69b8d,
            roughness: 0.24,
            metalness: 0.88,
            envMapIntensity: 1.0
        });

        const goldMat = new THREE.MeshStandardMaterial({
            color: 0xf5c542,
            roughness: 0.18,
            metalness: 0.92,
            envMapIntensity: 1.1
        });

        /* ---------- 1. SCULPTED AERODYNAMIC MONOCOQUE BODY ---------- */
        const bodyShape = new THREE.Shape();
        bodyShape.moveTo(-2.24, 0.22);
        bodyShape.quadraticCurveTo(-2.26, 0.40, -2.06, 0.52);
        bodyShape.bezierCurveTo(-1.72, 0.74, -1.28, 0.83, -0.82, 0.84);
        bodyShape.lineTo(-0.22, 0.86);
        bodyShape.bezierCurveTo(0.32, 0.88, 0.82, 0.93, 1.38, 0.92);
        bodyShape.quadraticCurveTo(1.94, 0.90, 2.22, 0.76);
        bodyShape.lineTo(2.26, 0.34);
        bodyShape.lineTo(2.04, 0.20);
        bodyShape.lineTo(-2.06, 0.20);
        bodyShape.closePath();

        const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
            depth: 1.78,
            bevelEnabled: true,
            bevelThickness: 0.15,
            bevelSize: 0.10,
            bevelSegments: 5
        });
        bodyGeo.center();
        const chassis = new THREE.Mesh(bodyGeo, crimsonPaint);
        chassis.rotation.y = -Math.PI / 2;
        chassis.position.set(0, 0.56, 0.02);
        chassis.castShadow = true;
        chassis.receiveShadow = true;
        carBody.add(chassis);

        // Muscular Flared Front & Rear Wheel Arch Haunches (smooth compound domes, zero boxy edges)
        [
            { x: -0.92, z: -1.32, rx: 0.30, ry: 0.40, rz: 0.66 },
            { x:  0.92, z: -1.32, rx: 0.30, ry: 0.40, rz: 0.66 },
            { x: -0.96, z:  1.28, rx: 0.34, ry: 0.45, rz: 0.76 },
            { x:  0.96, z:  1.28, rx: 0.34, ry: 0.45, rz: 0.76 }
        ].forEach(h => {
            const arch = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), crimsonPaint);
            arch.scale.set(h.rx, h.ry, h.rz);
            arch.position.set(h.x, 0.50, h.z);
            arch.castShadow = true;
            arch.receiveShadow = true;
            carBody.add(arch);

            // Recessed dark carbon wheel arch liner
            const well = new THREE.Mesh(
                new THREE.CylinderGeometry(h.rz * 0.72, h.rz * 0.74, 0.36, 18, 1, false, 0, Math.PI),
                matteCarbonMat
            );
            well.rotation.z = Math.PI / 2;
            well.rotation.x = Math.PI / 2;
            well.position.set(h.x * 0.98, 0.42, h.z);
            carBody.add(well);

            // Signature Agera RS Front Fender Top Carbon Aero Extractor Louvers!
            if (h.z < 0) {
                for (let lv = 0; lv < 3; lv++) {
                    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.055), matteCarbonMat);
                    slat.position.set(h.x * 0.98, 0.875 - lv * 0.014, h.z - 0.14 + lv * 0.14);
                    slat.rotation.x = 0.28;
                    carBody.add(slat);
                }
            }
        });

        /* ---------- 2. EXPOSED CARBON CENTER STRIPE + WHITE AGERA RS PINSTRIPES (Millimeter-Flush on Sloped Hood!) ---------- */
        const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.022, 0.96), carbonMat);
        hoodStripe.position.set(0, 0.778, -1.56);
        hoodStripe.rotation.x = 0.22;
        carBody.add(hoodStripe);

        [-0.258, 0.258].forEach(px => {
            const pin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.94), pinstripeMat);
            pin.position.set(px, 0.780, -1.56);
            pin.rotation.x = 0.22;
            carBody.add(pin);
        });

        // Recessed Hood Aero NACA Air Extractor Vent
        const hoodVentFrame = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.024, 0.30), matteCarbonMat);
        hoodVentFrame.position.set(0, 0.848, -1.26);
        hoodVentFrame.rotation.x = 0.21;
        carBody.add(hoodVentFrame);
        for (let k = 0; k < 3; k++) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.034), gunmetalMat);
            slat.position.set(0, 0.864 - k * 0.012, -1.34 + k * 0.080);
            slat.rotation.x = 0.32;
            carBody.add(slat);
        }

        // Front Fender Amber LED Side-Marker Repeaters & Motorsport Front Tow-Hook Loop
        const amberMarkerMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
        [-1.085, 1.085].forEach(mx => {
            const mk = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, 0.14), amberMarkerMat);
            mk.position.set(mx, 0.50, -1.86);
            carBody.add(mk);
        });
        const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.5 }));
        towHook.rotation.x = Math.PI / 2;
        towHook.position.set(0.42, 0.28, -2.35);
        carBody.add(towHook);

        // Koenigsegg Gold Shield Emblem on Nose Tip
        const crestTex = textures.makeCanvasTexture(64, 80, (ctx, w, h) => {
            ctx.clearRect(0, 0, w, h);
            ctx.beginPath();
            ctx.moveTo(w / 2, 4);
            ctx.lineTo(w - 6, 14);
            ctx.quadraticCurveTo(w - 6, h * 0.65, w / 2, h - 4);
            ctx.quadraticCurveTo(6, h * 0.65, 6, 14);
            ctx.closePath();
            ctx.fillStyle = "#f5c542";
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#1e1b18";
            ctx.stroke();
            ctx.fillStyle = "#b91c1c";
            ctx.fillRect(14, 18, 16, 18);
            ctx.fillRect(32, 36, 16, 18);
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(32, 18, 16, 18);
            ctx.fillRect(14, 36, 16, 18);
        });
        const crest = new THREE.Mesh(
            new THREE.PlaneGeometry(0.15, 0.19),
            new THREE.MeshBasicMaterial({ map: crestTex, transparent: true })
        );
        crest.position.set(0, 0.652, -2.04);
        crest.rotation.x = -Math.PI / 2 + 0.32;
        carBody.add(crest);

        /* ---------- 3. WRAPAROUND FIGHTER-JET CANOPY + DETAILED COCKPIT INTERIOR ---------- */
        const canopyGroup = new THREE.Group();
        canopyGroup.position.set(0, 0.84, -0.08);

        // Curved transparent teardrop fighter-jet windshield & side glass
        const glassDome = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
            canopyGlass
        );
        glassDome.scale.set(0.84, 0.50, 1.38);
        glassDome.position.set(0, 0.0, 0.04);
        glassDome.castShadow = true;
        canopyGroup.add(glassDome);

        // Carbon windshield wiper parked upright (signature Koenigsegg center single wiper!)
        const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.48), matteCarbonMat);
        wiper.position.set(0.02, 0.24, -0.92);
        wiper.rotation.x = -0.58;
        canopyGroup.add(wiper);

        // Sculpted Aerodynamic Targa Roof Dome Cap with Flush Carbon Center Spine (zero floating arcs!)
        const roofPanel = new THREE.Mesh(new THREE.SphereGeometry(0.76, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), crimsonPaint);
        roofPanel.scale.set(0.84, 0.34, 1.18);
        roofPanel.position.set(0, 0.26, 0.16);
        roofPanel.castShadow = true;
        canopyGroup.add(roofPanel);

        const roofPinDome = new THREE.Mesh(new THREE.SphereGeometry(0.768, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.33), pinstripeMat);
        roofPinDome.scale.set(0.45, 0.342, 1.185);
        roofPinDome.position.set(0, 0.261, 0.16);
        canopyGroup.add(roofPinDome);

        const roofCarbon = new THREE.Mesh(new THREE.SphereGeometry(0.772, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), carbonMat);
        roofCarbon.scale.set(0.39, 0.345, 1.19);
        roofCarbon.position.set(0, 0.262, 0.16);
        canopyGroup.add(roofCarbon);

        // Smooth Aerodynamic Tapered Koenigsegg Flying Buttress Rear Pillars (ExtrudeGeometry — zero boxy blocks!)
        const butShape = new THREE.Shape();
        butShape.moveTo(0.0, 0.0);
        butShape.lineTo(1.22, 0.0);
        butShape.quadraticCurveTo(0.95, 0.18, 0.45, 0.34);
        butShape.quadraticCurveTo(0.18, 0.42, 0.0, 0.38);
        butShape.closePath();
        const butGeo = new THREE.ExtrudeGeometry(butShape, {
            depth: 0.12, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.018, bevelSegments: 3
        });
        [-0.48, 0.48].forEach(bx => {
            const buttress = new THREE.Mesh(butGeo, crimsonPaint);
            buttress.rotation.y = -Math.PI / 2;
            buttress.position.set(bx + 0.06, 0.06, 0.56);
            buttress.castShadow = true;
            canopyGroup.add(buttress);
        });

        // === COCKPIT INTERIOR (Deep Jet Alcantara — Visible through Smoked Fighter-Jet Canopy!) ===
        const alcantaraMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.94, envMapIntensity: 0.14 });
        const redBolsterMat = new THREE.MeshStandardMaterial({ color: 0x6b080c, roughness: 0.68, envMapIntensity: 0.25 });
        const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 1.22), alcantaraMat);
        cockpitFloor.position.set(0, 0.02, 0.04);
        canopyGroup.add(cockpitFloor);

        // Twin Carbon Racing Bucket Seats with Red Bolsters & 4-Point Racing Harness Straps
        [-0.31, 0.31].forEach(sx => {
            const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.42), alcantaraMat);
            seatBase.position.set(sx, 0.08, 0.14);
            const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.09), alcantaraMat);
            seatBack.position.set(sx, 0.24, 0.34);
            seatBack.rotation.x = -0.22;
            const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.09), redBolsterMat);
            headrest.position.set(sx, 0.40, 0.39);
            const bolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.16), redBolsterMat);
            bolsterL.position.set(sx - 0.17, 0.22, 0.28);
            const bolsterR = bolsterL.clone();
            bolsterR.position.x = sx + 0.17;
            // 4-point red racing harness straps draped over shoulders
            [-0.075, 0.075].forEach(hx => {
                const strap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.32, 0.025), redBolsterMat);
                strap.position.set(sx + hx, 0.24, 0.285);
                strap.rotation.x = -0.22;
                canopyGroup.add(strap);
            });
            canopyGroup.add(seatBase, seatBack, headrest, bolsterL, bolsterR);
        });

        // Interior Rearview Mirror mounted to upper windshield arch
        const intMirrorStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.09, 6), matteCarbonMat);
        intMirrorStalk.position.set(0, 0.39, -0.52);
        const intMirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.028), matteCarbonMat);
        intMirror.position.set(0, 0.345, -0.50);
        canopyGroup.add(intMirrorStalk, intMirror);

        // Center Tunnel Console & Illuminated Digital Dashboard
        const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.92), carbonMat);
        consoleBox.position.set(0, 0.11, -0.02);
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.18, 0.36), alcantaraMat);
        dash.position.set(0, 0.16, -0.42);
        const clusterScreen = new THREE.Mesh(
            new THREE.PlaneGeometry(0.32, 0.11),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        clusterScreen.position.set(-0.31, 0.24, -0.28);
        clusterScreen.rotation.y = 0;
        canopyGroup.add(consoleBox, dash, clusterScreen);

        // Functional Turning Steering Wheel + Machined Aluminum Paddle Shifters!
        const steeringWheelPivot = new THREE.Group();
        steeringWheelPivot.position.set(-0.31, 0.25, -0.20);
        steeringWheelPivot.rotation.x = 0.26;
        const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 18), alcantaraMat);
        const swTopMarker = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.03), redBolsterMat);
        swTopMarker.position.y = 0.12;
        const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.02), chromeMat);
        const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), goldMat);
        swHub.rotation.x = Math.PI / 2;
        [-0.085, 0.085].forEach(px => {
            const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.012), chromeMat);
            paddle.position.set(px, 0.015, -0.022);
            steeringWheelPivot.add(paddle);
        });
        steeringWheelPivot.add(swRim, swTopMarker, swSpoke, swHub);
        canopyGroup.add(steeringWheelPivot);

        carBody.add(canopyGroup);

        /* ---------- 4. VISIBLE TWIN-TURBO 5.0L V8 ENGINE BAY UNDER GLASS HATCH ---------- */
        const engineBay = new THREE.Group();
        engineBay.position.set(0, 0.88, 1.32);

        const bayRecess = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 1.24), matteCarbonMat);
        bayRecess.position.y = 0.0;
        engineBay.add(bayRecess);

        // Twin Crimson-Carbon Intake Plenums + Gold Heat-Shield V-Valley (seated cleanly beneath glass hatch!)
        [-0.20, 0.20].forEach(ex => {
            const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.82), crimsonPaint);
            plenum.position.set(ex, 0.08, -0.02);
            plenum.rotation.z = -Math.sign(ex) * 0.20;
            const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.70, 10), chromeMat);
            pipe.rotation.x = Math.PI / 2;
            pipe.position.set(ex * 1.42, 0.08, 0.14);
            engineBay.add(plenum, pipe);
        });
        const vCenter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.80), carbonMat);
        vCenter.position.set(0, 0.095, -0.02);
        const goldShield = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.24), goldMat);
        goldShield.position.set(0, 0.075, 0.42);
        engineBay.add(vCenter, goldShield);

        // Subtle engine bay night showcase LED strip
        const engineBayLedMat = new THREE.MeshBasicMaterial({ color: 0xffaa44, transparent: true, opacity: 0.0 });
        const engineLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.02, 0.05), engineBayLedMat);
        engineLedStrip.position.set(0, 0.17, -0.50);
        engineBay.add(engineLedStrip);

        // Tinted Flush Glass Engine Cover + Carbon Side Louvers
        const glassHatch = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.028, 1.22), engineGlass);
        glassHatch.position.set(0, 0.20, 0.02);
        glassHatch.rotation.x = -0.06;
        engineBay.add(glassHatch);

        for (let v = 0; v < 4; v++) {
            const louvL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.15), carbonMat);
            louvL.position.set(-0.44, 0.175 - v * 0.014, -0.35 + v * 0.24);
            louvL.rotation.x = -0.18;
            const louvR = louvL.clone();
            louvR.position.x = 0.44;
            engineBay.add(louvL, louvR);
        }
        carBody.add(engineBay);

        /* ---------- 5. LONG-STALK TEARDROP SIDE MIRRORS ---------- */
        [-1.06, 1.06].forEach(mx => {
            const dir = Math.sign(mx);
            const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.065), carbonMat);
            stalk.position.set(mx - dir * 0.10, 0.90, -0.50);
            stalk.rotation.z = dir * 0.26;
            stalk.rotation.y = -dir * 0.16;

            const pod = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 10), crimsonPaint);
            pod.scale.set(1.32, 0.65, 1.42);
            pod.position.set(mx + dir * 0.04, 0.95, -0.50);
            pod.castShadow = true;

            const mirrorGlass = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), chromeMat);
            mirrorGlass.position.set(mx + dir * 0.04, 0.95, -0.37);
            carBody.add(stalk, pod, mirrorGlass);
        });

        /* ---------- 6. SCULPTED CARBON SIDE SKIRTS & DEEP DOOR AIR SCOOPS ---------- */
        [-1.06, 1.06].forEach(sx => {
            const dir = Math.sign(sx);
            const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 2.38), carbonMat);
            skirt.position.set(sx + dir * 0.04, 0.21, 0.0);
            skirt.castShadow = true;
            carBody.add(skirt);

            // Rear aero bargeboard shark fin right ahead of rear wheel
            const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.34), carbonMat);
            sharkFin.position.set(sx + dir * 0.13, 0.30, 0.72);
            sharkFin.rotation.x = 0.28;
            carBody.add(sharkFin);

            // Deep recessed carbon door air scoop + crimson splitter blade
            const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.54), matteCarbonMat);
            intake.position.set(sx - dir * 0.04, 0.47, 0.26);
            intake.rotation.x = -0.14;
            carBody.add(intake);

            const aeroVane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.048, 1.05), crimsonPaint);
            aeroVane.position.set(sx + dir * 0.01, 0.54, 0.34);
            aeroVane.rotation.x = -0.14;
            carBody.add(aeroVane);
        });

        /* ---------- 7. AGGRESSIVE FRONT SPLITTER, CANARDS & SWEPT LED HEADLIGHTS ---------- */
        const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.06, 0.64), carbonMat);
        splitter.position.set(0, 0.20, -2.14);
        splitter.castShadow = true;
        carBody.add(splitter);

        // Front bumper central intake mouth + vertical splitter support rods
        const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.18), matteCarbonMat);
        frontGrille.position.set(0, 0.34, -2.23);
        carBody.add(frontGrille);
        [-0.36, 0.36].forEach(rx => {
            const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 6), chromeMat);
            rod.position.set(rx, 0.31, -2.32);
            rod.rotation.x = -0.25;
            carBody.add(rod);
        });

        // Twin Curved Carbon Aero Dive Planes (Canards) on left & right bumper corners
        [-1.08, 1.08].forEach(cx => {
            const dir = Math.sign(cx);
            [0.32, 0.46].forEach((cy, idx) => {
                const canard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.36 - idx * 0.06), carbonMat);
                canard.position.set(cx + dir * 0.04, cy, -2.02 + idx * 0.14);
                canard.rotation.z = -dir * 0.26;
                canard.rotation.y = dir * 0.24;
                carBody.add(canard);
            });
        });

        // Swept-Back Multi-Element LED Headlights + Beams
        const hlHousingMat = new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.15, metalness: 0.7 });
        const hlLedMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const headlightBeams = new THREE.Group();
        const beamMat = new THREE.MeshBasicMaterial({
            map: textures.headlightBeamTex,
            color: 0xdcf2ff,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });

        [-0.72, 0.72].forEach(x => {
            const dir = Math.sign(x);
            const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.56), hlHousingMat);
            pod.position.set(x, 0.675, -1.78);
            pod.rotation.x = 0.30;
            pod.rotation.y = -dir * 0.24;
            carBody.add(pod);

            // Sharp signature luminous white LED DRL blades flush inside recessed headlight housing
            const drl1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.46), hlLedMat);
            drl1.position.set(x, 0.696, -1.79);
            drl1.rotation.x = 0.30;
            drl1.rotation.y = -dir * 0.24;
            carBody.add(drl1);

            // Dual projector lenses
            [-0.065, 0.065].forEach(ox => {
                const lens = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), hlLedMat);
                lens.position.set(x + ox, 0.672, -1.98);
                carBody.add(lens);
            });

            // Soft feathered volumetric beam cone starting cleanly ahead of projector lens!
            const beam = new THREE.Mesh(new THREE.ConeGeometry(1.55, 8.6, 18, 1, true), beamMat);
            beam.rotation.x = -Math.PI / 2 + 0.05;
            beam.position.set(x * 0.96, 0.44, -6.55);
            headlightBeams.add(beam);
        });
        // Ground asphalt laser-headlight bounce pool ahead of the car
        const roadPool = new THREE.Mesh(
            new THREE.PlaneGeometry(5.6, 8.8),
            new THREE.MeshBasicMaterial({
                map: textures.softSprite, color: 0xcaeaff, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending
            })
        );
        roadPool.rotation.x = -Math.PI / 2;
        roadPool.position.set(0, 0.045, -6.8);
        headlightBeams.add(roadPool);
        carBody.add(headlightBeams);

        const headlightSpot = new THREE.SpotLight(0xe6f4ff, 0, 32, Math.PI / 3.8, 0.58, 1.25);
        headlightSpot.position.set(0, 0.76, -2.02);
        const spotTarget = new THREE.Object3D();
        spotTarget.position.set(0, 0, -14.5);
        carBody.add(spotTarget);
        headlightSpot.target = spotTarget;
        carBody.add(headlightSpot);

        /* ---------- 8. TRUE CURVED SWAN-NECK ACTIVE HYDRAULIC REAR WING ---------- */
        const activeWingPivot = new THREE.Group();
        activeWingPivot.position.set(0, 1.20, 2.04);

        // Cambered Airfoil Wing Blade Cross-Section
        const airfoil = new THREE.Shape();
        airfoil.moveTo(-0.22, 0.02);
        airfoil.quadraticCurveTo(0.0, 0.065, 0.24, 0.0);
        airfoil.quadraticCurveTo(0.02, -0.02, -0.22, 0.02);
        const wingGeo = new THREE.ExtrudeGeometry(airfoil, {
            depth: 2.08,
            bevelEnabled: true,
            bevelSize: 0.015,
            bevelThickness: 0.015,
            bevelSegments: 2
        });
        wingGeo.center();
        const wingBlade = new THREE.Mesh(wingGeo, carbonMat);
        wingBlade.rotation.y = Math.PI / 2;
        wingBlade.rotation.x = 0.08;
        wingBlade.castShadow = true;
        activeWingPivot.add(wingBlade);

        // Sculpted Crimson Agera RS Endplates + White Accent Line
        const epShape = new THREE.Shape();
        epShape.moveTo(-0.30, -0.14);
        epShape.lineTo(0.28, -0.11);
        epShape.lineTo(0.32, 0.16);
        epShape.lineTo(-0.22, 0.12);
        epShape.closePath();
        const epGeo = new THREE.ExtrudeGeometry(epShape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 });
        epGeo.center();

        [-1.06, 1.06].forEach(ex => {
            const plate = new THREE.Mesh(epGeo, crimsonPaint);
            plate.rotation.y = Math.PI / 2;
            plate.position.set(ex, 0.0, 0.02);
            plate.castShadow = true;
            activeWingPivot.add(plate);

            const epStripe = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.44), pinstripeMat);
            epStripe.position.set(ex, -0.04, 0.02);
            activeWingPivot.add(epStripe);
        });
        carBody.add(activeWingPivot);

        // True Curved C-Shaped Swan-Neck Carbon Pylons (ExtrudeGeometry)
        const swanShape = new THREE.Shape();
        swanShape.moveTo(0.0, 0.0);
        swanShape.quadraticCurveTo(0.18, 0.34, 0.38, 0.56);
        swanShape.quadraticCurveTo(0.46, 0.66, 0.24, 0.64);
        swanShape.lineTo(0.24, 0.56);
        swanShape.quadraticCurveTo(0.32, 0.56, 0.26, 0.46);
        swanShape.quadraticCurveTo(0.10, 0.26, -0.10, 0.0);
        swanShape.closePath();
        const swanGeo = new THREE.ExtrudeGeometry(swanShape, { depth: 0.055, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
        [-0.44, 0.44].forEach(px => {
            const pylon = new THREE.Mesh(swanGeo, carbonMat);
            pylon.rotation.y = -Math.PI / 2;
            pylon.position.set(px + 0.028, 0.72, 1.72);
            pylon.castShadow = true;
            carBody.add(pylon);
        });

        /* ---------- 9. REAR VENTURI DIFFUSER, TITANIUM EXHAUST, AFTERBURNER FLAMES & LED TAILLIGHTS ---------- */
        // Full-width smoked carbon taillight & cooling mesh fascia bar (ultra-aggressive hypercar rear!)
        const rearFasciaBar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 0.12), matteCarbonMat);
        rearFasciaBar.position.set(0, 0.66, 2.31);
        carBody.add(rearFasciaBar);

        const rearLowerPanel = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.24, 0.10), gunmetalMat);
        rearLowerPanel.position.set(0, 0.44, 2.30);
        carBody.add(rearLowerPanel);

        const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.32), carbonMat);
        diffuser.position.set(0, 0.27, 2.24);
        diffuser.castShadow = true;
        carBody.add(diffuser);

        [-0.78, -0.48, -0.22, 0.22, 0.48, 0.78].forEach(fx => {
            const strake = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.24, 0.38), gunmetalMat);
            strake.position.set(fx, 0.26, 2.28);
            carBody.add(strake);
        });

        // Wide Central Trapezoidal Inconel Titanium Exhaust with Twin Recessed Inner Pipes
        const exhaustOuter = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.17, 0.24), titaniumMat);
        exhaustOuter.position.set(0, 0.33, 2.35);
        const exhaustCore = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.11, 0.26),
            new THREE.MeshBasicMaterial({ color: 0x0b0c10 })
        );
        exhaustCore.position.set(0, 0.33, 2.36);
        [-0.10, 0.10].forEach(ex => {
            const innerPipe = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.010, 8, 14), titaniumMat);
            innerPipe.position.set(ex, 0.33, 2.482);
            carBody.add(innerPipe);
        });
        // Rear Diffuser Carbon Side Aero Winglets
        [-1.04, 1.04].forEach(wx => {
            const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.38), carbonMat);
            winglet.position.set(wx, 0.29, 2.22);
            carBody.add(winglet);
        });
        carBody.add(exhaustOuter, exhaustCore);

        // Subtle Crimson Taillight Ground Bounce Pool behind rear bumper (glows at Night/Sunset & when braking!)
        const tailGlowMat = new THREE.MeshBasicMaterial({
            map: textures.softSprite, color: 0xff1e38, transparent: true, opacity: 0.0, depthWrite: false
        });
        const tailGlowMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.8), tailGlowMat);
        tailGlowMesh.rotation.x = -Math.PI / 2;
        tailGlowMesh.position.set(0, 0.04, 3.25);
        carGroup.add(tailGlowMesh);

        // Twin-Stage Soft Feathered Additive Plasma Afterburner Exhaust Flames (Shift Boost!)
        const flameGroup = new THREE.Group();
        flameGroup.position.set(0, 0.33, 2.48);
        const outerFlameMat = new THREE.MeshBasicMaterial({
            map: textures.headlightBeamTex,
            color: 0xff7a1a,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
        const innerFlameMat = new THREE.MeshBasicMaterial({
            map: textures.headlightBeamTex,
            color: 0x60dcff,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
        const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.18, 14, 1, true), outerFlameMat);
        outerFlame.rotation.x = Math.PI / 2;
        outerFlame.position.z = 0.56;
        const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 12, 1, true), innerFlameMat);
        innerFlame.rotation.x = Math.PI / 2;
        innerFlame.position.z = 0.36;
        flameGroup.add(outerFlame, innerFlame);
        flameGroup.visible = false;
        carBody.add(flameGroup);

        // Multi-Segment Signature Deep-Ruby Laser LED Taillights + Reverse Lights recessed inside dark rear fascia
        const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0xb80003 });
        const reverseLightMat = new THREE.MeshBasicMaterial({ color: 0x161c26 });
        [-0.72, 0.72].forEach(tx => {
            const dir = Math.sign(tx);
            for (let b = 0; b < 3; b++) {
                const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.06), brakeLightMat);
                blade.position.set(tx + (b - 1) * 0.17, 0.68, 2.375);
                blade.rotation.z = -dir * 0.14;
                carBody.add(blade);
            }
            const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.048, 0.06), reverseLightMat);
            rev.position.set(tx * 0.54, 0.59, 2.375);
            carBody.add(rev);
        });

        // Hungarian EU License Plate "H | ROBI-RS" cleanly mounted on rear lower fascia (zero z-clip!)
        const plateTex = textures.makeCanvasTexture(160, 46, (ctx, w, h) => {
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#1d4ed8";
            ctx.fillRect(0, 0, 22, h);
            ctx.fillStyle = "#fde047";
            ctx.beginPath(); ctx.arc(11, 14, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.font = "800 13px Poppins, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("H", 11, 38);
            ctx.fillStyle = "#0f172a";
            ctx.font = "800 24px Poppins, sans-serif";
            ctx.textBaseline = "middle";
            ctx.fillText("ROBI-RS", w / 2 + 10, h / 2 + 2);
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 3;
            ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
        });
        const plateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.04), matteCarbonMat);
        plateBacking.position.set(0, 0.52, 2.355);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.70, 0.20), new THREE.MeshBasicMaterial({ map: plateTex }));
        plate.position.set(0, 0.52, 2.382);
        carBody.add(plateBacking, plate);

        /* ---------- 10. STAGGERED KOENIGSEGG AIRCORE CARBON 5-SPOKE WHEELS ---------- */
        const wheelMeshes = [];
        const frontWheelPivots = [];
        const tireMat = new THREE.MeshStandardMaterial({
            color: 0x11151d,
            bumpMap: textures.tireBump,
            bumpScale: 0.022,
            roughness: 0.84,
            metalness: 0.06,
            envMapIntensity: 0.28
        });
        const caliperMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.24, metalness: 0.45 });
        const rotorMat = new THREE.MeshStandardMaterial({
            color: 0xc8d2e0,
            emissive: 0xff3b00,
            emissiveIntensity: 0.0,
            bumpMap: textures.brushedBump,
            bumpScale: 0.015,
            roughness: 0.30,
            metalness: 0.88
        });

        [
            { x: -1.03, z: -1.32, r: 0.41, w: 0.36, front: true },
            { x:  1.03, z: -1.32, r: 0.41, w: 0.36, front: true },
            { x: -1.08, z:  1.28, r: 0.44, w: 0.42, front: false },
            { x:  1.08, z:  1.28, r: 0.44, w: 0.42, front: false }
        ].forEach(wp => {
            const pivot = new THREE.Group();
            pivot.position.set(wp.x, wp.r, wp.z);

            const wheelSpin = new THREE.Group();
            // Rounded profile tire (tread cylinder + curved Torus sidewalls for realistic rubber profile!)
            const tireCore = new THREE.Mesh(new THREE.CylinderGeometry(wp.r, wp.r, wp.w * 0.72, 26), tireMat);
            tireCore.rotation.z = Math.PI / 2;
            tireCore.castShadow = true;
            wheelSpin.add(tireCore);

            [-wp.w * 0.32, wp.w * 0.32].forEach(sx => {
                const wall = new THREE.Mesh(new THREE.TorusGeometry(wp.r - 0.065, 0.068, 10, 24), tireMat);
                wall.rotation.y = Math.PI / 2;
                wall.position.x = sx;
                wheelSpin.add(wall);
            });

            // Outer forged lip + machined alloy outer accent ring + recessed carbon barrel
            const rimLip = new THREE.Mesh(new THREE.CylinderGeometry(wp.r * 0.74, wp.r * 0.74, wp.w + 0.012, 24), gunmetalMat);
            rimLip.rotation.z = Math.PI / 2;
            wheelSpin.add(rimLip);

            const outerSide = Math.sign(wp.x);
            const machinedRing = new THREE.Mesh(new THREE.TorusGeometry(wp.r * 0.71, 0.016, 8, 24), chromeMat);
            machinedRing.rotation.y = Math.PI / 2;
            machinedRing.position.x = outerSide * (wp.w * 0.5 + 0.008);
            wheelSpin.add(machinedRing);

            const rimDish = new THREE.Mesh(new THREE.CylinderGeometry(wp.r * 0.66, wp.r * 0.66, wp.w + 0.018, 20), carbonMat);
            rimDish.rotation.z = Math.PI / 2;
            wheelSpin.add(rimDish);

            // Sculpted Concave Split Y-Spoke Koenigsegg Aircore Pattern (10 machined alloy blades + carbon center ring!)
            for (let s = 0; s < 5; s++) {
                const baseAng = (s / 5) * Math.PI * 2;
                [-0.22, 0.22].forEach(spread => {
                    const ang = baseAng + spread * 0.55;
                    const sp = new THREE.Mesh(new THREE.BoxGeometry(wp.w + 0.034, wp.r * 0.56, 0.032), chromeMat);
                    sp.position.set(0, Math.cos(ang) * wp.r * 0.37, Math.sin(ang) * wp.r * 0.37);
                    sp.rotation.x = baseAng - spread * 0.95;
                    wheelSpin.add(sp);
                });
            }
            const hubCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, wp.w + 0.038, 16), gunmetalMat);
            hubCollar.rotation.z = Math.PI / 2;
            wheelSpin.add(hubCollar);

            // Gold Center-Lock Nut
            const lockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, wp.w + 0.052, 8), goldMat);
            lockNut.rotation.z = Math.PI / 2;
            wheelSpin.add(lockNut);

            // Stationary Drilled Brake Rotor & 6-Piston Red Caliper
            const rotor = new THREE.Mesh(new THREE.CylinderGeometry(wp.r * 0.56, wp.r * 0.56, 0.08, 18), rotorMat);
            rotor.rotation.z = Math.PI / 2;
            pivot.add(rotor);

            const cal = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.24, 0.17), caliperMat);
            cal.position.set(Math.sign(wp.x) * -0.02, 0.10, 0.13);
            pivot.add(cal);

            pivot.add(wheelSpin);
            carGroup.add(pivot);
            wheelMeshes.push(wheelSpin);
            if (wp.front) frontWheelPivots.push(pivot);
        });

        /* Horn Shockwave Ring */
        const hornRing = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.32, 40),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0, side: THREE.DoubleSide })
        );
        hornRing.rotation.x = -Math.PI / 2;
        hornRing.position.y = 0.2;
        carGroup.add(hornRing);

        return {
            carGroup,
            carBody,
            aoPlane,
            wheelMeshes,
            frontWheelPivots,
            steeringWheelPivot,
            activeWingPivot,
            headlightBeams,
            headlightBeamMat: beamMat,
            headlightRoadPoolMat: roadPool.material,
            headlightSpot,
            brakeLightMat,
            reverseLightMat,
            tailGlowMesh,
            rotorMat,
            engineBayLedMat,
            flameGroup,
            outerFlame,
            innerFlame,
            hornRing
        };
    };
})();
