/* =========================================================
   PROCEDURAL PBR TEXTURE, SOBEL NORMAL MAP & ALPHA-CUTOUT
   ORGANIC FOLIAGE FACTORY (Zero External Assets Needed)
   ========================================================= */
(function () {
    class ProceduralTextures {
        constructor(renderer) {
            this.renderer = renderer;
            this.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            this._buildCoreMaps();
        }

        seededRand(seed) {
            let s = seed % 2147483647;
            if (s <= 0) s += 2147483646;
            return () => {
                s = (s * 16807) % 2147483647;
                return (s - 1) / 2147483646;
            };
        }

        makeCanvas(width, height, drawFn) {
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            drawFn(ctx, width, height);
            return canvas;
        }

        makeCanvasTexture(width, height, drawFn, opts = {}) {
            const canvas = this.makeCanvas(width, height, drawFn);
            const tex = new THREE.CanvasTexture(canvas);
            if (opts.srgb !== false) tex.encoding = THREE.sRGBEncoding;
            if (opts.repeat) {
                tex.wrapS = THREE.RepeatWrapping;
                tex.wrapT = THREE.RepeatWrapping;
                tex.repeat.set(opts.repeat[0], opts.repeat[1]);
            }
            tex.anisotropy = opts.aniso || Math.min(4, this.maxAniso);
            tex.needsUpdate = true;
            return tex;
        }

        /**
         * Generates a true Tangent-Space Normal Map via 3x3 Sobel gradient filter
         * from any grayscale height canvas for razor-sharp 3D lighting relief!
         */
        makeNormalFromCanvas(heightCanvas, strength = 2.4, repeat = null) {
            const w = heightCanvas.width, h = heightCanvas.height;
            const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
            const outCanvas = document.createElement("canvas");
            outCanvas.width = w; outCanvas.height = h;
            const outCtx = outCanvas.getContext("2d");
            const outImg = outCtx.createImageData(w, h);
            const dst = outImg.data;

            const sample = (x, y) => {
                const wx = (x + w) % w, wy = (y + h) % h;
                return src[(wy * w + wx) * 4] / 255.0;
            };

            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
                    const l  = sample(x - 1, y),                           r  = sample(x + 1, y);
                    const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);

                    const dx = (tr + 2 * r + br - tl - 2 * l - bl) * strength;
                    const dy = (bl + 2 * b + br - tl - 2 * t - tr) * strength;
                    const dz = 1.0;
                    const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

                    const idx = (y * w + x) * 4;
                    dst[idx]     = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
                    dst[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
                    dst[idx + 2] = Math.round((( dz * invLen) * 0.5 + 0.5) * 255);
                    dst[idx + 3] = 255;
                }
            }
            outCtx.putImageData(outImg, 0, 0);
            const tex = new THREE.CanvasTexture(outCanvas);
            if (repeat) {
                tex.wrapS = THREE.RepeatWrapping;
                tex.wrapT = THREE.RepeatWrapping;
                tex.repeat.set(repeat[0], repeat[1]);
            }
            tex.anisotropy = Math.min(4, this.maxAniso);
            tex.needsUpdate = true;
            return tex;
        }

        _buildCoreMaps() {
            /* 1. Soft Baked Contact Ambient Occlusion Decals */
            this.contactAO = this.makeCanvasTexture(128, 128, (ctx, w, h) => {
                const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.08, w / 2, h / 2, w * 0.5);
                g.addColorStop(0.0, "rgba(5, 9, 18, 0.76)");
                g.addColorStop(0.48, "rgba(5, 9, 18, 0.44)");
                g.addColorStop(0.78, "rgba(5, 9, 18, 0.14)");
                g.addColorStop(1.0, "rgba(5, 9, 18, 0.0)");
                ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            }, { srgb: false });

            this.rectAO = this.makeCanvasTexture(128, 128, (ctx, w, h) => {
                ctx.clearRect(0, 0, w, h);
                for (let i = 18; i >= 1; i--) {
                    const pad = i * 2.2;
                    ctx.fillStyle = "rgba(5, 9, 18, 0.048)";
                    ctx.beginPath(); ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 18); ctx.fill();
                }
            }, { srgb: false });

            /* 2. Ultra-Fine Micro-Grain Terrain Normal Map (ZERO wavy ripples on asphalt!) */
            const terrainHCanvas = this.makeCanvas(256, 256, (ctx, w, h) => {
                const img = ctx.createImageData(w, h);
                const d = img.data;
                const r2 = this.seededRand(9001);
                for (let i = 0; i < d.length; i += 4) {
                    const v = 112 + Math.floor(r2() * 34);
                    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
                }
                ctx.putImageData(img, 0, 0);
            });
            this.terrainBump = new THREE.CanvasTexture(terrainHCanvas);
            this.terrainBump.wrapS = this.terrainBump.wrapT = THREE.RepeatWrapping;
            this.terrainBump.repeat.set(48, 48);
            this.terrainNormal = this.makeNormalFromCanvas(terrainHCanvas, 0.55, [56, 56]);

            /* 2B. Authentic Craggy Alpine Granite Rock Albedo + Normal (true sRGB decoding so NEVER washed-out!) */
            this.graniteAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const rg = this.seededRand(6622);
                ctx.fillStyle = "#48515e"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 140; i++) {
                    const s = 44 + Math.floor(rg() * 58);
                    ctx.fillStyle = `rgba(${s},${s + 4},${s + 10},0.55)`;
                    ctx.beginPath();
                    ctx.ellipse(rg() * w, rg() * h, 8 + rg() * 26, 4 + rg() * 14, rg() * Math.PI, 0, Math.PI * 2);
                    ctx.fill();
                }
                // Dark geological fracture lines & subtle alpine moss flecks
                ctx.strokeStyle = "rgba(18,22,28,0.55)"; ctx.lineWidth = 2;
                for (let i = 0; i < 18; i++) {
                    const x1 = rg() * w, y1 = rg() * h;
                    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (rg() - 0.5) * 80, y1 + (rg() - 0.5) * 60); ctx.stroke();
                }
                for (let i = 0; i < 600; i++) {
                    ctx.fillStyle = rg() > 0.5 ? "rgba(190,198,210,0.16)" : "rgba(15,20,28,0.28)";
                    ctx.fillRect(rg() * w, rg() * h, 2, 2);
                }
            }, { srgb: true, repeat: [2, 2] });
            const granH = this.makeCanvas(256, 256, (ctx, w, h) => {
                const rg = this.seededRand(6622);
                ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 160; i++) {
                    const v = 40 + Math.floor(rg() * 175);
                    ctx.fillStyle = `rgb(${v},${v},${v})`;
                    ctx.beginPath(); ctx.ellipse(rg() * w, rg() * h, 6 + rg() * 22, 4 + rg() * 14, rg() * Math.PI, 0, Math.PI * 2); ctx.fill();
                }
            });
            this.graniteNormal = this.makeNormalFromCanvas(granH, 2.2, [2, 2]);

            /* 3. Woven 2x2 Twill Carbon Fiber (Albedo + True Normal) */
            this.carbonAlbedo = this.makeCanvasTexture(128, 128, (ctx, w, h) => {
                ctx.fillStyle = "#12151d"; ctx.fillRect(0, 0, w, h);
                const step = 8;
                for (let y = 0; y < h; y += step) {
                    for (let x = 0; x < w; x += step) {
                        const diag = ((x + y) / step) % 2 === 0;
                        const g1 = ctx.createLinearGradient(x, y, x + step, y + step);
                        g1.addColorStop(0, diag ? "#2f3748" : "#0e1118");
                        g1.addColorStop(0.5, diag ? "#1e2431" : "#262d3c");
                        g1.addColorStop(1, diag ? "#10131b" : "#141923");
                        ctx.fillStyle = g1; ctx.fillRect(x, y, step - 1, step - 1);
                    }
                }
            }, { srgb: true, repeat: [4, 7] });

            const carbonH = this.makeCanvas(128, 128, (ctx, w, h) => {
                ctx.fillStyle = "#555555"; ctx.fillRect(0, 0, w, h);
                for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
                    ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? "#dcdcdc" : "#343434";
                    ctx.fillRect(x + 1, y + 1, 6, 6);
                }
            });
            this.carbonBump = new THREE.CanvasTexture(carbonH);
            this.carbonBump.wrapS = this.carbonBump.wrapT = THREE.RepeatWrapping;
            this.carbonBump.repeat.set(4, 7);
            this.carbonNormal = this.makeNormalFromCanvas(carbonH, 1.8, [4, 7]);

            /* 4. Aged Oak / Walnut Wood Planks (Albedo + True Normal) */
            this.woodPlankAlbedo = this.makeCanvasTexture(512, 512, (ctx, w, h) => {
                const r = this.seededRand(77);
                ctx.fillStyle = "#5c3318"; ctx.fillRect(0, 0, w, h);
                const planks = 8, ph = h / planks;
                const shades = ["#6e3e1f", "#7a4623", "#623619", "#744120", "#693b1c"];
                for (let i = 0; i < planks; i++) {
                    const py = i * ph;
                    ctx.fillStyle = shades[i % shades.length]; ctx.fillRect(0, py + 2, w, ph - 4);
                    for (let g = 0; g < 28; g++) {
                        const gy = py + 3 + r() * (ph - 6);
                        ctx.fillStyle = r() > 0.45 ? "rgba(30,13,4,0.22)" : "rgba(185,126,74,0.13)";
                        ctx.fillRect(0, gy, w, 1 + r() * 2);
                    }
                    if (r() > 0.35) {
                        ctx.fillStyle = "rgba(32,14,5,0.45)";
                        ctx.beginPath(); ctx.ellipse(40 + r() * (w - 80), py + ph * (0.3 + r() * 0.4), 12 + r() * 8, 4 + r() * 3, 0, 0, Math.PI * 2); ctx.fill();
                    }
                    ctx.fillStyle = "#221005"; ctx.fillRect(0, py, w, 3);
                    const jointX = ((i * 173 + 90) % (w - 80)) + 40;
                    ctx.fillRect(jointX, py, 2.5, ph);
                    ctx.fillStyle = "#1c2129";
                    [jointX - 8, jointX + 9].forEach(nx => {
                        ctx.beginPath(); ctx.arc(nx, py + ph * 0.28, 3, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath(); ctx.arc(nx, py + ph * 0.72, 3, 0, Math.PI * 2); ctx.fill();
                    });
                }
            }, { srgb: true, repeat: [1, 1] });

            const woodH = this.makeCanvas(512, 512, (ctx, w, h) => {
                const r = this.seededRand(77);
                ctx.fillStyle = "#b8b8b8"; ctx.fillRect(0, 0, w, h);
                const planks = 8, ph = h / planks;
                for (let i = 0; i < planks; i++) {
                    const py = i * ph;
                    for (let g = 0; g < 28; g++) {
                        ctx.fillStyle = r() > 0.5 ? "rgba(65,65,65,0.28)" : "rgba(230,230,230,0.20)";
                        ctx.fillRect(0, py + 3 + r() * (ph - 6), w, 1.8);
                    }
                    ctx.fillStyle = "#101010"; ctx.fillRect(0, py, w, 5);
                }
            });
            this.woodPlankBump = new THREE.CanvasTexture(woodH);
            this.woodPlankNormal = this.makeNormalFromCanvas(woodH, 2.5, [1, 1]);

            /* 5. Furrowed Tree Bark (Albedo + Deep True Normal) */
            this.barkAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const r = this.seededRand(314);
                ctx.fillStyle = "#3f2515"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 140; i++) {
                    ctx.fillStyle = r() > 0.5 ? "rgba(22,12,5,0.62)" : "rgba(104,68,44,0.40)";
                    ctx.fillRect(r() * w, 0, 2 + r() * 7, h);
                }
                for (let i = 0; i < 70; i++) {
                    ctx.fillStyle = r() > 0.68 ? "rgba(56,84,42,0.24)" : "rgba(18,10,4,0.38)";
                    ctx.fillRect(r() * w, r() * h, 4 + r() * 14, 10 + r() * 28);
                }
            }, { srgb: true, repeat: [2, 2] });

            const barkH = this.makeCanvas(256, 256, (ctx, w, h) => {
                const r = this.seededRand(314);
                ctx.fillStyle = "#888888"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 140; i++) {
                    ctx.fillStyle = r() > 0.5 ? "#202020" : "#e2e2e2";
                    ctx.fillRect(r() * w, 0, 2 + r() * 6, h);
                }
            });
            this.barkBump = new THREE.CanvasTexture(barkH);
            this.barkBump.wrapS = this.barkBump.wrapT = THREE.RepeatWrapping;
            this.barkBump.repeat.set(2, 2);
            this.barkNormal = this.makeNormalFromCanvas(barkH, 3.0, [2, 2]);

            /* 6. Ashlar Stone & Cobblestones (Albedo + True Normal) */
            this.stoneAlbedo = this.makeCanvasTexture(512, 512, (ctx, w, h) => {
                const r = this.seededRand(512);
                ctx.fillStyle = "#626a78"; ctx.fillRect(0, 0, w, h);
                const rows = 10, cols = 8, rh = h / rows, cw = w / cols;
                for (let row = 0; row < rows; row++) {
                    const offset = (row % 2) * (cw * 0.5);
                    for (let col = -1; col <= cols; col++) {
                        const x = col * cw + offset, y = row * rh;
                        const shade = 136 + Math.floor((r() - 0.5) * 44);
                        const warm = Math.floor(r() * 14);
                        ctx.fillStyle = `rgb(${shade + warm},${shade + Math.floor(warm * 0.6)},${shade - Math.floor(warm * 0.4)})`;
                        ctx.beginPath(); ctx.roundRect(x + 3, y + 3, cw - 6, rh - 6, 5); ctx.fill();
                    }
                }
                for (let i = 0; i < 1100; i++) {
                    ctx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.12)";
                    ctx.fillRect(r() * w, r() * h, 2, 2);
                }
            }, { srgb: true, repeat: [2, 2] });

            const stoneH = this.makeCanvas(512, 512, (ctx, w, h) => {
                ctx.fillStyle = "#181818"; ctx.fillRect(0, 0, w, h);
                const rows = 10, cols = 8, rh = h / rows, cw = w / cols;
                for (let row = 0; row < rows; row++) {
                    const offset = (row % 2) * (cw * 0.5);
                    for (let col = -1; col <= cols; col++) {
                        ctx.fillStyle = "#dcdcdc";
                        ctx.beginPath(); ctx.roundRect(col * cw + offset + 4, row * rh + 4, cw - 8, rh - 8, 5); ctx.fill();
                    }
                }
            });
            this.stoneBump = new THREE.CanvasTexture(stoneH);
            this.stoneBump.wrapS = this.stoneBump.wrapT = THREE.RepeatWrapping;
            this.stoneBump.repeat.set(2, 2);
            this.stoneNormal = this.makeNormalFromCanvas(stoneH, 2.8, [2, 2]);

            /* 7. Terracotta Masonry Brick (Albedo + True Normal) */
            this.brickAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const r = this.seededRand(808);
                ctx.fillStyle = "#b5a694"; ctx.fillRect(0, 0, w, h);
                const rows = 8, cols = 4, rh = h / rows, cw = w / cols;
                for (let row = 0; row < rows; row++) {
                    const off = (row % 2) * (cw * 0.5);
                    for (let col = -1; col <= cols; col++) {
                        const rr = 160 + Math.floor(r() * 44), gg = 62 + Math.floor(r() * 24), bb = 40 + Math.floor(r() * 18);
                        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
                        ctx.fillRect(col * cw + off + 2, row * rh + 2, cw - 4, rh - 4);
                    }
                }
            }, { srgb: true, repeat: [1, 1] });

            const brickH = this.makeCanvas(256, 256, (ctx, w, h) => {
                ctx.fillStyle = "#1c1c1c"; ctx.fillRect(0, 0, w, h);
                const rows = 8, cols = 4, rh = h / rows, cw = w / cols;
                for (let row = 0; row < rows; row++) {
                    const off = (row % 2) * (cw * 0.5);
                    for (let col = -1; col <= cols; col++) {
                        ctx.fillStyle = "#e0e0e0";
                        ctx.fillRect(col * cw + off + 3, row * rh + 3, cw - 6, rh - 6);
                    }
                }
            });
            this.brickBump = new THREE.CanvasTexture(brickH);
            this.brickNormal = this.makeNormalFromCanvas(brickH, 3.0, [1, 1]);

            /* 8. European Overlapping Roof Shingles / Tiles (Albedo + Normal for University, Cabin & Gazebo!) */
            this.roofTileAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const r = this.seededRand(424);
                ctx.fillStyle = "#3a2a24"; ctx.fillRect(0, 0, w, h);
                const rows = 8, cols = 8, rh = h / rows, cw = w / cols;
                for (let row = 0; row < rows; row++) {
                    const off = (row % 2) * (cw * 0.5);
                    for (let col = -1; col <= cols; col++) {
                        const x = col * cw + off, y = row * rh;
                        const s = 128 + Math.floor((r() - 0.5) * 32);
                        ctx.fillStyle = `rgb(${s + 30},${s - 20},${s - 34})`;
                        ctx.beginPath();
                        ctx.roundRect(x + 1.5, y + 1, cw - 3, rh + 3, [0, 0, 8, 8]);
                        ctx.fill();
                        ctx.strokeStyle = "rgba(18,10,8,0.45)"; ctx.lineWidth = 1.5; ctx.stroke();
                    }
                }
            }, { srgb: true, repeat: [3, 3] });

            const roofH = this.makeCanvas(256, 256, (ctx, w, h) => {
                ctx.fillStyle = "#202020"; ctx.fillRect(0, 0, w, h);
                const rows = 8, cols = 8, rh = h / rows, cw = w / cols;
                for (let row = 0; row < rows; row++) {
                    const off = (row % 2) * (cw * 0.5);
                    for (let col = -1; col <= cols; col++) {
                        const x = col * cw + off, y = row * rh;
                        const g = ctx.createLinearGradient(x, y, x, y + rh);
                        g.addColorStop(0, "#707070"); g.addColorStop(0.85, "#e6e6e6"); g.addColorStop(1, "#181818");
                        ctx.fillStyle = g;
                        ctx.beginPath(); ctx.roundRect(x + 2, y + 1, cw - 4, rh - 1, [0, 0, 8, 8]); ctx.fill();
                    }
                }
            });
            this.roofTileNormal = this.makeNormalFromCanvas(roofH, 2.8, [3, 3]);

            /* 9. Ribbed Corrugated Industrial Metal Siding (Normal + Albedo for Danucem Data Center) */
            const corrH = this.makeCanvas(256, 256, (ctx, w, h) => {
                for (let x = 0; x < w; x++) {
                    const v = Math.round((Math.sin((x / w) * Math.PI * 2 * 16) * 0.5 + 0.5) * 210 + 22);
                    ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, 0, 1, h);
                }
            });
            this.corrugatedNormal = this.makeNormalFromCanvas(corrH, 2.6, [3, 2]);

            /* 10. Brushed Metal & Tire Tread */
            this.brushedBump = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const r = this.seededRand(404);
                ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, w, h);
                for (let y = 0; y < h; y += 2) {
                    const v = 100 + Math.floor(r() * 55);
                    ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, y, w, 1.5);
                }
            }, { srgb: false, repeat: [2, 2] });

            this.tireBump = this.makeCanvasTexture(128, 256, (ctx, w, h) => {
                ctx.fillStyle = "#303030"; ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = "#c8c8c8";
                for (let y = 0; y < h; y += 16) {
                    ctx.fillRect(8, y + 2, 28, 10);
                    ctx.fillRect(46, y + 6, 36, 10);
                    ctx.fillRect(92, y + 2, 28, 10);
                }
            }, { srgb: false, repeat: [1, 6] });

            /* 11. Soft Particle & Glow Halo Sprite */
            this.softSprite = this.makeCanvasTexture(64, 64, (ctx, w, h) => {
                const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
                g.addColorStop(0.0, "rgba(255,255,255,1)");
                g.addColorStop(0.42, "rgba(255,255,255,0.72)");
                g.addColorStop(0.78, "rgba(255,255,255,0.18)");
                g.addColorStop(1.0, "rgba(255,255,255,0)");
                ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            }, { srgb: true });

            /* 12. Stippled Foliage Albedo & Bump (for bushes & inner canopy core) */
            this.foliageAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const rf = this.seededRand(606);
                ctx.fillStyle = "#b8b8b8"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 650; i++) {
                    const shade = 110 + Math.floor(rf() * 140);
                    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.55)`;
                    ctx.beginPath(); ctx.ellipse(rf() * w, rf() * h, 4 + rf() * 8, 2.5 + rf() * 5, rf() * Math.PI, 0, Math.PI * 2); ctx.fill();
                }
            }, { srgb: true, repeat: [2, 2] });

            const folH = this.makeCanvas(256, 256, (ctx, w, h) => {
                const rf = this.seededRand(606);
                ctx.fillStyle = "#707070"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 650; i++) {
                    const v = 50 + Math.floor(rf() * 195);
                    ctx.fillStyle = `rgb(${v},${v},${v})`;
                    ctx.beginPath(); ctx.ellipse(rf() * w, rf() * h, 4 + rf() * 8, 2.5 + rf() * 5, rf() * Math.PI, 0, Math.PI * 2); ctx.fill();
                }
            });
            this.foliageBump = new THREE.CanvasTexture(folH);
            this.foliageBump.wrapS = this.foliageBump.wrapT = THREE.RepeatWrapping;
            this.foliageBump.repeat.set(2, 2);

            /* 13. FULL LUSH ALPHA-CUTOUT LEAF-CLUSTER BOUGH SPRIG (Summer + Snow-Dusted Winter!) */
            const buildLeafCluster = (snowy) => this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const r = this.seededRand(1212);
                ctx.clearRect(0, 0, w, h);
                ctx.strokeStyle = "#4d321c"; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.94); ctx.quadraticCurveTo(w * 0.48, h * 0.55, w * 0.52, h * 0.16); ctx.stroke();
                for (let i = 0; i < 110; i++) {
                    const a = r() * Math.PI * 2;
                    const dist = Math.pow(r(), 0.58) * (w * 0.41);
                    const cx = w * 0.5 + Math.cos(a) * dist;
                    const cy = h * 0.5 + Math.sin(a) * dist;
                    const rot = a + (r() - 0.5) * 0.95;
                    const lw = 18 + r() * 15, lh = 10 + r() * 9;
                    const shade = Math.round(135 + (1 - cy / h) * 72 + (r() - 0.5) * 48);
                    const c = Math.max(78, Math.min(255, shade));
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(rot);
                    ctx.fillStyle = `rgb(${c},${c},${c})`;
                    ctx.beginPath();
                    ctx.moveTo(-lw, 0);
                    ctx.quadraticCurveTo(0, -lh, lw, 0);
                    ctx.quadraticCurveTo(0, lh, -lw, 0);
                    ctx.closePath();
                    ctx.fill();
                    ctx.strokeStyle = "rgba(255,255,255,0.22)";
                    ctx.lineWidth = 1.2;
                    ctx.beginPath(); ctx.moveTo(-lw * 0.7, 0); ctx.lineTo(lw * 0.7, 0); ctx.stroke();
                    ctx.restore();
                }
                if (snowy) {
                    for (let i = 0; i < 36; i++) {
                        const sx = w * (0.18 + r() * 0.64);
                        const sy = h * (0.12 + r() * 0.42);
                        ctx.fillStyle = `rgba(236,245,255,${0.48 + r() * 0.28})`;
                        ctx.beginPath();
                        ctx.ellipse(sx, sy, 8 + r() * 12, 4 + r() * 6, (r() - 0.5) * 0.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }, { srgb: true });
            this.leafClusterTex = buildLeafCluster(false);
            this.leafClusterSnowTex = buildLeafCluster(true);

            /* 13A. Organic Asymmetric Feathery Weeping Willow Curtain Texture (Natural Drooping Twigs & Lanceolate Leaves!) */
            this.willowFrondTex = this.makeCanvasTexture(128, 256, (ctx, w, h) => {
                const rw = this.seededRand(3399);
                ctx.clearRect(0, 0, w, h);
                for (let s = 0; s < 7; s++) {
                    const sx = w * (0.12 + rw() * 0.76);
                    const sway = (rw() - 0.5) * 26;
                    const len = h * (0.58 + rw() * 0.38);
                    ctx.strokeStyle = "rgba(92,126,64,0.88)"; ctx.lineWidth = 2.0;
                    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.quadraticCurveTo(sx + sway * 0.6, len * 0.5, sx + sway, len); ctx.stroke();
                    let y = 6 + rw() * 8;
                    while (y < len) {
                        const t = y / len;
                        const cx = sx + sway * (t * 0.8 + 0.2 * t * t);
                        const shade = 132 + Math.floor((1 - t) * 74 + (rw() - 0.5) * 44);
                        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
                        const side = rw() > 0.5 ? 1 : -1;
                        ctx.save();
                        ctx.translate(cx + side * (2 + rw() * 4), y);
                        ctx.rotate(side * (0.35 + rw() * 0.55));
                        const lw = 11 + rw() * 10;
                        ctx.beginPath();
                        ctx.moveTo(-lw * 0.2, 0);
                        ctx.quadraticCurveTo(lw * 0.4, -3.2, lw, 0);
                        ctx.quadraticCurveTo(lw * 0.4, 3.2, -lw * 0.2, 0);
                        ctx.fill();
                        ctx.restore();
                        y += 6 + rw() * 8;
                    }
                }
            }, { srgb: true });

            /* 13B. Soft Feathered Volumetric Headlight Cone Gradient (Zero Hard Geometric Cone Edges!) */
            this.headlightBeamTex = this.makeCanvasTexture(128, 256, (ctx, w, h) => {
                ctx.clearRect(0, 0, w, h);
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0.00, "rgba(255,255,255,0.0)");
                g.addColorStop(0.10, "rgba(235,248,255,0.72)");
                g.addColorStop(0.45, "rgba(215,240,255,0.34)");
                g.addColorStop(0.82, "rgba(195,232,255,0.09)");
                g.addColorStop(1.00, "rgba(180,225,255,0.0)");
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
                // Soft lateral falloff mask so cone edges dissolve seamlessly into night air!
                ctx.globalCompositeOperation = "destination-in";
                const lg = ctx.createLinearGradient(0, 0, w, 0);
                lg.addColorStop(0.0, "rgba(255,255,255,0.18)");
                lg.addColorStop(0.25, "rgba(255,255,255,0.92)");
                lg.addColorStop(0.50, "rgba(255,255,255,1.0)");
                lg.addColorStop(0.75, "rgba(255,255,255,0.92)");
                lg.addColorStop(1.0, "rgba(255,255,255,0.18)");
                ctx.fillStyle = lg;
                ctx.fillRect(0, 0, w, h);
            }, { srgb: false });

            /* 14. FULL LUSH ALPHA-CUTOUT CONIFER SPRUCE NEEDLE BOUGH (Summer & Snow-Dusted Winter!) */
            const buildPineFrond = (snowy) => this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const r = this.seededRand(7331);
                ctx.clearRect(0, 0, w, h);
                ctx.strokeStyle = "#4b2e18"; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.96); ctx.lineTo(w * 0.5, h * 0.06); ctx.stroke();
                const subBranches = [
                    [0.5, 0.88, 0.08, 0.62], [0.5, 0.88, 0.92, 0.62],
                    [0.5, 0.74, 0.06, 0.44], [0.5, 0.74, 0.94, 0.44],
                    [0.5, 0.58, 0.10, 0.28], [0.5, 0.58, 0.90, 0.28],
                    [0.5, 0.42, 0.18, 0.16], [0.5, 0.42, 0.82, 0.16],
                    [0.5, 0.26, 0.30, 0.07], [0.5, 0.26, 0.70, 0.07],
                    [0.5, 0.94, 0.5, 0.05]
                ];
                subBranches.forEach(([x1, y1, x2, y2]) => {
                    const steps = 26;
                    for (let s = 0; s <= steps; s++) {
                        const t = s / steps;
                        const px = (x1 + (x2 - x1) * t) * w;
                        const py = (y1 + (y2 - y1) * t) * h;
                        const baseAng = Math.atan2(y2 - y1, x2 - x1);
                        for (let side = -1; side <= 1; side += 2) {
                            const na = baseAng + side * (0.45 + r() * 0.48);
                            const nLen = (20 + r() * 16) * (1.0 - t * 0.32);
                            const shade = Math.round(136 + (1 - t) * 56 + (r() - 0.5) * 44);
                            ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
                            ctx.lineWidth = 4.2;
                            ctx.beginPath();
                            ctx.moveTo(px, py);
                            ctx.lineTo(px + Math.cos(na) * nLen, py + Math.sin(na) * nLen);
                            ctx.stroke();
                        }
                    }
                });
                if (snowy) {
                    for (let i = 0; i < 64; i++) {
                        const t = r() * 0.78;
                        const sx = w * (0.18 + r() * 0.64);
                        const sy = h * (0.10 + t * 0.72);
                        ctx.fillStyle = `rgba(244,250,255,${0.76 + r() * 0.22})`;
                        ctx.beginPath();
                        ctx.ellipse(sx, sy, 10 + r() * 16, 6 + r() * 9, (r() - 0.5) * 0.6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }, { srgb: true });

            this.pineFrondTex = buildPineFrond(false);
            this.pineFrondSnowTex = buildPineFrond(true);

            /* 15. Dark Charcoal European Bitumen & Gravel Commercial Rooftop (True sRGB + Normal) */
            this.rooftopBitumenAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const rb = this.seededRand(9191);
                ctx.fillStyle = "#262c35"; ctx.fillRect(0, 0, w, h);
                // Torch-down membrane sheet seams
                ctx.strokeStyle = "rgba(12,15,20,0.65)"; ctx.lineWidth = 3;
                for (let y = 32; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
                for (let i = 0; i < 1800; i++) {
                    const v = 28 + Math.floor(rb() * 44);
                    ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
                    ctx.fillRect(rb() * w, rb() * h, 2.2, 2.2);
                }
                // Subtle weathering stains near drains
                for (let i = 0; i < 12; i++) {
                    ctx.fillStyle = "rgba(10,14,18,0.28)";
                    ctx.beginPath(); ctx.ellipse(rb() * w, rb() * h, 14 + rb() * 28, 10 + rb() * 22, rb() * Math.PI, 0, Math.PI * 2); ctx.fill();
                }
            }, { srgb: true, repeat: [2, 2] });
            const roofBitH = this.makeCanvas(256, 256, (ctx, w, h) => {
                const rb = this.seededRand(9191);
                ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "#303030"; ctx.lineWidth = 4;
                for (let y = 32; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
                for (let i = 0; i < 1600; i++) {
                    const v = 60 + Math.floor(rb() * 135);
                    ctx.fillStyle = `rgb(${v},${v},${v})`;
                    ctx.fillRect(rb() * w, rb() * h, 2, 2);
                }
            });
            this.rooftopBitumenNormal = this.makeNormalFromCanvas(roofBitH, 1.5, [2, 2]);

            /* 16. Deep Jewel-Toned Emerald Lacquer Albedo + Embossed Vein Normal (for Szerencsejáték Clover) */
            this.emeraldLacquerAlbedo = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.56);
                g.addColorStop(0.0, "#109846");
                g.addColorStop(0.55, "#066c2f");
                g.addColorStop(1.0, "#033e1a");
                ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = "rgba(110,240,155,0.22)"; ctx.lineWidth = 3;
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * Math.PI * 2;
                    ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(w / 2 + Math.cos(a) * 110, h / 2 + Math.sin(a) * 110); ctx.stroke();
                }
            }, { srgb: true });

            /* 17. Soft Feathered Cumulus Cloud Ground Shadow Decal */
            this.cloudShadowTex = this.makeCanvasTexture(256, 256, (ctx, w, h) => {
                ctx.clearRect(0, 0, w, h);
                const puffs = [[0.5, 0.5, 0.36], [0.34, 0.54, 0.24], [0.66, 0.48, 0.26], [0.46, 0.36, 0.22], [0.56, 0.64, 0.22]];
                puffs.forEach(([px, py, pr]) => {
                    const g = ctx.createRadialGradient(px * w, py * h, 4, px * w, py * h, pr * w);
                    g.addColorStop(0.0, "rgba(6,14,28,0.22)");
                    g.addColorStop(0.55, "rgba(6,14,28,0.10)");
                    g.addColorStop(1.0, "rgba(6,14,28,0.0)");
                    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
                });
            }, { srgb: false });

            /* 18. Variegated European Alpine Foothill Albedo (for realistic rolling horizon hills in Chase Cam!) */
            this.hillsideAlbedo = this.makeCanvasTexture(512, 512, (ctx, w, h) => {
                const rh = this.seededRand(5151);
                ctx.fillStyle = "#c8d0c4"; ctx.fillRect(0, 0, w, h);
                for (let i = 0; i < 240; i++) {
                    const v = 148 + Math.floor(rh() * 88);
                    const gBoost = Math.floor(rh() * 24);
                    ctx.fillStyle = `rgba(${v - 10},${Math.min(255, v + gBoost)},${v - 14},0.42)`;
                    ctx.beginPath();
                    ctx.ellipse(rh() * w, rh() * h, 18 + rh() * 58, 12 + rh() * 38, rh() * Math.PI, 0, Math.PI * 2);
                    ctx.fill();
                }
                // Subtle rocky scree flecks & forest-floor variation
                for (let i = 0; i < 1800; i++) {
                    ctx.fillStyle = rh() > 0.5 ? "rgba(255,255,255,0.12)" : "rgba(20,30,18,0.16)";
                    ctx.fillRect(rh() * w, rh() * h, 3, 3);
                }
            }, { srgb: true, repeat: [12, 12] });

            /* 19. Classic European Hot Air Balloon Gore Stripes */
            this.balloonGoreTex = this.makeCanvasTexture(512, 256, (ctx, w, h) => {
                const cols = ["#1d4ed8", "#f8fafc", "#dc2626", "#f59e0b", "#0ea5e9", "#f8fafc", "#e11d48", "#fbbf24"];
                const sw = w / cols.length;
                for (let i = 0; i < cols.length; i++) {
                    ctx.fillStyle = cols[i]; ctx.fillRect(i * sw, 0, sw + 1, h);
                    ctx.strokeStyle = "rgba(15,23,42,0.28)"; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(i * sw, 0); ctx.lineTo(i * sw, h); ctx.stroke();
                }
                // Crisp horizontal equatorial band
                ctx.fillStyle = "#0f172a"; ctx.fillRect(0, h * 0.44, w, h * 0.12);
                ctx.fillStyle = "#fbbf24"; ctx.fillRect(0, h * 0.44, w, 5); ctx.fillRect(0, h * 0.56 - 5, w, 5);
            }, { srgb: true });
        }

        makeFramedAssetTexture(assetPath, width, height, fallbackDrawFn, imgOpts = {}) {
            const canvas = document.createElement("canvas");
            canvas.width = width; canvas.height = height;
            const ctx = canvas.getContext("2d");
            fallbackDrawFn(ctx, width, height);

            const tex = new THREE.CanvasTexture(canvas);
            tex.encoding = THREE.sRGBEncoding;
            tex.anisotropy = Math.min(4, this.maxAniso);
            tex.needsUpdate = true;

            if (assetPath && window.location.protocol !== "file:") {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => {
                    try {
                        ctx.save();
                        const pad = imgOpts.pad || 0;
                        const topH = imgOpts.headerH || 0;
                        const botH = imgOpts.footerH || 0;
                        const dx = pad, dy = pad + topH;
                        const dw = width - pad * 2, dh = height - pad * 2 - topH - botH;
                        if (imgOpts.bg) { ctx.fillStyle = imgOpts.bg; ctx.fillRect(dx, dy, dw, dh); }
                        const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
                        const fit = imgOpts.fit || "cover", scale = imgOpts.scale || 1.0;
                        ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
                        if (fit === "contain") {
                            const r = Math.min(dw / iw, dh / ih) * scale;
                            ctx.drawImage(img, dx + (dw - iw * r) / 2, dy + (dh - ih * r) / 2, iw * r, ih * r);
                        } else {
                            const r = Math.max(dw / iw, dh / ih) * scale;
                            const alignY = imgOpts.alignY !== undefined ? imgOpts.alignY : 0.5;
                            ctx.drawImage(img, dx + (dw - iw * r) / 2, dy + (dh - ih * r) * alignY, iw * r, ih * r);
                        }
                        ctx.restore();
                        if (imgOpts.afterDraw) imgOpts.afterDraw(ctx, width, height);
                        tex.needsUpdate = true;
                    } catch (e) {}
                };
                img.src = assetPath;
            }
            return tex;
        }

        createContactAO(radiusX, radiusZ, opacity = 0.65, isRect = false) {
            const mat = new THREE.MeshBasicMaterial({
                map: isRect ? this.rectAO : this.contactAO,
                transparent: true,
                opacity,
                depthWrite: false
            });
            const m = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
            m.rotation.x = -Math.PI / 2;
            m.position.y = 0.025;
            return m;
        }
    }

    window.ProceduralTextures = ProceduralTextures;
})();
