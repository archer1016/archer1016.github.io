/**
 * Valentine's Day Scene · Our Love Story（深空宝石蓝 · 3D 星尘四幕变形剧场 · 典藏升级版）
 * Three.js WebGL 高对比度高定珠宝星穹体验
 *
 * 视觉构成：
 * 1. 24,000 颗细腻高饱和碎钻星尘（抗过曝宝石色阶 + 十字钻芒衍射星光）横跨四幕：
 *      · 幕 0 碎钻星心（Diamond Heart）   - Taubin 3D 晶面星壳 + 深邃红宝石暖金跳动内芯 + 倾斜双股香槟冰蓝星环带
 *      · 幕 1 双星银河（Binary Galaxy）   - 实时双星耀斑核 + 能量桥 + 34° 宏伟四臂对数螺旋星河
 *      · 幕 2 11 · 05 （Anniversary）     - 细腻流金碎钻 3D 纪念日数字 + 红宝石之心 + 双层天文星盘刻度环
 *      · 幕 3 永恒星环（Eternal Ring）    - 双股香槟金与极光青莫比乌斯星环 + 卫星碎钻 + 饱和红宝石星心
 * 2. Volumetric Focal Flares - 随四幕平滑迁移的体积星云耀斑（双星实景绕轨耀斑 / 红宝石心核体积光）
 * 3. Live Cursor Starlight   - 鼠标/手指悬停磁力星辉扰动 + 点击 3D 双色球面引力波涟漪与分叉钻石流星
 * 4. Constellation Web       - 深空几何星座连线与亮星节点，随变形与引力波实时流光点亮
 */

(function () {
    'use strict';

    const canvas = document.getElementById('valentineCanvas');
    const fallbackEl = document.getElementById('webglFallback');
    const resetBtn = document.getElementById('resetView');
    const exportBtn = document.getElementById('exportImg');
    const musicBtn = document.getElementById('toggleMusic');
    const musicEl = document.getElementById('valentineMusic');
    const subtitleEl = document.getElementById('valentineSubtitle');
    const blessingEl = document.getElementById('valentineBlessing');
    const hintEl = document.getElementById('valentineHint');
    const mastheadDaysEl = document.getElementById('mastheadDays');
    const chapterBar = document.getElementById('chapterBar');

    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

    const LOVE_START_MS = new Date(2025, 10, 5, 20, 0, 0).getTime();

    const CHAPTER_NAMES = ['碎钻星心', '双星银河', '11 · 05', '永恒星环'];

    const STAR_QUOTES = [
        '山河远阔，人间烟火，无一是你，无一不是你',
        '亿万星辰各有轨迹，而我的引力永远只偏向你',
        '双星绕轨共赴银河，往后岁岁年年皆是你',
        '从 11 月 5 日起，时间有了名字，宇宙有了坐标',
        '愿我们在浩瀚星海里，做彼此永远闪耀的恒星',
        '一眼心动是星火，朝暮相伴是漫天银河',
        '世间万般浪漫，皆不及你眼底藏着的星光',
        '把所有偏爱折进星环，岁岁常欢，永远热恋'
    ];

    function getDaysTogether() {
        const diff = Date.now() - LOVE_START_MS;
        return Math.max(1, Math.floor(diff / 86400000) + 1);
    }

    function computeValentineYear(date) {
        const y = date.getFullYear();
        const m = date.getMonth() + 1;
        const d = date.getDate();
        if (m < 2 || (m === 2 && d <= 14)) return y;
        return y + 1;
    }

    const displayYear = computeValentineYear(new Date());
    const subtitleLabel = "Happy Valentine's Day · " + displayYear;
    const daysTogether = getDaysTogether();

    if (subtitleEl) subtitleEl.textContent = subtitleLabel;
    if (mastheadDaysEl) mastheadDaysEl.textContent = '相爱第 ' + daysTogether + ' 天';

    let quoteIdx = 0;
    if (blessingEl) {
        blessingEl.addEventListener('click', function (e) {
            e.stopPropagation();
            quoteIdx = (quoteIdx + 1) % STAR_QUOTES.length;
            blessingEl.classList.add('is-fading');
            setTimeout(function () {
                blessingEl.textContent = STAR_QUOTES[quoteIdx];
                blessingEl.classList.remove('is-fading');
            }, 220);
        });
    }

    // ============================================
    // 音频控制（严格尊重用户手动静音选择 + 低频心跳分析）
    // ============================================
    const audioState = {
        isPlaying: false,
        userExplicitlyMuted: false,
        ctx: null,
        analyser: null,
        dataArray: null,
        sourceConnected: false,
        bassSmooth: 0
    };

    function syncMusicButton() {
        if (!musicBtn) return;
        musicBtn.classList.toggle('music-off', !audioState.isPlaying);
        musicBtn.setAttribute('aria-pressed', String(audioState.isPlaying));
    }

    function ensureAudioAnalyser() {
        if (audioState.sourceConnected || !musicEl) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        try {
            audioState.ctx = new AudioCtx();
            const source = audioState.ctx.createMediaElementSource(musicEl);
            audioState.analyser = audioState.ctx.createAnalyser();
            audioState.analyser.fftSize = 128;
            audioState.analyser.smoothingTimeConstant = 0.84;
            source.connect(audioState.analyser);
            audioState.analyser.connect(audioState.ctx.destination);
            audioState.dataArray = new Uint8Array(audioState.analyser.frequencyBinCount);
            audioState.sourceConnected = true;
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
        const p = musicEl.play();
        if (p && typeof p.then === 'function') {
            p.then(function () {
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

    function toggleMusic() {
        if (audioState.isPlaying) {
            audioState.userExplicitlyMuted = true;
            audioState.isPlaying = false;
            if (musicEl) musicEl.pause();
            syncMusicButton();
        } else {
            audioState.userExplicitlyMuted = false;
            startMusic();
        }
    }

    function maybeUnlockMusicOnGesture() {
        if (!audioState.isPlaying && !audioState.userExplicitlyMuted) startMusic();
    }

    function sampleBass(elapsed, dt) {
        let target = 0;
        if (audioState.isPlaying && audioState.analyser && audioState.dataArray) {
            audioState.analyser.getByteFrequencyData(audioState.dataArray);
            const low = (audioState.dataArray[0] + audioState.dataArray[1] + audioState.dataArray[2] + audioState.dataArray[3]) / (4 * 255);
            target = Math.pow(low, 1.3);
        } else if (audioState.isPlaying) {
            target = 0.22 * (0.5 + 0.5 * Math.sin(elapsed * 2.2));
        }
        audioState.bassSmooth += (target - audioState.bassSmooth) * (1 - Math.exp(-7.0 * dt));
        return audioState.bassSmooth;
    }

    if (musicBtn) {
        musicBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleMusic();
        });
    }
    if (musicEl) {
        musicEl.addEventListener('play', function () { audioState.isPlaying = true; syncMusicButton(); });
        musicEl.addEventListener('pause', function () { audioState.isPlaying = false; syncMusicButton(); });
    }
    startMusic();

    // ============================================
    // WebGL 检测与降级兜底
    // ============================================
    function activateFallback() {
        if (canvas) canvas.style.display = 'none';
        if (fallbackEl) fallbackEl.hidden = false;
        if (resetBtn) resetBtn.style.display = 'none';
        if (exportBtn) exportBtn.style.display = 'none';
        if (chapterBar) chapterBar.style.display = 'none';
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
    // 场景、相机与 360° 阻尼轨道控制
    // ============================================
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);

    renderer.setSize(width, height, false);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 500);
    const orbitTarget = new THREE.Vector3(0, -1.0, 0);

    function computeDefaultRadius(w, h) {
        const aspect = w / Math.max(h, 1);
        const halfTan = Math.tan(THREE.MathUtils.degToRad(21));
        const distForH = 22.8 / halfTan;
        const distForW = 23.2 / (halfTan * Math.max(aspect, 0.42));
        return Math.min(126, Math.max(distForH, distForW));
    }

    const initialRadius = computeDefaultRadius(width, height);
    const orbit = {
        theta: 0.24,
        phi: 1.44,
        radius: initialRadius,
        targetTheta: 0.24,
        targetPhi: 1.44,
        targetRadius: initialRadius,
        minPhi: 0.42,
        maxPhi: 2.08,
        minRadius: 34,
        maxRadius: Math.max(132, initialRadius * 1.4),
        isDragging: false,
        lastInteractTime: -10
    };

    function updateCamera() {
        const sinPhi = Math.sin(orbit.phi);
        camera.position.set(
            orbitTarget.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
            orbitTarget.y + orbit.radius * Math.cos(orbit.phi),
            orbitTarget.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
        );
        camera.lookAt(orbitTarget);
    }
    updateCamera();

    function computeViewportScale(h) { return Math.max(200, h * 0.42); }

    const sharedUniforms = {
        uTime: { value: 0 },
        uMorph: { value: 1.0 },
        uPulse: { value: 0 },
        uBass: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uViewportScale: { value: computeViewportScale(height) },
        uWaveOrigin: { value: new THREE.Vector3(0, 0, 0) },
        uWaveTime: { value: 9.0 },
        uCursorWorld: { value: new THREE.Vector3(0, 999, 0) },
        uCursorActive: { value: 0.0 }
    };

    const PARTICLE_COUNT = isMobile ? 15000 : 24000;

    // 高饱和珠宝级星光色板（控制亮度不过曝，确保深蓝/极光青/香槟金/红宝石层次分明）
    const COL_DEEP_COBALT = new THREE.Color(0x1864ff);
    const COL_SAPPHIRE = new THREE.Color(0x2892ff);
    const COL_AURORA_TEAL = new THREE.Color(0x46e0ff);
    const COL_ICE_SILVER = new THREE.Color(0xdcf1ff);
    const COL_CHAMPAGNE = new THREE.Color(0xffc966);
    const COL_AMBER_GOLD = new THREE.Color(0xf59436);
    const COL_RUBY_DEEP = new THREE.Color(0xe61c5c);
    const COL_RUBY_GLOW = new THREE.Color(0xff5288);
    const tmpCol = new THREE.Color();

    function solveTaubinRadius(dx, dy, dz) {
        const aTerm = dx * dx + 2.25 * dz * dz + dy * dy;
        const bTerm = (dx * dx + 0.1125 * dz * dz) * dy * dy * dy;
        let lo = 0.01;
        let hi = 1.85;
        for (let it = 0; it < 16; it++) {
            const mid = 0.5 * (lo + hi);
            const m2 = mid * mid;
            const u = m2 * aTerm - 1.0;
            const val = u * u * u - m2 * m2 * mid * bTerm;
            if (val < 0) lo = mid;
            else hi = mid;
        }
        return 0.5 * (lo + hi);
    }

    // ============================================
    // 预计算四幕 3D 星尘雕塑（高饱和度、精细层次、绝不过曝发白）
    // ============================================

    // 幕 0：碎钻星心（Diamond Heart — 宝石蓝晶壳 + 清晰纵棱折射脉 + 红宝石跳动内芯 + 倾斜香槟金双轨星环）
    function generateDiamondHeart(count) {
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const shellN = Math.floor(count * 0.62);
        const facetN = Math.floor(count * 0.12);
        const coreN = Math.floor(count * 0.14);

        const ringTiltX = 0.36;
        const ringTiltZ = -0.24;
        const crx = Math.cos(ringTiltX), srx = Math.sin(ringTiltX);
        const crz = Math.cos(ringTiltZ), srz = Math.sin(ringTiltZ);

        function rotOrbit(x, y, z) {
            const y1 = y * crx - z * srx;
            const z1 = y * srx + z * crx;
            return [x * crz - y1 * srz, x * srz + y1 * crz + 1.1, z1];
        }

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            if (i < shellN) {
                const u = Math.random() * 2 - 1;
                const theta = Math.random() * Math.PI * 2;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const dx = s * Math.cos(theta);
                const dy = u;
                const dz = s * Math.sin(theta);
                const r = solveTaubinRadius(dx, dy, dz);
                const jitter = 0.975 + Math.random() * 0.05;

                pos[i3] = dx * r * 11.2 * jitter;
                pos[i3 + 1] = dy * r * 11.6 * jitter + 1.3;
                pos[i3 + 2] = dz * r * 10.8 * jitter;

                // 层次分明的宝石蓝→极光青→顶端碎钻香槟光晕
                const heightMix = Math.max(0, Math.min(1, (dy + 0.85) / 1.75));
                const rimMix = Math.min(1, Math.abs(dx) * 0.72 + Math.abs(dz) * 0.45);
                const roll = Math.random();
                if (roll < 0.34) {
                    tmpCol.copy(COL_DEEP_COBALT).lerp(COL_SAPPHIRE, heightMix);
                } else if (roll < 0.72) {
                    tmpCol.copy(COL_SAPPHIRE).lerp(COL_AURORA_TEAL, rimMix);
                } else if (roll < 0.90) {
                    tmpCol.copy(COL_AURORA_TEAL).lerp(COL_ICE_SILVER, 0.48);
                } else {
                    tmpCol.copy(COL_CHAMPAGNE).lerp(COL_ICE_SILVER, 0.25);
                }
            } else if (i < shellN + facetN) {
                // 沿着钻石心形 16 道经线切面布置精致高光棱线
                const meridian = (i % 16) * (Math.PI * 2 / 16);
                const u = Math.random() * 2 - 1;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const dx = s * Math.cos(meridian + (Math.random() - 0.5) * 0.035);
                const dy = u;
                const dz = s * Math.sin(meridian + (Math.random() - 0.5) * 0.035);
                const r = solveTaubinRadius(dx, dy, dz) * 1.008;

                pos[i3] = dx * r * 11.2;
                pos[i3 + 1] = dy * r * 11.6 + 1.3;
                pos[i3 + 2] = dz * r * 10.8;

                tmpCol.copy(Math.random() < 0.55 ? COL_ICE_SILVER : COL_CHAMPAGNE);
            } else if (i < shellN + facetN + coreN) {
                // 深邃炽热的红宝石暖金内芯（在深蓝外壳内格外惊艳）
                const u = Math.random() * 2 - 1;
                const theta = Math.random() * Math.PI * 2;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const dx = s * Math.cos(theta);
                const dy = u;
                const dz = s * Math.sin(theta);
                const r = solveTaubinRadius(dx, dy, dz) * (0.24 + Math.pow(Math.random(), 0.78) * 0.44);

                pos[i3] = dx * r * 10.2;
                pos[i3 + 1] = dy * r * 10.5 + 1.4;
                pos[i3 + 2] = dz * r * 9.8;

                tmpCol.copy(COL_RUBY_DEEP).lerp(COL_RUBY_GLOW, Math.random() * 0.65).lerp(COL_CHAMPAGNE, Math.random() < 0.25 ? 0.55 : 0);
            } else {
                // 优雅倾斜的细密双股香槟金 & 极光青星环丝带环绕碎钻心
                const strand = i % 2;
                const a = Math.random() * Math.PI * 2;
                const rr = (strand === 0 ? 15.6 : 17.8) + (Math.random() - 0.5) * 1.1;
                const yy = Math.sin(a * 2.0 + strand * 1.5) * 0.85 + (Math.random() - 0.5) * 0.45;
                const rp = rotOrbit(Math.cos(a) * rr, yy, Math.sin(a) * rr);
                pos[i3] = rp[0]; pos[i3 + 1] = rp[1]; pos[i3 + 2] = rp[2];

                tmpCol.copy(strand === 0 ? COL_CHAMPAGNE : COL_AURORA_TEAL).lerp(COL_ICE_SILVER, Math.random() < 0.25 ? 0.5 : 0);
            }
            col[i3] = tmpCol.r; col[i3 + 1] = tmpCol.g; col[i3 + 2] = tmpCol.b;
        }
        return { pos: pos, col: col };
    }

    // 幕 1：双星银河（Binary Galaxy — 34° 宏伟四臂对数螺旋星河 + 双星核 + 银河能量桥）
    function generateBinaryGalaxy(count) {
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const starAN = Math.floor(count * 0.08);
        const starBN = Math.floor(count * 0.08);
        const bridgeN = Math.floor(count * 0.07);
        const tiltX = 0.62; // ~35.5° 俯仰倾角，完美展示四臂漩涡
        const tiltZ = -0.18;
        const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
        const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);

        function applyTilt(x, y, z) {
            const y1 = y * cx - z * sx;
            const z1 = y * sx + z * cx;
            return [x * cz - y1 * sz, x * sz + y1 * cz + 0.9, z1];
        }

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            let x, y, z;
            if (i < starAN) {
                // 左星核：炽热香槟金恒星
                const u = Math.random() * 2 - 1;
                const th = Math.random() * Math.PI * 2;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const r = Math.pow(Math.random(), 1.55) * 3.0;
                x = -6.0 + s * Math.cos(th) * r;
                y = u * r * 0.85;
                z = s * Math.sin(th) * r;
                tmpCol.copy(COL_CHAMPAGNE).lerp(COL_AMBER_GOLD, Math.min(1, r / 2.2));
            } else if (i < starAN + starBN) {
                // 右星核：极光冰蓝钻石恒星
                const u = Math.random() * 2 - 1;
                const th = Math.random() * Math.PI * 2;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const r = Math.pow(Math.random(), 1.55) * 2.9;
                x = 6.0 + s * Math.cos(th) * r;
                y = u * r * 0.85;
                z = s * Math.sin(th) * r;
                tmpCol.copy(COL_AURORA_TEAL).lerp(COL_SAPPHIRE, Math.min(1, r / 2.2));
            } else if (i < starAN + starBN + bridgeN) {
                // 双星引力潮汐能量桥（S 形发光星流连接两颗恒星）
                const t = Math.random();
                x = -6.0 + t * 12.0;
                z = Math.sin(t * Math.PI * 2.0) * 2.1 + (Math.random() - 0.5) * 0.9;
                y = (Math.random() - 0.5) * 0.85;
                tmpCol.copy(COL_CHAMPAGNE).lerp(COL_RUBY_GLOW, Math.sin(t * Math.PI) * 0.55).lerp(COL_AURORA_TEAL, t);
            } else {
                // 4 条对数螺旋星臂（两条香槟金红宝石星臂 + 两条极光青宝石蓝星臂）
                const arm = i % 4;
                const t = Math.pow(Math.random(), 0.76);
                const radius = 3.2 + t * 18.8;
                const spin = radius * 0.34;
                const baseAngle = arm * (Math.PI * 0.5) + spin;
                const spread = (0.28 + t * 1.45) * (Math.random() - 0.5);
                const angle = baseAngle + spread * 0.34;
                const rJit = (Math.random() - 0.5) * (0.9 + t * 2.2);

                x = Math.cos(angle) * (radius + rJit);
                z = Math.sin(angle) * (radius + rJit);
                y = (Math.random() - 0.5) * (2.2 * (1 - t * 0.65));

                if (arm === 0 || arm === 2) {
                    tmpCol.copy(COL_CHAMPAGNE).lerp(COL_RUBY_DEEP, t * 0.55);
                } else {
                    tmpCol.copy(COL_AURORA_TEAL).lerp(COL_DEEP_COBALT, t * 0.62);
                }
                if (Math.random() < 0.14) tmpCol.lerp(COL_ICE_SILVER, 0.65);
            }
            const tp = applyTilt(x, y, z);
            pos[i3] = tp[0]; pos[i3 + 1] = tp[1]; pos[i3 + 2] = tp[2];
            col[i3] = tmpCol.r; col[i3 + 1] = tmpCol.g; col[i3 + 2] = tmpCol.b;
        }
        return { pos: pos, col: col };
    }

    // 幕 2：专属纪念日（11 ♥ 05 + 双层天文星盘刻度环）
    function generateAnniversaryNumerals(count) {
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);

        const off = document.createElement('canvas');
        off.width = 760;
        off.height = 280;
        const octx = off.getContext('2d');
        octx.fillStyle = '#000';
        octx.fillRect(0, 0, off.width, off.height);
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillStyle = '#ffffff';
        octx.font = '700 172px "Didot", "Cormorant Garamond", "Georgia", serif';
        octx.fillText('11   05', off.width * 0.5, off.height * 0.52);

        const cx = off.width * 0.5;
        const cy = off.height * 0.52;
        octx.fillStyle = '#ff3870';
        octx.beginPath();
        octx.moveTo(cx, cy + 25);
        octx.bezierCurveTo(cx - 35, cy + 2, cx - 27, cy - 31, cx, cy - 10);
        octx.bezierCurveTo(cx + 27, cy - 31, cx + 35, cy + 2, cx, cy + 25);
        octx.fill();

        const img = octx.getImageData(0, 0, off.width, off.height).data;
        const textPts = [];
        const heartPts = [];
        const step = 2;
        for (let y = 0; y < off.height; y += step) {
            for (let x = 0; x < off.width; x += step) {
                const idx = (y * off.width + x) * 4;
                if (img[idx] > 120) {
                    const nx = (x / off.width - 0.5) * 31.0;
                    const ny = (0.5 - y / off.height) * 11.4 + 1.2;
                    if (img[idx + 1] < 130) heartPts.push([nx, ny]);
                    else textPts.push([nx, ny]);
                }
            }
        }

        const numeralN = Math.floor(count * 0.58);
        const heartN = Math.floor(count * 0.08);
        const innerRingN = Math.floor(count * 0.16);
        const tickN = Math.floor(count * 0.06);

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            if (i < numeralN && textPts.length > 0) {
                const pt = textPts[Math.floor(Math.random() * textPts.length)];
                pos[i3] = pt[0] + (Math.random() - 0.5) * 0.24;
                pos[i3 + 1] = pt[1] + (Math.random() - 0.5) * 0.24;
                pos[i3 + 2] = (Math.random() - 0.5) * 1.8;

                // 温润流金到冰蓝的高级渐变（避免过白）
                const gradT = Math.max(0, Math.min(1, (pt[1] + 4.5) / 10.0));
                tmpCol.copy(COL_AMBER_GOLD).lerp(COL_CHAMPAGNE, gradT);
                if (Math.random() < 0.22) tmpCol.lerp(COL_ICE_SILVER, 0.55);
            } else if (i < numeralN + heartN && heartPts.length > 0) {
                const pt = heartPts[Math.floor(Math.random() * heartPts.length)];
                pos[i3] = pt[0] + (Math.random() - 0.5) * 0.16;
                pos[i3 + 1] = pt[1] + (Math.random() - 0.5) * 0.16;
                pos[i3 + 2] = (Math.random() - 0.5) * 1.6;
                tmpCol.copy(COL_RUBY_DEEP).lerp(COL_RUBY_GLOW, Math.random() * 0.7);
            } else if (i < numeralN + heartN + innerRingN) {
                // 内层精致香槟金椭圆星环
                const a = Math.random() * Math.PI * 2;
                const rx = 18.2 + (Math.random() - 0.5) * 0.65;
                const ry = 8.4 + (Math.random() - 0.5) * 0.45;
                pos[i3] = Math.cos(a) * rx;
                pos[i3 + 1] = Math.sin(a) * ry + 1.2;
                pos[i3 + 2] = Math.sin(a) * 3.8 + (Math.random() - 0.5) * 0.6;
                tmpCol.copy(COL_CHAMPAGNE).lerp(COL_AMBER_GOLD, Math.random() * 0.45);
            } else if (i < numeralN + heartN + innerRingN + tickN) {
                // 24 处天文星盘精致刻度短线
                const tickIdx = i % 24;
                const a = (tickIdx / 24) * Math.PI * 2;
                const len = (tickIdx % 6 === 0 ? 2.4 : 1.1) * Math.random();
                const rx = 18.6 + len;
                const ry = 8.6 + len * 0.5;
                pos[i3] = Math.cos(a) * rx;
                pos[i3 + 1] = Math.sin(a) * ry + 1.2;
                pos[i3 + 2] = Math.sin(a) * 4.0;
                tmpCol.copy(tickIdx % 6 === 0 ? COL_ICE_SILVER : COL_AURORA_TEAL);
            } else {
                // 外层深蓝极光星盘光环
                const a = Math.random() * Math.PI * 2;
                const rx = 21.0 + (Math.random() - 0.5) * 1.6;
                const ry = 10.0 + (Math.random() - 0.5) * 0.9;
                pos[i3] = Math.cos(a) * rx;
                pos[i3 + 1] = Math.sin(a) * ry + 1.2;
                pos[i3 + 2] = Math.sin(a) * 5.2 + (Math.random() - 0.5) * 1.4;
                tmpCol.copy(COL_SAPPHIRE).lerp(COL_AURORA_TEAL, Math.random());
            }
            col[i3] = tmpCol.r; col[i3 + 1] = tmpCol.g; col[i3 + 2] = tmpCol.b;
        }
        return { pos: pos, col: col };
    }

    // 幕 3：永恒星环（Eternal Ring — 莫比乌斯双股金青星环 + 卫星碎钻 + 高饱和红宝石星心）
    function generateEternalRing(count) {
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const ringN = Math.floor(count * 0.64);
        const coreN = Math.floor(count * 0.22);
        const tiltX = 0.56;
        const tiltZ = -0.25;
        const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
        const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);

        function rotRing(x, y, z) {
            const y1 = y * cx - z * sx;
            const z1 = y * sx + z * cx;
            return [x * cz - y1 * sz, x * sz + y1 * cz + 1.1, z1];
        }

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            if (i < ringN) {
                const strand = i % 2;
                const u = Math.random() * Math.PI * 2;
                const v = (Math.random() - 0.5) * 2.0;
                const R = strand === 0 ? 14.8 : 12.6;
                const halfW = strand === 0 ? 2.0 : 1.25;
                const twist = u * 1.0 + strand * Math.PI * 0.5;
                const rr = R + v * halfW * Math.cos(twist) + (Math.random() - 0.5) * 0.28;
                const yy = v * halfW * Math.sin(twist) + (Math.random() - 0.5) * 0.28;
                const rp = rotRing(Math.cos(u) * rr, yy, Math.sin(u) * rr);
                pos[i3] = rp[0]; pos[i3 + 1] = rp[1]; pos[i3 + 2] = rp[2];

                const isRim = Math.abs(v) > 0.78;
                if (strand === 0) {
                    tmpCol.copy(isRim ? COL_ICE_SILVER : COL_AURORA_TEAL).lerp(COL_DEEP_COBALT, Math.random() * 0.45);
                } else {
                    tmpCol.copy(isRim ? COL_ICE_SILVER : COL_CHAMPAGNE).lerp(COL_AMBER_GOLD, Math.random() * 0.48);
                }
            } else if (i < ringN + coreN) {
                // 中心高饱和深红宝石立体星心
                const u = Math.random() * 2 - 1;
                const th = Math.random() * Math.PI * 2;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const dx = s * Math.cos(th);
                const dy = u;
                const dz = s * Math.sin(th);
                const r = solveTaubinRadius(dx, dy, dz) * (0.78 + Math.random() * 0.24);
                pos[i3] = dx * r * 5.6;
                pos[i3 + 1] = dy * r * 5.9 + 1.2;
                pos[i3 + 2] = dz * r * 5.2;
                tmpCol.copy(COL_RUBY_DEEP).lerp(COL_RUBY_GLOW, Math.random() * 0.72).lerp(COL_CHAMPAGNE, Math.random() < 0.18 ? 0.45 : 0);
            } else {
                // 外圈细腻碎钻星尘环带
                const u = Math.random() * Math.PI * 2;
                const rr = 17.2 + Math.pow(Math.random(), 0.72) * 6.5;
                const rp = rotRing(Math.cos(u) * rr, (Math.random() - 0.5) * 1.6, Math.sin(u) * rr);
                pos[i3] = rp[0]; pos[i3 + 1] = rp[1]; pos[i3 + 2] = rp[2];
                tmpCol.copy(Math.random() < 0.55 ? COL_AURORA_TEAL : COL_CHAMPAGNE);
            }
            col[i3] = tmpCol.r; col[i3 + 1] = tmpCol.g; col[i3 + 2] = tmpCol.b;
        }
        return { pos: pos, col: col };
    }

    const formations = [
        generateDiamondHeart(PARTICLE_COUNT),
        generateBinaryGalaxy(PARTICLE_COUNT),
        generateAnniversaryNumerals(PARTICLE_COUNT),
        generateEternalRing(PARTICLE_COUNT)
    ];

    const scatterInitPos = new Float32Array(PARTICLE_COUNT * 3);
    const scatterInitCol = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const a = Math.random() * Math.PI * 2;
        const r = 18 + Math.random() * 44;
        scatterInitPos[i3] = Math.cos(a) * r;
        scatterInitPos[i3 + 1] = (Math.random() - 0.5) * 42;
        scatterInitPos[i3 + 2] = Math.sin(a) * r;
        scatterInitCol[i3] = formations[0].col[i3];
        scatterInitCol[i3 + 1] = formations[0].col[i3 + 1];
        scatterInitCol[i3 + 2] = formations[0].col[i3 + 2];
    }

    // ============================================
    // 1. Celestial Morph Engine - 24,000 颗高饱和抗过曝碎钻星尘
    // ============================================
    const morphGroup = new THREE.Group();
    scene.add(morphGroup);

    const morphGeo = new THREE.BufferGeometry();
    const fromPosAttr = new THREE.BufferAttribute(new Float32Array(scatterInitPos), 3);
    const toPosAttr = new THREE.BufferAttribute(new Float32Array(formations[0].pos), 3);
    const fromColAttr = new THREE.BufferAttribute(new Float32Array(scatterInitCol), 3);
    const toColAttr = new THREE.BufferAttribute(new Float32Array(formations[0].col), 3);

    const sizes = new Float32Array(PARTICLE_COUNT);
    const phases = new Float32Array(PARTICLE_COUNT);
    const delays = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        // 94% 极细高密度碎钻，6% 主钻星芒，彻底杜绝发白团块
        sizes[i] = Math.random() < 0.055 ? (1.65 + Math.random() * 1.15) : (0.44 + Math.random() * 0.56);
        phases[i] = Math.random() * Math.PI * 2;
        delays[i] = Math.random() * 0.28;
    }

    morphGeo.setAttribute('position', toPosAttr);
    morphGeo.setAttribute('aFromPos', fromPosAttr);
    morphGeo.setAttribute('aToPos', toPosAttr);
    morphGeo.setAttribute('aFromCol', fromColAttr);
    morphGeo.setAttribute('aToCol', toColAttr);
    morphGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    morphGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    morphGeo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

    const morphMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: sharedUniforms.uTime,
            uMorph: sharedUniforms.uMorph,
            uPulse: sharedUniforms.uPulse,
            uBass: sharedUniforms.uBass,
            uPixelRatio: sharedUniforms.uPixelRatio,
            uViewportScale: sharedUniforms.uViewportScale,
            uWaveOrigin: sharedUniforms.uWaveOrigin,
            uWaveTime: sharedUniforms.uWaveTime,
            uCursorWorld: sharedUniforms.uCursorWorld,
            uCursorActive: sharedUniforms.uCursorActive
        },
        vertexShader: [
            'uniform float uTime;',
            'uniform float uMorph;',
            'uniform float uPulse;',
            'uniform float uBass;',
            'uniform float uPixelRatio;',
            'uniform float uViewportScale;',
            'uniform vec3 uWaveOrigin;',
            'uniform float uWaveTime;',
            'uniform vec3 uCursorWorld;',
            'uniform float uCursorActive;',
            'attribute vec3 aFromPos;',
            'attribute vec3 aToPos;',
            'attribute vec3 aFromCol;',
            'attribute vec3 aToCol;',
            'attribute float aSize;',
            'attribute float aPhase;',
            'attribute float aDelay;',
            'varying vec3 vColor;',
            'varying float vAlpha;',
            'varying float vSparkle;',
            'void main() {',
            '    float p = clamp((uMorph - aDelay) / (1.0 - aDelay), 0.0, 1.0);',
            '    float inv = 1.0 - p;',
            '    float ease = 1.0 - inv * inv * inv;',
            '    vec3 pos = mix(aFromPos, aToPos, ease);',
            '    // 漩涡重组过渡',
            '    float swirlAmp = sin(p * 3.14159265);',
            '    float swirlAng = swirlAmp * (2.15 + 0.65 * sin(aPhase));',
            '    float cs = cos(swirlAng);',
            '    float sn = sin(swirlAng);',
            '    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;',
            '    pos.y += swirlAmp * sin(aPhase * 2.0) * 1.6;',
            '    // 心跳律动与呼吸微浮',
            '    float beat = 1.0 + uPulse * 0.03 + uBass * 0.036;',
            '    pos *= beat;',
            '    pos.y += sin(uTime * 1.2 + aPhase) * 0.08;',
            '    // 实时光标磁力星辉微扰',
            '    vec3 cDiff = pos - uCursorWorld;',
            '    float cDist = length(cDiff);',
            '    float cHit = exp(-cDist * cDist * 0.032) * uCursorActive;',
            '    pos += normalize(cDiff + vec3(0.0001)) * cHit * 1.05;',
            '    // 3D 球面双色引力波涟漪',
            '    float waveR = uWaveTime * 23.0;',
            '    float distW = length(pos - uWaveOrigin);',
            '    float wDelta = distW - waveR;',
            '    float waveHit = exp(-wDelta * wDelta * 0.16) * (1.0 - smoothstep(1.3, 2.2, uWaveTime));',
            '    vec3 wDir = normalize(pos - uWaveOrigin + vec3(0.0001));',
            '    pos += wDir * waveHit * 2.4;',
            '    vec4 mv = modelViewMatrix * vec4(pos, 1.0);',
            '    gl_Position = projectionMatrix * mv;',
            '    float tw = 0.62 + 0.38 * sin(uTime * 3.0 + aPhase * 4.2);',
            '    float sz = aSize * (1.0 + uBass * 0.14 + waveHit * 0.78 + cHit * 0.45 + swirlAmp * 0.22);',
            '    gl_PointSize = clamp(sz * uPixelRatio * (uViewportScale / max(-mv.z, 1.0)), 1.0, 24.0);',
            '    vec3 baseCol = mix(aFromCol, aToCol, ease);',
            '    vec3 waveTint = mix(vec3(0.28, 0.88, 1.0), vec3(1.0, 0.80, 0.42), sin(aPhase) * 0.5 + 0.5);',
            '    vColor = baseCol * (0.94 + uPulse * 0.18 + uBass * 0.20) + waveTint * (waveHit * 0.85 + cHit * 0.42);',
            '    // 抗过曝 Alpha：保留高饱和宝石蓝/红宝石/香槟金色深，不再叠成死白',
            '    float isHero = step(1.5, aSize);',
            '    vAlpha = clamp((0.40 + isHero * 0.36 + waveHit * 0.38 + cHit * 0.24) * tw, 0.0, 0.96);',
            '    vSparkle = isHero + waveHit * 0.9;',
            '}'
        ].join('\n'),
        fragmentShader: [
            'varying vec3 vColor;',
            'varying float vAlpha;',
            'varying float vSparkle;',
            'void main() {',
            '    vec2 uv = gl_PointCoord - 0.5;',
            '    float d2 = dot(uv, uv);',
            '    if (d2 > 0.25) discard;',
            '    float halo = exp(-d2 * 16.0);',
            '    float core = exp(-d2 * 56.0);',
            '    // 精致锐利十字钻芒（只点亮主钻颗粒与引力波前锋）',
            '    float crossRay = (exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 5.2) + exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 5.2)) * min(1.0, vSparkle) * 0.52;',
            '    vec3 col = vColor * (halo * 0.82 + core * 0.72) + vec3(0.92, 0.97, 1.0) * (core * 0.28 + crossRay * 0.75);',
            '    float alpha = clamp((halo * 0.76 + core * 0.55 + crossRay * 0.75) * vAlpha, 0.0, 1.0);',
            '    gl_FragColor = vec4(col, alpha);',
            '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    const morphPoints = new THREE.Points(morphGeo, morphMat);
    morphPoints.frustumCulled = false;
    morphGroup.add(morphPoints);

    // ============================================
    // 2. Volumetric Focal Flares - 随四幕平滑迁移的体积星云耀斑与实时双星
    // ============================================
    function createFocalFlare(initialColor, baseScale) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uColor: { value: new THREE.Color(initialColor) },
                uSize: { value: baseScale },
                uOpacity: { value: 0.55 },
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale,
                uTime: sharedUniforms.uTime
            },
            vertexShader: [
                'uniform float uSize;',
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'void main() {',
                '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mv;',
                '    gl_PointSize = clamp(uSize * uPixelRatio * (uViewportScale / max(-mv.z, 1.0)), 16.0, 260.0);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform vec3 uColor;',
                'uniform float uOpacity;',
                'uniform float uTime;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d = length(uv);',
                '    if (d > 0.5) discard;',
                '    float softNebula = exp(-d * d * 11.0) * 0.55;',
                '    float innerGlow = exp(-d * d * 42.0) * 0.78;',
                '    float diagRay = (exp(-abs(uv.x) * 32.0) * exp(-abs(uv.y) * 3.8) + exp(-abs(uv.y) * 32.0) * exp(-abs(uv.x) * 3.8)) * 0.65;',
                '    float feather = smoothstep(0.5, 0.08, d);',
                '    vec3 col = uColor * (softNebula + innerGlow) + vec3(1.0, 0.98, 0.95) * (innerGlow * 0.45 + diagRay * 0.55);',
                '    gl_FragColor = vec4(col, clamp((softNebula + innerGlow + diagRay) * feather * uOpacity, 0.0, 0.92));',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const pt = new THREE.Points(geo, mat);
        pt.frustumCulled = false;
        morphGroup.add(pt);
        return { mesh: pt, mat: mat, targetPos: new THREE.Vector3(), targetCol: new THREE.Color(initialColor), targetSize: baseScale, targetOpacity: 0.5 };
    }

    const focalA = createFocalFlare(0xff3878, 22.0);
    const focalB = createFocalFlare(0x42dcff, 18.0);

    function updateFocalFlares(dt, elapsed, chapter, pulse) {
        if (chapter === 0) {
            // 碎钻星心：双耀斑融合为跳动的红宝石暖金内芯光晕
            focalA.targetPos.set(0, 1.3, 0);
            focalA.targetCol.setHex(0xff3474);
            focalA.targetSize = 26.0 + pulse * 8.0;
            focalA.targetOpacity = 0.52 + pulse * 0.18;

            focalB.targetPos.set(0, 1.8, 0.2);
            focalB.targetCol.setHex(0x46d8ff);
            focalB.targetSize = 20.0;
            focalB.targetOpacity = 0.26;
        } else if (chapter === 1) {
            // 双星银河：一金一冰蓝双恒星耀斑分列左右，宛若双星闪耀
            const tiltX = 0.62, tiltZ = -0.18;
            const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
            const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
            const orbitA = elapsed * 0.45;
            const r = 6.0;
            const ax = -Math.cos(orbitA) * r, az = -Math.sin(orbitA) * r * 0.25;
            const bx = Math.cos(orbitA) * r, bz = Math.sin(orbitA) * r * 0.25;
            const aY1 = -az * sx, aZ1 = az * cx;
            const bY1 = -bz * sx, bZ1 = bz * cx;
            focalA.targetPos.set(ax * cz - aY1 * sz, ax * sz + aY1 * cz + 0.9, aZ1);
            focalA.targetCol.setHex(0xffc966);
            focalA.targetSize = 22.0 + Math.sin(elapsed * 2.4) * 2.5;
            focalA.targetOpacity = 0.72;

            focalB.targetPos.set(bx * cz - bY1 * sz, bx * sz + bY1 * cz + 0.9, bZ1);
            focalB.targetCol.setHex(0x4ee2ff);
            focalB.targetSize = 21.0 + Math.cos(elapsed * 2.4) * 2.5;
            focalB.targetOpacity = 0.72;
        } else if (chapter === 2) {
            // 11 ♥ 05：中心红宝石暖金柔光
            focalA.targetPos.set(0, 1.2, -0.5);
            focalA.targetCol.setHex(0xff3c78);
            focalA.targetSize = 18.0 + pulse * 4.0;
            focalA.targetOpacity = 0.52;

            focalB.targetPos.set(0, 1.2, -1.0);
            focalB.targetCol.setHex(0xffca68);
            focalB.targetSize = 28.0;
            focalB.targetOpacity = 0.22;
        } else {
            // 永恒星环：中心深红宝石星核 + 冰蓝钻芒
            focalA.targetPos.set(0, 1.2, 0);
            focalA.targetCol.setHex(0xff2c6c);
            focalA.targetSize = 23.0 + pulse * 7.0;
            focalA.targetOpacity = 0.62 + pulse * 0.16;

            focalB.targetPos.set(0, 1.2, 0.3);
            focalB.targetCol.setHex(0xffd072);
            focalB.targetSize = 16.0;
            focalB.targetOpacity = 0.34;
        }

        const k = 1 - Math.exp(-3.6 * dt);
        [focalA, focalB].forEach(function (f) {
            f.mesh.position.lerp(f.targetPos, k);
            f.mat.uniforms.uColor.value.lerp(f.targetCol, k);
            f.mat.uniforms.uSize.value += (f.targetSize - f.mat.uniforms.uSize.value) * k;
            f.mat.uniforms.uOpacity.value += (f.targetOpacity - f.mat.uniforms.uOpacity.value) * k;
        });
    }

    // ============================================
    // 3. Deep Background Starfield - 辽阔深空星幕
    // ============================================
    function createBackgroundStars() {
        const n = isMobile ? 1100 : 1900;
        const pos = new Float32Array(n * 3);
        const col = new Float32Array(n * 3);
        const sz = new Float32Array(n);
        const ph = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const u = Math.random() * 2 - 1;
            const th = Math.random() * Math.PI * 2;
            const s = Math.sqrt(Math.max(0, 1 - u * u));
            const r = 68 + Math.random() * 145;
            const i3 = i * 3;
            pos[i3] = s * Math.cos(th) * r;
            pos[i3 + 1] = u * r;
            pos[i3 + 2] = s * Math.sin(th) * r;
            const c = Math.random() < 0.62 ? COL_ICE_SILVER : (Math.random() < 0.6 ? COL_AURORA_TEAL : COL_CHAMPAGNE);
            col[i3] = c.r; col[i3 + 1] = c.g; col[i3 + 2] = c.b;
            sz[i] = 0.55 + Math.random() * 1.35;
            ph[i] = Math.random() * Math.PI * 2;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));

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
                'varying float vTw;',
                'void main() {',
                '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mv;',
                '    gl_PointSize = clamp(aSize * uPixelRatio * (uViewportScale * 0.72 / max(-mv.z, 1.0)), 1.0, 5.5);',
                '    vColor = aColor;',
                '    vTw = 0.32 + 0.68 * (0.5 + 0.5 * sin(uTime * 1.6 + aPhase * 3.0));',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor;',
                'varying float vTw;',
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float g = exp(-d2 * 18.0);',
                '    gl_FragColor = vec4(vColor, g * 0.58 * vTw);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        scene.add(new THREE.Points(geo, mat));
    }
    createBackgroundStars();

    // ============================================
    // 4. Constellation Web - 环绕星穹的几何星座连线与钻石锚星
    // ============================================
    const constellationMat = new THREE.LineBasicMaterial({
        color: 0x62cbff,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    function createConstellationWeb() {
        const anchors = [];
        const n = isMobile ? 34 : 50;
        for (let i = 0; i < n; i++) {
            const u = Math.random() * 2 - 1;
            const th = Math.random() * Math.PI * 2;
            const s = Math.sqrt(Math.max(0, 1 - u * u));
            const r = 24 + Math.random() * 14;
            anchors.push(new THREE.Vector3(s * Math.cos(th) * r, u * r * 0.72 + 1.0, s * Math.sin(th) * r));
        }

        const segs = [];
        for (let i = 0; i < n; i++) {
            let links = 0;
            for (let j = i + 1; j < n && links < 3; j++) {
                if (anchors[i].distanceTo(anchors[j]) < 16.5) {
                    segs.push(anchors[i].x, anchors[i].y, anchors[i].z);
                    segs.push(anchors[j].x, anchors[j].y, anchors[j].z);
                    links++;
                }
            }
        }

        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
        morphGroup.add(new THREE.LineSegments(lineGeo, constellationMat));

        const nodePos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            nodePos[i * 3] = anchors[i].x;
            nodePos[i * 3 + 1] = anchors[i].y;
            nodePos[i * 3 + 2] = anchors[i].z;
        }
        const nodeGeo = new THREE.BufferGeometry();
        nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
        const nodeMat = new THREE.ShaderMaterial({
            uniforms: {
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale
            },
            vertexShader: [
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'void main() {',
                '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mv;',
                '    gl_PointSize = clamp(2.0 * uPixelRatio * (uViewportScale / max(-mv.z, 1.0)), 2.0, 14.0);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'void main() {',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float core = exp(-d2 * 40.0);',
                '    float ray = (exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.0) + exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.0)) * 0.58;',
                '    gl_FragColor = vec4(vec3(0.72, 0.92, 1.0) * (core + ray), clamp((core + ray) * 0.72, 0.0, 1.0));',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        morphGroup.add(new THREE.Points(nodeGeo, nodeMat));
    }
    createConstellationWeb();

    // ============================================
    // 5. Diamond Shooting Star & Tap Flare Burst
    // ============================================
    function createShootingStarAndFlares() {
        const trailCount = 38;
        const tPos = new Float32Array(trailCount * 3);
        const tFrac = new Float32Array(trailCount);
        for (let i = 0; i < trailCount; i++) tFrac[i] = 1 - i / (trailCount - 1);
        const tGeo = new THREE.BufferGeometry();
        tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
        tGeo.setAttribute('aFrac', new THREE.BufferAttribute(tFrac, 1));
        const tMat = new THREE.ShaderMaterial({
            uniforms: {
                uPixelRatio: sharedUniforms.uPixelRatio,
                uViewportScale: sharedUniforms.uViewportScale,
                uOpacity: { value: 0 }
            },
            vertexShader: [
                'uniform float uPixelRatio;',
                'uniform float uViewportScale;',
                'attribute float aFrac;',
                'varying float vFrac;',
                'void main() {',
                '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mv;',
                '    gl_PointSize = clamp((0.5 + aFrac * 2.6) * uPixelRatio * (uViewportScale / max(-mv.z, 1.0)), 1.0, 20.0);',
                '    vFrac = aFrac;',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform float uOpacity;',
                'varying float vFrac;',
                'void main() {',
                '    if (uOpacity <= 0.001) discard;',
                '    vec2 uv = gl_PointCoord - 0.5;',
                '    float d2 = dot(uv, uv);',
                '    if (d2 > 0.25) discard;',
                '    float g = exp(-d2 * 16.0);',
                '    vec3 col = mix(vec3(0.32, 0.84, 1.0), vec3(1.0, 0.92, 0.72), vFrac);',
                '    gl_FragColor = vec4(col, g * vFrac * vFrac * uOpacity);',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const meteorPts = new THREE.Points(tGeo, tMat);
        meteorPts.frustumCulled = false;
        scene.add(meteorPts);

        const meteor = {
            active: false,
            elapsed: 0,
            duration: 1.35,
            cooldown: 2.6,
            start: new THREE.Vector3(),
            dir: new THREE.Vector3(),
            speed: 82,
            tail: 26
        };

        function launchMeteor() {
            const side = Math.random() < 0.5 ? -1 : 1;
            meteor.start.set(side * (34 + Math.random() * 20), 20 + Math.random() * 14, -26 - Math.random() * 22);
            meteor.dir.set(-side * (0.85 + Math.random() * 0.25), -(0.34 + Math.random() * 0.22), 0.14).normalize();
            meteor.elapsed = 0;
            meteor.duration = 1.2 + Math.random() * 0.45;
            meteor.active = true;
        }

        const poolSize = isMobile ? 160 : 260;
        const fPos = new Float32Array(poolSize * 3);
        const fVel = new Float32Array(poolSize * 3);
        const fCol = new Float32Array(poolSize * 3);
        const fSz = new Float32Array(poolSize);
        const fLife = new Float32Array(poolSize);
        const fMaxLife = new Float32Array(poolSize);
        const fGeo = new THREE.BufferGeometry();
        fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
        fGeo.setAttribute('aColor', new THREE.BufferAttribute(fCol, 3));
        fGeo.setAttribute('aSize', new THREE.BufferAttribute(fSz, 1));
        fGeo.setAttribute('aLife', new THREE.BufferAttribute(fLife, 1));

        const fMat = new THREE.ShaderMaterial({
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
                '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
                '    gl_Position = projectionMatrix * mv;',
                '    gl_PointSize = aLife > 0.001 ? clamp(aSize * (0.4 + 0.6 * aLife) * uPixelRatio * (uViewportScale / max(-mv.z, 1.0)), 1.0, 28.0) : 0.0;',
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
                '    float core = exp(-d2 * 38.0);',
                '    float ray = (exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.0) + exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.0)) * 0.78;',
                '    gl_FragColor = vec4(vColor * (core + ray) + vec3(1.0) * core * 0.45, clamp((core + ray) * vLife, 0.0, 1.0));',
                '}'
            ].join('\n'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const flarePts = new THREE.Points(fGeo, fMat);
        flarePts.frustumCulled = false;
        scene.add(flarePts);

        const pal = [COL_AURORA_TEAL, COL_CHAMPAGNE, COL_RUBY_GLOW, COL_ICE_SILVER];
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const hitPlane = new THREE.Plane();
        const camDir = new THREE.Vector3();
        const hitPt = new THREE.Vector3();
        let cursor = 0;

        function projectScreenToPlane(cx, cy, outVec) {
            ndc.x = (cx / width) * 2 - 1;
            ndc.y = -(cy / height) * 2 + 1;
            raycaster.setFromCamera(ndc, camera);
            camera.getWorldDirection(camDir);
            hitPlane.setFromNormalAndCoplanarPoint(camDir, orbitTarget);
            if (!raycaster.ray.intersectPlane(hitPlane, outVec)) outVec.copy(orbitTarget);
        }

        function emitAtScreen(cx, cy) {
            projectScreenToPlane(cx, cy, hitPt);
            sharedUniforms.uWaveOrigin.value.copy(hitPt);
            sharedUniforms.uWaveTime.value = 0.0;
            if (!meteor.active) launchMeteor();

            const burstN = isMobile ? 32 : 48;
            for (let k = 0; k < burstN; k++) {
                const idx = cursor;
                cursor = (cursor + 1) % poolSize;
                const u = Math.random() * 2 - 1;
                const th = Math.random() * Math.PI * 2;
                const s = Math.sqrt(Math.max(0, 1 - u * u));
                const sp = 6.0 + Math.random() * 14.5;
                const i3 = idx * 3;
                fPos[i3] = hitPt.x; fPos[i3 + 1] = hitPt.y; fPos[i3 + 2] = hitPt.z;
                fVel[i3] = s * Math.cos(th) * sp;
                fVel[i3 + 1] = u * sp;
                fVel[i3 + 2] = s * Math.sin(th) * sp;
                const c = pal[k % pal.length];
                fCol[i3] = c.r; fCol[i3 + 1] = c.g; fCol[i3 + 2] = c.b;
                fSz[idx] = 1.6 + Math.random() * 2.1;
                fMaxLife[idx] = 1.0 + Math.random() * 0.55;
                fLife[idx] = 1.0;
            }
            fGeo.attributes.position.needsUpdate = true;
            fGeo.attributes.aColor.needsUpdate = true;
            fGeo.attributes.aSize.needsUpdate = true;
            fGeo.attributes.aLife.needsUpdate = true;
        }

        return {
            projectScreenToPlane: projectScreenToPlane,
            emitAtScreen: emitAtScreen,
            launchMeteor: launchMeteor,
            update: function (dt) {
                if (!meteor.active) {
                    meteor.cooldown -= dt;
                    if (meteor.cooldown <= 0) {
                        launchMeteor();
                        meteor.cooldown = 6.0 + Math.random() * 6.0;
                    }
                } else {
                    meteor.elapsed += dt;
                    const t = meteor.elapsed / meteor.duration;
                    if (t >= 1) {
                        meteor.active = false;
                        tMat.uniforms.uOpacity.value = 0;
                    } else {
                        const head = meteor.elapsed * meteor.speed;
                        const arr = tGeo.attributes.position.array;
                        for (let i = 0; i < trailCount; i++) {
                            const d = Math.max(0, head - (i / (trailCount - 1)) * meteor.tail);
                            const i3 = i * 3;
                            arr[i3] = meteor.start.x + meteor.dir.x * d;
                            arr[i3 + 1] = meteor.start.y + meteor.dir.y * d;
                            arr[i3 + 2] = meteor.start.z + meteor.dir.z * d;
                        }
                        tGeo.attributes.position.needsUpdate = true;
                        tMat.uniforms.uOpacity.value = Math.min(1, t / 0.16) * Math.min(1, (1 - t) / 0.3);
                    }
                }

                let dirty = false;
                const drag = Math.exp(-2.6 * dt);
                for (let i = 0; i < poolSize; i++) {
                    if (fLife[i] <= 0) continue;
                    dirty = true;
                    fLife[i] = Math.max(0, fLife[i] - dt / fMaxLife[i]);
                    const i3 = i * 3;
                    fVel[i3] *= drag; fVel[i3 + 1] *= drag; fVel[i3 + 2] *= drag;
                    fPos[i3] += fVel[i3] * dt;
                    fPos[i3 + 1] += fVel[i3 + 1] * dt;
                    fPos[i3 + 2] += fVel[i3 + 2] * dt;
                }
                if (dirty) {
                    fGeo.attributes.position.needsUpdate = true;
                    fGeo.attributes.aLife.needsUpdate = true;
                }
            }
        };
    }

    const celestialFx = createShootingStarAndFlares();

    // ============================================
    // 四幕星尘丝滑变形控制器
    // ============================================
    const morphState = {
        currentChapter: 0,
        progress: 0.0,
        duration: 1.8,
        autoTimer: 0,
        autoInterval: 11.5
    };

    const chapterPills = chapterBar ? Array.from(chapterBar.querySelectorAll('.chapter-pill')) : [];

    function syncChapterPills(idx) {
        for (let i = 0; i < chapterPills.length; i++) {
            chapterPills[i].classList.toggle('is-active', i === idx);
        }
    }

    function morphToChapter(nextIdx, isManual) {
        const targetIdx = ((nextIdx % formations.length) + formations.length) % formations.length;
        if (targetIdx === morphState.currentChapter && morphState.progress >= 0.99) {
            sharedUniforms.uWaveOrigin.value.set(0, 1.2, 0);
            sharedUniforms.uWaveTime.value = 0.0;
            return;
        }

        const curT = Math.min(1, morphState.progress);
        const ease = 1 - Math.pow(1 - curT, 3);
        const fPos = fromPosAttr.array;
        const tPos = toPosAttr.array;
        const fCol = fromColAttr.array;
        const tCol = toColAttr.array;
        const nextForm = formations[targetIdx];

        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
            fPos[i] = fPos[i] + (tPos[i] - fPos[i]) * ease;
            fCol[i] = fCol[i] + (tCol[i] - fCol[i]) * ease;
            tPos[i] = nextForm.pos[i];
            tCol[i] = nextForm.col[i];
        }
        fromPosAttr.needsUpdate = true;
        toPosAttr.needsUpdate = true;
        fromColAttr.needsUpdate = true;
        toColAttr.needsUpdate = true;

        morphState.currentChapter = targetIdx;
        morphState.progress = 0.0;
        morphState.duration = 2.05;
        morphState.autoTimer = isManual ? -6.0 : 0;
        syncChapterPills(targetIdx);

        if (targetIdx === 2) {
            orbit.targetTheta = Math.round(orbit.targetTheta / (Math.PI * 2)) * (Math.PI * 2);
            orbit.targetPhi = 1.50;
        }
        celestialFx.launchMeteor();
    }

    chapterPills.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            maybeUnlockMusicOnGesture();
            fadeHintOnce();
            const idx = parseInt(btn.getAttribute('data-chapter'), 10);
            if (!isNaN(idx)) morphToChapter(idx, true);
        });
    });

    // ============================================
    // 统一指针交互（360° 巡游、双指缩放、实时悬停磁力星辉、轻点引力波）
    // ============================================
    const activePointers = new Map();
    const hoverWorldTarget = new THREE.Vector3(0, 999, 0);
    let hoverActiveTarget = 0;
    let downPos = null;
    let downTime = 0;
    let movedDist = 0;
    let lastPinch = null;
    let hintFaded = false;

    function fadeHintOnce() {
        if (!hintFaded && hintEl) {
            hintFaded = true;
            hintEl.classList.add('is-faded');
        }
    }

    function pinchDist() {
        const pts = Array.from(activePointers.values());
        return pts.length < 2 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    canvas.addEventListener('pointermove', function (e) {
        if (!isMobile && !orbit.isDragging) {
            celestialFx.projectScreenToPlane(e.clientX, e.clientY, hoverWorldTarget);
            hoverActiveTarget = 1.0;
        }
        if (!activePointers.has(e.pointerId)) return;
        const prev = activePointers.get(e.pointerId);
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 1) {
            movedDist += Math.hypot(dx, dy);
            const rotScale = isMobile ? 0.0068 : 0.0055;
            orbit.targetTheta -= dx * rotScale;
            orbit.targetPhi = Math.max(orbit.minPhi, Math.min(orbit.maxPhi, orbit.targetPhi - dy * rotScale));
            orbit.lastInteractTime = sharedUniforms.uTime.value;
        } else if (activePointers.size === 2) {
            const d = pinchDist();
            if (lastPinch !== null && lastPinch > 0) {
                orbit.targetRadius = Math.max(orbit.minRadius, Math.min(orbit.maxRadius, orbit.targetRadius + (lastPinch - d) * 0.24));
                orbit.lastInteractTime = sharedUniforms.uTime.value;
            }
            lastPinch = d;
        }
    });

    canvas.addEventListener('pointerleave', function () {
        hoverActiveTarget = 0.0;
    });

    canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        maybeUnlockMusicOnGesture();
        fadeHintOnce();

        try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size === 1) {
            orbit.isDragging = true;
            hoverActiveTarget = 0.0;
            canvas.classList.add('is-dragging');
            downPos = { x: e.clientX, y: e.clientY };
            downTime = performance.now();
            movedDist = 0;
            lastPinch = null;
        } else if (activePointers.size === 2) {
            downPos = null;
            lastPinch = pinchDist();
        }
    });

    function onPointerEnd(e, isCancel) {
        if (!activePointers.has(e.pointerId)) return;
        const wasSingle = activePointers.size === 1;
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) lastPinch = null;
        if (activePointers.size === 0) {
            orbit.isDragging = false;
            canvas.classList.remove('is-dragging');
            if (!isCancel && wasSingle && downPos) {
                const dur = performance.now() - downTime;
                const thr = e.pointerType === 'touch' ? 10 : 6;
                if (movedDist < thr && dur < 380) {
                    celestialFx.emitAtScreen(e.clientX, e.clientY);
                }
            }
            downPos = null;
            orbit.lastInteractTime = sharedUniforms.uTime.value;
        }
    }

    canvas.addEventListener('pointerup', function (e) { onPointerEnd(e, false); });
    canvas.addEventListener('pointercancel', function (e) { onPointerEnd(e, true); });

    canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        orbit.targetRadius = Math.max(orbit.minRadius, Math.min(orbit.maxRadius, orbit.targetRadius + e.deltaY * 0.05));
        orbit.lastInteractTime = sharedUniforms.uTime.value;
    }, { passive: false });

    // ============================================
    // 重置视角 & 高清深空星穹贺卡导出
    // ============================================
    if (resetBtn) {
        resetBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            orbit.targetTheta = 0.24;
            orbit.targetPhi = 1.44;
            orbit.targetRadius = computeDefaultRadius(width, height);
            orbit.lastInteractTime = sharedUniforms.uTime.value;
            sharedUniforms.uWaveOrigin.value.set(0, 1.2, 0);
            sharedUniforms.uWaveTime.value = 0.0;
        });
    }

    function exportCosmosCard() {
        renderer.render(scene, camera);
        const src = renderer.domElement;
        const maxSide = 2200;
        const scale = Math.min(1, maxSide / Math.max(src.width, src.height));
        const outW = Math.max(1, Math.round(src.width * scale));
        const outH = Math.max(1, Math.round(src.height * scale));

        const card = document.createElement('canvas');
        card.width = outW;
        card.height = outH;
        const c = card.getContext('2d');
        if (!c) return;

        const bg = c.createRadialGradient(outW * 0.5, outH * 0.44, outW * 0.02, outW * 0.5, outH * 0.46, Math.max(outW, outH) * 0.74);
        bg.addColorStop(0, '#091736');
        bg.addColorStop(0.54, '#040b1d');
        bg.addColorStop(1, '#01040c');
        c.fillStyle = bg;
        c.fillRect(0, 0, outW, outH);

        c.drawImage(src, 0, 0, outW, outH);

        const minDim = Math.min(outW, outH);
        const pad = Math.round(minDim * 0.032);
        c.strokeStyle = 'rgba(154, 212, 255, 0.28)';
        c.lineWidth = Math.max(1, Math.round(minDim * 0.0018));
        c.strokeRect(pad, pad, outW - pad * 2, outH - pad * 2);

        const subFont = Math.round(Math.max(14, minDim * 0.022));
        const mainFont = Math.round(Math.max(19, minDim * 0.03));
        const subY = outH - pad - mainFont * 2.15;
        const mainY = outH - pad - mainFont * 0.95;

        c.save();
        c.textAlign = 'center';
        c.textBaseline = 'middle';

        const topFont = Math.round(Math.max(13, minDim * 0.019));
        c.font = '400 ' + topFont + 'px "Songti SC", "PingFang SC", serif';
        c.fillStyle = 'rgba(255, 224, 168, 0.88)';
        c.fillText('✦  ' + CHAPTER_NAMES[morphState.currentChapter] + ' · 相爱第 ' + getDaysTogether() + ' 天  ✦', outW * 0.5, pad + topFont * 2.1);

        c.font = 'italic 400 ' + subFont + 'px "Cormorant Garamond", Georgia, serif';
        c.fillStyle = '#bfe2ff';
        c.shadowColor = 'rgba(90, 178, 255, 0.55)';
        c.shadowBlur = Math.round(subFont * 0.65);
        c.fillText(subtitleLabel, outW * 0.5, subY);

        const text = blessingEl ? blessingEl.textContent.trim() : STAR_QUOTES[0];
        c.font = '500 ' + mainFont + 'px "Songti SC", "PingFang SC", serif';
        c.fillStyle = '#f6faff';
        c.shadowColor = 'rgba(102, 194, 255, 0.52)';
        c.shadowBlur = Math.round(mainFont * 0.65);
        c.fillText(text, outW * 0.5, mainY);
        c.restore();

        const saveUrl = function (url, revoke) {
            const link = document.createElement('a');
            link.download = 'valentine-cosmos-' + displayYear + '.png';
            link.href = url;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        };
        if (card.toBlob) {
            card.toBlob(function (blob) { if (blob) saveUrl(URL.createObjectURL(blob), true); }, 'image/png');
        } else {
            saveUrl(card.toDataURL('image/png'), false);
        }

        if (exportBtn) {
            exportBtn.classList.add('is-saved');
            setTimeout(function () { exportBtn.classList.remove('is-saved'); }, 900);
        }
    }

    if (exportBtn) {
        exportBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            exportCosmosCard();
        });
    }

    // ============================================
    // 窗口自适应与主渲染循环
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
        const nextDef = computeDefaultRadius(width, height);
        orbit.maxRadius = Math.max(132, nextDef * 1.4);
        if (nowPortrait !== prevPortrait) {
            prevPortrait = nowPortrait;
            orbit.targetRadius = nextDef;
        }
    });

    function computeHeartbeat(t) {
        const phase = (t % 1.38) / 1.38;
        const b1 = Math.exp(-Math.pow((phase - 0.14) / 0.055, 2));
        const b2 = Math.exp(-Math.pow((phase - 0.29) / 0.068, 2)) * 0.62;
        return b1 + b2;
    }

    let lastTime = performance.now();
    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const elapsed = sharedUniforms.uTime.value + dt;
        sharedUniforms.uTime.value = elapsed;

        if (morphState.progress < 1.0) {
            morphState.progress = Math.min(1.0, morphState.progress + dt / morphState.duration);
        } else {
            morphState.autoTimer += dt;
            if (morphState.autoTimer >= morphState.autoInterval && !orbit.isDragging) {
                morphToChapter(morphState.currentChapter + 1, false);
            }
        }
        sharedUniforms.uMorph.value = morphState.progress;

        const morphGlow = Math.sin(morphState.progress * Math.PI) * 0.18;
        const waveGlow = sharedUniforms.uWaveTime.value < 2.2 ? (1 - sharedUniforms.uWaveTime.value / 2.2) * 0.15 : 0;
        constellationMat.opacity = 0.12 + 0.03 * Math.sin(elapsed * 1.4) + morphGlow + waveGlow;

        if (sharedUniforms.uWaveTime.value < 2.5) {
            sharedUniforms.uWaveTime.value += dt;
        }

        // 平滑插值悬停磁力星辉
        sharedUniforms.uCursorWorld.value.lerp(hoverWorldTarget, 1 - Math.exp(-9.0 * dt));
        sharedUniforms.uCursorActive.value += (hoverActiveTarget - sharedUniforms.uCursorActive.value) * (1 - Math.exp(-6.0 * dt));

        const bass = sampleBass(elapsed, dt);
        sharedUniforms.uBass.value = bass;
        const pulse = (morphState.currentChapter === 0 || morphState.currentChapter === 3)
            ? computeHeartbeat(elapsed) * 0.85
            : 0.18 * Math.sin(elapsed * 1.6);
        sharedUniforms.uPulse.value = pulse;

        updateFocalFlares(dt, elapsed, morphState.currentChapter, pulse);

        if (!orbit.isDragging && (elapsed - orbit.lastInteractTime) > 1.8) {
            if (morphState.currentChapter === 2) {
                const base = Math.round(orbit.targetTheta / (Math.PI * 2)) * (Math.PI * 2);
                orbit.targetTheta = base + Math.sin(elapsed * 0.55) * 0.22;
            } else {
                orbit.targetTheta += 0.22 * dt;
            }
        }

        const damp = 1 - Math.exp(-7.0 * dt);
        orbit.theta += (orbit.targetTheta - orbit.theta) * damp;
        orbit.phi += (orbit.targetPhi - orbit.phi) * damp;
        orbit.radius += (orbit.targetRadius - orbit.radius) * damp;
        updateCamera();

        celestialFx.update(dt);
        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
})();
