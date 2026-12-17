/* =========================================================
   PHOTOREALISTIC TERRAIN, PBR WEATHERED ASPHALT & ROUGHNESS
   MAP, RECESSED SHADER RIVER/ICE, ALPHA-CUTOUT ORGANIC TREES,
   REAL ALPINE CONIFER HORIZON & LIVING WILDLIFE
   ========================================================= */
(function () {
    function distToSegment(px, pz, x1, z1, x2, z2) {
        const dx = x2 - x1, dz = z2 - z1;
        const len2 = dx * dx + dz * dz;
        if (len2 < 1e-6) return Math.hypot(px - x1, pz - z1);
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / len2));
        return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
    }

    function smoothstep(edge0, edge1, x) {
        const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
        return t * t * (3 - 2 * t);
    }

    const ROAD_SEGMENTS = [
        [0, 30, 0, -28, 5.1],
        [-31, 0, -24.0, 0, 4.6],
        [-13.0, 0, 33, 0, 4.6],
        [-22, -26.5, 22, -26.5, 4.2],
        [31, -15, 31, 15, 4.2],
        [-29, -12, -29, 15, 4.2],
        [2.5, 13.5, 24, 25, 4.0]
    ];

    function getWaterBasinDepth(x, z) {
        const dNorth = Math.hypot((x + 18.5) / 6.7, (z + 14.0) / 5.4);
        const northDepth = 1.0 - smoothstep(0.62, 1.05, dNorth);
        const dSouth = Math.hypot((x + 18.5) / 4.7, (z - 8.2) / 3.7);
        const southDepth = 1.0 - smoothstep(0.58, 1.05, dSouth);
        let chanDepth = 0;
        if (z > -15.5 && z < 9.5) {
            const zMask = smoothstep(-15.5, -12.5, z) * (1.0 - smoothstep(6.5, 9.5, z));
            chanDepth = (1.0 - smoothstep(1.9, 3.65, Math.abs(x + 18.5))) * zMask;
        }
        return Math.max(northDepth, southDepth, chanDepth);
    }

    function getOpenMeadowMask(x, z) {
        if (Math.abs(x) > 54.5 || Math.abs(z) > 54.5) return 0;
        if (x > -25.8 && x < -11.2 && Math.abs(z) < 4.5) return 0;
        if (Math.abs(x) < 9.5 && Math.abs(z) < 9.5) return 0;
        if (Math.hypot(x - 14.4, z - 8.6) < 4.6) return 0;
        if (Math.hypot(x + 10.2, z + 13.8) < 2.6) return 0;
        if (Math.hypot(x, z - 29) < 8.5) return 0;
        if (Math.hypot(x - 24, z - 25) < 9.2) return 0;
        if (Math.hypot(x - 33.8, z - 35.8) < 9.6) return 0;
        if (Math.hypot(x - 17.8, z - 13.8) < 3.4) return 0;
        if (Math.hypot(x, z - 38) < 7.5) return 0;
        if (z < -22 && z > -44 && Math.abs(x) < 28) return 0;
        if (x > 26 && x < 48 && Math.abs(z) < 20) return 0;
        if (x > 32 && x < 41 && z < -18 && z > -24.5) return 0;
        if (x < -25 && x > -47 && z > -18 && z < 20) return 0;
        if (x > -31 && x < -6 && z > 12 && z < 41) return 0;
        if (x > 12 && x < 23 && z > -24 && z < -8) return 0;

        let minRoadD = 99;
        for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
            const s = ROAD_SEGMENTS[i];
            const d = distToSegment(x, z, s[0], s[1], s[2], s[3]) - s[4];
            if (d < minRoadD) minRoadD = d;
        }
        if (minRoadD < 0.2) return 0;
        if (getWaterBasinDepth(x, z) > 0.02) return 0;
        return smoothstep(0.2, 2.8, minRoadD);
    }

    function getTerrainHeight(x, z) {
        const basin = getWaterBasinDepth(x, z);
        if (basin > 0.001) return -0.92 * basin;
        const meadow = getOpenMeadowMask(x, z);
        if (meadow <= 0.001) return 0;
        const n = Math.sin(x * 0.14 + 0.7) * Math.cos(z * 0.12 - 0.5) * 0.34
                + Math.sin(x * 0.27 - z * 0.23) * 0.18 + 0.16;
        return Math.max(0, n) * meadow;
    }

    function getOuterHillHeight(x, z) {
        const edge = Math.max(Math.abs(x), Math.abs(z));
        if (edge <= 57.5) return -0.05;
        const t = smoothstep(57.5, 118, edge);
        const ridge = Math.sin(x * 0.048 + 0.5) * Math.cos(z * 0.044 - 0.8) * 0.5 + 0.5;
        const peak2 = Math.sin(x * 0.092 - z * 0.071 + 1.4) * 0.5 + 0.5;
        const farFactor = smoothstep(78, 175, edge);
        const camOpenMask = (x > 20 && z > 20) ? 0.36 : 1.0;
        return -0.05 + (t * (7.8 + ridge * 13.8 + peak2 * 6.5) + farFactor * 16.5 * ridge) * camOpenMask;
    }

    /* ---------- TRUE PBR GROUND ROUGHNESS MAP (Glistening Weathered Tarmac + Damp Puddles + Matte Meadows!) ---------- */
    function drawGroundRoughnessMap(textures, theme, season) {
        const isNight = theme === "night";
        const isWinter = season === "winter";
        return textures.makeCanvasTexture(1024, 1024, (ctx, W, H) => {
            const toPx = v => ((v + 66) / 132) * W;
            const scale = W / 132;
            const rand = textures.seededRand(4411);

            // Base terrain roughness: matte soil/grass (~0.94) or semi-sparkly packed snow (~0.76)
            const baseR = isWinter ? 196 : 242;
            ctx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
            ctx.fillRect(0, 0, W, H);

            // Stone plazas: subtle stone sheen (~0.66)
            ctx.fillStyle = "rgb(168,168,168)";
            [
                [0, -34.5, 49.5, 14.0], [39.2, 0, 11.2, 31.5], [-39, 12, 11.5, 10.5],
                [-39, -10, 12.8, 12.0], [33.8, 35.8, 13.8, 13.5], [0, 38, 12.5, 10.5]
            ].forEach(([cx, cz, pw, ph]) => {
                ctx.fillRect(toPx(cx - pw / 2), toPx(cz - ph / 2), pw * scale, ph * scale);
            });

            // Weathered Asphalt Roads: realistic satin tarmac (subtle specular sheen, NEVER chrome mirror!)
            const roadR = isNight ? 136 : (isWinter ? 156 : 186);
            ctx.strokeStyle = `rgb(${roadR},${roadR},${roadR})`;
            ctx.lineCap = "round"; ctx.lineJoin = "round";
            const roads = [
                [0, 30, 0, -27.5, 7.6], [-30, 0, -24.5, 0, 6.8], [-12.5, 0, 32, 0, 6.8],
                [-21, -26.5, 21, -26.5, 5.4], [31, -13, 31, 13, 5.4], [-29, -10, -29, 13, 5.4],
                [3.4, 13.8, 23, 24.4, 5.2]
            ];
            roads.forEach(([x1, z1, x2, z2, w]) => {
                ctx.lineWidth = w * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            ctx.fillStyle = `rgb(${roadR},${roadR},${roadR})`;
            ctx.beginPath(); ctx.roundRect(toPx(-7.1), toPx(-7.1), 14.2 * scale, 14.2 * scale, 3.2 * scale); ctx.fill();
            ctx.beginPath(); ctx.arc(toPx(0), toPx(29), 6.8 * scale, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(toPx(24), toPx(25), 7.4 * scale, 0, Math.PI * 2); ctx.fill();

            // Subtle realistic damp asphalt patches at Night only (clean soft gloss!)
            if (isNight) {
                for (let i = 0; i < 14; i++) {
                    const px = (rand() - 0.5) * 60, pz = (rand() - 0.5) * 60;
                    const g = ctx.createRadialGradient(toPx(px), toPx(pz), 2, toPx(px), toPx(pz), (1.4 + rand() * 2.2) * scale);
                    g.addColorStop(0, "rgba(76,76,76,0.75)");
                    g.addColorStop(1, "rgba(136,136,136,0)");
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(toPx(px), toPx(pz), 3.6 * scale, 0, Math.PI * 2); ctx.fill();
                }
            }

            // Satin varnished maple Bowling Alley!
            ctx.fillStyle = "rgb(112,112,112)";
            ctx.fillRect(toPx(-28.5), toPx(20), 7 * scale, 19 * scale);
        }, { srgb: false });
    }

    /* ---------- PHOTOREALISTIC 2048x2048 GROUND ALBEDO MAP ---------- */
    function drawRichGroundCanvas(textures, theme, season) {
        const isSunset = theme === "sunset";
        const isNight = theme === "night";
        const isWinter = season === "winter";
        const isSpring = season === "spring";
        const isAutumn = season === "autumn";

        return textures.makeCanvasTexture(2048, 2048, (ctx, W, H) => {
            const toPx = v => ((v + 66) / 132) * W;
            const scale = W / 132;
            const rand = textures.seededRand(2026);

            /* 1. Natural Central-European Earthy Terrain Palette (rich realism, zero neon cartoon green!) */
            let baseHex, patchCols;
            if (isNight) {
                if (isWinter) {
                    baseHex = "#1a2a42";
                    patchCols = ["rgba(148,197,253,0.14)", "rgba(10,18,34,0.48)", "rgba(219,234,254,0.10)"];
                } else {
                    baseHex = "#0e1924";
                    patchCols = ["rgba(38,94,52,0.16)", "rgba(7,12,22,0.52)", "rgba(28,74,62,0.12)"];
                }
            } else if (isWinter) {
                baseHex = isSunset ? "#ccb5c4" : "#d6e2ef";
                patchCols = isSunset
                    ? ["rgba(248,208,188,0.42)", "rgba(130,146,180,0.36)", "rgba(255,246,240,0.34)"]
                    : ["rgba(255,255,255,0.55)", "rgba(164,192,222,0.38)", "rgba(216,232,248,0.42)"];
            } else if (isAutumn) {
                baseHex = isSunset ? "#784e22" : "#566324";
                patchCols = isSunset
                    ? ["rgba(176,104,36,0.38)", "rgba(74,44,16,0.34)", "rgba(206,144,50,0.28)"]
                    : ["rgba(124,128,38,0.38)", "rgba(56,68,20,0.38)", "rgba(168,108,28,0.32)"];
            } else if (isSpring) {
                baseHex = isSunset ? "#4a6526" : "#2d5f26";
                patchCols = isSunset
                    ? ["rgba(116,126,44,0.30)", "rgba(38,64,20,0.34)", "rgba(170,128,62,0.22)"]
                    : ["rgba(64,122,44,0.38)", "rgba(26,72,24,0.38)", "rgba(92,134,48,0.28)"];
            } else {
                // Rich naturalistic sunlit European park grass (moss-olive + clover + warm dry patches!)
                baseHex = isSunset ? "#405c20" : "#285622";
                patchCols = isSunset
                    ? ["rgba(108,120,40,0.32)", "rgba(28,58,18,0.36)", "rgba(156,112,48,0.24)"]
                    : ["rgba(58,112,42,0.40)", "rgba(22,64,20,0.42)", "rgba(86,114,42,0.28)"];
            }

            ctx.fillStyle = baseHex;
            ctx.fillRect(0, 0, W, H);

            for (let i = 0; i < 320; i++) {
                ctx.fillStyle = patchCols[i % patchCols.length];
                ctx.beginPath();
                ctx.ellipse(rand() * W, rand() * H, 28 + rand() * 118, 18 + rand() * 88, rand() * Math.PI, 0, Math.PI * 2);
                ctx.fill();
            }

            // Fine organic soil, moss, clover & snow sastrugi crystal grain
            for (let i = 0; i < 9000; i++) {
                const gx = rand() * W, gy = rand() * H;
                if (isWinter) {
                    ctx.fillStyle = rand() > 0.45 ? "rgba(255,255,255,0.48)" : "rgba(116,154,198,0.24)";
                } else if (isNight) {
                    ctx.fillStyle = rand() > 0.5 ? "rgba(100,180,220,0.05)" : "rgba(0,0,0,0.24)";
                } else {
                    ctx.fillStyle = rand() > 0.52 ? "rgba(165,205,112,0.12)" : "rgba(16,38,12,0.18)";
                }
                ctx.fillRect(gx, gy, 2.5, 2.5);
            }

            // Subtle worn natural earth footpaths to scenic spots (gazebo, picnic grove, pond overlook!)
            if (!isWinter) {
                ctx.save();
                ctx.strokeStyle = isNight ? "rgba(42,36,28,0.42)" : "rgba(128,104,74,0.46)";
                ctx.lineCap = "round";
                ctx.lineWidth = 1.15 * scale;
                ctx.beginPath();
                ctx.moveTo(toPx(-4.5), toPx(-13.8)); ctx.quadraticCurveTo(toPx(-8.0), toPx(-14.2), toPx(-12.5), toPx(-14.0));
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(toPx(12.2), toPx(-3.8)); ctx.quadraticCurveTo(toPx(14.5), toPx(-5.6), toPx(15.8), toPx(-6.8));
                ctx.stroke();
                ctx.restore();
            }

            if (!isNight && isAutumn) {
                const leafCols = ["#d94e0a", "#eab308", "#b91c1c", "#f59e0b", "#92400e"];
                for (let i = 0; i < 1200; i++) {
                    ctx.fillStyle = leafCols[i % leafCols.length];
                    ctx.globalAlpha = 0.85;
                    ctx.beginPath();
                    ctx.ellipse(rand() * W, rand() * H, 2.2 + rand() * 2.8, 1.4 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
            }

            /* 2. Sandy/Gravel Riverbed & Natural Wet Shoreline Banks */
            ctx.save();
            const bankCol = isNight ? "#1c2636" : (isWinter ? "#475569" : (isAutumn ? "#7d6242" : "#9c8360"));
            const bedCol  = isNight ? "#0b1724" : (isWinter ? "#243a52" : "#564a38");
            const drawWaterBed = (fill, pad) => {
                ctx.fillStyle = fill;
                ctx.beginPath(); ctx.ellipse(toPx(-18.5), toPx(-14.0), (6.7 + pad) * scale, (5.4 + pad) * scale, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.ellipse(toPx(-18.5), toPx(8.2), (4.7 + pad) * scale, (3.7 + pad) * scale, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillRect(toPx(-18.5 - (3.55 + pad)), toPx(-14.0), (3.55 + pad) * 2 * scale, 22.2 * scale);
            };
            drawWaterBed(bankCol, 0.58);
            drawWaterBed(bedCol, -0.75);
            for (let i = 0; i < 460; i++) {
                const px = -25.5 + rand() * 14.0, pz = -19.5 + rand() * 31.5;
                if (getWaterBasinDepth(px, pz) > 0.04) {
                    ctx.fillStyle = rand() > 0.5 ? "rgba(210,198,180,0.34)" : "rgba(26,34,44,0.44)";
                    ctx.beginPath(); ctx.arc(toPx(px), toPx(pz), (0.12 + rand() * 0.25) * scale, 0, Math.PI * 2); ctx.fill();
                }
            }
            ctx.restore();

            /* 3. Textured Architectural Stone Plazas */
            const drawStonePlaza = (cx, cz, w, h, rad = 1.6) => {
                ctx.save();
                const x = toPx(cx - w / 2), y = toPx(cz - h / 2), pw = w * scale, ph = h * scale;
                ctx.fillStyle = isNight ? "#1a2434" : (isWinter ? "#94a3b8" : (isSunset ? "#b59a7e" : "#a8b0bc"));
                ctx.beginPath(); ctx.roundRect(x, y, pw, ph, rad * scale); ctx.fill();
                ctx.strokeStyle = isNight ? "#334155" : "#475569"; ctx.lineWidth = 0.22 * scale; ctx.stroke();
                ctx.strokeStyle = isNight ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.16)"; ctx.lineWidth = 1.3;
                const step = 1.45 * scale;
                ctx.beginPath();
                for (let gx = x + step; gx < x + pw; gx += step) { ctx.moveTo(gx, y + 3); ctx.lineTo(gx, y + ph - 3); }
                for (let gy = y + step; gy < y + ph; gy += step) { ctx.moveTo(x + 3, gy); ctx.lineTo(x + pw - 3, gy); }
                ctx.stroke();
                ctx.restore();
            };
            drawStonePlaza(0, -34.5, 49.5, 14.0, 2.2);
            drawStonePlaza(39.2, 0, 11.2, 31.5, 2.0);
            drawStonePlaza(-39, 12, 11.5, 10.5, 1.8);
            drawStonePlaza(-39, -10, 12.8, 12.0, 4.0);
            drawStonePlaza(33.8, 35.8, 13.8, 13.5, 6.4);
            drawStonePlaza(0, 38, 12.5, 10.5, 3.2);

            /* 4. Photorealistic Weathered Asphalt Roads (with Winter Curb Slush/Salt Rim, Tar Cracks & Tire Wear!) */
            const curbCol = isNight ? "#2a374f" : (isWinter ? "#b8c7d8" : (isSunset ? "#b89c82" : "#98a4b2"));
            const asphaltBase = isNight ? "#151a24" : (isWinter ? "#242a34" : (isSunset ? "#2a2429" : "#21262e"));
            const asphaltCore = isNight ? "#121721" : (isWinter ? "#1f252e" : (isSunset ? "#252025" : "#1d222a"));
            const stripeCol = isNight ? "rgba(56,189,248,0.82)" : (isSunset ? "rgba(255,232,188,0.88)" : "rgba(244,247,250,0.88)");
            const edgeCol = isNight ? "rgba(56,189,248,0.48)" : (isSunset ? "rgba(255,212,160,0.52)" : "rgba(240,244,248,0.48)");

            const roads = [
                [0, 30, 0, -27.5, 7.6], [-30, 0, -24.5, 0, 6.8], [-12.5, 0, 32, 0, 6.8],
                [-21, -26.5, 21, -26.5, 5.4], [31, -13, 31, 13, 5.4], [-29, -10, -29, 13, 5.4],
                [3.4, 13.8, 23, 24.4, 5.2]
            ];

            ctx.save();
            ctx.lineCap = "round"; ctx.lineJoin = "round";

            // Subtle winter road-salt / plowed slush border along edges of curbs!
            if (isWinter && !isNight) {
                roads.forEach(([x1, z1, x2, z2, w]) => {
                    ctx.strokeStyle = "rgba(86,98,114,0.28)";
                    ctx.lineWidth = (w + 2.35) * scale;
                    ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
                });
            }

            // Curb shoulders
            roads.forEach(([x1, z1, x2, z2, w]) => {
                ctx.strokeStyle = curbCol; ctx.lineWidth = (w + 1.55) * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            ctx.fillStyle = curbCol;
            ctx.beginPath(); ctx.roundRect(toPx(-7.8), toPx(-7.8), 15.6 * scale, 15.6 * scale, 3.8 * scale); ctx.fill();

            const drawRoundabout = (cx, cz, r, ringCol) => {
                ctx.beginPath(); ctx.arc(toPx(cx), toPx(cz), (r + 0.72) * scale, 0, Math.PI * 2); ctx.fillStyle = curbCol; ctx.fill();
                ctx.beginPath(); ctx.arc(toPx(cx), toPx(cz), r * scale, 0, Math.PI * 2); ctx.fillStyle = asphaltBase; ctx.fill();
                ctx.beginPath(); ctx.arc(toPx(cx), toPx(cz), (r - 1.1) * scale, 0, Math.PI * 2);
                ctx.strokeStyle = ringCol; ctx.lineWidth = 0.24 * scale; ctx.setLineDash([0.9 * scale, 0.9 * scale]); ctx.stroke(); ctx.setLineDash([]);
            };
            drawRoundabout(0, 29, 6.8, isNight ? "rgba(244,114,182,0.72)" : "rgba(244,114,182,0.60)");
            drawRoundabout(24, 25, 7.4, isNight ? "rgba(96,165,250,0.72)" : "rgba(56,189,248,0.60)");

            // Dark tarmac pavement
            roads.forEach(([x1, z1, x2, z2, w]) => {
                ctx.strokeStyle = asphaltBase; ctx.lineWidth = w * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            ctx.fillStyle = asphaltBase;
            ctx.beginPath(); ctx.roundRect(toPx(-7.1), toPx(-7.1), 14.2 * scale, 14.2 * scale, 3.2 * scale); ctx.fill();

            // Lane border stripes + core asphalt
            roads.forEach(([x1, z1, x2, z2, w]) => {
                ctx.strokeStyle = edgeCol; ctx.lineWidth = (w - 0.52) * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            roads.forEach(([x1, z1, x2, z2, w]) => {
                ctx.strokeStyle = asphaltCore; ctx.lineWidth = (w - 0.86) * scale;
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });

            // Realistic worn lighter-grey tire tracks in driving lanes
            ctx.strokeStyle = isWinter ? "rgba(220,235,250,0.065)" : "rgba(255,255,255,0.042)";
            ctx.lineWidth = 1.18 * scale;
            [[-1.75, -26, -1.75, 26], [1.75, -26, 1.75, 26], [-11, -1.45, 30, -1.45], [-11, 1.45, 30, 1.45]].forEach(([x1, z1, x2, z2]) => {
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });

            // Subtle dark tar-sealed pavement cracks for hyper-realistic street weathering!
            ctx.strokeStyle = "rgba(6,8,12,0.52)";
            ctx.lineWidth = 1.6;
            [[-2.2, -16, 1.8, -14.8], [-1.5, 13.5, 2.4, 15.2], [12.5, -2.1, 16.2, 1.6], [22.0, 1.8, 25.5, -1.4], [-28.5, 4.2, -26.5, 6.8]].forEach(([x1, z1, x2, z2]) => {
                ctx.beginPath();
                ctx.moveTo(toPx(x1), toPx(z1));
                ctx.quadraticCurveTo(toPx((x1 + x2) * 0.5 + 0.5), toPx((z1 + z2) * 0.5 - 0.4), toPx(x2), toPx(z2));
                ctx.stroke();
            });

            // Clean dashed centerlines
            const dashedLines = [
                [0, -25.2, 0, -10.0], [0, 10.0, 0, 22.8], [10.0, 0, 29.0, 0],
                [-29.2, 0, -25.0, 0], [-12.0, 0, -10.0, 0], [-19.5, -26.5, 19.5, -26.5],
                [31, -11.5, 31, 11.5], [-29, -8.5, -29, 11.5], [5.5, 15.0, 17.5, 21.4]
            ];
            ctx.strokeStyle = stripeCol; ctx.lineWidth = 0.21 * scale; ctx.setLineDash([1.35 * scale, 1.35 * scale]);
            dashedLines.forEach(([x1, z1, x2, z2]) => {
                ctx.beginPath(); ctx.moveTo(toPx(x1), toPx(z1)); ctx.lineTo(toPx(x2), toPx(z2)); ctx.stroke();
            });
            ctx.setLineDash([]);

            ctx.fillStyle = asphaltCore;
            ctx.beginPath(); ctx.roundRect(toPx(-6.45), toPx(-6.45), 12.9 * scale, 12.9 * scale, 2.7 * scale); ctx.fill();

            // Heavy mineral asphalt aggregate noise across every road surface!
            for (let i = 0; i < 4800; i++) {
                const rx = (rand() - 0.5) * 84, rz = (rand() - 0.5) * 84;
                let onRoad = Math.abs(rx) < 7 && Math.abs(rz) < 7;
                if (!onRoad) {
                    for (let r = 0; r < roads.length; r++) {
                        if (distToSegment(rx, rz, roads[r][0], roads[r][1], roads[r][2], roads[r][3]) < roads[r][4] * 0.48) { onRoad = true; break; }
                    }
                }
                if (onRoad) {
                    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.18)";
                    ctx.fillRect(toPx(rx), toPx(rz), 2.3, 2.3);
                }
            }

            // Cast-iron manhole covers & curb storm grates
            [[3.0, -12.0], [-3.0, 12.0], [15.5, 2.4], [-27.2, -5.5], [29.2, 6.2], [11.5, -25.2]].forEach(([mx, mz]) => {
                ctx.fillStyle = "#111622"; ctx.beginPath(); ctx.arc(toPx(mx), toPx(mz), 0.48 * scale, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.stroke();
                ctx.beginPath(); ctx.arc(toPx(mx), toPx(mz), 0.30 * scale, 0, Math.PI * 2); ctx.stroke();
            });

            ctx.strokeStyle = isNight ? "rgba(56,189,248,0.42)" : "rgba(255,255,255,0.26)";
            ctx.lineWidth = 0.16 * scale; ctx.setLineDash([0.85 * scale, 0.85 * scale]);
            ctx.beginPath(); ctx.roundRect(toPx(-5.95), toPx(-5.95), 11.9 * scale, 11.9 * scale, 2.2 * scale); ctx.stroke();
            ctx.setLineDash([]);

            // Slightly weathered painted crosswalks (subtle dark tarmac texture shows through!)
            const drawCrosswalk = (cx, cz, horizontal) => {
                ctx.fillStyle = "rgba(244,247,250,0.84)";
                for (let k = -2; k <= 2; k++) {
                    if (horizontal) ctx.fillRect(toPx(cx + k * 1.18 - 0.34), toPx(cz - 1.0), 0.68 * scale, 2.0 * scale);
                    else ctx.fillRect(toPx(cx - 1.0), toPx(cz + k * 1.18 - 0.34), 2.0 * scale, 0.68 * scale);
                }
            };
            drawCrosswalk(0, -8.2, true); drawCrosswalk(0, 8.2, true);
            drawCrosswalk(8.2, 0, false); drawCrosswalk(-8.2, 0, false);
            ctx.restore();

            /* 5. Glossy Maple Wood-Plank Bowling Alley */
            ctx.save();
            const bx = toPx(-28.5), bz = toPx(20), bw = 7 * scale, bh = 19 * scale;
            ctx.fillStyle = "#181d27"; ctx.fillRect(bx - 0.55 * scale, bz, bw + 1.1 * scale, bh);
            ctx.fillStyle = isNight ? "#3a2515" : (isWinter ? "#c9965c" : "#dea460"); ctx.fillRect(bx, bz, bw, bh);
            ctx.strokeStyle = "rgba(84,36,8,0.32)"; ctx.lineWidth = 0.1 * scale;
            for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(bx + (bw / 10) * i, bz); ctx.lineTo(bx + (bw / 10) * i, bz + bh); ctx.stroke(); }
            ctx.fillStyle = "#dc2626"; ctx.fillRect(bx, bz + 3.2 * scale, bw, 0.3 * scale);
            ctx.fillStyle = "rgba(92,38,10,0.65)";
            for (let a = -2; a <= 2; a++) {
                const ax = bx + bw / 2 + a * 0.9 * scale, ay = bz + (6.6 + Math.abs(a) * 0.55) * scale;
                ctx.beginPath(); ctx.moveTo(ax, ay + 0.6 * scale); ctx.lineTo(ax - 0.22 * scale, ay); ctx.lineTo(ax + 0.22 * scale, ay); ctx.closePath(); ctx.fill();
            }
            ctx.restore();

            /* 6. Striped Mini Soccer Pitch */
            ctx.save();
            const sx = toPx(-18), sz = toPx(13.5), sw = 10.5 * scale, sh = 13 * scale;
            for (let r = 0; r < 8; r++) {
                ctx.fillStyle = (r % 2 === 0)
                    ? (isNight ? "#124229" : (isWinter ? "#467d5e" : "#25853b"))
                    : (isNight ? "#0c331f" : (isWinter ? "#386b4e" : "#1d6e30"));
                ctx.fillRect(sx, sz + (sh / 8) * r, sw, sh / 8 + 1);
            }
            ctx.strokeStyle = "rgba(255,255,255,0.90)"; ctx.lineWidth = 0.22 * scale;
            ctx.strokeRect(sx, sz, sw, sh);
            ctx.beginPath(); ctx.moveTo(sx, sz + sh / 2); ctx.lineTo(sx + sw, sz + sh / 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(sx + sw / 2, sz + sh / 2, 1.85 * scale, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(sx + sw / 2, sz + sh / 2, 0.22 * scale, 0, Math.PI * 2); ctx.fill();
            ctx.strokeRect(sx + sw * 0.20, sz + sh - 2.8 * scale, sw * 0.60, 2.8 * scale);
            ctx.strokeRect(sx + sw * 0.34, sz + sh - 1.1 * scale, sw * 0.32, 1.1 * scale);
            ctx.restore();

            /* 7. Stunt Jump Checkered Landing Pad + Launch Rubber Burnout Tracks */
            ctx.save();
            ctx.strokeStyle = "rgba(8,10,14,0.34)"; ctx.lineWidth = 0.42 * scale;
            [16.05, 17.95].forEach(tx => {
                ctx.beginPath(); ctx.moveTo(toPx(tx), toPx(-9.2)); ctx.lineTo(toPx(tx), toPx(-12.2)); ctx.stroke();
            });
            const lx = toPx(14.0), lz = toPx(-24.8), lw = 6.0 * scale, lh = 3.2 * scale;
            for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
                ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(248,250,252,0.85)" : "rgba(15,23,42,0.82)";
                ctx.fillRect(lx + (lw / 6) * c, lz + (lh / 3) * r, lw / 6, lh / 3);
            }
            ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 0.22 * scale; ctx.strokeRect(lx, lz, lw, lh);
            ctx.restore();

            /* 8. Crisp Unclipped Road Stencil Typography */
            const drawStencil = (text, x, z, size = 1.25, rot = 0, color = null) => {
                ctx.save();
                ctx.translate(toPx(x), toPx(z)); ctx.rotate(rot);
                ctx.font = `800 ${size * scale}px Poppins, sans-serif`;
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillStyle = "rgba(0,0,0,0.48)"; ctx.fillText(text, 2, 2);
                ctx.fillStyle = color || (isNight ? "rgba(224,242,254,0.92)" : "rgba(248,250,252,0.92)");
                ctx.fillText(text, 0, 0);
                ctx.restore();
            };
            drawStencil("TAKÁCS RÓBERT", 0, 2.3, 1.32, 0, isNight ? "#38bdf8" : "#ffffff");
            drawStencil("PORTFOLIO WORLD", 0, 4.1, 0.66, 0, isNight ? "#94a3b8" : "rgba(226,232,240,0.82)");
            drawStencil("↑ PROJECTS", 0, -18.2, 0.80);
            drawStencil("WORK →", 19.2, 0, 0.92);
            drawStencil("← BRIDGE", -10.5, -1.9, 0.56);
            drawStencil("↓ CONTACT", 0, 18.8, 0.80);
            drawStencil("SKILLS ↘", 13.8, 19.4, 0.82, 0.48);
            drawStencil("BOWLING", -25, 22.0, 0.86, 0, isNight ? "#fbbf24" : "#5c260a");
            drawStencil("STUNT RAMP ↑", 17, -10.0, 0.78, 0, isWinter && !isNight ? "#1e293b" : "#ffffff");
        }, { srgb: true, aniso: 8 });
    }

    /* ---------- BUILD SCULPTED TERRAIN + ROLLING ALPINE HORIZON ---------- */
    function buildTerrainAndHorizon(world) {
        const textures = world.textures;
        const groundTex = drawRichGroundCanvas(textures, world.theme, world.season);
        const roughTex = drawGroundRoughnessMap(textures, world.theme, world.season);

        const geo = new THREE.PlaneGeometry(132, 132, 160, 160);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            pos.setY(i, getTerrainHeight(pos.getX(i), pos.getZ(i)));
        }
        geo.computeVertexNormals();

        world.cloudUniforms = { uTime: { value: 0 }, uStrength: { value: 0.16 } };
        world.groundMat = new THREE.MeshStandardMaterial({
            map: groundTex,
            normalMap: textures.terrainNormal,
            normalScale: new THREE.Vector2(0.16, 0.16),
            roughnessMap: roughTex,
            roughness: 1.0,
            metalness: 0.03,
            envMapIntensity: 0.34
        });
        window.WorldShaders.patchGroundCloudShadows(world.groundMat, world.cloudUniforms);

        world.groundMesh = new THREE.Mesh(geo, world.groundMat);
        world.groundMesh.receiveShadow = true;
        world.scene.add(world.groundMesh);

        // Sculpted Outer Rolling Alpine Foothills
        const outerGeo = new THREE.PlaneGeometry(440, 440, 112, 112);
        outerGeo.rotateX(-Math.PI / 2);
        const opos = outerGeo.attributes.position;
        const ocols = new Float32Array(opos.count * 3);
        const tmpC = new THREE.Color();
        for (let i = 0; i < opos.count; i++) {
            const vx = opos.getX(i), vz = opos.getZ(i);
            const y = getOuterHillHeight(vx, vz);
            const insidePark = Math.abs(vx) < 62 && Math.abs(vz) < 62;
            opos.setY(i, insidePark ? -1.4 : y);
            const hNorm = Math.max(0, Math.min(1, y / 24));
            tmpC.setRGB(0.82 + hNorm * 0.24, 0.86 + hNorm * 0.20, 0.84 + hNorm * 0.22);
            ocols[i * 3] = tmpC.r; ocols[i * 3 + 1] = tmpC.g; ocols[i * 3 + 2] = tmpC.b;
        }
        outerGeo.setAttribute("color", new THREE.BufferAttribute(ocols, 3));
        outerGeo.computeVertexNormals();

        world.skirtMat = new THREE.MeshStandardMaterial({
            map: textures.hillsideAlbedo,
            color: 0x30823c,
            vertexColors: true,
            normalMap: textures.terrainNormal,
            normalScale: new THREE.Vector2(0.72, 0.72),
            roughness: 0.94,
            metalness: 0.0,
            envMapIntensity: 0.14
        });
        window.WorldShaders.patchGroundCloudShadows(world.skirtMat, world.cloudUniforms);
        const outerMesh = new THREE.Mesh(outerGeo, world.skirtMat);
        outerMesh.receiveShadow = true;
        world.scene.add(outerMesh);

        // Raised 3D Stone Curbs with True Sobel Normal Map + Glowing Road Studs
        const curbMat = new THREE.MeshStandardMaterial({
            map: textures.stoneAlbedo,
            normalMap: textures.stoneNormal,
            normalScale: new THREE.Vector2(0.8, 0.8),
            color: 0xcbd5e1,
            roughness: 0.78
        });
        [
            [-4.25, -18.2, 0.34, 15.2], [4.25, -18.2, 0.34, 15.2],
            [-4.25, 16.0, 0.34, 12.2], [4.25, 19.6, 0.34, 5.4],
            [18.8, -3.85, 19.2, 0.34], [18.8, 3.85, 19.2, 0.34]
        ].forEach(([cx, cz, sx, sz]) => {
            const curb = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.14, sz), curbMat);
            curb.position.set(cx, 0.06, cz); curb.receiveShadow = true; curb.castShadow = true;
            world.scene.add(curb);
        });

        world.roadStudMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.65
        });
        const studGeo = new THREE.BoxGeometry(0.16, 0.05, 0.22);
        const studCoords = [];
        for (let z = -24; z <= -11; z += 3.2) studCoords.push([-3.55, z], [3.55, z]);
        for (let z = 11; z <= 21; z += 3.2) studCoords.push([-3.55, z], [3.55, z]);
        for (let x = 11; x <= 27; x += 3.2) studCoords.push([x, -3.15], [x, 3.15]);
        const studInst = new THREE.InstancedMesh(studGeo, world.roadStudMat, studCoords.length);
        const dummy = new THREE.Object3D();
        studCoords.forEach(([sx, sz], i) => {
            dummy.position.set(sx, 0.025, sz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
            dummy.updateMatrix(); studInst.setMatrixAt(i, dummy.matrix);
        });
        studInst.instanceMatrix.needsUpdate = true;
        world.scene.add(studInst);
    }

    /* ---------- BUILD RECESSED SHADER WATER, WATERFALL, BOAT & MASTER TIMBER BRIDGE ---------- */
    function buildWaterWaterfallAndBridge(world) {
        const textures = world.textures;
        const waterGroup = new THREE.Group();

        const waterShader = window.WorldShaders.createWaterMaterial();
        world.waterMat = waterShader.material;
        world.waterUniforms = waterShader.uniforms;

        const northWater = new THREE.Mesh(new THREE.CircleGeometry(6.5, 44), world.waterMat);
        northWater.rotation.x = -Math.PI / 2; northWater.scale.set(1.0, 0.80, 1.0);
        northWater.position.set(-18.5, -0.18, -14.0);
        waterGroup.add(northWater);

        const southWater = new THREE.Mesh(new THREE.CircleGeometry(4.55, 36), world.waterMat);
        southWater.rotation.x = -Math.PI / 2; southWater.scale.set(1.0, 0.78, 1.0);
        southWater.position.set(-18.5, -0.18, 8.2);
        waterGroup.add(southWater);

        const riverWater = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 22.8, 16, 44), world.waterMat);
        riverWater.rotation.x = -Math.PI / 2; riverWater.position.set(-18.5, -0.185, -2.8);
        waterGroup.add(riverWater);

        // Sculpted Mossy Granite Waterfall Outcrop (-24.2, -16.8) with true sRGB granite texture!
        const rockMat = new THREE.MeshStandardMaterial({
            map: textures.graniteAlbedo,
            normalMap: textures.graniteNormal,
            normalScale: new THREE.Vector2(1.0, 1.0),
            color: 0xaab4c2,
            roughness: 0.88,
            flatShading: true
        });
        const wfGroup = new THREE.Group();
        wfGroup.position.set(-24.2, 0, -16.8); wfGroup.rotation.y = 0.62;
        [
            [0, 1.15, -0.6, 1.8, 1.4, 1.3], [-1.3, 0.85, -0.2, 1.3, 1.0, 1.1],
            [1.25, 0.9, -0.25, 1.35, 1.05, 1.05], [-0.4, 1.95, -0.85, 1.25, 0.95, 1.0],
            [0.65, 1.65, -0.75, 1.15, 0.85, 0.95]
        ].forEach(([rx, ry, rz, sx, sy, sz]) => {
            const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), rockMat);
            boulder.scale.set(sx, sy, sz); boulder.position.set(rx, ry, rz);
            boulder.castShadow = true; boulder.receiveShadow = true;
            wfGroup.add(boulder);
        });

        const snowRockMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.68, flatShading: true });
        [[-0.4, 2.75, -0.85, 1.0], [0.65, 2.38, -0.75, 0.92], [-1.3, 1.72, -0.2, 0.95]].forEach(([sx, sy, sz, r]) => {
            const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), snowRockMat);
            cap.scale.set(1.1, 0.45, 1.0); cap.position.set(sx, sy, sz);
            wfGroup.add(cap); world.seasonalSnowMeshes.push(cap);
        });

        const wfShader = window.WorldShaders.createWaterfallMaterial();
        world.waterfallUniforms = wfShader.uniforms;
        const wfSheet = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.55, 6, 12), wfShader.material);
        wfSheet.position.set(0.05, 0.98, 0.48); wfSheet.rotation.x = -0.34;
        wfGroup.add(wfSheet);

        // Frozen crystalline icicle curtain on waterfall rock rim in Winter!
        const wfIcicleMat = new THREE.MeshPhysicalMaterial({ color: 0xe6f6ff, roughness: 0.10, clearcoat: 1.0, transparent: true, opacity: 0.86 });
        const wfIcicles = new THREE.Group();
        for (let ic = 0; ic < 7; ic++) {
            const iLen = 0.45 + (ic % 3) * 0.24;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, iLen, 5), wfIcicleMat);
            cone.rotation.x = Math.PI;
            cone.position.set(-0.78 + ic * 0.26, 2.02 - iLen * 0.5, 0.18 + (ic % 2) * 0.12);
            wfIcicles.add(cone);
        }
        wfGroup.add(wfIcicles);
        world.seasonalSnowMeshes.push(wfIcicles);

        const mistSprites = [];
        const mistMat = new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xe6f7ff, transparent: true, opacity: 0.42, depthWrite: false });
        for (let i = 0; i < 6; i++) {
            const ms = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mistMat);
            ms.position.set((i % 3 - 1) * 0.55, 0.05, 1.05 + (i % 2) * 0.3);
            wfGroup.add(ms); mistSprites.push({ mesh: ms, phase: i * 1.1 });
        }
        world.animatedObjects.push(t => {
            const frozen = world.season === "winter";
            mistSprites.forEach(m => {
                m.mesh.visible = !frozen;
                if (!frozen) {
                    const p = (t * 0.9 + m.phase) % 1;
                    m.mesh.position.y = -0.05 + p * 0.95; m.mesh.scale.setScalar(0.65 + p * 0.9);
                }
            });
        });
        waterGroup.add(wfGroup);
        world.addStaticCircle(-24.2, -16.8, 2.4);

        // Instanced Riverbank Boulders & Pebbles
        const rockPositions = [], rRand = textures.seededRand(707);
        for (let i = 0; i < 34; i++) {
            const ang = (i / 34) * Math.PI * 2;
            const px = -18.5 + Math.cos(ang) * (6.2 + (rRand() - 0.5) * 1.1);
            const pz = -14.0 + Math.sin(ang) * (4.9 + (rRand() - 0.5) * 0.9);
            if (pz > -10.5 && Math.abs(px + 18.5) < 2.6) continue;
            rockPositions.push([px, getTerrainHeight(px, pz) + 0.14, pz, 0.32 + rRand() * 0.55]);
        }
        for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2;
            const px = -18.5 + Math.cos(ang) * (4.35 + (rRand() - 0.5) * 0.8);
            const pz = 8.2 + Math.sin(ang) * (3.4 + (rRand() - 0.5) * 0.7);
            if (pz < 5.6 && Math.abs(px + 18.5) < 2.6) continue;
            rockPositions.push([px, getTerrainHeight(px, pz) + 0.12, pz, 0.25 + rRand() * 0.45]);
        }
        for (let i = 0; i < 52; i++) {
            const side = i % 2 === 0 ? -1 : 1, pz = -9.8 + rRand() * 15.2;
            if (Math.abs(pz) < 3.7) continue;
            const px = -18.5 + side * (2.6 + rRand() * 1.3);
            rockPositions.push([px, getTerrainHeight(px, pz) + 0.08, pz, 0.22 + rRand() * 0.42]);
        }
        const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMat, rockPositions.length);
        rockInst.castShadow = true; rockInst.receiveShadow = true;
        const dummy = new THREE.Object3D();
        rockPositions.forEach(([x, y, z, s], i) => {
            dummy.position.set(x, y, z); dummy.rotation.set(rRand() * 3, rRand() * 6, rRand() * 3);
            dummy.scale.set(s * 1.25, s * 0.62, s * 0.95); dummy.updateMatrix(); rockInst.setMatrixAt(i, dummy.matrix);
        });
        rockInst.instanceMatrix.needsUpdate = true;
        waterGroup.add(rockInst);

        // Floating Lily Pads & Lotus Flowers
        world.pondLilyGroup = new THREE.Group();
        const padMat = new THREE.MeshStandardMaterial({ color: 0x1d7a36, roughness: 0.55 });
        const lotusOuterMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x4c0519, roughness: 0.3 });
        const lotusInnerMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0x713f12, roughness: 0.28 });
        [[-21.2, -14.8], [-16.2, -12.4], [-19.4, -11.4], [-15.8, -15.6], [-21.8, -12.8], [-19.8, 7.6], [-17.0, 8.8], [-18.4, 9.6]].forEach(([px, pz], idx) => {
            const lp = new THREE.Group();
            lp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 18, 1, false, 0.35, Math.PI * 1.82), padMat));
            if (idx % 2 === 0) {
                for (let p = 0; p < 6; p++) {
                    const a = (p / 6) * Math.PI * 2;
                    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 5), lotusOuterMat);
                    petal.position.set(Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14);
                    petal.rotation.z = -Math.cos(a) * 0.45; petal.rotation.x = Math.sin(a) * 0.45;
                    lp.add(petal);
                }
                const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), lotusInnerMat); core.position.y = 0.14;
                lp.add(core);
            }
            lp.position.set(px, -0.15, pz); world.pondLilyGroup.add(lp);
            world.animatedObjects.push(t => { lp.position.y = -0.15 + Math.sin(t * 1.7 + idx) * 0.024; lp.rotation.y = Math.sin(t * 0.5 + idx) * 0.24; });
        });
        waterGroup.add(world.pondLilyGroup);

        // Swimming Duck Family
        world.pondDuckGroup = new THREE.Group();
        const makeDuck = (scale, isMother) => {
            const d = new THREE.Group();
            const bodyMat = new THREE.MeshStandardMaterial({ color: isMother ? 0xf8fafc : 0xfacc15, roughness: 0.65 });
            const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bodyMat); body.scale.set(0.82, 0.72, 1.32); body.position.y = 0.16;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), isMother ? new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 }) : bodyMat);
            head.position.set(0, 0.42, 0.28);
            const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), beakMat); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.39, 0.48);
            const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), bodyMat); tail.rotation.x = -0.9; tail.position.set(0, 0.26, -0.38);
            const wake = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 16), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
            wake.rotation.x = -Math.PI / 2; wake.position.y = 0.03;
            d.add(body, head, beak, tail, wake); d.scale.setScalar(scale); return d;
        };
        const duckFamily = [{ mesh: makeDuck(1.0, true), lag: 0 }, { mesh: makeDuck(0.55, false), lag: 0.28 }, { mesh: makeDuck(0.52, false), lag: 0.52 }];
        duckFamily.forEach(df => world.pondDuckGroup.add(df.mesh));
        waterGroup.add(world.pondDuckGroup);
        world.animatedObjects.push(t => {
            if (world.season === "winter") { world.pondDuckGroup.visible = false; return; }
            world.pondDuckGroup.visible = true;
            duckFamily.forEach(df => {
                const a = t * 0.42 - df.lag;
                const x = -18.5 + Math.cos(a) * 2.55, z = -14.1 + Math.sin(a * 2) * 1.45;
                const nx = -18.5 + Math.cos(a + 0.05) * 2.55, nz = -14.1 + Math.sin((a + 0.05) * 2) * 1.45;
                df.mesh.position.set(x, -0.17 + Math.sin(t * 4.5 - df.lag * 4) * 0.025, z);
                df.mesh.rotation.y = Math.atan2(nx - x, nz - z);
            });
        });

        // Winter Snowman & Glowing Ice Lanterns on Frozen Pond
        world.winterPondGroup = new THREE.Group();
        const smSnowMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.65 });
        const coalMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
        const scarfMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
        const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
        const snowman = new THREE.Group(); snowman.position.set(-18.2, -0.16, -14.2); snowman.rotation.y = 0.75;
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), smSnowMat); b1.position.y = 0.64; b1.castShadow = true;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), smSnowMat); b2.position.y = 1.56; b2.castShadow = true;
        const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), smSnowMat); b3.position.y = 2.28; b3.castShadow = true;
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.11, 8, 18), scarfMat); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.98;
        const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.08), scarfMat); scarfTail.position.set(0.24, 1.72, 0.34); scarfTail.rotation.z = -0.25;
        const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 16), coalMat); hatBrim.position.y = 2.60;
        const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.33, 0.48, 16), coalMat); hatTop.position.y = 2.86; hatTop.castShadow = true;
        const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 16), scarfMat); hatBand.position.y = 2.68;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.38, 8), carrotMat); nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.28, 0.46);
        [-0.13, 0.13].forEach(ex => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), coalMat); eye.position.set(ex, 2.38, 0.34); snowman.add(eye); });
        [1.36, 1.56, 1.76].forEach(by => { const btn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), coalMat); btn.position.set(0, by, 0.51); snowman.add(btn); });
        [-1, 1].forEach(side => {
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.95, 6), new THREE.MeshStandardMaterial({ color: 0x4a2912, roughness: 0.9 }));
            arm.position.set(side * 0.72, 1.72, 0); arm.rotation.z = -side * 1.15; snowman.add(arm);
        });
        snowman.add(b1, b2, b3, scarf, scarfTail, hatBrim, hatTop, hatBand, nose);
        world.winterPondGroup.add(snowman);

        const iceGlowMat = new THREE.MeshStandardMaterial({ color: 0xd8f3ff, emissive: 0xffa726, emissiveIntensity: 1.6, roughness: 0.25, transparent: true, opacity: 0.88 });
        [[-15.6, -13.2], [-20.8, -14.6], [-17.2, -16.4], [-18.5, 8.2]].forEach(([ix, iz]) => {
            const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.46, 8), iceGlowMat); l.position.set(ix, 0.08, iz);
            world.winterPondGroup.add(l);
        });
        waterGroup.add(world.winterPondGroup);

        // Timber Fishing Pier + Moored Rowboat
        const pierWood = new THREE.MeshStandardMaterial({
            map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.78
        });
        const pierGroup = new THREE.Group(); pierGroup.position.set(-13.2, 0, -14.0);
        for (let i = 0; i < 8; i++) {
            const plank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 2.35), pierWood);
            plank.position.set(-1.6 + i * 0.40, 0.16, 0); plank.castShadow = true; plank.receiveShadow = true; pierGroup.add(plank);
        }
        [[-1.4, -1.05], [-1.4, 1.05], [0.8, -1.05], [0.8, 1.05]].forEach(([px, pz]) => {
            const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.25, 10), pierWood); piling.position.set(px, -0.1, pz); piling.castShadow = true; pierGroup.add(piling);
        });
        const pierBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xff9f1c, emissiveIntensity: 1.2 });
        const pierLantern = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), pierBulbMat); pierLantern.position.set(-1.4, 0.72, -1.05);
        pierGroup.add(pierLantern); world.lampLights.push({ bulbMat: pierBulbMat, glowMesh: null });
        waterGroup.add(pierGroup);

        const boat = new THREE.Group(); boat.position.set(-15.5, -0.14, -15.4); boat.rotation.y = 0.55;
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 0.38, 12), new THREE.MeshStandardMaterial({ color: 0x7c3f1d, normalMap: textures.woodPlankNormal, roughness: 0.72 }));
        hull.scale.set(1.0, 1.0, 2.15); hull.castShadow = true;
        const seat1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.24), pierWood); seat1.position.set(0, 0.14, -0.15);
        const seat2 = seat1.clone(); seat2.position.z = 0.45;
        const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.8, 6), pierWood);
        oar.rotation.x = Math.PI / 2; oar.rotation.z = 0.14; oar.position.set(0.24, 0.20, 0.05);
        boat.add(hull, seat1, seat2, oar); waterGroup.add(boat);
        world.animatedObjects.push(t => {
            if (world.season === "winter") { boat.position.y = -0.10; boat.rotation.z = 0.05; return; }
            boat.position.y = -0.14 + Math.sin(t * 1.9) * 0.03; boat.rotation.z = Math.sin(t * 1.4) * 0.045;
        });
        world.scene.add(waterGroup);

        world.addStaticCircle(-18.5, -14.0, 5.7); world.addStaticCircle(-18.5, 8.2, 3.8);
        world.addStaticBox(-18.5, -6.5, 2.9, 2.2); world.addStaticBox(-18.5, 5.6, 2.9, 1.3);

        /* ===== MASTER-CRAFTED ARCHED BOWSTRING TIMBER TRUSS BRIDGE (With True Sobel Normal Maps!) ===== */
        const bridgeX = -18.5, bridgeZ = 0, halfLen = 6.6, halfWidth = 3.6, archHeight = 1.62;
        const bridgeGroup = new THREE.Group(); bridgeGroup.position.set(bridgeX, 0, bridgeZ);

        const deckTex = textures.makeCanvasTexture(512, 256, (ctx, w, h) => {
            ctx.fillStyle = "#66391a"; ctx.fillRect(0, 0, w, h);
            const planks = 14, pw = w / planks;
            for (let i = 0; i < planks; i++) {
                ctx.fillStyle = i % 3 === 0 ? "#7c4824" : (i % 3 === 1 ? "#5e3316" : "#6f3f1d");
                ctx.fillRect(i * pw + 2, 0, pw - 4, h);
                ctx.fillStyle = "rgba(32,14,4,0.22)";
                for (let g = 0; g < 6; g++) ctx.fillRect(i * pw + 4 + g * 5, 0, 2, h);
                ctx.fillStyle = "#2b1407"; ctx.fillRect(i * pw, 0, 2.8, h);
            }
            ctx.fillStyle = "rgba(255,232,196,0.18)";
            ctx.fillRect(0, h * 0.22, w, 12); ctx.fillRect(0, h * 0.78 - 12, w, 12);
        });
        const deckMat = new THREE.MeshStandardMaterial({ map: deckTex, normalMap: textures.woodPlankNormal, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.76 });
        const timberDark = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, color: 0x6b3e22, roughness: 0.76 });
        const timberWarm = new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, normalMap: textures.woodPlankNormal, color: 0x9c6034, roughness: 0.72 });
        const wroughtIron = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.36, metalness: 0.85 });
        const stoneMasonry = new THREE.MeshStandardMaterial({ map: textures.stoneAlbedo, normalMap: textures.stoneNormal, normalScale: new THREE.Vector2(1.0, 1.0), color: 0xb8bec8, roughness: 0.84 });
        const snowTrimMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.65 });

        const segs = 20, totalLen = halfLen * 2, segLen = totalLen / segs;
        const plankGeo = new THREE.BoxGeometry(segLen + 0.14, 0.30, halfWidth * 2);
        const curbGeo = new THREE.BoxGeometry(segLen + 0.12, 0.24, 0.34);
        const beamGeo = new THREE.BoxGeometry(segLen + 0.16, 0.38, 0.34);
        for (let i = 0; i < segs; i++) {
            const tMid = (i + 0.5) / segs, xL = -halfLen + tMid * totalLen;
            const yMid = archHeight * Math.sin(Math.PI * tMid);
            const ang = Math.atan((archHeight * Math.PI / totalLen) * Math.cos(Math.PI * tMid));
            const plank = new THREE.Mesh(plankGeo, deckMat);
            plank.position.set(xL, yMid - 0.12, 0); plank.rotation.z = ang; plank.castShadow = true; plank.receiveShadow = true;
            bridgeGroup.add(plank);
            [-halfWidth + 0.22, halfWidth - 0.22].forEach(cz => {
                const curb = new THREE.Mesh(curbGeo, timberDark); curb.position.set(xL, yMid + 0.09, cz); curb.rotation.z = ang; bridgeGroup.add(curb);
                const under = new THREE.Mesh(beamGeo, timberDark); under.position.set(xL, yMid - 0.44, cz * 0.94); under.rotation.z = ang; bridgeGroup.add(under);
            });
        }

        const endPostGeo = new THREE.BoxGeometry(0.46, 2.35, 0.46), midPostGeo = new THREE.BoxGeometry(0.24, 1.38, 0.24), collarGeo = new THREE.BoxGeometry(0.31, 0.14, 0.31);
        [-halfWidth + 0.14, halfWidth - 0.14].forEach(sideZ => {
            for (let i = 0; i <= 8; i++) {
                const t = i / 8, px = -halfLen + t * totalLen, py = archHeight * Math.sin(Math.PI * t);
                const isEnd = i === 0 || i === 8, postH = isEnd ? 2.35 : 1.38;
                const post = new THREE.Mesh(isEnd ? endPostGeo : midPostGeo, isEnd ? timberDark : timberWarm);
                post.position.set(px, py + postH / 2 - 0.12, sideZ); post.castShadow = true; bridgeGroup.add(post);

                if (!isEnd) {
                    const collar = new THREE.Mesh(collarGeo, wroughtIron); collar.position.set(px, py + 0.18, sideZ); bridgeGroup.add(collar);
                } else {
                    const ironCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 4), wroughtIron);
                    ironCap.rotation.y = Math.PI / 4; ironCap.position.set(px, py + postH + 0.42, sideZ); bridgeGroup.add(ironCap);
                    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffa726, emissiveIntensity: 0.9, roughness: 0.18 });
                    const lanternGlass = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), bulbMat); lanternGlass.position.set(px, py + postH + 0.12, sideZ);
                    bridgeGroup.add(lanternGlass);
                    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([mx, mz]) => {
                        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), wroughtIron); bar.position.set(px + mx, py + postH + 0.12, sideZ + mz); bridgeGroup.add(bar);
                    });
                    const glowMesh = new THREE.Mesh(new THREE.CircleGeometry(3.0, 22), new THREE.MeshBasicMaterial({ map: textures.softSprite, color: 0xffaa33, transparent: true, opacity: 0.18, depthWrite: false }));
                    glowMesh.rotation.x = -Math.PI / 2; glowMesh.position.set(px, 0.04, sideZ); bridgeGroup.add(glowMesh);
                    world.lampLights.push({ bulbMat, glowMesh });
                }

                if (i < 8) {
                    const t2 = (i + 1) / 8, px2 = -halfLen + t2 * totalLen, py2 = archHeight * Math.sin(Math.PI * t2);
                    const mx = (px + px2) / 2, my = (py + py2) / 2, segD = Math.hypot(px2 - px, py2 - py), ang = Math.atan2(py2 - py, px2 - px);
                    const topRail = new THREE.Mesh(new THREE.BoxGeometry(segD + 0.14, 0.22, 0.30), timberDark); topRail.position.set(mx, my + 1.24, sideZ); topRail.rotation.z = ang; topRail.castShadow = true;
                    const midRail = new THREE.Mesh(new THREE.BoxGeometry(segD + 0.08, 0.14, 0.18), timberWarm); midRail.position.set(mx, my + 0.64, sideZ); midRail.rotation.z = ang;
                    bridgeGroup.add(topRail, midRail);
                    [0.36, -0.36].forEach(tilt => {
                        const brace = new THREE.Mesh(new THREE.BoxGeometry(segD * 0.94, 0.09, 0.10), timberWarm);
                        brace.position.set(mx, my + 0.92, sideZ); brace.rotation.z = ang + tilt; bridgeGroup.add(brace);
                    });
                    const snowTrim = new THREE.Mesh(new THREE.BoxGeometry(segD + 0.06, 0.11, 0.26), snowTrimMat); snowTrim.position.set(mx, my + 1.38, sideZ); snowTrim.rotation.z = ang;
                    bridgeGroup.add(snowTrim); world.seasonalSnowMeshes.push(snowTrim);
                }
            }
        });

        [-halfLen + 0.1, halfLen - 0.1].forEach(ax => {
            const abut = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, halfWidth * 2 + 1.35), stoneMasonry);
            abut.position.set(ax, -0.42, 0); abut.castShadow = true; abut.receiveShadow = true; bridgeGroup.add(abut);
            // Natural mossy granite riprap boulders anchoring bridge abutments into riverbanks!
            [-halfWidth - 0.72, halfWidth + 0.72].forEach(rz => {
                for (let b = 0; b < 3; b++) {
                    const rip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + b * 0.08, 0), rockMat);
                    rip.position.set(ax + (Math.sign(ax) * -0.4) - b * 0.25 * Math.sign(ax), -0.18 + b * 0.08, rz + (b % 2 === 0 ? 0.18 : -0.18));
                    rip.scale.set(1.2, 0.72, 1.0);
                    rip.castShadow = true; rip.receiveShadow = true;
                    bridgeGroup.add(rip);
                }
            });
        });

        // Glistening Winter Hanging Icicles beneath both bridge deck edges!
        const icicleMat = new THREE.MeshPhysicalMaterial({
            color: 0xdff4ff, roughness: 0.08, metalness: 0.12, clearcoat: 1.0, transparent: true, opacity: 0.84
        });
        const icicleGroup = new THREE.Group();
        [-halfWidth - 0.06, halfWidth + 0.06].forEach(sideZ => {
            for (let i = 1; i < segs - 1; i += 2) {
                const tMid = (i + 0.5) / segs, xL = -halfLen + tMid * totalLen;
                const yMid = archHeight * Math.sin(Math.PI * tMid);
                for (let k = -1; k <= 1; k++) {
                    const iLen = 0.28 + ((i * 7 + k * 3 + 11) % 5) * 0.09;
                    const ic = new THREE.Mesh(new THREE.ConeGeometry(0.036, iLen, 5), icicleMat);
                    ic.rotation.x = Math.PI;
                    ic.position.set(xL + k * 0.19, yMid - 0.26 - iLen * 0.5, sideZ);
                    icicleGroup.add(ic);
                }
            }
        });
        bridgeGroup.add(icicleGroup);
        world.seasonalSnowMeshes.push(icicleGroup);

        // Hanging Bridge Flowerboxes (Lush Leafy Geraniums in warm seasons, Pine Garland + Warm Fairy Lights in Winter!)
        const bridgeBloomCols = [0xf43f5e, 0xfbbf24, 0xf472b6, 0x38bdf8];
        const bridgeLeafMat = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({
            map: textures.leafClusterTex, alphaTest: 0.35, color: 0x1a6e28, roughness: 0.88, side: THREE.DoubleSide
        }));
        const bridgeFairyMat = new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffa726, emissiveIntensity: 1.6 });
        world.lampLights.push({ bulbMat: bridgeFairyMat, glowMesh: null });
        [-halfWidth - 0.22, halfWidth + 0.22].forEach(sideZ => {
            [-2.2, 0, 2.2].forEach((bx, bi) => {
                const by = archHeight * Math.sin(Math.PI * ((bx + halfLen) / totalLen)) + 0.68;
                const box = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.32, 0.34), timberDark);
                box.position.set(bx, by, sideZ); box.castShadow = true; bridgeGroup.add(box);
                for (let k = -2; k <= 2; k++) {
                    const foliage = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.40), bridgeLeafMat);
                    foliage.position.set(bx + k * 0.26, by + 0.26, sideZ + Math.sign(sideZ) * 0.04);
                    foliage.rotation.y = k * 0.45;
                    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: bridgeBloomCols[(bi + k + 4) % 4], roughness: 0.4 }));
                    fl.position.set(bx + k * 0.26, by + 0.30, sideZ + Math.sign(sideZ) * 0.05);
                    bridgeGroup.add(foliage, fl); world.seasonalFlowerMeshes.push(foliage, fl);
                    const pineSprig = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x0d4f24, roughness: 0.78 }));
                    pineSprig.position.set(bx + k * 0.26, by + 0.20, sideZ);
                    const fairy = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), bridgeFairyMat);
                    fairy.position.set(bx + k * 0.26, by + 0.30, sideZ + Math.sign(sideZ) * 0.10);
                    bridgeGroup.add(pineSprig, fairy); world.seasonalWinterShrubMeshes.push(pineSprig, fairy);
                }
            });
        });

        [[-2.9, -2.95], [-2.9, 2.95], [2.9, -2.95], [2.9, 2.95]].forEach(([px, pz]) => {
            const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.35, 2.3, 12), timberDark); piling.position.set(px, 0.05, pz); piling.castShadow = true;
            const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.16, 12), wroughtIron); strap.position.set(px, 0.52, pz);
            bridgeGroup.add(piling, strap);
        });
        world.scene.add(bridgeGroup);
        world.bridges.push({ x: bridgeX, z: bridgeZ, halfLen, halfWidth: halfWidth - 0.35, archHeight, axis: "x" });
        world.addStaticBox(bridgeX, bridgeZ - (halfWidth + 0.22), halfLen, 0.44);
        world.addStaticBox(bridgeX, bridgeZ + (halfWidth + 0.22), halfLen, 0.44);
    }

    /* ---------- PHOTOREALISTIC ALPHA-CUTOUT ORGANIC TREES, HORIZON CONIFER FOREST, GRASS & WILDLIFE ---------- */
    function buildNatureAndWildlife(world) {
        const textures = world.textures;
        const rand = textures.seededRand(5555);

        const barkMat = new THREE.MeshStandardMaterial({
            map: textures.barkAlbedo,
            normalMap: textures.barkNormal,
            normalScale: new THREE.Vector2(1.25, 1.25),
            color: 0x866248,
            roughness: 0.92,
            envMapIntensity: 0.12
        });

        // Alpha-Cutout Organic Foliage Materials (Dappled Leafy Silhouettes + AAA Translucent Double-Sided Lighting!)
        world.pineMat1   = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.pineFrondTex, alphaTest: 0.38, color: 0x1a5e2d, roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.14 }));
        world.pineMat2   = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.pineFrondTex, alphaTest: 0.38, color: 0x267538, roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.14 }));
        world.sakuraMat1 = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.leafClusterTex, alphaTest: 0.38, color: 0xe64d94, roughness: 0.82, side: THREE.DoubleSide, envMapIntensity: 0.14 }));
        world.sakuraMat2 = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.leafClusterTex, alphaTest: 0.38, color: 0xf894c4, roughness: 0.82, side: THREE.DoubleSide, envMapIntensity: 0.14 }));
        world.oakMat1    = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.leafClusterTex, alphaTest: 0.38, color: 0x246e2c, roughness: 0.86, side: THREE.DoubleSide, envMapIntensity: 0.12 }));
        world.oakMat2    = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.leafClusterTex, alphaTest: 0.38, color: 0x3b8c38, roughness: 0.86, side: THREE.DoubleSide, envMapIntensity: 0.12 }));
        world.willowMat  = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.leafClusterTex, alphaTest: 0.34, color: 0x2c6e26, roughness: 0.92, envMapIntensity: 0.08, side: THREE.DoubleSide }));
        world.willowCurtainMat = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({ map: textures.willowFrondTex, alphaTest: 0.28, color: 0x32782c, roughness: 0.94, envMapIntensity: 0.06, side: THREE.DoubleSide }));

        // Custom depth materials so alpha-cutout trees cast REAL DAPPLED LEAFY SHADOWS!
        const leafDepthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: textures.leafClusterTex, alphaTest: 0.38 });
        const pineDepthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: textures.pineFrondTex, alphaTest: 0.38 });
        world.pineDepthMat = pineDepthMat;

        // Shared crossed bough-card geometries for ultra-fast organic tree rendering!
        const makeBoughCardGeo = (size) => {
            const g1 = new THREE.PlaneGeometry(size, size);
            const pos1 = g1.attributes.position, uv1 = g1.attributes.uv, idx1 = g1.index;
            // Combine 2 orthogonal crossed cards into ONE single geometry (half the draw calls, 3D volume from every angle!)
            const pArr = [], nArr = [], uArr = [], iArr = [];
            const angles = [0, Math.PI * 0.5];
            angles.forEach((a, k) => {
                const cosA = Math.cos(a), sinA = Math.sin(a);
                const off = k * 4;
                for (let v = 0; v < 4; v++) {
                    const x = pos1.getX(v), y = pos1.getY(v);
                    pArr.push(x * cosA, y, x * sinA);
                    nArr.push(0, 0.85, 0.52);
                    uArr.push(uv1.getX(v), uv1.getY(v));
                }
                for (let j = 0; j < idx1.count; j++) iArr.push(idx1.getX(j) + off);
            });
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(pArr, 3));
            geo.setAttribute("normal", new THREE.Float32BufferAttribute(nArr, 3));
            geo.setAttribute("uv", new THREE.Float32BufferAttribute(uArr, 2));
            geo.setIndex(iArr);
            return geo;
        };
        const leafSprigGeo = makeBoughCardGeo(1.92);
        const pineFrondGeo = new THREE.PlaneGeometry(2.15, 2.35);
        pineFrondGeo.translate(0, 1.05, 0); // pivot at branch base!

        const spawnHeroTree = (tx, tz, type, scale) => {
            const tree = new THREE.Group();
            const gy = getTerrainHeight(tx, tz);

            const ao = textures.createContactAO(2.3, 2.3, 0.60);
            ao.position.y = 0.03;
            tree.add(ao);

            // Tapered furrowed bark trunk + buttress roots
            const trunkH = type === "pine" ? 5.2 : 2.55;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(type === "pine" ? 0.07 : 0.18, 0.42, trunkH, 9), barkMat);
            trunk.position.y = trunkH * 0.5;
            trunk.castShadow = true; trunk.receiveShadow = true;
            tree.add(trunk);

            for (let r = 0; r < 3; r++) {
                const a = (r / 3) * Math.PI * 2 + rand();
                const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.17, 0.72, 6), barkMat);
                root.position.set(Math.cos(a) * 0.34, 0.18, Math.sin(a) * 0.34);
                root.rotation.z = -Math.cos(a) * 0.82; root.rotation.x = Math.sin(a) * 0.82;
                tree.add(root);
            }

            if (type === "pine") {
                // FULL MAJESTIC NORDIC SPRUCE: 8 dense spiral whorls of drooping alpha-cutout pine needle boughs!
                const whorls = [
                    { y: 0.98, count: 8, sc: 1.42, droop: 1.24 },
                    { y: 1.56, count: 8, sc: 1.30, droop: 1.20 },
                    { y: 2.16, count: 8, sc: 1.16, droop: 1.16 },
                    { y: 2.76, count: 7, sc: 1.02, droop: 1.10 },
                    { y: 3.36, count: 7, sc: 0.88, droop: 1.04 },
                    { y: 3.96, count: 6, sc: 0.72, droop: 0.96 },
                    { y: 4.54, count: 6, sc: 0.56, droop: 0.82 },
                    { y: 5.10, count: 5, sc: 0.42, droop: 0.46 }
                ];
                whorls.forEach((w, wi) => {
                    for (let b = 0; b < w.count; b++) {
                        const yaw = (b / w.count) * Math.PI * 2 + wi * 0.72 + (rand() - 0.5) * 0.25;
                        const pivot = new THREE.Group();
                        pivot.position.set(0, w.y + (rand() - 0.5) * 0.16, 0);
                        pivot.rotation.y = yaw;
                        const frond = new THREE.Mesh(pineFrondGeo, (wi + b) % 2 === 0 ? world.pineMat1 : world.pineMat2);
                        frond.rotation.x = w.droop + (rand() - 0.5) * 0.14;
                        frond.scale.set(w.sc, w.sc, 1);
                        frond.castShadow = true;
                        frond.customDepthMaterial = pineDepthMat;
                        pivot.add(frond);
                        tree.add(pivot);
                    }
                });
            } else if (type === "willow") {
                trunk.rotation.z = 0.22;
                const crown = new THREE.Group(); crown.position.set(-0.45, 2.75, 0);
                for (let k = 0; k < 10; k++) {
                    const a = (k / 10) * Math.PI * 2, rad = 0.55 + rand() * 0.75;
                    const sprig = new THREE.Mesh(leafSprigGeo, world.willowMat);
                    sprig.position.set(Math.cos(a) * rad, 0.35 + (rand() - 0.5) * 0.6, Math.sin(a) * rad);
                    sprig.rotation.set(rand(), rand() * 6, rand());
                    sprig.scale.setScalar(0.85 + rand() * 0.35);
                    sprig.castShadow = true; sprig.customDepthMaterial = leafDepthMat;
                    crown.add(sprig);
                }
                const frondGeo = new THREE.PlaneGeometry(0.68, 2.35);
                for (let f = 0; f < 14; f++) {
                    const fa = (f / 14) * Math.PI * 2, fr = 0.85 + (f % 3) * 0.32;
                    const frond = new THREE.Mesh(frondGeo, world.willowCurtainMat);
                    frond.position.set(Math.cos(fa) * fr, -0.72, Math.sin(fa) * fr); frond.rotation.y = fa;
                    crown.add(frond);
                }
                tree.add(crown);
                world.animatedObjects.push(t => { crown.rotation.z = Math.sin(t * 1.15 + tx) * 0.045; });
            } else {
                // PHOTOREALISTIC BROADLEAF OAK / MAPLE / SAKURA: Forked Bark Limbs + 16 Crossed Leaf-Card Sprigs!
                const matA = type === "sakura" ? world.sakuraMat1 : world.oakMat1;
                const matB = type === "sakura" ? world.sakuraMat2 : world.oakMat2;
                const limbs = [
                    [0.72, 2.55, 0.36, -0.54, 0.24], [-0.68, 2.48, -0.32, 0.56, -0.22],
                    [0.14, 2.62, -0.68, 0.14, -0.55], [-0.24, 2.52, 0.65, -0.20, 0.52]
                ];
                limbs.forEach(([bx, by, bz, rz, rx]) => {
                    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.55, 6), barkMat);
                    limb.position.set(bx * 0.52, by, bz * 0.52); limb.rotation.set(rx, 0, rz); limb.castShadow = true;
                    tree.add(limb);
                });

                // 16 crossed alpha-cutout leafy sprigs forming an airy, organic sunlit canopy (32 leaf cards!)
                const sprigCoords = [
                    [0, 3.85, 0, 1.25], [0, 4.65, 0, 0.98],
                    [-1.15, 3.35, 0.45, 1.05], [1.18, 3.42, -0.38, 1.08],
                    [0.32, 3.32, 1.12, 1.02], [-0.42, 3.38, -1.08, 1.02],
                    [0.82, 4.18, 0.55, 0.95], [-0.78, 4.12, -0.45, 0.96],
                    [-0.95, 3.88, -0.62, 0.88], [0.92, 3.85, 0.68, 0.88],
                    [-0.65, 3.10, 0.98, 0.86], [0.74, 3.12, -0.95, 0.86],
                    [0.05, 3.05, -1.22, 0.82], [-1.25, 3.55, -0.15, 0.85],
                    [1.24, 3.58, 0.22, 0.85], [0.12, 4.35, 0.72, 0.84]
                ];
                sprigCoords.forEach(([sx, sy, sz, sc], idx) => {
                    const sp = new THREE.Mesh(leafSprigGeo, idx % 2 === 0 ? matA : matB);
                    sp.position.set(sx + (rand() - 0.5) * 0.2, sy + (rand() - 0.5) * 0.2, sz + (rand() - 0.5) * 0.2);
                    sp.rotation.set((rand() - 0.5) * 0.55, rand() * Math.PI * 2, (rand() - 0.5) * 0.55);
                    sp.scale.setScalar(sc);
                    sp.castShadow = true;
                    sp.customDepthMaterial = leafDepthMat;
                    tree.add(sp);
                });
            }

            tree.scale.setScalar(scale);
            tree.position.set(tx, gy, tz);
            tree.rotation.y = rand() * Math.PI * 2;
            world.scene.add(tree);
            world.addStaticCircle(tx, tz, 0.62 * scale);
            world.seasonalTrees.push({ group: tree, type });
        };

        const heroTrees = [
            [-45, -26, "pine", 1.18], [-42, -33, "sakura", 1.06], [-34, -37, "pine", 1.08],
            [-32, -21, "sakura", 0.98], [-48, -14, "pine", 1.22], [-47, 0, "oak", 1.12],
            [-48, 12, "pine", 1.18], [-45, 24, "pine", 1.20], [-40, 33, "sakura", 1.08],
            [-35, 40, "oak", 1.06], [-47, 38, "pine", 1.24], [-27, -21, "sakura", 0.96],
            [-11.8, -16.8, "willow", 1.02], [-24.5, 9.6, "willow", 0.96],
            [34, -34, "sakura", 1.12], [42, -28, "pine", 1.20], [48, -22, "oak", 1.08],
            [50, -6, "pine", 1.16], [49, 8, "pine", 1.10], [47, 22, "sakura", 1.12],
            [43, 34, "oak", 1.08], [37, 43, "pine", 1.16], [48, 42, "pine", 1.25],
            [14, 39, "sakura", 1.02], [-13, 42, "oak", 1.08], [21, 45, "pine", 1.18],
            [-22, 46, "pine", 1.14], [28, -22, "pine", 1.0], [28, -44, "oak", 1.12],
            [-10, -45, "pine", 1.16], [12, -45, "sakura", 1.08], [0, -46, "oak", 1.16],
            [18.8, 12.2, "oak", 0.98], [-10.2, -18.5, "pine", 1.02], [10.4, -15.5, "sakura", 0.92],
            [-10.8, 11.4, "sakura", 0.88], [15.4, 17.8, "oak", 0.92], [22.8, -11.6, "pine", 0.96]
        ];
        heroTrees.forEach(([x, z, kind, sc]) => spawnHeroTree(x, z, kind, sc));

        /* ---------- 2. VELVETY SWAYING MEADOW GRASS TUFTS (50,000 SEAMLESS BLADES IN 1 DRAW CALL!) ---------- */
        world.grassUniforms = {
            uTime: { value: 0 }, uCarPos: { value: new THREE.Vector3(0, 0, 7) },
            uWindStrength: { value: 1.0 }, uBladeScale: { value: 1.0 }
        };
        const clumpPos = [], clumpNorm = [], clumpCol = [];
        for (let bi = 0; bi < 5; bi++) {
            const ang = (bi / 5) * Math.PI * 2 + 0.35;
            const cosA = Math.cos(ang), sinA = Math.sin(ang);
            const ox = Math.cos(ang) * 0.11, oz = Math.sin(ang) * 0.11;
            const h = 0.24 + (bi % 3) * 0.06, w0 = 0.056, w1 = 0.030;
            const pts = [
                [-w0, 0.0, 0.0, 0.84], [w0, 0.0, 0.0, 0.84],
                [-w1, h * 0.56, 0.08, 0.94], [w1, h * 0.56, 0.08, 0.94],
                [0.0, h, 0.20, 1.04]
            ].map(([lx, ly, lz, shade]) => [ox + lx * cosA - lz * sinA, ly, oz + lx * sinA + lz * cosA, shade]);
            [[0, 1, 2], [1, 3, 2], [2, 3, 4]].forEach(([a, b, c]) => {
                [pts[a], pts[b], pts[c]].forEach(p => {
                    clumpPos.push(p[0], p[1], p[2]); clumpNorm.push(0, 1, 0); clumpCol.push(p[3], p[3], p[3]);
                });
            });
        }
        const bladeGeo = new THREE.BufferGeometry();
        bladeGeo.setAttribute("position", new THREE.Float32BufferAttribute(clumpPos, 3));
        bladeGeo.setAttribute("normal", new THREE.Float32BufferAttribute(clumpNorm, 3));
        bladeGeo.setAttribute("color", new THREE.Float32BufferAttribute(clumpCol, 3));

        world.grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.94, envMapIntensity: 0.08, side: THREE.DoubleSide });
        window.WorldShaders.patchGrassMaterial(world.grassMat, world.grassUniforms);

        const GRASS_COUNT = 10000;
        const grassInst = new THREE.InstancedMesh(bladeGeo, world.grassMat, GRASS_COUNT);
        const grassCoords = [], dummy = new THREE.Object3D();
        let placed = 0, tries = 0;
        while (placed < GRASS_COUNT && tries < 80000) {
            tries++;
            const gx = (rand() - 0.5) * 108, gz = (rand() - 0.5) * 108;
            if (getOpenMeadowMask(gx, gz) < 0.06) continue;
            const patch = Math.sin(gx * 0.22) * Math.cos(gz * 0.20) + Math.sin((gx + gz) * 0.12) * 0.6;
            if (patch < -0.25 && rand() > 0.42) continue;
            dummy.position.set(gx, getTerrainHeight(gx, gz) - 0.02, gz);
            dummy.rotation.set(0, rand() * Math.PI * 2, 0);
            dummy.scale.set(1.05 + rand() * 0.55, 0.72 + rand() * 0.58, 1.05 + rand() * 0.55);
            dummy.updateMatrix(); grassInst.setMatrixAt(placed, dummy.matrix);
            grassCoords.push(rand()); placed++;
        }
        grassInst.count = placed; grassInst.instanceMatrix.needsUpdate = true;
        world.grassInst = grassInst; world.grassVariations = grassCoords;
        world.scene.add(grassInst);

        /* ---------- 3. INSTANCED WILDFLOWERS & PONDSIDE CATTAIL REEDS ---------- */
        const flowerGeo = new THREE.ConeGeometry(0.13, 0.11, 5);
        flowerGeo.rotateX(Math.PI); flowerGeo.translate(0, 0.34, 0);
        const flowerInst = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, side: THREE.DoubleSide }), 520);
        const tmpCol = new THREE.Color(), springPalette = [0xf472b6, 0xfde047, 0xffffff, 0xc084fc, 0xfb7185, 0x38bdf8];
        let fPlaced = 0, fTries = 0;
        while (fPlaced < 520 && fTries < 9000) {
            fTries++;
            const fx = (rand() - 0.5) * 104, fz = (rand() - 0.5) * 104;
            if (getOpenMeadowMask(fx, fz) < 0.15) continue;
            dummy.position.set(fx, getTerrainHeight(fx, fz), fz);
            dummy.rotation.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
            dummy.scale.setScalar(0.75 + rand() * 0.8); dummy.updateMatrix();
            flowerInst.setMatrixAt(fPlaced, dummy.matrix);
            tmpCol.setHex(springPalette[fPlaced % springPalette.length]);
            flowerInst.setColorAt(fPlaced, tmpCol); fPlaced++;
        }
        flowerInst.count = fPlaced; flowerInst.instanceMatrix.needsUpdate = true;
        if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
        world.wildflowerInst = flowerInst; world.scene.add(flowerInst);

        const reedStemGeo = new THREE.CylinderGeometry(0.022, 0.036, 1.35, 5); reedStemGeo.translate(0, 0.675, 0);
        world.reedMat = new THREE.MeshStandardMaterial({ color: 0x3b7626, roughness: 0.78 });
        window.WorldShaders.patchGrassMaterial(world.reedMat, world.grassUniforms);
        const reedHeadGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.28, 6); reedHeadGeo.translate(0, 1.18, 0);
        const reedHeadMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.9 });
        const reedSpots = [];
        for (let i = 0; i < 160; i++) {
            const pond = i < 95 ? 0 : (i < 135 ? 1 : 2);
            let rx, rz;
            if (pond === 0) {
                const a = rand() * Math.PI * 2;
                rx = -18.5 + Math.cos(a) * (6.1 + rand() * 1.1); rz = -14.0 + Math.sin(a) * (4.8 + rand() * 1.0);
                if (rz > -10.5 && Math.abs(rx + 18.5) < 3.0) continue;
                if (rx > -14.8 && rx < -11.4 && Math.abs(rz + 14.0) < 2.2) continue;
            } else if (pond === 1) {
                const a = rand() * Math.PI * 2;
                rx = -18.5 + Math.cos(a) * (4.2 + rand() * 0.9); rz = 8.2 + Math.sin(a) * (3.3 + rand() * 0.8);
                if (rz < 5.6 && Math.abs(rx + 18.5) < 3.0) continue;
            } else {
                const side = i % 2 === 0 ? -1 : 1; rz = -9.5 + rand() * 14.5;
                if (Math.abs(rz) < 3.9) continue; rx = -18.5 + side * (2.9 + rand() * 0.9);
            }
            reedSpots.push([rx, getTerrainHeight(rx, rz) - 0.05, rz, 0.72 + rand() * 0.55]);
        }
        const reedInst = new THREE.InstancedMesh(reedStemGeo, world.reedMat, reedSpots.length);
        const headInst = new THREE.InstancedMesh(reedHeadGeo, reedHeadMat, Math.floor(reedSpots.length / 2));
        reedSpots.forEach(([x, y, z, sc], i) => {
            dummy.position.set(x, y, z); dummy.rotation.set((rand() - 0.5) * 0.2, rand() * 6, (rand() - 0.5) * 0.2);
            dummy.scale.set(1, sc, 1); dummy.updateMatrix();
            reedInst.setMatrixAt(i, dummy.matrix);
            if (i % 2 === 0 && (i >> 1) < headInst.count) headInst.setMatrixAt(i >> 1, dummy.matrix);
        });
        reedInst.instanceMatrix.needsUpdate = true; headInst.instanceMatrix.needsUpdate = true;
        world.scene.add(reedInst, headInst);

        /* ---------- 4. SCULPTED WINTER SNOWDRIFT MOUNDS ---------- */
        const driftGroup = new THREE.Group();
        const driftMat = new THREE.MeshStandardMaterial({ color: 0xeaf4ff, normalMap: textures.terrainNormal, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.68 });
        [
            [-12.5, -21.5, 3.2, 0.72, 2.1], [12.5, -19.5, 3.4, 0.78, 2.2], [18.5, 10.5, 3.8, 0.80, 2.4],
            [-34.5, 24.5, 4.2, 0.90, 2.6], [39.5, -24.5, 4.0, 0.86, 2.8], [-8.5, 34.5, 3.5, 0.76, 2.2],
            [11.5, 35.5, 3.6, 0.78, 2.4], [-34.5, -24.5, 3.8, 0.85, 2.5], [47.5, -18.5, 4.4, 0.95, 2.8],
            [46.5, 28.5, 4.1, 0.88, 2.6]
        ].forEach(([dx, dz, sx, sy, sz]) => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), driftMat);
            m.scale.set(sx, sy, sz); m.position.set(dx, getTerrainHeight(dx, dz) - 0.05, dz); m.receiveShadow = true;
            driftGroup.add(m);
        });
        world.scene.add(driftGroup);
        world.seasonalSnowMeshes.push(driftGroup);

        /* ---------- 5. PHOTOREALISTIC ALPHA-CUTOUT ALPINE SPRUCE HORIZON FOREST (440 TREES — 1 DRAW CALL!) ---------- */
        const makeHorizonSpruceTex = (snowy) => textures.makeCanvasTexture(256, 384, (ctx, w, h) => {
            const rf = textures.seededRand(8842);
            ctx.clearRect(0, 0, w, h);
            // Trunk
            ctx.fillStyle = "#3a2212"; ctx.fillRect(w * 0.46, h * 0.78, w * 0.08, h * 0.22);
            // 9 irregular jagged spruce bough tiers!
            for (let t = 0; t < 9; t++) {
                const prog = t / 8; // 0 = top, 1 = bottom
                const y = h * (0.08 + prog * 0.72);
                const halfW = w * (0.08 + prog * 0.40);
                for (let b = 0; b < 18; b++) {
                    const bx = w * 0.5 + (rf() - 0.5) * halfW * 1.9;
                    const by = y + (rf() - 0.35) * 28;
                    const shade = Math.round(92 + (1 - prog) * 48 + (rf() - 0.5) * 45);
                    ctx.fillStyle = `rgb(${Math.round(shade * 0.52)},${shade},${Math.round(shade * 0.58)})`;
                    ctx.beginPath();
                    ctx.moveTo(w * 0.5, y - 16);
                    ctx.lineTo(bx - 12, by + 10);
                    ctx.lineTo(bx + 12, by + 10);
                    ctx.closePath();
                    ctx.fill();
                }
                if (snowy && t < 7) {
                    ctx.fillStyle = "rgba(240,248,255,0.84)";
                    for (let s = 0; s < 5; s++) {
                        ctx.beginPath();
                        ctx.ellipse(w * 0.5 + (rf() - 0.5) * halfW * 1.2, y - 4 + rf() * 10, 10 + rf() * 14, 4 + rf() * 5, 0, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        });
        world.horizonPineTexSummer = makeHorizonSpruceTex(false);
        world.horizonPineTexWinter = makeHorizonSpruceTex(true);

        // Crossed 2-plane upright billboard tree geometry (zero geometric cone artifacts!)
        const hpPos = [], hpNorm = [], hpUv = [], hpIdx = [];
        [0, Math.PI / 2].forEach((a, k) => {
            const cosA = Math.cos(a), sinA = Math.sin(a), hw = 3.2, hh = 9.2, off = k * 4;
            const verts = [[-hw, 0, 0, 0], [hw, 0, 1, 0], [-hw, hh, 0, 1], [hw, hh, 1, 1]];
            verts.forEach(([x, y, u, v]) => {
                hpPos.push(x * cosA, y, x * sinA); hpNorm.push(0, 0.75, 0.66); hpUv.push(u, v);
            });
            hpIdx.push(off, off + 1, off + 2, off + 1, off + 3, off + 2);
        });
        const hTreeGeo = new THREE.BufferGeometry();
        hTreeGeo.setAttribute("position", new THREE.Float32BufferAttribute(hpPos, 3));
        hTreeGeo.setAttribute("normal", new THREE.Float32BufferAttribute(hpNorm, 3));
        hTreeGeo.setAttribute("uv", new THREE.Float32BufferAttribute(hpUv, 2));
        hTreeGeo.setIndex(hpIdx);

        world.horizonForestMat = window.WorldShaders.patchFoliageTranslucency(new THREE.MeshStandardMaterial({
            map: world.horizonPineTexSummer, alphaTest: 0.42, color: 0x8ea492, roughness: 0.90, envMapIntensity: 0.12, side: THREE.DoubleSide
        }));
        const H_TREES = 440;
        const hForestInst = new THREE.InstancedMesh(hTreeGeo, world.horizonForestMat, H_TREES);
        const hShades = [0xffffff, 0xd8e8dc, 0xc4dac8, 0xe8f0e4];
        let hCount = 0;
        for (let i = 0; i < 950 && hCount < H_TREES; i++) {
            const ang = rand() * Math.PI * 2, rad = 64 + rand() * 88;
            const hx = Math.cos(ang) * rad, hz = Math.sin(ang) * rad;
            if (Math.abs(hx) < 60 && Math.abs(hz) < 60) continue;
            if (hx > 30 && hz > 30 && rad < 92) continue;
            const hy = getOuterHillHeight(hx, hz), sc = 0.85 + rand() * 1.1;
            dummy.position.set(hx, hy - 0.35, hz);
            dummy.rotation.set(0, rand() * 6, 0);
            dummy.scale.set(sc, sc * (0.9 + rand() * 0.45), sc);
            dummy.updateMatrix(); hForestInst.setMatrixAt(hCount, dummy.matrix);
            tmpCol.setHex(hShades[hCount % hShades.length]);
            hForestInst.setColorAt(hCount, tmpCol);
            hCount++;
        }
        hForestInst.count = hCount; hForestInst.instanceMatrix.needsUpdate = true;
        if (hForestInst.instanceColor) hForestInst.instanceColor.needsUpdate = true;
        world.scene.add(hForestInst);

        // Distant Jagged Snow-Capped Alpine Mountain Backdrop Ring
        const peakMat = new THREE.MeshStandardMaterial({ color: 0x4f6075, normalMap: textures.terrainNormal, roughness: 0.92, flatShading: true });
        const peakSnow = new THREE.MeshStandardMaterial({ color: 0xedf6ff, roughness: 0.72, flatShading: true });
        [
            [-115, -145, 38, 52], [-48, -158, 44, 62], [28, -162, 42, 58], [105, -148, 36, 48],
            [-155, -62, 36, 48], [-158, 22, 34, 44], [154, -55, 35, 46]
        ].forEach(([mx, mz, mr, mh]) => {
            const mg = new THREE.Group(); mg.position.set(mx, 0, mz);
            const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), peakMat); mtn.position.y = mh * 0.44;
            const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.42, mh * 0.42, 7), peakSnow); cap.position.y = mh * 0.73;
            mg.add(mtn, cap); world.scene.add(mg);
        });

        /* ---------- 6. DISTANT WIND TURBINES, RADIO TOWER, BIRDS & FIREFLIES ---------- */
        const turbineMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.25 });
        [[-52, -88, 1.25], [-18, -98, 1.4], [38, -92, 1.3]].forEach(([wx, wz, sc], idx) => {
            const wy = getOuterHillHeight(wx, wz);
            const wt = new THREE.Group(); wt.position.set(wx, wy - 0.5, wz); wt.scale.setScalar(sc);
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 18, 10), turbineMat); mast.position.y = 9;
            const nacelle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 2.2), turbineMat); nacelle.position.set(0, 18.2, 0.3);
            const hub = new THREE.Group(); hub.position.set(0, 18.2, 1.45);
            hub.add(new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 10), turbineMat));
            for (let b = 0; b < 3; b++) {
                const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.6, 0.12), turbineMat);
                const a = (b / 3) * Math.PI * 2;
                blade.position.set(Math.sin(a) * 3.8, Math.cos(a) * 3.8, 0); blade.rotation.z = -a; hub.add(blade);
            }
            wt.add(mast, nacelle, hub); world.scene.add(wt);
            world.animatedObjects.push(t => { hub.rotation.z = -(t * (0.95 + idx * 0.14) + idx * 1.3); });
        });

        const towerX = -86, towerZ = -58, towerY = getOuterHillHeight(towerX, towerZ);
        const rTower = new THREE.Group(); rTower.position.set(towerX, towerY - 0.4, towerZ);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 1.45, 22, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, wireframe: true }));
        spire.position.y = 11;
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.6, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.4 }));
        deck.position.y = 16;
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); beacon.position.y = 22.4;
        rTower.add(spire, deck, beacon); world.scene.add(rTower);
        world.animatedObjects.push(t => { beacon.visible = Math.sin(t * 3.2) > -0.15; });

        // Drifting European Striped Hot Air Balloon with Wicker Basket & Glowing Propane Burner!
        const balloon = new THREE.Group();
        const bPts = [
            new THREE.Vector2(0.42, 0.0), new THREE.Vector2(0.95, 1.2), new THREE.Vector2(2.35, 3.0),
            new THREE.Vector2(3.10, 4.9), new THREE.Vector2(2.95, 6.4), new THREE.Vector2(1.95, 7.6),
            new THREE.Vector2(0.0, 8.1)
        ];
        const envMat = new THREE.MeshStandardMaterial({
            map: textures.balloonGoreTex, emissive: 0xff9f38, emissiveIntensity: 0.08, roughness: 0.62
        });
        const envelope = new THREE.Mesh(new THREE.LatheGeometry(bPts, 24), envMat);
        envelope.position.y = 2.0;
        const basket = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.15), new THREE.MeshStandardMaterial({ map: textures.woodPlankAlbedo, color: 0x8f5b2c, roughness: 0.88 }));
        basket.position.y = 0.48;
        const ropeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(([rx, rz]) => {
            const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 5), ropeMat);
            rope.position.set(rx, 1.48, rz);
            balloon.add(rope);
        });
        const burnerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 7), new THREE.MeshBasicMaterial({ color: 0xffb703 }));
        burnerFlame.position.y = 1.95;
        balloon.add(envelope, basket, burnerFlame);
        balloon.scale.setScalar(1.35);
        world.scene.add(balloon);
        world.animatedObjects.push(t => {
            const a = t * 0.065 + 0.55;
            balloon.position.set(Math.cos(a) * 84, 24.5 + Math.sin(t * 0.42) * 2.8, Math.sin(a) * 78 - 18);
            balloon.rotation.y = t * 0.14;
            const burn = Math.sin(t * 1.4) > 0.55;
            burnerFlame.visible = burn;
            envMat.emissiveIntensity = burn ? (world.theme === "night" ? 1.15 : 0.42) : (world.theme === "night" ? 0.25 : 0.06);
        });

        const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
        const birds = [];
        for (let i = 0; i < 7; i++) {
            const bg = new THREE.Group();
            const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.24), birdMat); wl.position.x = -0.36;
            const wr = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.24), birdMat); wr.position.x = 0.36;
            bg.add(wl, wr); world.scene.add(bg);
            birds.push({ group: bg, wl, wr, rad: 22 + i * 5.5, speed: 0.22 + (i % 3) * 0.05, y: 17 + (i % 4) * 2.5, phase: i * 1.1 });
        }
        world.animatedObjects.push(t => {
            const isNight = world.theme === "night";
            birds.forEach(b => {
                b.group.visible = !isNight; if (isNight) return;
                const a = t * b.speed + b.phase;
                b.group.position.set(Math.cos(a) * b.rad, b.y + Math.sin(t * 1.5 + b.phase) * 0.8, Math.sin(a) * b.rad - 6);
                b.group.rotation.y = -a;
                const flap = Math.sin(t * 7.5 + b.phase * 2) * 0.48;
                b.wl.rotation.z = flap; b.wr.rotation.z = -flap;
            });
        });

        const ffCount = 34, ffPos = new Float32Array(ffCount * 3), ffData = [];
        for (let i = 0; i < ffCount; i++) {
            const cx = (rand() - 0.5) * 76, cz = (rand() - 0.5) * 76;
            ffData.push({ cx, cz, y: 0.9 + rand() * 2.4, phase: rand() * 6.28, rad: 1.5 + rand() * 3.0 });
            ffPos[i * 3] = cx; ffPos[i * 3 + 1] = 1.5; ffPos[i * 3 + 2] = cz;
        }
        const ffGeo = new THREE.BufferGeometry();
        ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
        world.fireflyMat = new THREE.PointsMaterial({ size: 0.55, map: textures.softSprite, color: 0xfde047, transparent: true, opacity: 0.88, depthWrite: false });
        world.fireflyPoints = new THREE.Points(ffGeo, world.fireflyMat);
        world.fireflyPoints.frustumCulled = false; world.scene.add(world.fireflyPoints);
        world.animatedObjects.push(t => {
            const show = world.theme !== "day" || (world.season === "spring" || world.season === "summer");
            world.fireflyPoints.visible = show; if (!show) return;
            for (let i = 0; i < ffCount; i++) {
                const d = ffData[i];
                ffPos[i * 3] = d.cx + Math.cos(t * 0.9 + d.phase) * d.rad;
                ffPos[i * 3 + 1] = d.y + Math.sin(t * 2.1 + d.phase) * 0.55;
                ffPos[i * 3 + 2] = d.cz + Math.sin(t * 0.8 + d.phase) * d.rad;
            }
            ffGeo.attributes.position.needsUpdate = true;
        });
    }

    function updateSeasonalGrass(world, theme, season) {
        if (!world.grassInst) return;
        const isNight = theme === "night", isWinter = season === "winter", isAutumn = season === "autumn", isSpring = season === "spring";

        // Swap spruce needle frond texture & deciduous snow-dusted leaf clusters cleanly between Winter & Warm Seasons!
        const frondTex = isWinter ? world.textures.pineFrondSnowTex : world.textures.pineFrondTex;
        if (world.pineMat1 && world.pineMat1.map !== frondTex) {
            world.pineMat1.map = frondTex; world.pineMat1.needsUpdate = true;
            world.pineMat2.map = frondTex; world.pineMat2.needsUpdate = true;
        }
        const leafTex = isWinter ? world.textures.leafClusterSnowTex : world.textures.leafClusterTex;
        [world.oakMat1, world.oakMat2, world.sakuraMat1, world.sakuraMat2, world.shrubMat].forEach(m => {
            if (m && m.map !== leafTex) { m.map = leafTex; m.needsUpdate = true; }
        });
        if (world.horizonForestMat) {
            const hTex = isWinter ? world.horizonPineTexWinter : world.horizonPineTexSummer;
            if (world.horizonForestMat.map !== hTex) {
                world.horizonForestMat.map = hTex; world.horizonForestMat.needsUpdate = true;
            }
        }

        world.grassInst.visible = !isWinter;
        if (!isWinter) {
            // True sRGB-to-Linear meadow grass colors matching the 2048px ground albedo seamlessly across ALL seasons & themes!
            let c1, c2;
            if (isNight) { c1 = new THREE.Color(0x132c20); c2 = new THREE.Color(0x1f4530); }
            else if (isAutumn) { c1 = new THREE.Color(0x6e5420); c2 = new THREE.Color(0xa67426); }
            else if (isSpring) { c1 = new THREE.Color(0x326c28); c2 = new THREE.Color(0x528f34); }
            else { c1 = new THREE.Color(0x2a6024); c2 = new THREE.Color(0x467e2e); }
            c1.convertSRGBToLinear();
            c2.convertSRGBToLinear();
            const tmp = new THREE.Color();
            for (let i = 0; i < world.grassInst.count; i++) {
                tmp.copy(c1).lerp(c2, world.grassVariations[i]);
                world.grassInst.setColorAt(i, tmp);
            }
            if (world.grassInst.instanceColor) world.grassInst.instanceColor.needsUpdate = true;
            if (world.grassUniforms) world.grassUniforms.uBladeScale.value = 1.0;
        }

        if (world.wildflowerInst) world.wildflowerInst.visible = !isWinter && !isNight;
        if (world.reedMat) world.reedMat.color.setHex(isWinter ? 0x8b7d65 : (isNight ? 0x123020 : (isAutumn ? 0x9b7e34 : 0x3b7828)));
        const wCol = isWinter ? 0x5c7288 : (isNight ? 0x103022 : (isAutumn ? 0xd48420 : (isSpring ? 0x3a8830 : 0x2a7028)));
        if (world.willowMat) world.willowMat.color.setHex(wCol);
        if (world.willowCurtainMat) world.willowCurtainMat.color.setHex(wCol);
        if (world.shrubMat) {
            world.shrubMat.color.setHex(
                isNight ? (isWinter ? 0x1a3044 : 0x0a2216)
                : (isWinter ? 0x1d4d32 : (isAutumn ? 0x8f4d1a : (isSpring ? 0x1c722c : 0x145e24)))
            );
        }
        if (world.winterPondGroup) world.winterPondGroup.visible = isWinter;
    }

    window.WorldNature = {
        getTerrainHeight,
        getOuterHillHeight,
        getWaterBasinDepth,
        getOpenMeadowMask,
        drawRichGroundCanvas,
        drawGroundRoughnessMap,
        buildTerrainAndHorizon,
        buildWaterWaterfallAndBridge,
        buildNatureAndWildlife,
        updateSeasonalGrass
    };
})();
