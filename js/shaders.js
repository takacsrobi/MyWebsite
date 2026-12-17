/* =========================================================
   CUSTOM GLSL SHADERS — ATMOSPHERIC SKY, WATER/ICE,
   WATERFALL CASCADE & WIND-INTERACTIVE GRASS
   ========================================================= */
(function () {
    window.WorldShaders = {
        /* ---------- 1. PROCEDURAL ATMOSPHERIC SKY DOME (Sun, Horizon Glow, Stars, Winter Aurora) ---------- */
        createSkyDome() {
            const uniforms = {
                uTopColor:      { value: new THREE.Color(0x1c64d8) },
                uMidColor:      { value: new THREE.Color(0x6bb8f5) },
                uHorizonColor:  { value: new THREE.Color(0xdcf0ff) },
                uSunDir:        { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
                uSunColor:      { value: new THREE.Color(0xfff5d6) },
                uSunIntensity:  { value: 1.0 },
                uStarOpacity:   { value: 0.0 },
                uAuroraOpacity: { value: 0.0 },
                uTime:          { value: 0.0 }
            };

            const mat = new THREE.ShaderMaterial({
                side: THREE.BackSide,
                depthWrite: false,
                fog: false,
                uniforms,
                vertexShader: `
                    varying vec3 vWorldDir;
                    void main() {
                        vec4 wp = modelMatrix * vec4(position, 1.0);
                        vWorldDir = normalize(position);
                        gl_Position = projectionMatrix * viewMatrix * wp;
                    }
                `,
                fragmentShader: `
                    uniform vec3 uTopColor;
                    uniform vec3 uMidColor;
                    uniform vec3 uHorizonColor;
                    uniform vec3 uSunDir;
                    uniform vec3 uSunColor;
                    uniform float uSunIntensity;
                    uniform float uStarOpacity;
                    uniform float uAuroraOpacity;
                    uniform float uTime;
                    varying vec3 vWorldDir;

                    float hash21(vec2 p) {
                        p = fract(p * vec2(234.34, 435.345));
                        p += dot(p, p + 34.23);
                        return fract(p.x * p.y);
                    }

                    void main() {
                        vec3 dir = normalize(vWorldDir);
                        float h = clamp(dir.y, 0.0, 1.0);

                        // Convert sRGB palette colors to Linear HDR space for true ACES + Bloom PostFX!
                        vec3 topLin = pow(uTopColor, vec3(2.2));
                        vec3 midLin = pow(uMidColor, vec3(2.2));
                        vec3 horLin = pow(uHorizonColor, vec3(2.2));
                        vec3 sunLin = pow(uSunColor, vec3(2.2));

                        // Multi-band realistic Rayleigh atmospheric gradient
                        vec3 sky = mix(horLin, midLin, smoothstep(0.0, 0.24, h));
                        sky = mix(sky, topLin, smoothstep(0.18, 0.85, h));

                        // Warm Mie sun scattering + crisp HDR solar disk
                        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
                        float halo = pow(sunDot, 10.0) * 0.45 * uSunIntensity;
                        float glow = pow(sunDot, 96.0) * 0.95 * uSunIntensity;
                        float disk = smoothstep(0.9982, 0.9994, sunDot) * 2.6 * uSunIntensity;
                        sky += sunLin * (halo + glow + disk);

                        // Twinkling night starfield
                        if (uStarOpacity > 0.01 && h > 0.04) {
                            vec2 starUV = dir.xz / (h + 0.35) * 75.0;
                            vec2 cell = floor(starUV);
                            vec2 gv = fract(starUV) - 0.5;
                            float rnd = hash21(cell);
                            if (rnd > 0.965) {
                                float d = length(gv);
                                float twinkle = 0.65 + 0.35 * sin(uTime * 3.2 + rnd * 90.0);
                                float star = smoothstep(0.14, 0.01, d) * twinkle;
                                sky += vec3(1.1, 1.25, 1.45) * star * uStarOpacity * smoothstep(0.04, 0.25, h);
                            }
                        }

                        // Subtle Winter Night Aurora Borealis curtains
                        if (uAuroraOpacity > 0.01 && h > 0.08 && h < 0.75) {
                            float wave1 = sin(dir.x * 5.2 + uTime * 0.35 + sin(dir.z * 3.4 - uTime * 0.22));
                            float band = smoothstep(0.55, 0.98, wave1 * 0.5 + 0.5);
                            float vert = smoothstep(0.08, 0.28, h) * smoothstep(0.68, 0.25, h);
                            vec3 aurCol = mix(vec3(0.04, 0.78, 0.36), vec3(0.24, 0.18, 0.92), clamp(h * 1.7, 0.0, 1.0));
                            sky += aurCol * band * vert * uAuroraOpacity * 0.65;
                        }

                        gl_FragColor = vec4(sky, 1.0);
                    }
                `
            });

            const mesh = new THREE.Mesh(new THREE.SphereGeometry(235, 32, 20), mat);
            return { mesh, uniforms };
        },

        /* ---------- 2. REALISTIC ANIMATED RIVER WATER & WINTER FROZEN ICE SHADER ---------- */
        createWaterMaterial() {
            const uniforms = {
                uTime:         { value: 0.0 },
                uShallowColor: { value: new THREE.Color(0x1cb5d8) },
                uDeepColor:    { value: new THREE.Color(0x064c78) },
                uSkyColor:     { value: new THREE.Color(0x88ccff) },
                uSunColor:     { value: new THREE.Color(0xfff6e0) },
                uSunDir:       { value: new THREE.Vector3(0.5, 0.75, 0.38).normalize() },
                uIceAmount:    { value: 0.0 },
                uOpacity:      { value: 0.9 },
                uNightFactor:  { value: 0.0 }
            };

            const mat = new THREE.ShaderMaterial({
                transparent: true,
                depthWrite: false,
                uniforms,
                vertexShader: `
                    uniform float uTime;
                    uniform float uIceAmount;
                    varying vec3 vWorldPos;
                    varying vec2 vUv;
                    void main() {
                        vUv = uv;
                        vec4 wp = modelMatrix * vec4(position, 1.0);
                        float flow = 1.0 - uIceAmount;
                        float wave = (sin(wp.x * 1.9 + uTime * 2.2) * cos(wp.z * 1.4 - uTime * 2.6)
                                    + sin(wp.z * 3.1 - uTime * 3.2) * 0.45) * 0.032 * flow;
                        wp.y += wave;
                        vWorldPos = wp.xyz;
                        gl_Position = projectionMatrix * viewMatrix * wp;
                    }
                `,
                fragmentShader: `
                    uniform float uTime;
                    uniform vec3 uShallowColor;
                    uniform vec3 uDeepColor;
                    uniform vec3 uSkyColor;
                    uniform vec3 uSunColor;
                    uniform vec3 uSunDir;
                    uniform float uIceAmount;
                    uniform float uOpacity;
                    uniform float uNightFactor;
                    varying vec3 vWorldPos;
                    varying vec2 vUv;

                    float hash(vec2 p) {
                        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                    }

                    float noise(vec2 p) {
                        vec2 i = floor(p);
                        vec2 f = fract(p);
                        vec2 u = f * f * (3.0 - 2.0 * f);
                        return mix(
                            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                            u.y
                        );
                    }

                    float fbm(vec2 p) {
                        float v = 0.0;
                        float a = 0.5;
                        for (int i = 0; i < 4; i++) {
                            v += a * noise(p);
                            p *= 2.05;
                            a *= 0.5;
                        }
                        return v;
                    }

                    void main() {
                        vec2 p = vWorldPos.xz;
                        vec3 viewDir = normalize(cameraPosition - vWorldPos);

                        // Flowing multi-octave water ripples
                        vec2 flow1 = p * 0.42 + vec2(0.0, -uTime * 0.42);
                        vec2 flow2 = p * 0.78 + vec2(uTime * 0.16, -uTime * 0.65);
                        float n1 = fbm(flow1);
                        float n2 = fbm(flow2);
                        float ripple = (n1 + n2) * 0.5;

                        // Procedural perturbed water normal
                        float eps = 0.12;
                        float nx = (fbm(flow1 + vec2(eps, 0.0)) - n1) * 1.45;
                        float nz = (fbm(flow1 + vec2(0.0, eps)) - n1) * 1.45;
                        vec3 waterN = normalize(vec3(-nx, 1.0, -nz));

                        // Distance from pond/channel centerline for realistic shallow-to-deep color gradient
                        float distRiver = abs(p.x + 18.5);
                        float dNorth = length((p - vec2(-18.5, -14.0)) / vec2(6.5, 5.2));
                        float dSouth = length((p - vec2(-18.5, 8.2)) / vec2(4.4, 3.4));
                        float edgeFactor = min(min(dNorth, dSouth), distRiver / 2.95);
                        float shallowMask = smoothstep(0.55, 1.05, edgeFactor);

                        // Liquid Water shading
                        vec3 baseCol = mix(uDeepColor, uShallowColor, shallowMask * 0.8 + ripple * 0.24);

                        // Underwater caustics shimmer
                        float caustics = smoothstep(0.62, 0.86, sin(p.x * 3.2 + n1 * 5.0) * cos(p.y * 3.0 - uTime * 1.8 + n2 * 4.0) * 0.5 + 0.5);
                        baseCol += uShallowColor * caustics * 0.28 * (1.0 - uNightFactor * 0.65);

                        // Animated frothy shoreline foam & waterfall splash foam
                        float shoreFoam = smoothstep(0.84, 0.99, edgeFactor + (n2 - 0.5) * 0.16);
                        float waterfallDist = length(p - vec2(-23.2, -16.2));
                        float splashFoam = smoothstep(2.6, 0.4, waterfallDist) * (0.55 + 0.45 * sin(uTime * 7.0 - waterfallDist * 4.0));
                        baseCol = mix(baseCol, vec3(0.94, 0.98, 1.0), clamp(shoreFoam * 0.62 + splashFoam * 0.72, 0.0, 0.88));

                        // Fresnel sky reflection + sparkling sun specular
                        float fresnel = pow(1.0 - max(dot(waterN, viewDir), 0.0), 3.4);
                        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
                        float spec = pow(max(dot(waterN, halfVec), 0.0), 110.0);
                        vec3 waterCol = mix(baseCol, uSkyColor, clamp(fresnel * 0.62, 0.0, 0.75));
                        waterCol += uSunColor * spec * 1.35;

                        // Winter Frozen Glacial Ice mode (deep translucent sapphire ice + etched cracks + frost rim!)
                        float iceNoise = fbm(p * 0.55);
                        float crackWave = abs(sin(p.x * 1.35 + iceNoise * 4.8) * cos(p.y * 1.15 - iceNoise * 3.6));
                        float crackLine = smoothstep(0.06, 0.008, crackWave);
                        float frostEdge = smoothstep(0.68, 1.02, edgeFactor + (iceNoise - 0.5) * 0.22);
                        // Etched figure-8 ice skate loops on north pond
                        float sk1 = abs(length(p - vec2(-18.5, -13.4)) - 2.3);
                        float sk2 = abs(length(p - vec2(-18.5, -15.4)) - 1.5);
                        float skateScratches = smoothstep(0.09, 0.02, min(sk1, sk2)) * 0.42;

                        vec3 iceDeep = mix(vec3(0.14, 0.42, 0.64), vec3(0.06, 0.14, 0.28), uNightFactor);
                        vec3 iceFrost = mix(vec3(0.84, 0.93, 1.0), vec3(0.28, 0.44, 0.66), uNightFactor);
                        vec3 iceCol = mix(iceDeep, iceFrost, iceNoise * 0.48 + frostEdge * 0.55);
                        iceCol = mix(iceCol, vec3(0.95, 0.99, 1.0), clamp(crackLine * 0.55 + skateScratches, 0.0, 0.8));

                        vec3 iceN = normalize(vec3((iceNoise - 0.5) * 0.2, 1.0, (n1 - 0.5) * 0.2));
                        float iceFres = pow(1.0 - max(dot(iceN, viewDir), 0.0), 2.6);
                        float iceSpec = pow(max(dot(iceN, halfVec), 0.0), 72.0);
                        iceCol = mix(iceCol, uSkyColor, iceFres * 0.45) + uSunColor * iceSpec * 0.95;

                        vec3 finalCol = mix(waterCol, iceCol, uIceAmount);
                        float finalAlpha = mix(uOpacity, 0.96, uIceAmount);
                        // Convert to Linear HDR space so PostFX ACES + sun sparkle bloom look photorealistic!
                        vec3 linCol = pow(max(finalCol, vec3(0.0)), vec3(2.2));
                        linCol += pow(uSunColor, vec3(2.2)) * mix(spec, iceSpec, uIceAmount) * 1.15;
                        gl_FragColor = vec4(linCol, finalAlpha);
                    }
                `
            });

            return { material: mat, uniforms };
        },

        /* ---------- 3. ANIMATED WATERFALL CASCADE SHADER ---------- */
        createWaterfallMaterial() {
            const uniforms = {
                uTime:      { value: 0.0 },
                uIceAmount: { value: 0.0 }
            };
            const mat = new THREE.ShaderMaterial({
                transparent: true,
                side: THREE.DoubleSide,
                depthWrite: false,
                uniforms,
                vertexShader: `
                    varying vec2 vUv;
                    void main() {
                        vUv = uv;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform float uTime;
                    uniform float uIceAmount;
                    varying vec2 vUv;
                    void main() {
                        float flow = vUv.y * 4.5 + uTime * (1.0 - uIceAmount) * 2.8;
                        float streak = sin(vUv.x * 26.0 + sin(flow * 1.4)) * 0.5 + 0.5;
                        float foam = smoothstep(0.38, 0.92, streak) * 0.65 + smoothstep(0.28, 0.0, vUv.y) * 0.7;
                        vec3 waterCol = mix(vec3(0.22, 0.72, 0.92), vec3(0.95, 0.99, 1.0), clamp(foam, 0.0, 1.0));
                        vec3 iceCol = mix(vec3(0.58, 0.85, 0.98), vec3(0.95, 0.99, 1.0), 0.5 + streak * 0.4);
                        vec3 col = mix(waterCol, iceCol, uIceAmount);
                        float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
                        gl_FragColor = vec4(pow(max(col, vec3(0.0)), vec3(2.2)), edgeFade * 0.86);
                    }
                `
            });
            return { material: mat, uniforms };
        },

        /* ---------- 4. WIND-SWAYING & CAR-INTERACTIVE GRASS MATERIAL PATCH ---------- */
        patchGrassMaterial(material, sharedUniforms) {
            material.onBeforeCompile = (shader) => {
                shader.uniforms.uTime = sharedUniforms.uTime;
                shader.uniforms.uCarPos = sharedUniforms.uCarPos;
                shader.uniforms.uWindStrength = sharedUniforms.uWindStrength;
                shader.uniforms.uBladeScale = sharedUniforms.uBladeScale;

                shader.vertexShader = `
                    uniform float uTime;
                    uniform vec3 uCarPos;
                    uniform float uWindStrength;
                    uniform float uBladeScale;
                ` + shader.vertexShader;

                shader.vertexShader = shader.vertexShader.replace(
                    "#include <begin_vertex>",
                    `
                    #include <begin_vertex>
                    transformed.y *= uBladeScale;
                    float tipFactor = clamp(position.y / 0.62, 0.0, 1.0);
                    float bendWeight = tipFactor * tipFactor;
                    vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);

                    // Rolling meadow wind gusts
                    float phase = instWorld.x * 0.28 + instWorld.z * 0.22 + uTime * 2.35;
                    float swayX = sin(phase) * 0.18 * uWindStrength * bendWeight;
                    float swayZ = cos(phase * 0.82 + 1.1) * 0.12 * uWindStrength * bendWeight;
                    transformed.x += swayX;
                    transformed.z += swayZ;

                    // Real-time Car Proximity Grass Parting!
                    vec2 toGrass = instWorld.xz - uCarPos.xz;
                    float dCar = length(toGrass);
                    if (dCar < 3.0 && dCar > 0.001) {
                        float push = (1.0 - dCar / 3.0) * 0.55 * bendWeight;
                        vec2 dir2 = toGrass / dCar;
                        transformed.x += dir2.x * push;
                        transformed.z += dir2.y * push;
                        transformed.y -= push * 0.35;
                    }
                    `
                );

                // AAA Foliage/Grass Shading: never flip double-sided grass normals downward into black!
                shader.fragmentShader = shader.fragmentShader.replace(
                    "#include <normal_fragment_begin>",
                    `
                    #include <normal_fragment_begin>
                    normal = normalize( vNormal );
                    geometryNormal = normal;
                    `
                );
            };
            material.customProgramCacheKey = () => "interactive-wind-grass-v2";
            return material;
        },

        /* ---------- 4B. AAA TRANSLUCENT DOUBLE-SIDED FOLIAGE SHADING PATCH (Zero Black Back-Face Cards!) ---------- */
        patchFoliageTranslucency(material) {
            material.onBeforeCompile = (shader) => {
                shader.fragmentShader = shader.fragmentShader.replace(
                    "#include <normal_fragment_begin>",
                    `
                    #include <normal_fragment_begin>
                    normal = normalize( vNormal );
                    geometryNormal = normal;
                    `
                );
            };
            material.customProgramCacheKey = () => "translucent-foliage-v1";
            return material;
        },

        /* ---------- 5. TERRAIN-CONFORMING DRIFTING CUMULUS CLOUD SHADOWS PATCH ---------- */
        patchGroundCloudShadows(material, cloudUniforms) {
            material.onBeforeCompile = (shader) => {
                shader.uniforms.uCloudTime = cloudUniforms.uTime;
                shader.uniforms.uCloudShadow = cloudUniforms.uStrength;

                shader.vertexShader = `
                    varying vec3 vCloudWorldPos;
                ` + shader.vertexShader;
                shader.vertexShader = shader.vertexShader.replace(
                    "#include <begin_vertex>",
                    `
                    #include <begin_vertex>
                    vCloudWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
                    `
                );

                shader.fragmentShader = `
                    uniform float uCloudTime;
                    uniform float uCloudShadow;
                    varying vec3 vCloudWorldPos;
                ` + shader.fragmentShader;
                shader.fragmentShader = shader.fragmentShader.replace(
                    "#include <dithering_fragment>",
                    `
                    if (uCloudShadow > 0.001) {
                        vec2 cp = vCloudWorldPos.xz * 0.024 + vec2(uCloudTime * 0.018, uCloudTime * 0.007);
                        float w1 = sin(cp.x * 2.1 + sin(cp.y * 1.7)) * cos(cp.y * 1.9 - cos(cp.x * 1.3));
                        float w2 = sin((cp.x + cp.y) * 1.45 - 0.8) * cos((cp.x - cp.y) * 1.25);
                        float cMask = smoothstep(0.18, 0.72, (w1 + w2) * 0.5 + 0.32);
                        gl_FragColor.rgb *= mix(1.0, 1.0 - uCloudShadow, cMask);
                    }
                    #include <dithering_fragment>
                    `
                );
            };
            material.customProgramCacheKey = () => "drifting-cloud-shadows-v1";
            return material;
        }
    };
})();
