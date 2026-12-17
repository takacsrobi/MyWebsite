/* =========================================================
   TRUE HDR GPU POST-PROCESSING PIPELINE (Three.js r128)
   Linear HDR RenderTarget -> Selective HDR Bloom/Halation
   -> ACES Filmic Tone Mapping -> Perceptual FXAA + Micro-
   Sharpen + Cinematic Split-Tone Grading + Lens Vignette
   ========================================================= */
(function () {
    class PostFXPipeline {
        constructor(renderer, scene, camera) {
            this.renderer = renderer;
            this.scene = scene;
            this.camera = camera;
            this.enabled = true;
            this._sizeVec = new THREE.Vector2();

            renderer.getDrawingBufferSize(this._sizeVec);
            this.width = Math.max(2, this._sizeVec.x);
            this.height = Math.max(2, this._sizeVec.y);

            // Detect HDR HalfFloat render-target support cleanly (WebGL2 has EXT_color_buffer_float/half_float)
            const gl = renderer.getContext();
            const isWebGL2 = renderer.capabilities.isWebGL2;
            const supportsHalfFloat = isWebGL2
                ? !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))
                : !!(gl.getExtension("OES_texture_half_float") && gl.getExtension("EXT_color_buffer_half_float"));
            const rtType = supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
            this.isHDR = supportsHalfFloat;

            const rtOpts = {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                type: rtType,
                encoding: THREE.LinearEncoding,
                depthBuffer: true,
                stencilBuffer: false
            };
            const bloomOpts = {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                type: rtType,
                encoding: THREE.LinearEncoding,
                depthBuffer: false,
                stencilBuffer: false
            };

            this.sceneRT = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);
            this.bloomRT1 = new THREE.WebGLRenderTarget(Math.max(2, this.width >> 2), Math.max(2, this.height >> 2), bloomOpts);
            this.bloomRT2 = new THREE.WebGLRenderTarget(Math.max(2, this.width >> 2), Math.max(2, this.height >> 2), bloomOpts);

            this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
            this.quadGeo = new THREE.PlaneGeometry(2, 2);

            const baseVert = `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = vec4(position.xy, 0.0, 1.0);
                }
            `;

            /* Pass 1: HDR Bright-Pass Extraction + Wide Horizontal Blur */
            this.brightMat = new THREE.ShaderMaterial({
                depthTest: false, depthWrite: false,
                uniforms: {
                    tDiffuse:   { value: this.sceneRT.texture },
                    uTexel:     { value: new THREE.Vector2(1 / (this.width * 0.25), 1 / (this.height * 0.25)) },
                    uThreshold: { value: this.isHDR ? 0.92 : 0.72 }
                },
                vertexShader: baseVert,
                fragmentShader: `
                    uniform sampler2D tDiffuse;
                    uniform vec2 uTexel;
                    uniform float uThreshold;
                    varying vec2 vUv;

                    vec3 extractBright(vec2 uv) {
                        vec3 c = max(texture2D(tDiffuse, uv).rgb, vec3(0.0));
                        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
                        float soft = smoothstep(uThreshold, uThreshold + 0.55, lum);
                        return min(c, vec3(3.5)) * soft;
                    }

                    void main() {
                        vec3 sum = extractBright(vUv) * 0.227027;
                        sum += (extractBright(vUv + vec2(uTexel.x * 1.4, 0.0)) + extractBright(vUv - vec2(uTexel.x * 1.4, 0.0))) * 0.1945946;
                        sum += (extractBright(vUv + vec2(uTexel.x * 3.1, 0.0)) + extractBright(vUv - vec2(uTexel.x * 3.1, 0.0))) * 0.1216216;
                        sum += (extractBright(vUv + vec2(uTexel.x * 5.0, 0.0)) + extractBright(vUv - vec2(uTexel.x * 5.0, 0.0))) * 0.0702703;
                        gl_FragColor = vec4(sum, 1.0);
                    }
                `
            });

            /* Pass 2: Vertical Separable Gaussian Blur */
            this.blurVMat = new THREE.ShaderMaterial({
                depthTest: false, depthWrite: false,
                uniforms: {
                    tDiffuse: { value: this.bloomRT1.texture },
                    uTexel:   { value: new THREE.Vector2(1 / (this.width * 0.25), 1 / (this.height * 0.25)) }
                },
                vertexShader: baseVert,
                fragmentShader: `
                    uniform sampler2D tDiffuse;
                    uniform vec2 uTexel;
                    varying vec2 vUv;
                    void main() {
                        vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
                        sum += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 1.4)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 1.4)).rgb) * 0.1945946;
                        sum += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 3.1)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 3.1)).rgb) * 0.1216216;
                        sum += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 5.0)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 5.0)).rgb) * 0.0702703;
                        gl_FragColor = vec4(sum, 1.0);
                    }
                `
            });

            /* Pass 3: ACES Filmic ToneMap + Linear->sRGB + Perceptual FXAA + Bloom + Micro-Sharpen + Color Grading */
            this.compositeMat = new THREE.ShaderMaterial({
                depthTest: false, depthWrite: false,
                uniforms: {
                    tDiffuse:       { value: this.sceneRT.texture },
                    tBloom:         { value: this.bloomRT2.texture },
                    uTexel:         { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
                    uExposure:      { value: 1.02 },
                    uBloomStrength: { value: 0.28 },
                    uSaturation:    { value: 1.08 },
                    uContrast:      { value: 1.05 },
                    uWarmth:        { value: 0.03 },
                    uVignette:      { value: 0.22 }
                },
                vertexShader: baseVert,
                fragmentShader: `
                    uniform sampler2D tDiffuse;
                    uniform sampler2D tBloom;
                    uniform vec2 uTexel;
                    uniform float uExposure;
                    uniform float uBloomStrength;
                    uniform float uSaturation;
                    uniform float uContrast;
                    uniform float uWarmth;
                    uniform float uVignette;
                    varying vec2 vUv;

                    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

                    // Narkowicz ACES Filmic Tone Mapping + Linear-to-sRGB Gamma
                    vec3 acesTonemapSRGB(vec3 x) {
                        x = max(x * uExposure, vec3(0.0));
                        vec3 mapped = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
                        return pow(mapped, vec3(1.0 / 2.2));
                    }

                    vec3 sampleTonemapped(vec2 uv) {
                        vec3 hdr = texture2D(tDiffuse, uv).rgb + texture2D(tBloom, uv).rgb * uBloomStrength;
                        return acesTonemapSRGB(hdr);
                    }

                    vec3 sampleFXAA(vec2 uv) {
                        vec3 rgbM  = sampleTonemapped(uv);
                        vec3 rgbNW = sampleTonemapped(uv + vec2(-1.0, -1.0) * uTexel);
                        vec3 rgbNE = sampleTonemapped(uv + vec2( 1.0, -1.0) * uTexel);
                        vec3 rgbSW = sampleTonemapped(uv + vec2(-1.0,  1.0) * uTexel);
                        vec3 rgbSE = sampleTonemapped(uv + vec2( 1.0,  1.0) * uTexel);

                        float lM = luma(rgbM);
                        float lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE);
                        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
                        float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));

                        if (lMax - lMin < max(0.042, lMax * 0.125)) {
                            // Subtle micro-sharpen on textured surfaces for photographic clarity
                            vec3 avg = (rgbNW + rgbNE + rgbSW + rgbSE) * 0.25;
                            return clamp(rgbM + (rgbM - avg) * 0.16, 0.0, 1.0);
                        }

                        vec2 dir;
                        dir.x = -((lNW + lNE) - (lSW + lSE));
                        dir.y =  ((lNW + lSW) - (lNE + lSE));
                        float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
                        float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
                        dir = clamp(dir * rcpDirMin, vec2(-5.0), vec2(5.0)) * uTexel;

                        vec3 rgbA = 0.5 * (
                            sampleTonemapped(uv + dir * (1.0 / 3.0 - 0.5)) +
                            sampleTonemapped(uv + dir * (2.0 / 3.0 - 0.5))
                        );
                        vec3 rgbB = rgbA * 0.5 + 0.25 * (
                            sampleTonemapped(uv + dir * -0.5) +
                            sampleTonemapped(uv + dir *  0.5)
                        );
                        float lB = luma(rgbB);
                        return (lB < lMin || lB > lMax) ? rgbA : rgbB;
                    }

                    void main() {
                        vec3 col = sampleFXAA(vUv);

                        // Subtle photographic S-curve contrast
                        col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

                        // Warm sunlit highlights + rich alpine cool shadow split-toning
                        float lum = luma(col);
                        vec3 warmTint = vec3(1.0 + uWarmth, 1.0 + uWarmth * 0.35, 1.0 - uWarmth * 0.65);
                        vec3 coolTint = vec3(1.0 - uWarmth * 0.45, 1.0, 1.0 + uWarmth * 0.65);
                        col *= mix(coolTint, warmTint, smoothstep(0.16, 0.84, lum));

                        // Natural balanced saturation
                        float g = luma(col);
                        col = mix(vec3(g), col, uSaturation);

                        // Subtle optical lens vignette
                        vec2 d = vUv - 0.5;
                        float vig = 1.0 - dot(d, d) * uVignette;
                        col *= clamp(vig, 0.72, 1.0);

                        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
                    }
                `
            });

            this.passScene = new THREE.Scene();
            this.passQuad = new THREE.Mesh(this.quadGeo, this.compositeMat);
            this.passScene.add(this.passQuad);
        }

        setThemeProfile(theme, season, exposure = 1.02) {
            const isNight = theme === "night";
            const isSunset = theme === "sunset";
            const isWinter = season === "winter";
            this.compositeMat.uniforms.uExposure.value = exposure;
            const baseThresh = this.isHDR ? 1.28 : 0.88;
            this.brightMat.uniforms.uThreshold.value = isNight ? (baseThresh * 0.58) : (isSunset ? baseThresh * 0.85 : (isWinter ? baseThresh * 1.15 : baseThresh));
            this.compositeMat.uniforms.uBloomStrength.value = isNight ? 0.42 : (isSunset ? 0.26 : (isWinter ? 0.14 : 0.18));
            this.compositeMat.uniforms.uWarmth.value = isSunset ? 0.062 : (isNight ? -0.025 : (isWinter ? 0.018 : 0.028));
            this.compositeMat.uniforms.uSaturation.value = isNight ? 1.10 : (isWinter ? 1.05 : 1.07);
            this.compositeMat.uniforms.uContrast.value = isWinter ? 1.045 : 1.035;
            this.compositeMat.uniforms.uVignette.value = isNight ? 0.34 : 0.18;
        }

        resize() {
            this.renderer.getDrawingBufferSize(this._sizeVec);
            const w = Math.max(2, this._sizeVec.x);
            const h = Math.max(2, this._sizeVec.y);
            if (w === this.width && h === this.height) return;
            this.width = w;
            this.height = h;
            this.sceneRT.setSize(w, h);
            const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2);
            this.bloomRT1.setSize(bw, bh);
            this.bloomRT2.setSize(bw, bh);
            this.brightMat.uniforms.uTexel.value.set(1 / bw, 1 / bh);
            this.blurVMat.uniforms.uTexel.value.set(1 / bw, 1 / bh);
            this.compositeMat.uniforms.uTexel.value.set(1 / w, 1 / h);
        }

        render() {
            if (!this.enabled) {
                this.renderer.render(this.scene, this.camera);
                return;
            }
            this.resize();
            this.compositeMat.uniforms.uExposure.value = this.renderer.toneMappingExposure || 1.02;

            // 1) Render HDR Linear scene to offscreen buffer
            this.renderer.setRenderTarget(this.sceneRT);
            this.renderer.render(this.scene, this.camera);

            // 2) HDR Bright Pass + Horizontal Blur
            this.passQuad.material = this.brightMat;
            this.renderer.setRenderTarget(this.bloomRT1);
            this.renderer.render(this.passScene, this.orthoCam);

            // 3) Vertical Gaussian Blur
            this.passQuad.material = this.blurVMat;
            this.renderer.setRenderTarget(this.bloomRT2);
            this.renderer.render(this.passScene, this.orthoCam);

            // 4) Final Screen Composite (HDR Bloom -> ACES Filmic -> sRGB -> FXAA -> Grading)
            this.passQuad.material = this.compositeMat;
            this.renderer.setRenderTarget(null);
            this.renderer.render(this.passScene, this.orthoCam);
        }
    }

    window.PostFXPipeline = PostFXPipeline;
})();
