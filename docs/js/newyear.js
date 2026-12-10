/**
 * New Year Scene · Our Love Story
 * 纯原生 HTML5 2D Canvas 跨年烟花与粒子年份演出（零外部 CDN 依赖）
 *
 * 视觉与交互构成：
 * 1. Dual-Layer Firework Show - 双层丝滑拖尾画布 + 5 种礼花弹（Willow / Chrysanthemum / Double Ring / Crackle / Heart）
 * 2. Sky Glow                 - 烟花绽放时柔和映亮深邃夜空
 * 3. Particle Numeral         - 10 秒跨年粒子变形倒数（10 → 1）与零点新年份（如 2027）星尘聚合
 * 4. Horizon Reflection       - 底部微波湖面实时倒映烟花与星辉
 * 5. Audio & Synth            - Kevin MacLeod《Heartwarming》配乐 + Web Audio 烟花/零点钟声合成（严格尊重静音边界）
 * 6. Holiday Card Export      - 一键导出包含夜空、烟花、年份、湖面倒影与祝福语的高清贺卡图
 */

(function () {
    'use strict';

    const canvas = document.getElementById('newyearCanvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (!canvas || !ctx) return;

    const replayBtn = document.getElementById('replayCountdown');
    const exportBtn = document.getElementById('exportCard');
    const audioBtn = document.getElementById('toggleAudio');
    const musicEl = document.getElementById('newyearMusic');
    const subtitleEl = document.getElementById('phaseSubtitle');
    const countdownPanelEl = document.getElementById('countdownPanel');
    const countdownTargetEl = document.getElementById('countdownTarget');
    const cdDaysEl = document.getElementById('cdDays');
    const cdHoursEl = document.getElementById('cdHours');
    const cdMinutesEl = document.getElementById('cdMinutes');
    const cdSecondsEl = document.getElementById('cdSeconds');
    const blessingEl = document.getElementById('blessingText');
    const hintEl = document.getElementById('interactionHint');

    // ============================================
    // 设备与性能自适应参数
    // ============================================
    const isMobile = window.innerWidth < 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const CONFIG = {
        horizonRatio: 0.81,
        starCount: isMobile ? 95 : 170,
        maxSparks: isMobile ? 950 : 1800,
        numeralParticleLimit: isMobile ? 680 : 1150,
        ambientDustCount: isMobile ? 36 : 64,
        blessingCountdown: '倒数每一秒，只为和你奔赴下一个四季',
        blessingCelebration: '岁末将至，敬颂冬绥；新年伊始，唯愿与你岁岁常欢愉'
    };

    // 宝石级多彩跨年光谱（黑金底色上高饱和通透显色）
    const PALETTES = [
        { name: 'champagne', primary: [255, 208, 76], secondary: [255, 240, 168], glow: [242, 186, 72] },
        { name: 'roseGold', primary: [255, 86, 152], secondary: [255, 202, 218], glow: [235, 92, 148] },
        { name: 'rubyCoral', primary: [255, 72, 86], secondary: [255, 198, 96], glow: [240, 82, 76] },
        { name: 'sapphireCyan', primary: [62, 214, 255], secondary: [188, 246, 255], glow: [64, 192, 245] },
        { name: 'amethyst', primary: [192, 108, 255], secondary: [255, 174, 238], glow: [176, 98, 242] },
        { name: 'emeraldMint', primary: [68, 238, 164], secondary: [204, 255, 224], glow: [62, 214, 148] },
        { name: 'sunsetOrange', primary: [255, 134, 64], secondary: [255, 226, 118], glow: [245, 136, 68] },
        { name: 'auroraBlue', primary: [92, 156, 255], secondary: [255, 222, 126], glow: [96, 150, 240] },
        { name: 'orchidMagenta', primary: [255, 78, 212], secondary: [132, 224, 255], glow: [236, 86, 204] },
        { name: 'rainbow', primary: [255, 196, 92], secondary: [128, 228, 255], glow: [220, 160, 240], rainbow: true }
    ];

    function hslToRgb(h, s, l) {
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;
        let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return [
            Math.round((r + m) * 255),
            Math.round((g + m) * 255),
            Math.round((b + m) * 255)
        ];
    }

    function pickContrastingPalette(excludeName) {
        const candidates = PALETTES.filter(function (p) { return p.name !== excludeName && !p.rainbow; });
        return candidates[Math.floor(Math.random() * candidates.length)];
    }

    // ============================================
    // 画布尺寸与双层流光离屏画布
    // ============================================
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);
    let horizonY = Math.round(height * CONFIG.horizonRatio);

    const trailsCanvas = document.createElement('canvas');
    const tCtx = trailsCanvas.getContext('2d');

    const glyphCanvas = document.createElement('canvas');
    const gCtx = glyphCanvas.getContext('2d', { willReadFrequently: true });

    function resizeCanvases() {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);
        horizonY = Math.round(height * CONFIG.horizonRatio);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        trailsCanvas.width = canvas.width;
        trailsCanvas.height = canvas.height;
        tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        tCtx.clearRect(0, 0, width, height);

        initStars();
        initAmbientDust();
        if (particleNumeral.currentText) {
            particleNumeral.setText(particleNumeral.currentText, false);
        }
    }

    // ============================================
    // 动态年份与双阶段状态机
    // ============================================
    const initNow = new Date();
    const targetYear = initNow.getMonth() === 11 ? initNow.getFullYear() + 1 : initNow.getFullYear();
    const targetMidnightMs = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();

    const phaseState = {
        mode: 'countdown', // 'countdown' | 'finale' | 'celebration'
        isReplaying: false,
        replayCelebrationHold: false,
        replayRemainingSec: 0,
        lastDisplayedSecond: -1,
        celebrationBurstTimer: 0,
        countdownText: { d: '00', h: '00', m: '00', s: '00' }
    };

    if (countdownTargetEl) {
        countdownTargetEl.textContent = '距离 ' + targetYear + ' 年还有';
    }

    function pad2(n) {
        return n < 10 ? '0' + n : String(n);
    }

    function applyPhaseUI(mode) {
        if (subtitleEl) {
            subtitleEl.textContent = mode === 'celebration' ? 'Happy New Year' : ('Countdown to ' + targetYear);
        }
        if (blessingEl) {
            blessingEl.textContent = mode === 'celebration' ? CONFIG.blessingCelebration : CONFIG.blessingCountdown;
        }
        if (countdownPanelEl) {
            if (mode === 'countdown') {
                countdownPanelEl.classList.remove('is-hidden');
            } else {
                countdownPanelEl.classList.add('is-hidden');
            }
        }
        if (replayBtn) {
            if (phaseState.isReplaying) {
                replayBtn.classList.add('is-active');
            } else {
                replayBtn.classList.remove('is-active');
            }
        }
    }

    // ============================================
    // 音频控制（配乐 + Web Audio 柔和烟花/零点钟声，严格尊重手动静音）
    // ============================================
    const audioState = {
        isEnabled: false,
        userExplicitlyMuted: false,
        ctx: null,
        noiseBuffer: null,
        lastBurstSoundTime: 0
    };

    function syncAudioButton() {
        if (!audioBtn) return;
        if (audioState.isEnabled) {
            audioBtn.classList.remove('music-off');
            audioBtn.setAttribute('aria-pressed', 'true');
        } else {
            audioBtn.classList.add('music-off');
            audioBtn.setAttribute('aria-pressed', 'false');
        }
    }

    function ensureWebAudio() {
        if (audioState.ctx) {
            if (audioState.ctx.state === 'suspended') {
                audioState.ctx.resume().catch(function () {});
            }
            return audioState.ctx;
        }
        const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextCtor) return null;
        try {
            const ac = new AudioContextCtor();
            audioState.ctx = ac;
            // 预生成 1.2 秒白噪声缓冲用于烟花轻柔爆裂合成
            const len = Math.floor(ac.sampleRate * 1.2);
            const buf = ac.createBuffer(1, len, ac.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            audioState.noiseBuffer = buf;
            return ac;
        } catch (_err) {
            return null;
        }
    }

    function enableAudio(fromGesture) {
        if (audioState.userExplicitlyMuted && !fromGesture) return;
        if (fromGesture) {
            ensureWebAudio();
        }
        if (!musicEl) {
            audioState.isEnabled = Boolean(audioState.ctx);
            syncAudioButton();
            return;
        }
        musicEl.volume = 0.42;
        const p = musicEl.play();
        if (p && typeof p.then === 'function') {
            p.then(function () {
                audioState.isEnabled = true;
                syncAudioButton();
            }).catch(function () {
                // 即使 mp3 暂不可用，若用户手势触发且 Web Audio 已就绪仍可开启音效
                audioState.isEnabled = Boolean(fromGesture && audioState.ctx);
                syncAudioButton();
            });
        } else {
            audioState.isEnabled = !musicEl.paused;
            syncAudioButton();
        }
    }

    function muteAudioByUser() {
        audioState.userExplicitlyMuted = true;
        audioState.isEnabled = false;
        if (musicEl) {
            musicEl.pause();
        }
        syncAudioButton();
    }

    function toggleAudio() {
        if (audioState.isEnabled) {
            muteAudioByUser();
        } else {
            audioState.userExplicitlyMuted = false;
            enableAudio(true);
        }
    }

    function maybeUnlockAudioOnGesture() {
        if (!audioState.isEnabled && !audioState.userExplicitlyMuted) {
            enableAudio(true);
        } else if (audioState.isEnabled && audioState.ctx && audioState.ctx.state === 'suspended') {
            audioState.ctx.resume().catch(function () {});
        }
    }

    // Web Audio 柔和烟花绽放音效
    function playFireworkBurstSound(isBig, isCrackle) {
        if (!audioState.isEnabled || audioState.userExplicitlyMuted) return;
        const ac = audioState.ctx;
        if (!ac || ac.state !== 'running' || !audioState.noiseBuffer) return;

        const nowSec = ac.currentTime;
        if (nowSec - audioState.lastBurstSoundTime < 0.09) return;
        audioState.lastBurstSoundTime = nowSec;

        try {
            // 1. 远景低频柔和轰鸣
            const src = ac.createBufferSource();
            src.buffer = audioState.noiseBuffer;

            const filter = ac.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(isBig ? 420 : 320, nowSec);
            filter.frequency.exponentialRampToValueAtTime(75, nowSec + (isBig ? 0.52 : 0.36));

            const gain = ac.createGain();
            const peak = isBig ? 0.11 : 0.065;
            gain.gain.setValueAtTime(0.001, nowSec);
            gain.gain.linearRampToValueAtTime(peak, nowSec + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0008, nowSec + (isBig ? 0.62 : 0.42));

            src.connect(filter);
            filter.connect(gain);
            gain.connect(ac.destination);
            src.start(nowSec);
            src.stop(nowSec + 0.7);

            // 2. 细碎星闪噼啪点缀
            if (isCrackle) {
                const cSrc = ac.createBufferSource();
                cSrc.buffer = audioState.noiseBuffer;
                const bp = ac.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(3200, nowSec + 0.12);
                bp.Q.value = 2.4;

                const cGain = ac.createGain();
                cGain.gain.setValueAtTime(0.0001, nowSec + 0.12);
                cGain.gain.linearRampToValueAtTime(0.025, nowSec + 0.17);
                cGain.gain.exponentialRampToValueAtTime(0.0005, nowSec + 0.55);

                cSrc.connect(bp);
                bp.connect(cGain);
                cGain.connect(ac.destination);
                cSrc.start(nowSec + 0.12);
                cSrc.stop(nowSec + 0.6);
            }
        } catch (_err) {
            // 静默忽略音频节点异常
        }
    }

    // 10 秒倒数清脆星铃音
    function playCountdownTickSound(sec) {
        if (!audioState.isEnabled || audioState.userExplicitlyMuted) return;
        const ac = audioState.ctx;
        if (!ac || ac.state !== 'running') return;
        try {
            const nowSec = ac.currentTime;
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            const freq = sec <= 3 ? 880 : 660;
            osc.frequency.setValueAtTime(freq, nowSec);
            gain.gain.setValueAtTime(0.0008, nowSec);
            gain.gain.linearRampToValueAtTime(sec <= 3 ? 0.08 : 0.055, nowSec + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0005, nowSec + 0.36);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(nowSec);
            osc.stop(nowSec + 0.4);
        } catch (_err) {}
    }

    // 零点温暖金色钟声和弦
    function playMidnightChimeSound() {
        if (!audioState.isEnabled || audioState.userExplicitlyMuted) return;
        const ac = audioState.ctx;
        if (!ac || ac.state !== 'running') return;
        try {
            const nowSec = ac.currentTime;
            const freqs = [261.63, 392.0, 523.25, 659.25, 783.99];
            for (let i = 0; i < freqs.length; i++) {
                const osc = ac.createOscillator();
                const gain = ac.createGain();
                osc.type = i === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(freqs[i], nowSec + i * 0.04);
                const amp = 0.055 / (1 + i * 0.35);
                gain.gain.setValueAtTime(0.0005, nowSec + i * 0.04);
                gain.gain.linearRampToValueAtTime(amp, nowSec + i * 0.04 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0004, nowSec + 2.4);
                osc.connect(gain);
                gain.connect(ac.destination);
                osc.start(nowSec + i * 0.04);
                osc.stop(nowSec + 2.5);
            }
        } catch (_err) {}
    }

    if (audioBtn) {
        audioBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleAudio();
        });
    }

    if (musicEl) {
        musicEl.addEventListener('pause', function () {
            if (audioState.userExplicitlyMuted) {
                audioState.isEnabled = false;
                syncAudioButton();
            }
        });
    }

    // 尝试静默自动播放（若被浏览器策略拦截则等待首次交互唤醒）
    enableAudio(false);

    // ============================================
    // 深空繁星、氛围金尘与 Sky Glow
    // ============================================
    let stars = [];
    let ambientDust = [];
    const skyGlow = { r: 242, g: 192, b: 92, alpha: 0, x: 0.5, y: 0.32 };

    function initStars() {
        stars = [];
        for (let i = 0; i < CONFIG.starCount; i++) {
            const tintRoll = Math.random();
            stars.push({
                x: Math.random() * width,
                y: Math.random() * (horizonY * 0.96),
                r: 0.55 + Math.pow(Math.random(), 2.2) * 1.45,
                phase: Math.random() * Math.PI * 2,
                speed: 0.7 + Math.random() * 1.8,
                color: tintRoll < 0.25 ? '#ffe7b3' : (tintRoll < 0.55 ? '#d9e8ff' : '#ffffff')
            });
        }
    }

    function initAmbientDust() {
        ambientDust = [];
        for (let i = 0; i < CONFIG.ambientDustCount; i++) {
            ambientDust.push({
                x: Math.random() * width,
                y: Math.random() * horizonY,
                vy: -(6 + Math.random() * 12),
                vx: (Math.random() - 0.5) * 6,
                r: 0.8 + Math.random() * 1.4,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    function boostSkyGlow(x, y, rgb, strength) {
        const clamped = Math.min(0.28, skyGlow.alpha + strength);
        const mix = strength / Math.max(clamped, 0.001);
        skyGlow.r = skyGlow.r * (1 - mix) + rgb[0] * mix;
        skyGlow.g = skyGlow.g * (1 - mix) + rgb[1] * mix;
        skyGlow.b = skyGlow.b * (1 - mix) + rgb[2] * mix;
        skyGlow.x = x / Math.max(width, 1);
        skyGlow.y = y / Math.max(height, 1);
        skyGlow.alpha = clamped;
    }

    // ============================================
    // Particle Numeral - 金色星尘粒子数字聚散（10..1 → 2027）
    // ============================================
    const particleNumeral = {
        particles: [],
        currentText: '',
        visibleAlpha: 0,
        targetAlpha: 0,
        pulse: 0,

        sampleTextTargets: function (text) {
            const cw = Math.max(240, Math.min(820, Math.round(width * 0.86)));
            const ch = Math.max(140, Math.min(320, Math.round(horizonY * 0.44)));
            glyphCanvas.width = cw;
            glyphCanvas.height = ch;

            gCtx.clearRect(0, 0, cw, ch);
            const isSingleOrDouble = text.length <= 2;
            const fontSize = isSingleOrDouble
                ? Math.round(Math.min(ch * 0.84, cw * 0.46))
                : Math.round(Math.min(ch * 0.72, cw / (text.length * 0.68)));

            gCtx.font = '600 ' + fontSize + 'px "Cormorant Garamond", "Baskerville", "Georgia", "PingFang SC", serif';
            gCtx.textAlign = 'center';
            gCtx.textBaseline = 'middle';
            gCtx.fillStyle = '#ffffff';
            gCtx.fillText(text, cw * 0.5, ch * 0.52);

            const img = gCtx.getImageData(0, 0, cw, ch).data;
            const rawPoints = [];
            const step = isMobile ? 4 : 3;

            const originX = (width - cw) * 0.5;
            const originY = horizonY * 0.43 - ch * 0.5;

            for (let y = 0; y < ch; y += step) {
                for (let x = 0; x < cw; x += step) {
                    const alpha = img[(y * cw + x) * 4 + 3];
                    if (alpha > 120) {
                        rawPoints.push({
                            x: originX + x + (Math.random() - 0.5) * 1.4,
                            y: originY + y + (Math.random() - 0.5) * 1.4
                        });
                    }
                }
            }

            // 均匀抽样到目标粒子上限，兼顾高清晰度与 60fps
            const limit = CONFIG.numeralParticleLimit;
            if (rawPoints.length <= limit) return rawPoints;

            const sampled = [];
            const stride = rawPoints.length / limit;
            for (let i = 0; i < limit; i++) {
                sampled.push(rawPoints[Math.floor(i * stride)]);
            }
            return sampled;
        },

        setText: function (text, burstKick) {
            this.currentText = text;
            this.targetAlpha = text ? 1 : 0;
            this.pulse = burstKick ? 1.0 : 0.35;
            if (!text) return;

            const targets = this.sampleTextTargets(text);
            if (!targets.length) return;

            // 洗牌目标点，让粒子变形轨迹如星河汇聚般灵动
            for (let i = targets.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = targets[i];
                targets[i] = targets[j];
                targets[j] = tmp;
            }

            const centerX = width * 0.5;
            const centerY = horizonY * 0.43;

            while (this.particles.length < targets.length) {
                const ang = Math.random() * Math.PI * 2;
                const dist = 60 + Math.random() * Math.min(width, height) * 0.35;
                this.particles.push({
                    x: centerX + Math.cos(ang) * dist,
                    y: centerY + Math.sin(ang) * dist,
                    vx: 0,
                    vy: 0,
                    tx: centerX,
                    ty: centerY,
                    size: 0.85 + Math.random() * 1.15,
                    phase: Math.random() * Math.PI * 2,
                    tint: Math.random() < 0.25 ? [255, 246, 216] : (Math.random() < 0.72 ? [255, 208, 102] : [255, 174, 82]),
                    active: true
                });
            }

            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                if (i < targets.length) {
                    p.tx = targets[i].x;
                    p.ty = targets[i].y;
                    p.active = true;
                    if (burstKick) {
                        const a = Math.random() * Math.PI * 2;
                        const kick = 22 + Math.random() * 58;
                        p.vx += Math.cos(a) * kick;
                        p.vy += Math.sin(a) * kick;
                    }
                } else {
                    p.active = false;
                }
            }
        },

        updateAndDraw: function (targetCtx, dt, elapsed) {
            const alphaStep = 1 - Math.exp(-4.5 * dt);
            this.visibleAlpha += (this.targetAlpha - this.visibleAlpha) * alphaStep;
            this.pulse *= Math.exp(-4.0 * dt);

            if (this.visibleAlpha < 0.01) return;

            const spring = 17.5;
            const damping = Math.exp(-7.4 * dt);

            targetCtx.save();
            targetCtx.globalCompositeOperation = 'lighter';

            // 轻微金色背景光晕衬托数字轮廓
            const glowR = Math.min(width, horizonY) * (0.30 + this.pulse * 0.06);
            const aura = targetCtx.createRadialGradient(
                width * 0.5, horizonY * 0.43, glowR * 0.05,
                width * 0.5, horizonY * 0.43, glowR
            );
            aura.addColorStop(0, 'rgba(255, 204, 102, ' + (0.11 * this.visibleAlpha + this.pulse * 0.08).toFixed(3) + ')');
            aura.addColorStop(1, 'rgba(255, 204, 102, 0)');
            targetCtx.fillStyle = aura;
            targetCtx.fillRect(0, 0, width, horizonY);

            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                if (!p.active) continue;

                const driftX = Math.sin(elapsed * 1.45 + p.phase) * 0.9;
                const driftY = Math.cos(elapsed * 1.25 + p.phase * 1.3) * 0.9;
                const dx = (p.tx + driftX) - p.x;
                const dy = (p.ty + driftY) - p.y;

                p.vx = (p.vx + dx * spring * dt) * damping;
                p.vy = (p.vy + dy * spring * dt) * damping;
                p.x += p.vx * dt * 6.5;
                p.y += p.vy * dt * 6.5;

                const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 3.4 + p.phase * 2.0);
                const alpha = this.visibleAlpha * twinkle * 0.92;
                const sz = p.size * (1 + this.pulse * 0.16);

                // 外层柔光 + 高亮核心
                targetCtx.fillStyle = 'rgba(' + p.tint[0] + ',' + p.tint[1] + ',' + p.tint[2] + ',' + (alpha * 0.24).toFixed(3) + ')';
                targetCtx.beginPath();
                targetCtx.arc(p.x, p.y, sz * 1.75, 0, Math.PI * 2);
                targetCtx.fill();

                targetCtx.fillStyle = 'rgba(255, 248, 224, ' + alpha.toFixed(3) + ')';
                targetCtx.beginPath();
                targetCtx.arc(p.x, p.y, sz * 0.82, 0, Math.PI * 2);
                targetCtx.fill();
            }

            targetCtx.restore();
        }
    };

    // ============================================
    // Firework Show - 5 种礼花弹物理引擎
    // ============================================
    const rockets = [];
    const sparks = [];
    const flashRings = [];

    function pickPalette(preferredName) {
        if (preferredName) {
            for (let i = 0; i < PALETTES.length; i++) {
                if (PALETTES[i].name === preferredName) return PALETTES[i];
            }
        }
        return PALETTES[Math.floor(Math.random() * PALETTES.length)];
    }

    function launchRocket(targetX, targetY, shellType, paletteName) {
        const tx = Math.max(width * 0.08, Math.min(width * 0.92, targetX));
        const ty = Math.max(height * 0.1, Math.min(horizonY * 0.72, targetY));
        const startX = tx + (Math.random() - 0.5) * Math.min(130, width * 0.18);
        const startY = horizonY + 8;

        const flightTime = 0.68 + Math.random() * 0.28;
        const gravity = 280;
        const vx = (tx - startX) / flightTime;
        const vy = (ty - startY - 0.5 * gravity * flightTime * flightTime) / flightTime;

        const palette = pickPalette(paletteName);
        rockets.push({
            x: startX,
            y: startY,
            prevX: startX,
            prevY: startY,
            vx: vx,
            vy: vy,
            gravity: gravity,
            age: 0,
            flightTime: flightTime,
            shellType: shellType || pickRandomShellType(),
            palette: palette
        });
    }

    function pickRandomShellType() {
        const r = Math.random();
        if (r < 0.30) return 'willow';
        if (r < 0.58) return 'chrysanthemum';
        if (r < 0.76) return 'doubleRing';
        if (r < 0.90) return 'crackle';
        return 'heart';
    }

    function addSpark(opts) {
        if (sparks.length >= CONFIG.maxSparks) {
            sparks.shift();
        }
        sparks.push({
            x: opts.x,
            y: opts.y,
            prevX: opts.x,
            prevY: opts.y,
            vx: opts.vx,
            vy: opts.vy,
            drag: opts.drag,
            gravity: opts.gravity,
            life: opts.life,
            maxLife: opts.life,
            size: opts.size,
            rgb: opts.rgb,
            secondaryRgb: opts.secondaryRgb || opts.rgb,
            strobe: Boolean(opts.strobe),
            crackleChild: Boolean(opts.crackleChild),
            cracklePending: Boolean(opts.cracklePending),
            phase: Math.random() * Math.PI * 2
        });
    }

    function detonateShell(rocket) {
        const x = rocket.x;
        const y = rocket.y;
        const type = rocket.shellType;
        const pal = rocket.palette;
        const scale = Math.min(1.18, Math.max(0.68, Math.min(width, height) / 760));

        flashRings.push({
            x: x,
            y: y,
            radius: 6,
            maxRadius: (type === 'willow' ? 84 : 62) * scale,
            alpha: 0.38,
            rgb: pal.primary
        });

        boostSkyGlow(x, y, pal.glow, type === 'willow' ? 0.16 : 0.12);
        playFireworkBurstSound(type === 'willow' || type === 'chrysanthemum', type === 'crackle' || type === 'willow');

        if (type === 'willow') {
            // 垂柳：一半保留经典香槟金，一半采用彩金/蓝金/紫金渐变垂丝
            const count = isMobile ? 64 : 105;
            const useClassicGold = pal.name === 'champagne' || Math.random() < 0.45;
            const headColor = useClassicGold ? [255, 212, 92] : pal.primary;
            const tipColor = useClassicGold ? [238, 148, 46] : pal.secondary;
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
                const spd = (95 + Math.random() * 145) * scale;
                const sparkRgb = pal.rainbow ? hslToRgb((i / count) * 360, 0.95, 0.64) : headColor;
                addSpark({
                    x: x, y: y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 22 * scale,
                    drag: 0.945,
                    gravity: 96,
                    life: 1.85 + Math.random() * 0.9,
                    size: 1.45 + Math.random() * 1.0,
                    rgb: sparkRgb,
                    secondaryRgb: pal.rainbow ? [255, 216, 118] : tipColor,
                    strobe: Math.random() < 0.35
                });
            }
        } else if (type === 'chrysanthemum') {
            // 菊花流光：外瓣饱满撞色（支持彩虹环），内芯采用互补宝石色
            const outerCount = isMobile ? 56 : 92;
            const innerCount = isMobile ? 24 : 38;
            const innerPal = pickContrastingPalette(pal.name);
            for (let i = 0; i < outerCount; i++) {
                const ang = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
                const spd = (155 + Math.random() * 90) * scale;
                const outerRgb = pal.rainbow ? hslToRgb(((i / outerCount) * 360 + 20) % 360, 0.95, 0.62) : pal.primary;
                const outerSec = pal.rainbow ? hslToRgb(((i / outerCount) * 360 + 65) % 360, 0.92, 0.72) : pal.secondary;
                addSpark({
                    x: x, y: y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    drag: 0.962,
                    gravity: 122,
                    life: 1.15 + Math.random() * 0.55,
                    size: 1.55 + Math.random() * 0.85,
                    rgb: outerRgb,
                    secondaryRgb: outerSec,
                    strobe: Math.random() < 0.22
                });
            }
            for (let j = 0; j < innerCount; j++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (45 + Math.random() * 82) * scale;
                addSpark({
                    x: x, y: y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    drag: 0.955,
                    gravity: 110,
                    life: 0.95 + Math.random() * 0.45,
                    size: 1.35 + Math.random() * 0.7,
                    rgb: innerPal.primary,
                    secondaryRgb: innerPal.secondary
                });
            }
        } else if (type === 'doubleRing') {
            // 双环星环：外环与内环鲜明撞色（如 青蓝+暖金 / 紫罗兰+玫瑰粉 / 翡翠+珊瑚）
            const outerN = isMobile ? 42 : 64;
            const innerN = isMobile ? 26 : 40;
            const innerPal = pickContrastingPalette(pal.name);
            const tilt = (Math.random() - 0.5) * 0.7;
            const squash = 0.52 + Math.random() * 0.28;
            for (let i = 0; i < outerN; i++) {
                const a = (i / outerN) * Math.PI * 2;
                const rx = Math.cos(a) * 195 * scale;
                const ry = Math.sin(a) * 195 * scale * squash;
                const vx = rx * Math.cos(tilt) - ry * Math.sin(tilt);
                const vy = rx * Math.sin(tilt) + ry * Math.cos(tilt);
                const ringRgb = pal.rainbow ? hslToRgb((i / outerN) * 360, 0.95, 0.62) : pal.primary;
                addSpark({
                    x: x, y: y,
                    vx: vx, vy: vy,
                    drag: 0.96,
                    gravity: 90,
                    life: 1.2 + Math.random() * 0.35,
                    size: 1.65,
                    rgb: ringRgb,
                    secondaryRgb: pal.secondary
                });
            }
            for (let j = 0; j < innerN; j++) {
                const a = (j / innerN) * Math.PI * 2;
                const spd = 102 * scale;
                addSpark({
                    x: x, y: y,
                    vx: Math.cos(a) * spd,
                    vy: Math.sin(a) * spd,
                    drag: 0.955,
                    gravity: 95,
                    life: 1.05 + Math.random() * 0.3,
                    size: 1.5,
                    rgb: innerPal.primary,
                    secondaryRgb: innerPal.secondary,
                    strobe: true
                });
            }
        } else if (type === 'crackle') {
            // 星闪二次裂变：主瓣缤纷，尾端二次绽放撞色细碎闪星
            const count = isMobile ? 38 : 58;
            const tipPal = pickContrastingPalette(pal.name);
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
                const spd = (135 + Math.random() * 115) * scale;
                const cRgb = pal.rainbow ? hslToRgb((i / count) * 360, 0.95, 0.64) : pal.primary;
                addSpark({
                    x: x, y: y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    drag: 0.955,
                    gravity: 118,
                    life: 0.78 + Math.random() * 0.3,
                    size: 1.7,
                    rgb: cRgb,
                    secondaryRgb: tipPal.primary,
                    cracklePending: true
                });
            }
        } else {
            // Heart Shell：浪漫心形烟花（玫瑰粉金为主，偶现紫粉霓虹与珊瑚暖金渐变）
            const count = isMobile ? 52 : 76;
            const heartSpeed = 13.8 * scale;
            const heartStyle = Math.random();
            const heartMain = heartStyle < 0.55 ? [255, 86, 148] : (heartStyle < 0.8 ? [255, 92, 206] : [255, 110, 96]);
            const heartAccent = heartStyle < 0.55 ? [255, 208, 108] : (heartStyle < 0.8 ? [128, 224, 255] : [255, 224, 134]);
            for (let i = 0; i < count; i++) {
                const t = (i / count) * Math.PI * 2;
                const hx = 16 * Math.pow(Math.sin(t), 3);
                const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                addSpark({
                    x: x, y: y,
                    vx: hx * heartSpeed + (Math.random() - 0.5) * 9,
                    vy: hy * heartSpeed + (Math.random() - 0.5) * 9,
                    drag: 0.956,
                    gravity: 54,
                    life: 1.45 + Math.random() * 0.42,
                    size: 1.45 + Math.random() * 0.55,
                    rgb: i % 4 === 0 ? heartAccent : heartMain,
                    secondaryRgb: heartAccent,
                    strobe: i % 4 === 0
                });
            }
        }
    }

    function launchGrandMidnightSalvo() {
        const slots = [
            { rx: 0.16, ry: 0.28, type: 'willow', pal: 'champagne' },
            { rx: 0.32, ry: 0.21, type: 'chrysanthemum', pal: 'sapphireCyan' },
            { rx: 0.50, ry: 0.18, type: 'heart', pal: 'roseGold' },
            { rx: 0.68, ry: 0.21, type: 'doubleRing', pal: 'amethyst' },
            { rx: 0.84, ry: 0.28, type: 'chrysanthemum', pal: 'rainbow' },
            { rx: 0.26, ry: 0.34, type: 'crackle', pal: 'emeraldMint' },
            { rx: 0.74, ry: 0.34, type: 'crackle', pal: 'rubyCoral' }
        ];
        for (let i = 0; i < slots.length; i++) {
            (function (slot, delayMs) {
                setTimeout(function () {
                    launchRocket(width * slot.rx, horizonY * slot.ry, slot.type, slot.pal);
                }, delayMs);
            })(slots[i], i * 165);
        }
    }

    function updateAndDrawFireworks(dt, elapsed) {
        // 1. 渐隐拖尾画布（Firework_Simulator 核心丝滑残影手法）
        tCtx.save();
        tCtx.globalCompositeOperation = 'destination-out';
        tCtx.fillStyle = 'rgba(0, 0, 0, ' + Math.min(0.32, 1 - Math.pow(0.035, dt)).toFixed(3) + ')';
        tCtx.fillRect(0, 0, width, height);
        tCtx.restore();

        tCtx.save();
        // 使用 source-over 保留金/玫瑰/红的浓郁色彩饱和度，防止重叠过曝成纯白
        tCtx.globalCompositeOperation = 'source-over';
        tCtx.lineCap = 'round';

        // 2. 更新并绘制升空礼花弹
        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.prevX = r.x;
            r.prevY = r.y;
            r.age += dt;
            r.vy += r.gravity * dt;
            r.x += r.vx * dt;
            r.y += r.vy * dt;

            const rc = r.palette.primary;
            tCtx.strokeStyle = 'rgba(' + rc[0] + ',' + rc[1] + ',' + rc[2] + ', 0.85)';
            tCtx.lineWidth = 1.9;
            tCtx.beginPath();
            tCtx.moveTo(r.prevX, r.prevY);
            tCtx.lineTo(r.x, r.y);
            tCtx.stroke();

            tCtx.fillStyle = 'rgba(255, 250, 232, 0.95)';
            tCtx.beginPath();
            tCtx.arc(r.x, r.y, 1.9, 0, Math.PI * 2);
            tCtx.fill();

            if (r.age >= r.flightTime) {
                detonateShell(r);
                rockets.splice(i, 1);
            }
        }

        // 3. 更新并绘制爆炸火花与二次裂变
        const frameScale = dt * 60;
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.prevX = s.x;
            s.prevY = s.y;
            s.life -= dt;

            if (s.life <= 0) {
                if (s.cracklePending) {
                    const subCount = isMobile ? 4 : 5;
                    for (let k = 0; k < subCount; k++) {
                        const a = Math.random() * Math.PI * 2;
                        const sp = 30 + Math.random() * 68;
                        addSpark({
                            x: s.x, y: s.y,
                            vx: Math.cos(a) * sp,
                            vy: Math.sin(a) * sp,
                            drag: 0.92,
                            gravity: 90,
                            life: 0.28 + Math.random() * 0.24,
                            size: 1.2,
                            rgb: s.secondaryRgb,
                            secondaryRgb: [255, 244, 198],
                            strobe: true,
                            crackleChild: true
                        });
                    }
                }
                sparks.splice(i, 1);
                continue;
            }

            const dragPow = Math.pow(s.drag, frameScale);
            s.vx *= dragPow;
            s.vy = s.vy * dragPow + s.gravity * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;

            if (s.y > horizonY + 4) {
                sparks.splice(i, 1);
                continue;
            }

            const ratio = Math.max(0, s.life / s.maxLife);
            let alpha = Math.pow(ratio, 0.72);
            if (s.strobe && ratio < 0.65) {
                alpha *= (0.35 + 0.65 * Math.abs(Math.sin(elapsed * 26 + s.phase)));
            }

            const cr = Math.round(s.rgb[0] * ratio + s.secondaryRgb[0] * (1 - ratio));
            const cg = Math.round(s.rgb[1] * ratio + s.secondaryRgb[1] * (1 - ratio));
            const cb = Math.round(s.rgb[2] * ratio + s.secondaryRgb[2] * (1 - ratio));

            tCtx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (alpha * 0.92).toFixed(3) + ')';
            tCtx.lineWidth = Math.max(0.7, s.size * (0.4 + 0.6 * ratio));
            tCtx.beginPath();
            tCtx.moveTo(s.prevX, s.prevY);
            tCtx.lineTo(s.x, s.y);
            tCtx.stroke();

            if (!s.crackleChild && ratio > 0.35) {
                const headR = Math.min(255, cr + 55);
                const headG = Math.min(255, cg + 55);
                const headB = Math.min(255, cb + 45);
                tCtx.fillStyle = 'rgba(' + headR + ',' + headG + ',' + headB + ',' + (alpha * 0.72).toFixed(3) + ')';
                tCtx.beginPath();
                tCtx.arc(s.x, s.y, s.size * 0.58, 0, Math.PI * 2);
                tCtx.fill();
            }
        }

        // 4. 爆炸中心柔光冲击环
        tCtx.globalCompositeOperation = 'lighter';
        for (let i = flashRings.length - 1; i >= 0; i--) {
            const f = flashRings[i];
            f.radius += (f.maxRadius - f.radius) * (1 - Math.exp(-9 * dt));
            f.alpha *= Math.exp(-8.0 * dt);
            if (f.alpha < 0.015) {
                flashRings.splice(i, 1);
                continue;
            }
            const g = tCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
            g.addColorStop(0, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',' + (f.alpha * 0.55).toFixed(3) + ')');
            g.addColorStop(0.5, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',' + (f.alpha * 0.22).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            tCtx.fillStyle = g;
            tCtx.beginPath();
            tCtx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
            tCtx.fill();
        }

        tCtx.restore();
    }

    // ============================================
    // 主场景合成 + Horizon Reflection 微波湖面倒影
    // ============================================
    function renderScene(dt, elapsed) {
        // 1. 深蓝黑夜空背景（0 .. horizonY）
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, '#030611');
        skyGrad.addColorStop(0.55, '#070e22');
        skyGrad.addColorStop(1, '#131d38');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY + 1);

        // 2. Sky Glow 烟花夜空柔和映亮
        if (skyGlow.alpha > 0.003) {
            const gx = skyGlow.x * width;
            const gy = skyGlow.y * height;
            const gr = Math.max(width, horizonY) * 0.68;
            const glowGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
            glowGrad.addColorStop(0, 'rgba(' + Math.round(skyGlow.r) + ',' + Math.round(skyGlow.g) + ',' + Math.round(skyGlow.b) + ',' + skyGlow.alpha.toFixed(3) + ')');
            glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = glowGrad;
            ctx.fillRect(0, 0, width, horizonY);
            skyGlow.alpha *= Math.exp(-2.8 * dt);
        }

        // 3. 闪烁繁星与缓升金尘
        for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            const tw = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(elapsed * st.speed + st.phase));
            ctx.globalAlpha = tw * 0.85;
            ctx.fillStyle = st.color;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (let i = 0; i < ambientDust.length; i++) {
            const d = ambientDust[i];
            d.y += d.vy * dt;
            d.x += (d.vx + Math.sin(elapsed * 0.8 + d.phase) * 5) * dt;
            if (d.y < -10) {
                d.y = horizonY - 4;
                d.x = Math.random() * width;
            }
            const a = 0.14 + 0.24 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + d.phase));
            ctx.fillStyle = 'rgba(255, 226, 156, ' + a.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 4. 叠加双层烟花流光（裁剪在天际线以上）
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, horizonY);
        ctx.clip();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(trailsCanvas, 0, 0, width, height);
        ctx.restore();

        // 5. 绘制 Particle Numeral 金色粒子数字
        particleNumeral.updateAndDraw(ctx, dt, elapsed);

        // 6. Horizon Reflection 湖面星光波纹倒影（horizonY .. height）
        const waterH = height - horizonY;
        const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
        waterGrad.addColorStop(0, '#0a1329');
        waterGrad.addColorStop(0.55, '#050a18');
        waterGrad.addColorStop(1, '#02040a');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, horizonY, width, waterH);

        // 从已绘制的天空与烟花帧缓冲翻转采样，平滑渲染无横纹的湖面波光倒影
        const slices = isMobile ? 28 : 40;
        const dstSliceH = waterH / slices;
        const sampleSpan = Math.min(horizonY * 0.72, waterH * 2.5);
        const srcSliceH = sampleSpan / slices;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, width, waterH);
        ctx.clip();

        for (let s = 0; s < slices; s++) {
            const frac = s / slices;
            const srcY = horizonY - (s + 1) * srcSliceH;
            const dstY = horizonY + s * dstSliceH;
            const waveX = Math.sin(elapsed * 2.0 + s * 0.45) * (1.4 + frac * 5.5);
            const alpha = (1 - frac) * 0.38;
            if (alpha <= 0.01 || srcY < 0) continue;

            ctx.globalAlpha = alpha;
            ctx.save();
            ctx.translate(waveX, dstY + dstSliceH);
            ctx.scale(1, -1);
            ctx.drawImage(
                canvas,
                0, srcY * dpr, width * dpr, srcSliceH * dpr,
                0, 0, width, dstSliceH
            );
            ctx.restore();
        }
        ctx.restore();
        ctx.globalAlpha = 1;

        // 湖面深蓝柔雾渐变覆层，柔化倒影并自然过渡到暗夜水底
        const waterShade = ctx.createLinearGradient(0, horizonY, 0, height);
        waterShade.addColorStop(0, 'rgba(8, 15, 34, 0.25)');
        waterShade.addColorStop(0.55, 'rgba(4, 9, 22, 0.52)');
        waterShade.addColorStop(1, 'rgba(2, 4, 10, 0.85)');
        ctx.fillStyle = waterShade;
        ctx.fillRect(0, horizonY, width, waterH);

        // 水天交界柔和星光雾带与水平微光细线
        const mistGrad = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 26);
        mistGrad.addColorStop(0, 'rgba(19, 29, 56, 0)');
        mistGrad.addColorStop(0.5, 'rgba(242, 196, 100, 0.08)');
        mistGrad.addColorStop(1, 'rgba(5, 10, 24, 0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, horizonY - 26, width, 52);

        const lineGrad = ctx.createLinearGradient(width * 0.1, horizonY, width * 0.9, horizonY);
        lineGrad.addColorStop(0, 'rgba(255, 234, 179, 0)');
        lineGrad.addColorStop(0.5, 'rgba(255, 234, 179, 0.24)');
        lineGrad.addColorStop(1, 'rgba(255, 234, 179, 0)');
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(width * 0.08, horizonY + 0.5);
        ctx.lineTo(width * 0.92, horizonY + 0.5);
        ctx.stroke();
    }

    // ============================================
    // 阶段调度与自动烟花节奏控制
    // ============================================
    let autoFireworkTimer = 0.6;

    function triggerMidnightCelebration(fromReplay) {
        phaseState.isReplaying = false;
        phaseState.replayCelebrationHold = Boolean(fromReplay);
        phaseState.mode = 'celebration';
        phaseState.lastDisplayedSecond = 0;
        applyPhaseUI('celebration');

        particleNumeral.setText(String(targetYear), true);
        playMidnightChimeSound();
        launchGrandMidnightSalvo();
        autoFireworkTimer = 1.1;
    }

    function startCountdownReplay() {
        phaseState.isReplaying = true;
        phaseState.replayCelebrationHold = false;
        phaseState.mode = 'finale';
        phaseState.replayRemainingSec = 10.0;
        phaseState.lastDisplayedSecond = -1;
        applyPhaseUI('finale');
        autoFireworkTimer = 0.4;
    }

    function updatePhaseAndSchedule(dt) {
        const nowMs = Date.now();
        const nowDate = new Date(nowMs);

        if (phaseState.isReplaying) {
            phaseState.replayRemainingSec -= dt;
            if (phaseState.replayRemainingSec <= 0) {
                triggerMidnightCelebration(true);
                return;
            }
            const sec = Math.ceil(phaseState.replayRemainingSec);
            if (sec !== phaseState.lastDisplayedSecond) {
                phaseState.lastDisplayedSecond = sec;
                particleNumeral.setText(String(sec), true);
                playCountdownTickSound(sec);
                if (sec <= 3) {
                    launchRocket(width * (0.22 + Math.random() * 0.56), horizonY * (0.2 + Math.random() * 0.22));
                }
            }
        } else if (!phaseState.replayCelebrationHold) {
            const isPreMidnight = nowDate.getMonth() === 11 && nowMs < targetMidnightMs;
            if (isPreMidnight) {
                const remainingMs = targetMidnightMs - nowMs;
                if (remainingMs <= 10200) {
                    if (phaseState.mode !== 'finale') {
                        phaseState.mode = 'finale';
                        phaseState.lastDisplayedSecond = -1;
                        applyPhaseUI('finale');
                    }
                    const sec = Math.max(1, Math.ceil(remainingMs / 1000));
                    if (sec !== phaseState.lastDisplayedSecond) {
                        phaseState.lastDisplayedSecond = sec;
                        particleNumeral.setText(String(sec), true);
                        playCountdownTickSound(sec);
                        if (sec <= 3) {
                            launchRocket(width * (0.2 + Math.random() * 0.6), horizonY * (0.2 + Math.random() * 0.22));
                        }
                    }
                } else {
                    if (phaseState.mode !== 'countdown') {
                        phaseState.mode = 'countdown';
                        particleNumeral.setText('', false);
                        applyPhaseUI('countdown');
                    }
                    const totalSec = Math.floor(remainingMs / 1000);
                    const days = Math.floor(totalSec / 86400);
                    const hours = Math.floor((totalSec % 86400) / 3600);
                    const mins = Math.floor((totalSec % 3600) / 60);
                    const secs = totalSec % 60;

                    phaseState.countdownText.d = pad2(days);
                    phaseState.countdownText.h = pad2(hours);
                    phaseState.countdownText.m = pad2(mins);
                    phaseState.countdownText.s = pad2(secs);

                    if (cdDaysEl) cdDaysEl.textContent = phaseState.countdownText.d;
                    if (cdHoursEl) cdHoursEl.textContent = phaseState.countdownText.h;
                    if (cdMinutesEl) cdMinutesEl.textContent = phaseState.countdownText.m;
                    if (cdSecondsEl) cdSecondsEl.textContent = phaseState.countdownText.s;
                }
            } else if (phaseState.mode !== 'celebration') {
                triggerMidnightCelebration(false);
            }
        }

        // 自动烟花发射节奏：倒计时态舒缓点缀，庆典态绚丽盛放
        autoFireworkTimer -= dt;
        if (autoFireworkTimer <= 0) {
            if (phaseState.mode === 'celebration') {
                const tx = width * (0.14 + Math.random() * 0.72);
                const ty = horizonY * (0.14 + Math.random() * 0.36);
                launchRocket(tx, ty);
                if (Math.random() < 0.28) {
                    const tx2 = width * (0.16 + Math.random() * 0.68);
                    const ty2 = horizonY * (0.16 + Math.random() * 0.32);
                    launchRocket(tx2, ty2);
                }
                autoFireworkTimer = 0.85 + Math.random() * 0.8;
            } else if (phaseState.mode === 'countdown') {
                // 避开中央倒计时卡片，在左右与上方舒缓绽放
                const onLeft = Math.random() < 0.5;
                const tx = onLeft
                    ? width * (0.1 + Math.random() * 0.24)
                    : width * (0.66 + Math.random() * 0.24);
                const ty = horizonY * (0.14 + Math.random() * 0.3);
                launchRocket(tx, ty);
                autoFireworkTimer = 1.9 + Math.random() * 1.4;
            } else {
                // 10 秒大倒数期间，外侧点缀多彩升空礼花
                const onLeft = Math.random() < 0.5;
                const tx = onLeft ? width * (0.14 + Math.random() * 0.16) : width * (0.7 + Math.random() * 0.16);
                launchRocket(tx, horizonY * (0.18 + Math.random() * 0.22));
                autoFireworkTimer = 1.55;
            }
        }
    }

    // ============================================
    // 点击/轻触发射烟花、重温跨年与 Holiday Card 导出
    // ============================================
    let hintFaded = false;

    function fadeHintOnce() {
        if (!hintFaded && hintEl) {
            hintFaded = true;
            hintEl.classList.add('is-faded');
        }
    }

    canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        maybeUnlockAudioOnGesture();
        fadeHintOnce();

        const targetY = Math.min(e.clientY, horizonY * 0.78);
        const type = Math.random() < 0.22 ? 'heart' : pickRandomShellType();
        launchRocket(e.clientX, targetY, type);
    });

    if (replayBtn) {
        replayBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            maybeUnlockAudioOnGesture();
            fadeHintOnce();
            startCountdownReplay();
        });
    }

    function exportHolidayCard() {
        const maxSide = 2200;
        const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
        const outW = Math.max(1, Math.round(canvas.width * scale));
        const outH = Math.max(1, Math.round(canvas.height * scale));

        const card = document.createElement('canvas');
        card.width = outW;
        card.height = outH;
        const c = card.getContext('2d');
        if (!c) return;

        // 1. 直接绘制当前完整画面（含夜空、繁星、Sky Glow、烟花、Particle Numeral 与湖面倒影）
        c.drawImage(canvas, 0, 0, outW, outH);

        // 2. 精致细金贺卡边框
        const minDim = Math.min(outW, outH);
        const pad = Math.round(minDim * 0.032);
        c.strokeStyle = 'rgba(242, 196, 100, 0.28)';
        c.lineWidth = Math.max(1, Math.round(minDim * 0.0018));
        c.strokeRect(pad, pad, outW - pad * 2, outH - pad * 2);

        // 3. 顶部阶段副标题
        const subFontSize = Math.round(Math.max(16, minDim * 0.025));
        const subText = subtitleEl ? subtitleEl.textContent.trim() : 'Happy New Year';
        const subY = pad + subFontSize * 2.1;

        c.save();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = 'italic 400 ' + subFontSize + 'px "Cormorant Garamond", Georgia, serif';
        c.fillStyle = '#ffeab3';
        c.shadowColor = 'rgba(242, 196, 100, 0.55)';
        c.shadowBlur = Math.round(subFontSize * 0.65);
        c.fillText(subText, outW * 0.5, subY);

        const subW = c.measureText(subText).width;
        const lineLen = Math.round(minDim * 0.045);
        const lineGap = Math.round(subFontSize * 0.85);
        c.shadowBlur = 0;
        c.strokeStyle = 'rgba(242, 196, 100, 0.55)';
        c.lineWidth = Math.max(1, Math.round(minDim * 0.0015));
        c.beginPath();
        c.moveTo(outW * 0.5 - subW * 0.5 - lineGap - lineLen, subY);
        c.lineTo(outW * 0.5 - subW * 0.5 - lineGap, subY);
        c.moveTo(outW * 0.5 + subW * 0.5 + lineGap, subY);
        c.lineTo(outW * 0.5 + subW * 0.5 + lineGap + lineLen, subY);
        c.stroke();

        // 4. 若当前处于倒计时态，将中央倒计时数字一同印上贺卡
        if (phaseState.mode === 'countdown') {
            const cdFont = Math.round(Math.max(26, minDim * 0.056));
            const labelFont = Math.round(Math.max(15, minDim * 0.022));
            const cdStr = phaseState.countdownText.d + '天  ' +
                phaseState.countdownText.h + ':' +
                phaseState.countdownText.m + ':' +
                phaseState.countdownText.s;

            c.font = '400 ' + labelFont + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
            c.fillStyle = 'rgba(255, 234, 179, 0.85)';
            c.fillText('距离 ' + targetYear + ' 年还有', outW * 0.5, outH * 0.37);

            c.font = '500 ' + cdFont + 'px "SF Pro Display", Georgia, serif';
            c.fillStyle = '#ffeab3';
            c.shadowColor = 'rgba(242, 196, 100, 0.5)';
            c.shadowBlur = Math.round(cdFont * 0.45);
            c.fillText(cdStr, outW * 0.5, outH * 0.44);
        }

        // 5. 底部 Blessing 祝福语
        const mainFontSize = Math.round(Math.max(19, minDim * 0.03));
        const blessingText = blessingEl ? blessingEl.textContent.trim() : CONFIG.blessingCelebration;
        const mainY = outH - pad - mainFontSize * 1.35;

        c.font = '500 ' + mainFontSize + 'px "PingFang SC", "Songti SC", "Microsoft YaHei", sans-serif';
        c.fillStyle = '#fffaf0';
        c.shadowColor = 'rgba(255, 224, 150, 0.6)';
        c.shadowBlur = Math.round(mainFontSize * 0.65);
        c.fillText(blessingText, outW * 0.5, mainY);
        c.restore();

        const triggerDownload = function (url, revoke) {
            const link = document.createElement('a');
            link.download = 'newyear-card.png';
            link.href = url;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            if (revoke) {
                setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
            }
        };

        if (card.toBlob) {
            card.toBlob(function (blob) {
                if (!blob) return;
                triggerDownload(URL.createObjectURL(blob), true);
            }, 'image/png');
        } else {
            triggerDownload(card.toDataURL('image/png'), false);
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

    window.addEventListener('resize', resizeCanvases);

    // ============================================
    // 初始化与主渲染循环
    // ============================================
    resizeCanvases();

    // 初始化默认阶段
    if (initNow.getMonth() === 11 && initNow.getTime() < targetMidnightMs) {
        phaseState.mode = 'countdown';
        applyPhaseUI('countdown');
        // 开场先升起三朵多彩礼花，让画面瞬间流光溢彩
        setTimeout(function () {
            launchRocket(width * 0.20, horizonY * 0.25, 'chrysanthemum', 'sapphireCyan');
        }, 220);
        setTimeout(function () {
            launchRocket(width * 0.80, horizonY * 0.23, 'heart', 'roseGold');
        }, 720);
        setTimeout(function () {
            launchRocket(width * 0.50, horizonY * 0.17, 'doubleRing', 'amethyst');
        }, 1250);
    } else {
        phaseState.mode = 'celebration';
        applyPhaseUI('celebration');
        particleNumeral.setText(String(targetYear), false);
        setTimeout(function () {
            launchGrandMidnightSalvo();
        }, 300);
    }

    let lastTime = performance.now();
    let elapsed = 0;

    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        elapsed += dt;

        updatePhaseAndSchedule(dt);
        updateAndDrawFireworks(dt, elapsed);
        renderScene(dt, elapsed);
    }

    requestAnimationFrame(animate);
})();
