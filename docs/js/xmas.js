/**
 * Christmas Scene · Our Love Story
 * 3D 暖光粒子圣诞树（纯静态 Three.js r128 + 自定义 GLSL 着色器）
 *
 * 视觉层次：
 * 1. Canopy Tiers   - 分层伞状松枝树冠（内深松绿 → 外翠绿微霜）
 * 2. Light Ribbons  - 双螺旋香槟金流动光带
 * 3. Ornaments      - 红/金/暖白大光斑彩球挂饰
 * 4. Star Topper    - 立体五角星粒子与星芒光晕
 * 5. Base Halo      - 暖棕树干与同心星尘波纹倒影
 * 6. Atmosphere     - 深邃星空、分层景深飘雪、偶发流星、星尘汇聚与轻点星光
 */

(function () {
    'use strict';

    const canvas = document.getElementById('xmasCanvas');
    const fallbackEl = document.getElementById('webglFallback');
    const resetBtn = document.getElementById('resetXmas');
    const exportBtn = document.getElementById('exportXmas');
    const musicBtn = document.getElementById('toggleMusic');
    const musicEl = document.getElementById('xmasMusic');
    const blessingEl = document.getElementById('blessingText');
    const hintEl = document.getElementById('interactionHint');

    // ============================================
    // 设备与性能自适应配置
    // ============================================
    const isMobile = window.innerWidth < 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const CONFIG = {
        treeBottomY: -12.8,
        treeTopY: 25.6,
        trunkBottomY: -18.2,
        starY: 27.6,
        canopyCount: isMobile ? 6800 : 11500,
        ribbonCount: isMobile ? 1600 : 2700,
        ornamentCount: isMobile ? 190 : 280,
        starParticleCount: isMobile ? 420 : 680,
        trunkCount: isMobile ? 380 : 580,
        baseHaloCount: isMobile ? 1350 : 2300,
        snowCount: isMobile ? 850 : 1450,
        starfieldCount: isMobile ? 550 : 950,
        burstPoolSize: isMobile ? 280 : 420,
        gatherDuration: 2.85,
        autoRotateSpeed: 0.16,
        autoRotateResumeDelay: 1.3
    };

    // ============================================
    // 音频控制（严格尊重手动静音边界）
    // ============================================
    const audioState = {
        isPlaying: false,
        userExplicitlyMuted: false,
        ctx: null,
        analyser: null,
        dataArray: null,
        bassSmooth: 0
    };

    function syncMusicButton() {
        if (!musicBtn) return;
        if (audioState.isPlaying) {
            musicBtn.classList.remove('music-off');
            musicBtn.setAttribute('aria-pressed', 'true');
        } else {
            musicBtn.classList.add('music-off');
            musicBtn.setAttribute('aria-pressed', 'false');
        }
    }

    function ensureAudioAnalyser() {
        if (audioState.analyser || !musicEl) return;
        // 本地 file:// 协议下部分浏览器连接 MediaElementSource 会导致静音，跳过频谱接入以保证正常发声
        if (window.location.protocol === 'file:') return;

        const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextCtor) return;

        try {
            if (!audioState.ctx) {
                audioState.ctx = new AudioContextCtor();
            }
            const source = audioState.ctx.createMediaElementSource(musicEl);
            const analyser = audioState.ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.82;
            source.connect(analyser);
            analyser.connect(audioState.ctx.destination);
            audioState.analyser = analyser;
            audioState.dataArray = new Uint8Array(analyser.frequencyBinCount);
        } catch (_err) {
            audioState.analyser = null;
        }
    }

    function startMusic() {
        if (!musicEl) return;
        ensureAudioAnalyser();
        if (audioState.ctx && audioState.ctx.state === 'suspended') {
            audioState.ctx.resume().catch(function () {});
        }
        const playPromise = musicEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(function () {
                audioState.isPlaying = true;
                syncMusicButton();
            }).catch(function () {
                audioState.isPlaying = false;
                syncMusicButton();
            });
        } else {
            audioState.isPlaying = !musicEl.paused;
            syncMusicButton();
        }
    }

    function pauseMusicByUser() {
        if (!musicEl) return;
        audioState.userExplicitlyMuted = true;
        musicEl.pause();
        audioState.isPlaying = false;
        syncMusicButton();
    }

    function toggleMusic() {
        if (audioState.isPlaying) {
            pauseMusicByUser();
        } else {
            audioState.userExplicitlyMuted = false;
            startMusic();
        }
    }

    function maybeUnlockMusicOnGesture() {
        if (!audioState.isPlaying && !audioState.userExplicitlyMuted) {
            startMusic();
        }
    }

    function sampleAudioBass(elapsed, dt) {
        let targetBass = 0;
        if (audioState.isPlaying && audioState.analyser && audioState.dataArray) {
            audioState.analyser.getByteFrequencyData(audioState.dataArray);
            const lowSum = (
                audioState.dataArray[0] +
                audioState.dataArray[1] +
                audioState.dataArray[2] +
                audioState.dataArray[3]
            ) / (4 * 255);
            targetBass = Math.pow(lowSum, 1.35);
        } else if (audioState.isPlaying) {
            // 无频谱时提供轻微自然的呼吸节律
            targetBass = 0.22 * (0.5 + 0.5 * Math.sin(elapsed * 2.4));
        }
        const smoothFactor = 1 - Math.exp(-7.5 * dt);
        audioState.bassSmooth += (targetBass - audioState.bassSmooth) * smoothFactor;
        return audioState.bassSmooth;
    }

    if (musicBtn) {
        musicBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleMusic();
        });
    }

    if (musicEl) {
        musicEl.addEventListener('pause', function () {
            audioState.isPlaying = false;
            syncMusicButton();
        });
        musicEl.addEventListener('play', function () {
            audioState.isPlaying = true;
            syncMusicButton();
        });
    }

    // 尝试自动播放（若被浏览器策略拦截则保持静音图标，等待用户轻触唤醒）
    startMusic();

    // ============================================
    // WebGL 可用性检测与降级兜底
    // ============================================
    function activateFallback() {
        if (canvas) canvas.style.display = 'none';
        if (fallbackEl) fallbackEl.hidden = false;
        if (resetBtn) resetBtn.style.display = 'none';
        if (exportBtn) exportBtn.style.display = 'none';
        if (hintEl) hintEl.style.display = 'none';
        document.addEventListener('pointerdown', maybeUnlockMusicOnGesture, { once: true });
    }

    if (typeof THREE === 'undefined' || !canvas) {
        activateFallback();
        return;
    }

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: true
        });
    } catch (_err) {
        activateFallback();
        return;
    }

    if (!renderer || !renderer.getContext()) {
        activateFallback();
        return;
    }

    // ============================================
    // 场景、相机与渲染器初始化
    // ============================================
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);

    renderer.setSize(width, height, false);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 500);
    const orbitTarget = new THREE.Vector3(0, 2.2, 0);

    function computeDefaultRadius(w, h) {
        const aspect = w / Math.max(h, 1);
        const halfTan = Math.tan(THREE.MathUtils.degToRad(21));
        const distForHeight = 33.4 / halfTan;
        const distForWidth = 22.8 / (halfTan * Math.max(aspect, 0.38));
        return Math.min(156, Math.max(distForHeight, distForWidth));
    }

    const initialRadius = computeDefaultRadius(width, height);
    const orbit = {
        theta: 0.2,
        phi: 1.37,
        radius: initialRadius,
        targetTheta: 0.2,
        targetPhi: 1.37,
        targetRadius: initialRadius,
        minPhi: 0.48,
        maxPhi: 1.60,
        minRadius: 42,
        maxRadius: Math.max(158, initialRadius * 1.35),
        isDragging: false,
        lastInteractTime: -10
    };

    function updateCameraFromOrbit() {
        const sinPhi = Math.sin(orbit.phi);
        camera.position.set(
            orbitTarget.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
            orbitTarget.y + orbit.radius * Math.cos(orbit.phi),
            orbitTarget.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
        );
        camera.lookAt(orbitTarget);
    }
    updateCameraFromOrbit();

    // ============================================
    // 共享着色器 Uniform 与辅助数学工具
    // ============================================
    function computeViewportScale(h) {
        return Math.max(220, h * 0.44);
    }

    const sharedUniforms = {
        uTime: { value: 0 },
        uGather: { value: 0 },
        uBass: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uViewportScale: { value: computeViewportScale(height) }
    };

    const treeGroup = new THREE.Group();
    scene.add(treeGroup);

    function randomScatterPosition(minR, maxR, yMin, yMax) {
        const angle = Math.random() * Math.PI * 2;
        const r = minR + Math.pow(Math.random(), 0.75) * (maxR - minR);
        const y = yMin + Math.random() * (yMax - yMin);
        return [Math.cos(angle) * r, y, Math.sin(angle) * r];
    }

    function canopyEnvelopeRadius(t) {
        return 15.6 * Math.pow(1 - t, 0.88) + 0.35;
    }

    // ============================================
    // 1. Canopy Tiers - 分层伞状松枝树冠
    // ============================================
    function createCanopyTiers() {
        const count = CONFIG.canopyCount;
        const positions = new Float32Array(count * 3);
        const scatter = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const alphas = new Float32Array(count);
        const phases = new Float32Array(count);
        const delays = new Float32Array(count);

        const deepPine = new THREE.Color(0x0a4025);
        const richSpruce = new THREE.Color(0x166d3e);
        const brightEmerald = new THREE.Color(0x36b56d);
        const warmFrost = new THREE.Color(0xffe9b5);
        const tmpColor = new THREE.Color();

        const numTiers = 9;
        const treeHeight = CONFIG.treeTopY - CONFIG.treeBottomY;

        for (let i = 0; i < count; i++) {
            // 底部略微加密，使整棵树视觉密度从下到上均匀饱满
            const t = 1 - Math.pow(Math.random(), 0.74);
            const tierFloat = t * numTiers;
            const tierIdx = Math.floor(tierFloat);
            const tierPos = tierFloat - tierIdx;

            const baseR = canopyEnvelopeRadius(t);
            const tierFlare = 1.0 + 0.25 * Math.pow(1.0 - tierPos, 1.55);

            const branchCount = Math.max(5, Math.round(9 - t * 3.5));
            const theta = Math.random() * Math.PI * 2;
            const lobe = 0.82 + 0.24 * Math.pow(0.5 + 0.5 * Math.cos(theta * branchCount + tierIdx * 1.61803), 1.35);

            // 65% 偏外缘勾勒轮廓，35% 填充内部形成立体体积
            const shell = Math.pow(Math.random(), 0.42);
            const r = baseR * tierFlare * lobe * shell;

            const droop = -0.9 * Math.pow(shell, 1.35) * (1 - t * 0.58) + 0.36 * Math.pow(shell, 3.0);
            const jitter = (Math.random() - 0.5) * 0.42;

            const x = Math.cos(theta) * r;
            const y = CONFIG.treeBottomY + t * treeHeight + droop + jitter;
            const z = Math.sin(theta) * r;

            const i3 = i * 3;
            positions[i3] = x;
            positions[i3 + 1] = y;
            positions[i3 + 2] = z;

            const sc = randomScatterPosition(24, 68, -22, 42);
            scatter[i3] = sc[0];
            scatter[i3 + 1] = sc[1];
            scatter[i3 + 2] = sc[2];

            if (shell < 0.56) {
                tmpColor.copy(deepPine).lerp(richSpruce, shell / 0.56);
                alphas[i] = 0.26 + Math.random() * 0.14;
                sizes[i] = 0.72 + Math.random() * 0.55;
            } else if (shell < 0.86) {
                tmpColor.copy(richSpruce).lerp(brightEmerald, (shell - 0.56) / 0.30);
                alphas[i] = 0.34 + Math.random() * 0.18;
                sizes[i] = 0.8 + Math.random() * 0.65;
            } else {
                const isFrosted = Math.random() < 0.22;
                if (isFrosted) {
                    tmpColor.copy(brightEmerald).lerp(warmFrost, 0.55 + Math.random() * 0.4);
                    alphas[i] = 0.48 + Math.random() * 0.25;
                    sizes[i] = 0.85 + Math.random() * 0.7;
                } else {
                    tmpColor.copy(brightEmerald);
                    alphas[i] = 0.42 + Math.random() * 0.18;
                    sizes[i] = 0.82 + Math.random() * 0.6;
                }
            }

            colors[i3] = tmpColor.r;
            colors[i3 + 1] = tmpColor.g;
            colors[i3 + 2] = tmpColor.b;

            phases[i] = Math.random() * Math.PI * 2;
            delays[i] = t * 0.38 + Math.random() * 0.14;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
        geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
        geometry.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uGather: sharedUniforms.uGather,
                uBass: sharedUniforms.uBass,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uGather;',
                'uniform float uBass;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aScatter;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aAlpha;',
                'attribute float aPhase;',
                'attribute float aDelay;',
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'varying float vTwinkle;',
                'void main() {',
                '    float p = clamp((uGather - aDelay) / 0.56, 0.0, 1.0);',
                '    float inv = 1.0 - p;',
                '    float ease = 1.0 - inv * inv * inv;',
                '    vec3 pos = mix(aScatter, position, ease);',
                '    float swirl = (1.0 - ease) * 3.4;',
                '    float cs = cos(swirl);',
                '    float sn = sin(swirl);',
                '    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;',
                '    float swayAmp = 0.09 * ease;',
                '    pos.x += sin(uTime * 1.15 + aPhase + position.y * 0.12) * swayAmp;',
                '    pos.z += cos(uTime * 0.95 + aPhase + position.y * 0.12) * swayAmp;',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float twinkle = 0.78 + 0.22 * sin(uTime * 2.1 + aPhase * 3.0);',
                '    float sizeScale = aSize * (1.0 + uBass * 0.14) * mix(1.25, 1.0, ease);',
                '    gl_PointSize = clamp(sizeScale * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.0, 28.0);',
                '    vColor = aColor * (1.0 + uBass * 0.22);',
                '    vAlpha = aAlpha * smoothstep(0.0, 0.18, p);',
                '    vTwinkle = twinkle;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'varying float vTwinkle;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float halo = exp(-d2 * 11.5);',
                '    float core = exp(-d2 * 34.0);',
                '    vec3 col = vColor * (0.75 * halo + 0.75 * core) + vec3(0.22, 0.2, 0.12) * core;',
                '    float alpha = (halo * 0.85 + core * 0.45) * vAlpha * vTwinkle;',
                '    gl_FragColor = vec4(col, alpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geometry, material);
        treeGroup.add(points);
        return points;
    }

    // ============================================
    // 2. Light Ribbons - 双螺旋香槟金流动光带
    // ============================================
    function createLightRibbons() {
        const count = CONFIG.ribbonCount;
        const positions = new Float32Array(count * 3);
        const scatter = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);
        const heights = new Float32Array(count);
        const delays = new Float32Array(count);

        const champagne = new THREE.Color(0xffe19c);
        const warmGold = new THREE.Color(0xffb84d);
        const brightIvory = new THREE.Color(0xfff7e2);
        const tmpColor = new THREE.Color();

        const treeHeight = CONFIG.treeTopY - CONFIG.treeBottomY;
        const turns = 4.65;

        for (let i = 0; i < count; i++) {
            const ribbonIndex = i % 2; // 两条交织螺旋光带
            const t = Math.random();
            const phaseOffset = ribbonIndex * Math.PI;
            const angle = t * Math.PI * 2 * turns + phaseOffset;

            const baseR = canopyEnvelopeRadius(t) * (ribbonIndex === 0 ? 1.11 : 1.07);
            const drapeWave = Math.sin(t * Math.PI * 18) * 0.38;
            const bandSpread = (Math.random() - 0.5) * (ribbonIndex === 0 ? 0.65 : 0.45);
            const r = Math.max(0.45, baseR + bandSpread);

            const x = Math.cos(angle) * r;
            const y = CONFIG.treeBottomY + 0.6 + t * (treeHeight - 0.8) + drapeWave + (Math.random() - 0.5) * 0.55;
            const z = Math.sin(angle) * r;

            const i3 = i * 3;
            positions[i3] = x;
            positions[i3 + 1] = y;
            positions[i3 + 2] = z;

            const sc = randomScatterPosition(28, 72, -16, 44);
            scatter[i3] = sc[0];
            scatter[i3 + 1] = sc[1];
            scatter[i3 + 2] = sc[2];

            const cRand = Math.random();
            if (cRand < 0.25) {
                tmpColor.copy(brightIvory);
            } else if (cRand < 0.7) {
                tmpColor.copy(champagne);
            } else {
                tmpColor.copy(warmGold);
            }
            colors[i3] = tmpColor.r;
            colors[i3 + 1] = tmpColor.g;
            colors[i3 + 2] = tmpColor.b;

            sizes[i] = ribbonIndex === 0 ? (0.85 + Math.random() * 0.9) : (0.65 + Math.random() * 0.65);
            phases[i] = Math.random() * Math.PI * 2;
            heights[i] = t;
            // 光带比树冠稍晚点亮，营造自下而上流光点亮的仪式感
            delays[i] = 0.24 + t * 0.42;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
        geometry.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
        geometry.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uGather: sharedUniforms.uGather,
                uBass: sharedUniforms.uBass,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uGather;',
                'uniform float uBass;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aScatter;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aPhase;',
                'attribute float aHeight;',
                'attribute float aDelay;',
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    float p = clamp((uGather - aDelay) / 0.34, 0.0, 1.0);',
                '    float inv = 1.0 - p;',
                '    float ease = 1.0 - inv * inv * inv;',
                '    vec3 pos = mix(aScatter, position, ease);',
                '    float swirl = (1.0 - ease) * 4.2;',
                '    float cs = cos(swirl);',
                '    float sn = sin(swirl);',
                '    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float flow = 0.58 + 0.42 * sin(aHeight * 16.0 - uTime * 3.1 + aPhase);',
                '    float sparkle = 0.8 + 0.2 * sin(uTime * 4.2 + aPhase * 5.0);',
                '    float sz = aSize * (0.85 + 0.3 * flow) * (1.0 + uBass * 0.22);',
                '    gl_PointSize = clamp(sz * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.0, 32.0);',
                '    vColor = aColor * (0.88 + 0.35 * flow + uBass * 0.3);',
                '    vAlpha = (0.45 + 0.45 * flow * sparkle) * smoothstep(0.0, 0.22, p);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float halo = exp(-d2 * 10.0);',
                '    float core = exp(-d2 * 40.0);',
                '    vec3 col = vColor * halo + vec3(1.0, 0.97, 0.88) * core * 0.95;',
                '    gl_FragColor = vec4(col, (halo * 0.72 + core * 0.65) * vAlpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geometry, material);
        treeGroup.add(points);
        return points;
    }

    // ============================================
    // 3. Ornaments - 红/金/暖白大光斑彩球挂饰
    // ============================================
    function createOrnaments() {
        const count = CONFIG.ornamentCount;
        const positions = new Float32Array(count * 3);
        const scatter = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);
        const delays = new Float32Array(count);

        const rubyRed = new THREE.Color(0xff2e4c);
        const crimsonWarm = new THREE.Color(0xff5268);
        const royalGold = new THREE.Color(0xffc94d);
        const pearlWarm = new THREE.Color(0xfff4d9);
        const tmpColor = new THREE.Color();

        const treeHeight = CONFIG.treeTopY - CONFIG.treeBottomY;
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        const numTiers = 9;

        for (let i = 0; i < count; i++) {
            // 黄金角分层排布，360° 分布均衡不扎堆
            const frac = (i + 0.5) / count;
            const t = 0.04 + 0.90 * (1 - Math.pow(1 - frac, 0.72));
            const theta = i * goldenAngle + (Math.random() - 0.5) * 0.24;

            const tierPos = (t * numTiers) % 1.0;
            const tierFlare = 1.0 + 0.22 * Math.pow(1.0 - tierPos, 1.5);
            const r = canopyEnvelopeRadius(t) * tierFlare * (0.94 + Math.random() * 0.14);

            const x = Math.cos(theta) * r;
            const y = CONFIG.treeBottomY + t * treeHeight + (Math.random() - 0.5) * 0.6;
            const z = Math.sin(theta) * r;

            const i3 = i * 3;
            positions[i3] = x;
            positions[i3 + 1] = y;
            positions[i3 + 2] = z;

            const sc = randomScatterPosition(25, 65, -18, 40);
            scatter[i3] = sc[0];
            scatter[i3 + 1] = sc[1];
            scatter[i3 + 2] = sc[2];

            const pick = i % 10;
            if (pick < 3) {
                tmpColor.copy(rubyRed).lerp(crimsonWarm, Math.random() * 0.4);
            } else if (pick < 7) {
                tmpColor.copy(royalGold);
            } else {
                tmpColor.copy(pearlWarm);
            }
            colors[i3] = tmpColor.r;
            colors[i3 + 1] = tmpColor.g;
            colors[i3 + 2] = tmpColor.b;

            sizes[i] = 2.35 + Math.random() * 1.65;
            phases[i] = Math.random() * Math.PI * 2;
            delays[i] = 0.30 + t * 0.36;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
        geometry.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uGather: sharedUniforms.uGather,
                uBass: sharedUniforms.uBass,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uGather;',
                'uniform float uBass;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aScatter;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aPhase;',
                'attribute float aDelay;',
                'varying vec3 vColor;',
                'varying float vPulse;',
                'varying float vVis;',
                'void main() {',
                '    float p = clamp((uGather - aDelay) / 0.32, 0.0, 1.0);',
                '    float inv = 1.0 - p;',
                '    float ease = 1.0 - inv * inv * inv;',
                '    vec3 pos = mix(aScatter, position, ease);',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float pulse = 0.72 + 0.28 * sin(uTime * 1.9 + aPhase * 4.0);',
                '    float sz = aSize * (0.9 + 0.18 * pulse + uBass * 0.24) * ease;',
                '    gl_PointSize = clamp(sz * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.5, 46.0);',
                '    vColor = aColor;',
                '    vPulse = pulse + uBass * 0.28;',
                '    vVis = smoothstep(0.0, 0.3, p);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vPulse;',
                'varying float vVis;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d = length(uv);',
                '    if (d > 0.5) discard;',
                '    float bokeh = exp(-d * d * 12.0);',
                '    float core = exp(-d * d * 55.0);',
                '    float glintX = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 6.5);',
                '    float glintY = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 6.5);',
                '    float glint = (glintX + glintY) * 0.38;',
                '    vec3 col = vColor * (bokeh * 0.95 + glint * 0.7) + vec3(1.0, 0.97, 0.9) * (core * 0.95 + glint * 0.45);',
                '    float alpha = clamp((bokeh * 0.72 + core * 0.8 + glint * 0.5) * vPulse * vVis, 0.0, 1.0);',
                '    gl_FragColor = vec4(col, alpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geometry, material);
        treeGroup.add(points);
        return points;
    }

    // ============================================
    // 4. Star Topper - 立体五角星与星芒辉光
    // ============================================
    function createStarTopper() {
        const starGroup = new THREE.Group();
        starGroup.position.set(0, CONFIG.starY, 0);
        treeGroup.add(starGroup);

        // 构建 10 顶点五角星轮廓 + 前后立体中心顶点
        const outerR = 3.05;
        const innerR = 1.22;
        const depthZ = 0.92;
        const ringVerts = [];

        for (let k = 0; k < 10; k++) {
            const angle = Math.PI / 2 + (k * Math.PI) / 5;
            const r = k % 2 === 0 ? outerR : innerR;
            ringVerts.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0));
        }

        const frontApex = new THREE.Vector3(0, 0, depthZ);
        const backApex = new THREE.Vector3(0, 0, -depthZ);

        const count = CONFIG.starParticleCount;
        const positions = new Float32Array(count * 3);
        const scatter = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);

        const starWhite = new THREE.Color(0xfffdf2);
        const starGold = new THREE.Color(0xffd66b);
        const starAmber = new THREE.Color(0xffae34);
        const tmpColor = new THREE.Color();
        const pTmp = new THREE.Vector3();

        for (let i = 0; i < count; i++) {
            const seg = i % 10;
            const vA = ringVerts[seg];
            const vB = ringVerts[(seg + 1) % 10];
            const apex = (i % 20 < 10) ? frontApex : backApex;

            if (i < count * 0.35) {
                // 35% 粒子勾勒五角星棱边与尖角，确保任意视角轮廓锐利
                const tEdge = Math.random();
                if (Math.random() < 0.65) {
                    pTmp.copy(vA).lerp(vB, tEdge);
                } else {
                    pTmp.copy(apex).lerp(vA, tEdge);
                }
                sizes[i] = 1.05 + Math.random() * 0.7;
                tmpColor.copy(starWhite).lerp(starGold, 0.45);
            } else {
                // 65% 填充 20 个立体星面
                let r1 = Math.random();
                let r2 = Math.random();
                if (r1 + r2 > 1) {
                    r1 = 1 - r1;
                    r2 = 1 - r2;
                }
                const r0 = 1 - r1 - r2;
                pTmp.set(
                    apex.x * r0 + vA.x * r1 + vB.x * r2,
                    apex.y * r0 + vA.y * r1 + vB.y * r2,
                    apex.z * r0 + vA.z * r1 + vB.z * r2
                );
                sizes[i] = 0.75 + Math.random() * 0.7;
                const distNorm = pTmp.length() / outerR;
                tmpColor.copy(starWhite).lerp(starGold, distNorm * 0.75).lerp(starAmber, distNorm * 0.25);
            }

            const i3 = i * 3;
            positions[i3] = pTmp.x;
            positions[i3 + 1] = pTmp.y;
            positions[i3 + 2] = pTmp.z;

            const sc = randomScatterPosition(8, 28, 8, 24);
            scatter[i3] = sc[0];
            scatter[i3 + 1] = sc[1];
            scatter[i3 + 2] = sc[2];

            colors[i3] = tmpColor.r;
            colors[i3 + 1] = tmpColor.g;
            colors[i3 + 2] = tmpColor.b;
            phases[i] = Math.random() * Math.PI * 2;
        }

        const starGeo = new THREE.BufferGeometry();
        starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
        starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

        const starMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uGather: sharedUniforms.uGather,
                uBass: sharedUniforms.uBass,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uGather;',
                'uniform float uBass;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aScatter;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aPhase;',
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    float p = clamp((uGather - 0.58) / 0.38, 0.0, 1.0);',
                '    float inv = 1.0 - p;',
                '    float ease = 1.0 - inv * inv * inv;',
                '    vec3 pos = mix(aScatter, position, ease);',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float breath = 0.85 + 0.15 * sin(uTime * 2.6 + aPhase);',
                '    float sz = aSize * (1.0 + uBass * 0.25) * breath;',
                '    gl_PointSize = clamp(sz * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.2, 34.0);',
                '    vColor = aColor * (1.0 + uBass * 0.35);',
                '    vAlpha = (0.72 + 0.28 * breath) * smoothstep(0.0, 0.25, p);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float halo = exp(-d2 * 10.5);',
                '    float core = exp(-d2 * 38.0);',
                '    vec3 col = vColor * halo + vec3(1.0, 0.99, 0.94) * core;',
                '    gl_FragColor = vec4(col, (halo * 0.78 + core * 0.75) * vAlpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const starPoints = new THREE.Points(starGeo, starMat);
        starGroup.add(starPoints);

        // 中心璀璨星芒辉光（十字主芒 + 斜向辅芒 + 柔和金晕）
        const flareGeo = new THREE.BufferGeometry();
        flareGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));

        const flareMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uGather: sharedUniforms.uGather,
                uBass: sharedUniforms.uBass,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uGather;',
                'uniform float uBass;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'varying float vBloom;',
                'varying float vTime;',
                'void main() {',
                '    float p = clamp((uGather - 0.72) / 0.28, 0.0, 1.0);',
                '    float inv = 1.0 - p;',
                '    float ease = 1.0 - inv * inv * inv;',
                '    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float pulse = 1.0 + 0.10 * sin(uTime * 2.2) + uBass * 0.24;',
                '    gl_PointSize = clamp(18.5 * pulse * ease * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 0.0, 190.0);',
                '    vBloom = ease * (0.85 + 0.15 * sin(uTime * 2.2) + uBass * 0.25);',
                '    vTime = uTime;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying float vBloom;',
                'varying float vTime;',
                'void main() {',
                '    if (vBloom <= 0.001) discard;',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d = length(uv);',
                '    if (d > 0.5) discard;',
                '    float edgeFade = smoothstep(0.5, 0.06, d);',
                '    float softHalo = exp(-d * d * 15.0) * 0.48;',
                '    float hotCore = exp(-d * d * 95.0) * 1.0;',
                '    float a1 = vTime * 0.12;',
                '    vec2 r1 = mat2(cos(a1), -sin(a1), sin(a1), cos(a1)) * uv;',
                '    float ray1 = exp(-abs(r1.y) * 52.0) * exp(-abs(r1.x) * 5.2);',
                '    float ray2 = exp(-abs(r1.x) * 52.0) * exp(-abs(r1.y) * 5.2);',
                '    float a2 = a1 + 0.785398;',
                '    vec2 r2 = mat2(cos(a2), -sin(a2), sin(a2), cos(a2)) * uv;',
                '    float diag = (exp(-abs(r2.y) * 62.0) * exp(-abs(r2.x) * 8.5) + exp(-abs(r2.x) * 62.0) * exp(-abs(r2.y) * 8.5)) * 0.48;',
                '    float intensity = (softHalo + hotCore + (ray1 + ray2) * 0.62 + diag * 0.42) * edgeFade;',
                '    vec3 col = mix(vec3(1.0, 0.78, 0.34), vec3(1.0, 0.99, 0.92), clamp(hotCore + (ray1 + ray2) * 0.5, 0.0, 1.0));',
                '    gl_FragColor = vec4(col, clamp(intensity * vBloom, 0.0, 0.95));',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const flareSprite = new THREE.Points(flareGeo, flareMat);
        starGroup.add(flareSprite);

        return starGroup;
    }

    // ============================================
    // 5. Base Halo - 暖棕粒子树干与旋转同心星尘底座
    // ============================================
    function createTrunkAndBaseHalo() {
        // 5A. 树干（使用 NormalBlending 让深暖棕色稳重可见，不被过曝发白）
        const tCount = CONFIG.trunkCount;
        const tPos = new Float32Array(tCount * 3);
        const tScat = new Float32Array(tCount * 3);
        const tCol = new Float32Array(tCount * 3);
        const tSize = new Float32Array(tCount);
        const tDelay = new Float32Array(tCount);

        const barkDark = new THREE.Color(0x3a2010);
        const barkWarm = new THREE.Color(0x693c1e);
        const goldRim = new THREE.Color(0xa67038);
        const tmpColor = new THREE.Color();

        const trunkHeight = CONFIG.treeBottomY + 0.7 - CONFIG.trunkBottomY;

        for (let i = 0; i < tCount; i++) {
            const h = Math.random();
            const angle = Math.random() * Math.PI * 2;
            const rMax = 1.45 * (1 - h * 0.34);
            const r = rMax * Math.pow(Math.random(), 0.35);

            const i3 = i * 3;
            tPos[i3] = Math.cos(angle) * r;
            tPos[i3 + 1] = CONFIG.trunkBottomY + h * trunkHeight;
            tPos[i3 + 2] = Math.sin(angle) * r;

            const sc = randomScatterPosition(12, 36, -24, -4);
            tScat[i3] = sc[0];
            tScat[i3 + 1] = sc[1];
            tScat[i3 + 2] = sc[2];

            tmpColor.copy(barkDark).lerp(barkWarm, 0.3 + (r / rMax) * 0.65);
            if (Math.random() < 0.14) {
                tmpColor.lerp(goldRim, 0.38);
            }
            tCol[i3] = tmpColor.r;
            tCol[i3 + 1] = tmpColor.g;
            tCol[i3 + 2] = tmpColor.b;

            tSize[i] = 0.85 + Math.random() * 0.55;
            tDelay[i] = h * 0.16;
        }

        const trunkGeo = new THREE.BufferGeometry();
        trunkGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
        trunkGeo.setAttribute('aScatter', new THREE.BufferAttribute(tScat, 3));
        trunkGeo.setAttribute('aColor', new THREE.BufferAttribute(tCol, 3));
        trunkGeo.setAttribute('aSize', new THREE.BufferAttribute(tSize, 1));
        trunkGeo.setAttribute('aDelay', new THREE.BufferAttribute(tDelay, 1));

        const trunkMat = new THREE.ShaderMaterial({
            uniforms: {
                uGather: sharedUniforms.uGather,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uGather;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aScatter;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aDelay;',
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    float p = clamp((uGather - aDelay) / 0.42, 0.0, 1.0);',
                '    float inv = 1.0 - p;',
                '    float ease = 1.0 - inv * inv * inv;',
                '    vec3 pos = mix(aScatter, position, ease);',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    gl_PointSize = clamp(aSize * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.2, 26.0);',
                '    vColor = aColor;',
                '    vAlpha = 0.62 * smoothstep(0.0, 0.25, p);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float soft = exp(-d2 * 10.0);',
                '    gl_FragColor = vec4(vColor, soft * vAlpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending
        });

        const trunkPoints = new THREE.Points(trunkGeo, trunkMat);
        trunkPoints.renderOrder = -1;
        treeGroup.add(trunkPoints);

        // 5B. 同心星尘波纹与微弱地面倒影光环
        const hCount = CONFIG.baseHaloCount;
        const hPos = new Float32Array(hCount * 3);
        const hCol = new Float32Array(hCount * 3);
        const hSize = new Float32Array(hCount);
        const hPhase = new Float32Array(hCount);
        const hRadius = new Float32Array(hCount);

        const haloGold = new THREE.Color(0xf6cf7c);
        const haloIvory = new THREE.Color(0xfff5dc);
        const haloFrost = new THREE.Color(0x8ec5ff);

        const ringRadii = [4.2, 7.6, 11.4, 15.6, 20.2];

        for (let i = 0; i < hCount; i++) {
            let r;
            if (Math.random() < 0.68) {
                // 68% 沿同心波纹光环分布
                const baseRing = ringRadii[i % ringRadii.length];
                r = Math.max(1.5, baseRing + (Math.random() - 0.5) * 1.45);
            } else {
                // 32% 散布为柔和星尘地面倒影
                r = 2.0 + Math.pow(Math.random(), 0.72) * 21.5;
            }
            const angle = Math.random() * Math.PI * 2;

            const i3 = i * 3;
            hPos[i3] = Math.cos(angle) * r;
            hPos[i3 + 1] = CONFIG.trunkBottomY + (Math.random() - 0.5) * 0.25;
            hPos[i3 + 2] = Math.sin(angle) * r;

            const rNorm = Math.min(1, r / 23.0);
            if (rNorm < 0.45) {
                tmpColor.copy(haloGold).lerp(haloIvory, Math.random() * 0.55);
            } else if (Math.random() < 0.22) {
                tmpColor.copy(haloFrost).lerp(haloIvory, 0.4);
            } else {
                tmpColor.copy(haloGold).lerp(haloIvory, 0.35);
            }
            hCol[i3] = tmpColor.r;
            hCol[i3 + 1] = tmpColor.g;
            hCol[i3 + 2] = tmpColor.b;

            hSize[i] = (0.55 + Math.random() * 0.85) * (1.15 - rNorm * 0.45);
            hPhase[i] = Math.random() * Math.PI * 2;
            hRadius[i] = r;
        }

        const haloGeo = new THREE.BufferGeometry();
        haloGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
        haloGeo.setAttribute('aColor', new THREE.BufferAttribute(hCol, 3));
        haloGeo.setAttribute('aSize', new THREE.BufferAttribute(hSize, 1));
        haloGeo.setAttribute('aPhase', new THREE.BufferAttribute(hPhase, 1));
        haloGeo.setAttribute('aRadius', new THREE.BufferAttribute(hRadius, 1));

        const haloMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uGather: sharedUniforms.uGather,
                uBass: sharedUniforms.uBass,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uGather;',
                'uniform float uBass;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aPhase;',
                'attribute float aRadius;',
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    float rot = uTime * (0.14 - aRadius * 0.003);',
                '    float cs = cos(rot);',
                '    float sn = sin(rot);',
                '    vec3 pos = position;',
                '    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;',
                '    float ripple = sin(aRadius * 0.72 - uTime * 1.45) * 0.22;',
                '    pos.y += ripple;',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float fade = 1.0 - smoothstep(15.0, 24.0, aRadius);',
                '    float shimmer = 0.6 + 0.4 * sin(uTime * 1.8 + aPhase * 3.0);',
                '    float sz = aSize * (1.0 + uBass * 0.16);',
                '    gl_PointSize = clamp(sz * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.0, 22.0);',
                '    vColor = aColor;',
                '    vAlpha = (0.36 + 0.42 * shimmer) * fade * smoothstep(0.0, 0.55, uGather);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float halo = exp(-d2 * 11.0);',
                '    gl_FragColor = vec4(vColor * halo, halo * vAlpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const haloPoints = new THREE.Points(haloGeo, haloMat);
        scene.add(haloPoints);
        return haloPoints;
    }

    // ============================================
    // 6. 冬夜繁星与分层景深飘雪（全 GPU 动画）
    // ============================================
    function createStarfield() {
        const count = CONFIG.starfieldCount;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);

        const starPalette = [
            new THREE.Color(0xffffff),
            new THREE.Color(0xdbeeff),
            new THREE.Color(0xfff1d6),
            new THREE.Color(0xb9d8ff)
        ];

        for (let i = 0; i < count; i++) {
            const radius = 155 + Math.random() * 110;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            const i3 = i * 3;
            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.cos(phi) + 10;
            positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

            const c = starPalette[i % starPalette.length];
            colors[i3] = c.r;
            colors[i3 + 1] = c.g;
            colors[i3 + 2] = c.b;

            sizes[i] = 1.0 + Math.pow(Math.random(), 2.2) * 2.4;
            phases[i] = Math.random() * Math.PI * 2;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aPhase;',
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float twinkle = 0.45 + 0.55 * sin(uTime * (0.9 + fract(aPhase) * 1.6) + aPhase * 6.0);',
                '    gl_PointSize = clamp(aSize * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)) * 2.2, 1.0, 7.0);',
                '    vColor = aColor;',
                '    vAlpha = 0.25 + 0.6 * twinkle;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vAlpha;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float g = exp(-d2 * 16.0);',
                '    gl_FragColor = vec4(vColor, g * vAlpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geo, mat);
        scene.add(points);
        return points;
    }

    function createSnowfall() {
        const count = CONFIG.snowCount;
        const positions = new Float32Array(count * 3);
        const speeds = new Float32Array(count);
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            positions[i3] = (Math.random() - 0.5) * 140;
            positions[i3 + 1] = -24 + Math.random() * 84;
            positions[i3 + 2] = (Math.random() - 0.5) * 140;

            const isNearBokeh = Math.random() < 0.16;
            speeds[i] = isNearBokeh ? (2.2 + Math.random() * 1.4) : (1.1 + Math.random() * 1.6);
            sizes[i] = isNearBokeh ? (1.8 + Math.random() * 1.6) : (0.55 + Math.random() * 0.75);
            phases[i] = Math.random() * Math.PI * 2;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: sharedUniforms.uTime,
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uTime;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute float aSpeed;',
                'attribute float aSize;',
                'attribute float aPhase;',
                'varying float vAlpha;',
                'varying float vSoftness;',
                'void main() {',
                '    vec3 pos = position;',
                '    float spanY = 84.0;',
                '    float baseY = pos.y + 24.0;',
                '    pos.y = mod(baseY - uTime * aSpeed, spanY) - 24.0;',
                '    pos.x += sin(uTime * 0.42 + aPhase + pos.y * 0.04) * 2.6;',
                '    pos.z += cos(uTime * 0.36 + aPhase * 1.3 + pos.y * 0.04) * 2.2;',
                '    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float topFade = 1.0 - smoothstep(48.0, 60.0, pos.y);',
                '    float bottomFade = smoothstep(-24.0, -16.0, pos.y);',
                '    float depthNear = smoothstep(50.0, 12.0, -mvPosition.z);',
                '    gl_PointSize = clamp(aSize * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.0, 26.0);',
                '    vAlpha = topFade * bottomFade * mix(0.45, 0.24, depthNear);',
                '    vSoftness = mix(11.0, 5.5, depthNear);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying float vAlpha;',
                'varying float vSoftness;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float flake = exp(-d2 * vSoftness);',
                '    gl_FragColor = vec4(vec3(0.92, 0.96, 1.0), flake * vAlpha);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geo, mat);
        scene.add(points);
        return points;
    }

    // ============================================
    // 7. Shooting Star - 偶发夜空柔和流星
    // ============================================
    function createShootingStar() {
        const trailCount = 44;
        const positions = new Float32Array(trailCount * 3);
        const progress = new Float32Array(trailCount);
        for (let i = 0; i < trailCount; i++) {
            progress[i] = i / (trailCount - 1); // 0 = 流星头, 1 = 尾端
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uOpacity: { value: 0 },
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute float aProgress;',
                'varying float vProgress;',
                'void main() {',
                '    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    float sz = mix(3.4, 0.45, pow(max(aProgress, 0.0001), 0.65));',
                '    gl_PointSize = clamp(sz * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.0, 26.0);',
                '    vProgress = aProgress;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform float uOpacity;',
                'varying float vProgress;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float glow = exp(-d2 * 13.0);',
                '    vec3 col = mix(vec3(1.0, 0.98, 0.9), vec3(0.75, 0.88, 1.0), vProgress);',
                '    float tailFade = pow(max(1.0 - vProgress, 0.0001), 1.85);',
                '    gl_FragColor = vec4(col, glow * tailFade * uOpacity);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geo, mat);
        points.frustumCulled = false;
        scene.add(points);

        const state = {
            active: false,
            timer: 2.8 + Math.random() * 2.5,
            elapsed: 0,
            duration: 1.25,
            start: new THREE.Vector3(),
            dir: new THREE.Vector3(),
            speed: 90,
            tailLength: 26
        };

        function spawn() {
            const fromLeft = Math.random() < 0.5;
            const x = fromLeft ? (-68 - Math.random() * 25) : (68 + Math.random() * 25);
            const y = 30 + Math.random() * 26;
            const z = -65 - Math.random() * 45;
            state.start.set(x, y, z);

            const dx = (fromLeft ? 1 : -1) * (0.85 + Math.random() * 0.35);
            const dy = -(0.32 + Math.random() * 0.26);
            const dz = (Math.random() - 0.5) * 0.18;
            state.dir.set(dx, dy, dz).normalize();

            state.duration = 1.05 + Math.random() * 0.45;
            state.speed = 92 + Math.random() * 28;
            state.tailLength = 22 + Math.random() * 10;
            state.elapsed = 0;
            state.active = true;
        }

        return {
            update: function (dt) {
                if (!state.active) {
                    state.timer -= dt;
                    mat.uniforms.uOpacity.value = 0;
                    if (state.timer <= 0) {
                        spawn();
                    }
                    return;
                }

                state.elapsed += dt;
                const t = state.elapsed / state.duration;
                if (t >= 1) {
                    state.active = false;
                    state.timer = 5.0 + Math.random() * 5.0;
                    mat.uniforms.uOpacity.value = 0;
                    return;
                }

                const headDist = state.elapsed * state.speed;
                const posArr = geo.attributes.position.array;
                for (let i = 0; i < trailCount; i++) {
                    const offset = (i / (trailCount - 1)) * state.tailLength;
                    const dist = Math.max(0, headDist - offset);
                    const i3 = i * 3;
                    posArr[i3] = state.start.x + state.dir.x * dist;
                    posArr[i3 + 1] = state.start.y + state.dir.y * dist;
                    posArr[i3 + 2] = state.start.z + state.dir.z * dist;
                }
                geo.attributes.position.needsUpdate = true;

                // 平滑淡入淡出
                const fadeIn = Math.min(1, t / 0.18);
                const fadeOut = Math.min(1, (1 - t) / 0.32);
                mat.uniforms.uOpacity.value = fadeIn * fadeOut * 0.92;
            }
        };
    }

    // ============================================
    // 8. Starlight Burst - 轻点释放暖金星光粒子池
    // ============================================
    function createStarlightBurstPool() {
        const poolSize = CONFIG.burstPoolSize;
        const positions = new Float32Array(poolSize * 3);
        const velocities = new Float32Array(poolSize * 3);
        const colors = new Float32Array(poolSize * 3);
        const sizes = new Float32Array(poolSize);
        const life = new Float32Array(poolSize);
        const maxLife = new Float32Array(poolSize);

        for (let i = 0; i < poolSize; i++) {
            life[i] = 0;
            maxLife[i] = 1;
            sizes[i] = 0;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));

        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute vec3 aColor;',
                'attribute float aSize;',
                'attribute float aLife;',
                'varying vec3 vColor;',
                'varying float vLife;',
                'void main() {',
                '    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mvPosition;',
                '    gl_PointSize = aLife > 0.001 ? clamp(aSize * (0.4 + 0.6 * aLife) * uPixelRatio * (uViewportScale / max(-mvPosition.z, 1.0)), 1.0, 34.0) : 0.0;',
                '    vColor = aColor;',
                '    vLife = aLife;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vLife;',
                'void main() {',
                '    if (vLife <= 0.001) discard;',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float halo = exp(-d2 * 10.0);',
                '    float core = exp(-d2 * 38.0);',
                '    vec3 col = vColor * halo + vec3(1.0, 0.98, 0.9) * core;',
                '    gl_FragColor = vec4(col, (halo * 0.8 + core * 0.7) * vLife);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geo, mat);
        points.frustumCulled = false;
        scene.add(points);

        const palette = [
            new THREE.Color(0xfff6d6),
            new THREE.Color(0xffd773),
            new THREE.Color(0xffb347),
            new THREE.Color(0xffe9aa)
        ];

        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const hitPlane = new THREE.Plane();
        const camDir = new THREE.Vector3();
        const hitPoint = new THREE.Vector3();
        let cursor = 0;

        function emitAtScreen(clientX, clientY) {
            ndc.x = (clientX / width) * 2 - 1;
            ndc.y = -(clientY / height) * 2 + 1;
            raycaster.setFromCamera(ndc, camera);
            camera.getWorldDirection(camDir);
            hitPlane.setFromNormalAndCoplanarPoint(camDir, orbitTarget);

            if (!raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
                hitPoint.copy(orbitTarget);
            }

            const burstCount = isMobile ? 42 : 58;
            for (let n = 0; n < burstCount; n++) {
                const idx = cursor;
                cursor = (cursor + 1) % poolSize;

                const i3 = idx * 3;
                positions[i3] = hitPoint.x + (Math.random() - 0.5) * 0.5;
                positions[i3 + 1] = hitPoint.y + (Math.random() - 0.5) * 0.5;
                positions[i3 + 2] = hitPoint.z + (Math.random() - 0.5) * 0.5;

                // 球面绽放速度 + 轻微上升飘散感
                const theta = Math.random() * Math.PI * 2;
                const cosPhi = Math.random() * 2 - 1;
                const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
                const speed = 5.0 + Math.random() * 12.5;
                velocities[i3] = sinPhi * Math.cos(theta) * speed;
                velocities[i3 + 1] = cosPhi * speed + 2.4;
                velocities[i3 + 2] = sinPhi * Math.sin(theta) * speed;

                const c = palette[n % palette.length];
                colors[i3] = c.r;
                colors[i3 + 1] = c.g;
                colors[i3 + 2] = c.b;

                sizes[idx] = 1.05 + Math.random() * 1.45;
                maxLife[idx] = 0.95 + Math.random() * 0.65;
                life[idx] = 1.0;
            }

            geo.attributes.position.needsUpdate = true;
            geo.attributes.aColor.needsUpdate = true;
            geo.attributes.aSize.needsUpdate = true;
            geo.attributes.aLife.needsUpdate = true;
        }

        function update(dt) {
            let dirty = false;
            const drag = Math.exp(-2.1 * dt);
            for (let i = 0; i < poolSize; i++) {
                if (life[i] <= 0) continue;
                dirty = true;
                life[i] = Math.max(0, life[i] - dt / maxLife[i]);

                const i3 = i * 3;
                velocities[i3] *= drag;
                velocities[i3 + 1] = velocities[i3 + 1] * drag - 4.8 * dt;
                velocities[i3 + 2] *= drag;

                positions[i3] += velocities[i3] * dt;
                positions[i3 + 1] += velocities[i3 + 1] * dt;
                positions[i3 + 2] += velocities[i3 + 2] * dt;
            }
            if (dirty) {
                geo.attributes.position.needsUpdate = true;
                geo.attributes.aLife.needsUpdate = true;
            }
        }

        return {
            emitAtScreen: emitAtScreen,
            update: update
        };
    }

    // 创建所有场景元素（先放树干与底座，确保松枝与光带自然覆盖在前方）
    createTrunkAndBaseHalo();
    createCanopyTiers();
    createLightRibbons();
    createOrnaments();
    const starTopperGroup = createStarTopper();
    createStarfield();
    createSnowfall();
    const shootingStar = createShootingStar();
    const burstPool = createStarlightBurstPool();

    // ============================================
    // Starlight Gathering 入场与重置状态机
    // ============================================
    const gatherState = {
        elapsed: 0
    };

    function replayStarlightGathering() {
        gatherState.elapsed = 0;
        sharedUniforms.uGather.value = 0;
    }

    // ============================================
    // 阻尼轨道控制与轻点交互（桌面鼠标 + 移动端单/双指）
    // ============================================
    const activePointers = new Map();
    let pointerDownPos = null;
    let pointerDownTime = 0;
    let pointerMoved = 0;
    let lastPinchDist = null;
    let hintFaded = false;

    function fadeHintOnce() {
        if (!hintFaded && hintEl) {
            hintFaded = true;
            hintEl.classList.add('is-faded');
        }
    }

    function getTwoPointerDistance() {
        const pts = Array.from(activePointers.values());
        if (pts.length < 2) return 0;
        const dx = pts[0].x - pts[1].x;
        const dy = pts[0].y - pts[1].y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        maybeUnlockMusicOnGesture();
        fadeHintOnce();

        canvas.setPointerCapture(e.pointerId);
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 1) {
            orbit.isDragging = true;
            canvas.classList.add('is-dragging');
            pointerDownPos = { x: e.clientX, y: e.clientY };
            pointerDownTime = performance.now();
            pointerMoved = 0;
            lastPinchDist = null;
        } else if (activePointers.size === 2) {
            pointerDownPos = null; // 双指缩放不算轻点
            lastPinchDist = getTwoPointerDistance();
        }
    });

    canvas.addEventListener('pointermove', function (e) {
        if (!activePointers.has(e.pointerId)) return;
        const prev = activePointers.get(e.pointerId);
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 1) {
            pointerMoved += Math.hypot(dx, dy);
            const rotScale = isMobile ? 0.0068 : 0.0055;
            orbit.targetTheta -= dx * rotScale;
            orbit.targetPhi = Math.max(orbit.minPhi, Math.min(orbit.maxPhi, orbit.targetPhi - dy * rotScale));
            orbit.lastInteractTime = sharedUniforms.uTime.value;
        } else if (activePointers.size === 2) {
            const dist = getTwoPointerDistance();
            if (lastPinchDist !== null && lastPinchDist > 0) {
                const delta = lastPinchDist - dist;
                orbit.targetRadius = Math.max(
                    orbit.minRadius,
                    Math.min(orbit.maxRadius, orbit.targetRadius + delta * 0.24)
                );
                orbit.lastInteractTime = sharedUniforms.uTime.value;
            }
            lastPinchDist = dist;
        }
    });

    function handlePointerEnd(e, isCancel) {
        if (!activePointers.has(e.pointerId)) return;
        const wasSingle = activePointers.size === 1;
        activePointers.delete(e.pointerId);

        if (activePointers.size < 2) {
            lastPinchDist = null;
        }

        if (activePointers.size === 0) {
            orbit.isDragging = false;
            canvas.classList.remove('is-dragging');

            // 仅在位移极小且短按时触发 Starlight Burst，与拖拽清晰区分
            if (!isCancel && wasSingle && pointerDownPos) {
                const duration = performance.now() - pointerDownTime;
                const tapThreshold = e.pointerType === 'touch' ? 10 : 6;
                if (pointerMoved < tapThreshold && duration < 380) {
                    burstPool.emitAtScreen(e.clientX, e.clientY);
                }
            }
            pointerDownPos = null;
            orbit.lastInteractTime = sharedUniforms.uTime.value;
        }
    }

    canvas.addEventListener('pointerup', function (e) { handlePointerEnd(e, false); });
    canvas.addEventListener('pointercancel', function (e) { handlePointerEnd(e, true); });

    canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        const zoomStep = e.deltaY * 0.055;
        orbit.targetRadius = Math.max(orbit.minRadius, Math.min(orbit.maxRadius, orbit.targetRadius + zoomStep));
        orbit.lastInteractTime = sharedUniforms.uTime.value;
    }, { passive: false });

    // ============================================
    // 右上角按钮：重置视角并重放汇聚 / 保存 Holiday Card
    // ============================================
    if (resetBtn) {
        resetBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            orbit.targetTheta = 0.2;
            orbit.targetPhi = 1.37;
            orbit.targetRadius = computeDefaultRadius(width, height);
            orbit.lastInteractTime = sharedUniforms.uTime.value;
            replayStarlightGathering();
        });
    }

    function exportHolidayCard() {
        // 先同步渲染当前帧，确保 WebGL 画面最新
        renderer.render(scene, camera);

        const srcCanvas = renderer.domElement;
        const maxSide = 2200;
        const scale = Math.min(1, maxSide / Math.max(srcCanvas.width, srcCanvas.height));
        const outW = Math.max(1, Math.round(srcCanvas.width * scale));
        const outH = Math.max(1, Math.round(srcCanvas.height * scale));

        const cardCanvas = document.createElement('canvas');
        cardCanvas.width = outW;
        cardCanvas.height = outH;
        const ctx = cardCanvas.getContext('2d');
        if (!ctx) return;

        // 1. 绘制与页面一致的深邃冬夜背景
        const skyGrad = ctx.createRadialGradient(
            outW * 0.5, outH * 0.42, outW * 0.02,
            outW * 0.5, outH * 0.48, Math.max(outW, outH) * 0.72
        );
        skyGrad.addColorStop(0, '#0d1d38');
        skyGrad.addColorStop(0.52, '#060e20');
        skyGrad.addColorStop(1, '#02050c');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, outW, outH);

        const baseGlow = ctx.createRadialGradient(
            outW * 0.5, outH * 0.6, 0,
            outW * 0.5, outH * 0.6, Math.min(outW, outH) * 0.48
        );
        baseGlow.addColorStop(0, 'rgba(36, 58, 86, 0.28)');
        baseGlow.addColorStop(1, 'rgba(36, 58, 86, 0)');
        ctx.fillStyle = baseGlow;
        ctx.fillRect(0, 0, outW, outH);

        // 2. 叠加 3D 圣诞树画布
        ctx.drawImage(srcCanvas, 0, 0, outW, outH);

        // 3. 精致细金贺卡边框
        const pad = Math.round(Math.min(outW, outH) * 0.032);
        ctx.strokeStyle = 'rgba(243, 201, 105, 0.26)';
        ctx.lineWidth = Math.max(1, Math.round(Math.min(outW, outH) * 0.0018));
        ctx.strokeRect(pad, pad, outW - pad * 2, outH - pad * 2);

        // 4. 底部 Blessing 祝福语与 Merry Christmas 副标题
        const minDim = Math.min(outW, outH);
        const subFontSize = Math.round(Math.max(15, minDim * 0.024));
        const mainFontSize = Math.round(Math.max(20, minDim * 0.034));
        const blessingText = blessingEl ? blessingEl.textContent.trim() : '愿你的世界充满光芒，圣诞快乐！';

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const subY = outH - pad - mainFontSize * 2.15;
        const mainY = outH - pad - mainFontSize * 0.95;

        ctx.font = 'italic 400 ' + subFontSize + 'px "Cormorant Garamond", Georgia, serif';
        ctx.fillStyle = '#ffe6a8';
        ctx.shadowColor = 'rgba(243, 201, 105, 0.55)';
        ctx.shadowBlur = Math.round(subFontSize * 0.7);
        const subLabel = 'M E R R Y   C H R I S T M A S';
        ctx.fillText(subLabel, outW * 0.5, subY);

        const subWidth = ctx.measureText(subLabel).width;
        const lineLen = Math.round(minDim * 0.045);
        const lineGap = Math.round(subFontSize * 0.9);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(243, 201, 105, 0.55)';
        ctx.lineWidth = Math.max(1, Math.round(minDim * 0.0015));
        ctx.beginPath();
        ctx.moveTo(outW * 0.5 - subWidth * 0.5 - lineGap - lineLen, subY);
        ctx.lineTo(outW * 0.5 - subWidth * 0.5 - lineGap, subY);
        ctx.moveTo(outW * 0.5 + subWidth * 0.5 + lineGap, subY);
        ctx.lineTo(outW * 0.5 + subWidth * 0.5 + lineGap + lineLen, subY);
        ctx.stroke();

        ctx.font = '500 ' + mainFontSize + 'px "PingFang SC", "Songti SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = '#fffaf0';
        ctx.shadowColor = 'rgba(255, 224, 150, 0.6)';
        ctx.shadowBlur = Math.round(mainFontSize * 0.65);
        ctx.fillText(blessingText, outW * 0.5, mainY);
        ctx.restore();

        const triggerDownload = function (url, revoke) {
            const link = document.createElement('a');
            link.download = 'christmas-card.png';
            link.href = url;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            if (revoke) {
                setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
            }
        };

        if (cardCanvas.toBlob) {
            cardCanvas.toBlob(function (blob) {
                if (!blob) return;
                triggerDownload(URL.createObjectURL(blob), true);
            }, 'image/png');
        } else {
            triggerDownload(cardCanvas.toDataURL('image/png'), false);
        }

        if (exportBtn) {
            exportBtn.classList.add('is-saved');
            setTimeout(function () { exportBtn.classList.remove('is-saved'); }, 900);
        }
    }

    if (exportBtn) {
        exportBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            exportHolidayCard();
        });
    }

    // ============================================
    // 窗口自适应
    // ============================================
    let prevPortrait = height > width;

    window.addEventListener('resize', function () {
        width = window.innerWidth;
        height = window.innerHeight;
        pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);

        camera.aspect = width / Math.max(height, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        renderer.setPixelRatio(pixelRatio);

        sharedUniforms.uPixelRatio.value = pixelRatio;
        sharedUniforms.uViewportScale.value = computeViewportScale(height);

        const nowPortrait = height > width;
        const nextDefault = computeDefaultRadius(width, height);
        orbit.maxRadius = Math.max(150, nextDefault * 1.35);
        if (nowPortrait !== prevPortrait) {
            prevPortrait = nowPortrait;
            orbit.targetRadius = nextDefault;
        }
    });

    // ============================================
    // 主渲染循环
    // ============================================
    let lastTime = performance.now();

    function animate(now) {
        requestAnimationFrame(animate);

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const elapsed = sharedUniforms.uTime.value + dt;
        sharedUniforms.uTime.value = elapsed;

        // 1. Starlight Gathering 进度推进
        if (gatherState.elapsed < CONFIG.gatherDuration) {
            gatherState.elapsed = Math.min(CONFIG.gatherDuration, gatherState.elapsed + dt);
            sharedUniforms.uGather.value = gatherState.elapsed / CONFIG.gatherDuration;
        } else {
            sharedUniforms.uGather.value = 1.0;
        }

        // 2. 音乐低频柔和律动
        const bass = sampleAudioBass(elapsed, dt);
        sharedUniforms.uBass.value = bass;

        // 3. 松手后平滑恢复缓慢自转 + 阻尼轨道插值
        if (!orbit.isDragging && (elapsed - orbit.lastInteractTime) > CONFIG.autoRotateResumeDelay) {
            orbit.targetTheta += CONFIG.autoRotateSpeed * dt;
        }
        const damp = 1 - Math.exp(-7.0 * dt);
        orbit.theta += (orbit.targetTheta - orbit.theta) * damp;
        orbit.phi += (orbit.targetPhi - orbit.phi) * damp;
        orbit.radius += (orbit.targetRadius - orbit.radius) * damp;
        updateCameraFromOrbit();

        // 4. 树顶星优雅缓慢自转
        if (starTopperGroup) {
            starTopperGroup.rotation.y = elapsed * 0.42;
        }

        // 5. 更新流星与轻点星光粒子池
        shootingStar.update(dt);
        burstPool.update(dt);

        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
})();
