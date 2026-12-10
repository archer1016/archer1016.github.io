/**
 * Lunar New Year Scene · Our Love Story（盛世灯会 · 新春上上签）
 * 纯原生 HTML5 2D Canvas 国风新春祈福灯会与上上签化灯仪式
 *
 * 视觉与互动构成：
 * 1. Full Moon & Auspicious Clouds - 柔光盈月 + 飘动金边祥云
 * 2. Palace Lanterns               - 顶部左右垂挂精致故宫红灯笼与摇曳金色流苏
 * 3. Sky Lanterns & Wish Lanterns  - 三层景深暖烛孔明灯 + 轻点放飞祈愿灯 + 求签化御制大天灯
 * 4. Fortune Scroll                - 朱红撒金中式情侣上上签卷轴（8 支专属诗意签文）
 * 5. Festive Fireworks & Dragon    - 7 色多重国风礼花 + 金色游龙瑞气光带 + 3D 翻转金箔
 * 6. Pagoda Skyline & River        - 五层重檐宝塔、临水亭台万家灯火剪影 + 河面波光倒影
 * 7. Audio & Holiday Card          - 东方笛筝《Ishikari Lore》+ 五声音阶风铃/烟花音效 + 印签贺卡导出
 */

(function () {
    'use strict';

    const canvas = document.getElementById('springCanvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (!canvas || !ctx) return;

    const drawFortuneBtn = document.getElementById('drawFortuneBtn');
    const drawFortunePill = document.getElementById('drawFortunePill');
    const exportBtn = document.getElementById('exportSpring');
    const audioBtn = document.getElementById('toggleSpringAudio');
    const musicEl = document.getElementById('springMusic');
    const subtitleEl = document.getElementById('springSubtitle');
    const blessingEl = document.getElementById('springBlessing');
    const hintEl = document.getElementById('springHint');

    const fortuneOverlay = document.getElementById('fortuneOverlay');
    const fortuneScroll = document.getElementById('fortuneScroll');
    const fortuneYearTag = document.getElementById('fortuneYearTag');
    const fortuneTitleEl = document.getElementById('fortuneTitle');
    const fortunePoemEl = document.getElementById('fortunePoem');
    const fortuneNoteEl = document.getElementById('fortuneNote');
    const redrawBtn = document.getElementById('redrawFortune');
    const releaseBtn = document.getElementById('releaseFortuneLantern');

    // ============================================
    // 动态农历干支生肖 & 8 支专属情侣新春上上签
    // ============================================
    const STEMS = ['庚', '辛', '壬', '癸', '甲', '乙', '丙', '丁', '戊', '己'];
    const BRANCHES = ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'];
    const ZODIACS = ['猴', '鸡', '狗', '猪', '鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊'];
    const WISH_WORDS = ['平安', '喜乐', '顺遂', '常伴', '岁安', '长乐', '胜意', '安康'];

    const FORTUNES = [
        {
            title: '岁岁常欢',
            poem: '灯火阑珊处，岁岁与君同。\n愿得长如此，年年物候新。',
            note: '所求皆如愿，所行化坦途，今年份的偏爱与平安都归你。'
        },
        {
            title: '佳偶天成',
            poem: '人间逢小满，岁首遇良人。\n春风十里路，相伴共朝昏。',
            note: '良缘天作，琴瑟和鸣，往后四季三餐皆是温柔。'
        },
        {
            title: '万事胜意',
            poem: '爆竹辞旧岁，瑞气兆丰年。\n心中所念事，件件有回音。',
            note: '前路繁花似锦，琐碎皆成诗意，顺遂安康常伴左右。'
        },
        {
            title: '锦绣良缘',
            poem: '明月照佳期，红灯映笑颜。\n山海虽远阔，执手即归岸。',
            note: '心意相通，双向奔赴，岁末年初皆有彼此可依。'
        },
        {
            title: '福泽绵长',
            poem: '瑞气盈门第，春风入画堂。\n衣暖食常足，欢喜日绵长。',
            note: '福星高照，喜乐无忧，平凡日子也能过出满屋星光。'
        },
        {
            title: '长乐未央',
            poem: '星河悬夜色，灯影落清川。\n今宵同守岁，来日共清欢。',
            note: '烦恼随旧岁清零，明朝万物可爱，你比灯火更耀眼。'
        },
        {
            title: '心想事成',
            poem: '东风催暖意，万象启新章。\n祈愿随灯起，好梦必成双。',
            note: '心中默念的每一个小愿望，都会在新岁里悄悄开花结果。'
        },
        {
            title: '岁安常伴',
            poem: '烟火向星辰，所愿皆成真。\n不求多惊艳，唯愿常相亲。',
            note: '平安是福，相守是甜，新的一年继续一起虚度温柔时光。'
        }
    ];

    const CNY_DATES = {
        2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3],
        2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8],
        2036: [1, 28], 2037: [2, 15], 2038: [2, 4], 2039: [1, 24], 2040: [2, 12]
    };

    function getLunarNewYearDate(year) {
        const exact = CNY_DATES[year];
        if (exact) return new Date(year, exact[0] - 1, exact[1], 0, 0, 0, 0);
        if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
            try {
                const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric' });
                for (let m = 0; m <= 1; m++) {
                    for (let d = 1; d <= 31; d++) {
                        const probe = new Date(year, m, d, 12, 0, 0);
                        if (probe.getMonth() !== m) continue;
                        const parts = fmt.formatToParts(probe);
                        let lm = '', ld = '';
                        for (let i = 0; i < parts.length; i++) {
                            if (parts[i].type === 'month') lm = parts[i].value;
                            if (parts[i].type === 'day') ld = parts[i].value;
                        }
                        if ((lm === '正月' || lm === '1') && ld === '1') {
                            return new Date(year, m, d, 0, 0, 0, 0);
                        }
                    }
                }
            } catch (_err) {}
        }
        return new Date(year, 1, 1, 0, 0, 0, 0);
    }

    function resolveTargetLunarInfo(now) {
        const y = now.getFullYear();
        const thisCny = getLunarNewYearDate(y);
        const endOfThisSpring = new Date(thisCny.getTime() + 15 * 86400000);
        const lunarYear = now.getTime() > endOfThisSpring.getTime() ? y + 1 : y;
        const ganZhi = STEMS[lunarYear % 10] + BRANCHES[lunarYear % 12];
        const zodiac = ZODIACS[lunarYear % 12];
        return {
            year: lunarYear,
            ganZhi: ganZhi,
            zodiac: zodiac,
            subtitle: ganZhi + ' · ' + zodiac + '年大吉'
        };
    }

    const lunarInfo = resolveTargetLunarInfo(new Date());
    if (subtitleEl) subtitleEl.textContent = lunarInfo.subtitle;
    if (fortuneYearTag) fortuneYearTag.textContent = lunarInfo.ganZhi + lunarInfo.zodiac + '年新春';

    const isMobile = window.innerWidth < 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const CONFIG = {
        horizonRatio: 0.79,
        starCount: isMobile ? 75 : 135,
        lanternCount: isMobile ? 28 : 46,
        foilCount: isMobile ? 34 : 62,
        cloudCount: isMobile ? 4 : 6,
        maxSparks: isMobile ? 920 : 1700
    };

    const FESTIVE_PALETTES = [
        { primary: [255, 208, 76], secondary: [255, 242, 178], glow: [248, 188, 68] },
        { primary: [255, 68, 68], secondary: [255, 208, 96], glow: [238, 68, 62] },
        { primary: [255, 140, 58], secondary: [255, 232, 134], glow: [245, 136, 62] },
        { primary: [255, 108, 168], secondary: [255, 224, 152], glow: [238, 102, 156] },
        { primary: [76, 232, 186], secondary: [255, 230, 146], glow: [74, 212, 172] },
        { primary: [198, 114, 255], secondary: [255, 198, 146], glow: [182, 106, 242] },
        { primary: [255, 92, 112], secondary: [118, 228, 255], glow: [232, 112, 146] }
    ];

    // ============================================
    // 画布与离屏拖尾缓冲
    // ============================================
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);
    let horizonY = Math.round(height * CONFIG.horizonRatio);

    const trailsCanvas = document.createElement('canvas');
    const tCtx = trailsCanvas.getContext('2d');

    // ============================================
    // 音频（民乐《Shenyang》+ 国风五声音阶风铃/祈福钟鸣/烟花）
    // ============================================
    const audioState = {
        isEnabled: false,
        userExplicitlyMuted: false,
        ctx: null,
        noiseBuffer: null,
        lastBurstSoundTime: 0
    };
    const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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
            if (audioState.ctx.state === 'suspended') audioState.ctx.resume().catch(function () {});
            return audioState.ctx;
        }
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        try {
            const ac = new Ctor();
            audioState.ctx = ac;
            const len = Math.floor(ac.sampleRate * 1.1);
            const buf = ac.createBuffer(1, len, ac.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
            audioState.noiseBuffer = buf;
            return ac;
        } catch (_err) {
            return null;
        }
    }

    function enableAudio(fromGesture) {
        if (audioState.userExplicitlyMuted && !fromGesture) return;
        if (fromGesture) ensureWebAudio();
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
        if (musicEl) musicEl.pause();
        syncAudioButton();
    }

    function toggleAudio() {
        if (audioState.isEnabled) muteAudioByUser();
        else {
            audioState.userExplicitlyMuted = false;
            enableAudio(true);
        }
    }

    function maybeUnlockAudioOnGesture() {
        if (!audioState.isEnabled && !audioState.userExplicitlyMuted) enableAudio(true);
        else if (audioState.isEnabled && audioState.ctx && audioState.ctx.state === 'suspended') {
            audioState.ctx.resume().catch(function () {});
        }
    }

    function playLanternChime() {
        if (!audioState.isEnabled || audioState.userExplicitlyMuted) return;
        const ac = audioState.ctx;
        if (!ac || ac.state !== 'running') return;
        try {
            const nowSec = ac.currentTime;
            const f = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, nowSec);
            gain.gain.setValueAtTime(0.0005, nowSec);
            gain.gain.linearRampToValueAtTime(0.048, nowSec + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0004, nowSec + 0.75);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(nowSec);
            osc.stop(nowSec + 0.8);
        } catch (_err) {}
    }

    function playTempleBlessingChord() {
        if (!audioState.isEnabled || audioState.userExplicitlyMuted) return;
        const ac = audioState.ctx;
        if (!ac || ac.state !== 'running') return;
        try {
            const nowSec = ac.currentTime;
            const notes = [261.63, 392.0, 440.0, 523.25, 659.25];
            for (let i = 0; i < notes.length; i++) {
                const osc = ac.createOscillator();
                const gain = ac.createGain();
                osc.type = i === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(notes[i], nowSec + i * 0.06);
                gain.gain.setValueAtTime(0.0005, nowSec + i * 0.06);
                gain.gain.linearRampToValueAtTime(0.052 / (1 + i * 0.3), nowSec + i * 0.06 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0004, nowSec + 2.4);
                osc.connect(gain);
                gain.connect(ac.destination);
                osc.start(nowSec + i * 0.06);
                osc.stop(nowSec + 2.5);
            }
        } catch (_err) {}
    }

    function playFireworkSound() {
        if (!audioState.isEnabled || audioState.userExplicitlyMuted) return;
        const ac = audioState.ctx;
        if (!ac || ac.state !== 'running' || !audioState.noiseBuffer) return;
        const nowSec = ac.currentTime;
        if (nowSec - audioState.lastBurstSoundTime < 0.13) return;
        audioState.lastBurstSoundTime = nowSec;
        try {
            const src = ac.createBufferSource();
            src.buffer = audioState.noiseBuffer;
            const filter = ac.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(360, nowSec);
            filter.frequency.exponentialRampToValueAtTime(72, nowSec + 0.45);
            const gain = ac.createGain();
            gain.gain.setValueAtTime(0.001, nowSec);
            gain.gain.linearRampToValueAtTime(0.072, nowSec + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0006, nowSec + 0.5);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(ac.destination);
            src.start(nowSec);
            src.stop(nowSec + 0.55);
        } catch (_err) {}
    }

    if (audioBtn) {
        audioBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleAudio();
        });
    }

    enableAudio(false);

    // ============================================
    // 1. 柔光盈月、飘动金边祥云、繁星与金箔
    // ============================================
    let stars = [];
    let clouds = [];
    let lanterns = [];
    let foils = [];
    const skyGlow = { r: 245, g: 158, b: 68, alpha: 0, x: 0.5, y: 0.3 };

    function initStars() {
        stars = [];
        for (let i = 0; i < CONFIG.starCount; i++) {
            stars.push({
                x: Math.random() * width,
                y: Math.random() * (horizonY * 0.86),
                r: 0.55 + Math.pow(Math.random(), 2.2) * 1.4,
                phase: Math.random() * Math.PI * 2,
                speed: 0.7 + Math.random() * 1.6,
                color: Math.random() < 0.5 ? '#ffe7b3' : '#fff8ec'
            });
        }
    }

    function initClouds() {
        clouds = [];
        for (let i = 0; i < CONFIG.cloudCount; i++) {
            clouds.push({
                x: (i / CONFIG.cloudCount) * width + Math.random() * 120,
                y: horizonY * (0.15 + Math.random() * 0.44),
                scale: (isMobile ? 0.65 : 0.95) + Math.random() * 0.55,
                speed: 6 + Math.random() * 10,
                alpha: 0.16 + Math.random() * 0.14
            });
        }
    }

    function drawFullMoon(elapsed) {
        const mx = width * (isMobile ? 0.24 : 0.18);
        const my = horizonY * (isMobile ? 0.24 : 0.22);
        const mr = Math.min(width, height) * (isMobile ? 0.062 : 0.05);
        const breath = 1 + 0.03 * Math.sin(elapsed * 0.8);

        ctx.save();
        const halo = ctx.createRadialGradient(mx, my, mr * 0.7, mx, my, mr * 4.8 * breath);
        halo.addColorStop(0, 'rgba(255, 238, 194, 0.36)');
        halo.addColorStop(0.32, 'rgba(248, 190, 108, 0.14)');
        halo.addColorStop(0.68, 'rgba(218, 92, 62, 0.05)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(mx, my, mr * 4.8 * breath, 0, Math.PI * 2);
        ctx.fill();

        const moonGrad = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, mr * 0.1, mx, my, mr);
        moonGrad.addColorStop(0, '#fffef4');
        moonGrad.addColorStop(0.68, '#ffedc2');
        moonGrad.addColorStop(1, '#f0c478');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawAuspiciousCloud(c) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.scale, c.scale);
        ctx.globalAlpha = c.alpha;

        ctx.beginPath();
        ctx.moveTo(-78, 14);
        ctx.bezierCurveTo(-68, 2, -48, 4, -40, 10);
        ctx.bezierCurveTo(-36, -12, -8, -18, 4, -2);
        ctx.bezierCurveTo(16, -24, 52, -20, 56, 2);
        ctx.bezierCurveTo(72, -2, 86, 6, 82, 16);
        ctx.bezierCurveTo(64, 20, -52, 22, -78, 14);
        ctx.closePath();

        const fillGrad = ctx.createLinearGradient(0, -22, 0, 20);
        fillGrad.addColorStop(0, 'rgba(255, 204, 118, 0.42)');
        fillGrad.addColorStop(0.5, 'rgba(196, 68, 62, 0.26)');
        fillGrad.addColorStop(1, 'rgba(62, 16, 26, 0.08)');
        ctx.fillStyle = fillGrad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 224, 146, 0.52)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-18, 8);
        ctx.quadraticCurveTo(-4, 0, 12, 8);
        ctx.moveTo(22, 7);
        ctx.quadraticCurveTo(36, -2, 48, 8);
        ctx.strokeStyle = 'rgba(255, 232, 168, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    // ============================================
    // 2. 顶部垂挂故宫红灯笼与摇曳金穗（Palace Lanterns）
    // ============================================
    function drawPalaceLantern(anchorX, cordLen, radiusX, radiusY, charGlyph, elapsed, phaseOffset) {
        const sway = Math.sin(elapsed * 1.15 + phaseOffset) * 0.055;
        const tasselSway = Math.sin(elapsed * 1.15 + phaseOffset - 0.65) * 0.11;
        const flicker = 0.92 + 0.08 * Math.sin(elapsed * 6.4 + phaseOffset);

        ctx.save();
        ctx.translate(anchorX, 0);
        ctx.rotate(sway);

        ctx.strokeStyle = 'rgba(246, 204, 108, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, cordLen);
        ctx.stroke();

        const cy = cordLen + radiusY + 5;
        const glowR = Math.max(radiusX, radiusY) * 2.5 * flicker;
        const glow = ctx.createRadialGradient(0, cy, radiusX * 0.2, 0, cy, glowR);
        glow.addColorStop(0, 'rgba(255, 198, 92, 0.38)');
        glow.addColorStop(0.45, 'rgba(232, 62, 42, 0.18)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, cy, glowR, 0, Math.PI * 2);
        ctx.fill();

        const bodyGrad = ctx.createRadialGradient(0, cy - radiusY * 0.08, radiusX * 0.1, 0, cy, Math.max(radiusX, radiusY) * 1.15);
        bodyGrad.addColorStop(0, '#fff5cc');
        bodyGrad.addColorStop(0.24, '#ffae42');
        bodyGrad.addColorStop(0.62, '#dc2622');
        bodyGrad.addColorStop(1, '#7d0a12');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, cy, radiusX, radiusY, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 212, 114, 0.45)';
        ctx.lineWidth = 1.1;
        for (let r = -1; r <= 1; r++) {
            const rx = radiusX * (r === 0 ? 0.45 : 0.78);
            ctx.beginPath();
            ctx.ellipse(0, cy, rx, radiusY, 0, r < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, r < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
            ctx.stroke();
        }

        if (charGlyph) {
            const medR = Math.min(radiusX, radiusY) * 0.48;
            ctx.fillStyle = 'rgba(138, 12, 18, 0.55)';
            ctx.strokeStyle = 'rgba(255, 224, 134, 0.72)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, cy, medR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.font = '600 ' + Math.round(medR * 1.25) + 'px "STKaiti", "Songti SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffe9a8';
            ctx.fillText(charGlyph, 0, cy + 1);
        }

        const capW = radiusX * 0.58;
        const capH = 7;
        const capGrad = ctx.createLinearGradient(-capW, 0, capW, 0);
        capGrad.addColorStop(0, '#b5741e');
        capGrad.addColorStop(0.5, '#ffe7a0');
        capGrad.addColorStop(1, '#b5741e');
        ctx.fillStyle = capGrad;
        ctx.fillRect(-capW, cy - radiusY - capH * 0.5, capW * 2, capH);
        ctx.fillRect(-capW * 0.9, cy + radiusY - capH * 0.4, capW * 1.8, capH);

        ctx.save();
        ctx.translate(0, cy + radiusY + capH * 0.5);
        ctx.rotate(tasselSway);

        ctx.fillStyle = '#f6c85e';
        ctx.beginPath();
        ctx.arc(0, 4, 3.5, 0, Math.PI * 2);
        ctx.fill();

        const tasselLen = radiusY * 1.25;
        ctx.strokeStyle = 'rgba(246, 198, 92, 0.85)';
        ctx.lineWidth = 1.25;
        for (let s = -2; s <= 2; s++) {
            ctx.beginPath();
            ctx.moveTo(s * 1.4, 7);
            ctx.quadraticCurveTo(s * 2.2 + tasselSway * 16, 7 + tasselLen * 0.55, s * 3.0 + tasselSway * 22, 7 + tasselLen);
            ctx.stroke();
        }
        ctx.restore();
        ctx.restore();
    }

    function drawAllPalaceLanterns(elapsed) {
        if (isMobile) {
            drawPalaceLantern(width * 0.10, 26, 20, 17, '福', elapsed, 0.2);
            drawPalaceLantern(width * 0.23, 14, 14, 12, '春', elapsed, 1.5);
        } else {
            drawPalaceLantern(width * 0.065, 34, 28, 23, '福', elapsed, 0.2);
            drawPalaceLantern(width * 0.135, 18, 19, 16, '春', elapsed, 1.4);
            drawPalaceLantern(width * 0.935, 76, 26, 21, '春', elapsed, 2.3);
            drawPalaceLantern(width * 0.865, 58, 18, 15, '福', elapsed, 3.5);
        }
    }

    // ============================================
    // 3. 金色游龙瑞气光带（Golden Dragon Ribbon）
    // ============================================
    const dragonTrail = [];
    const DRAGON_NODES = isMobile ? 48 : 74;
    let dragonAngle = 0;

    function updateAndDrawDragonRibbon(dt, elapsed) {
        dragonAngle += dt * 0.42;
        const headX = width * (0.5 + 0.42 * Math.sin(dragonAngle * 0.92));
        const headY = horizonY * (0.36 + 0.18 * Math.sin(dragonAngle * 1.85 + 0.6) + 0.06 * Math.cos(dragonAngle * 3.1));

        dragonTrail.unshift({ x: headX, y: headY });
        if (dragonTrail.length > DRAGON_NODES) dragonTrail.pop();
        if (dragonTrail.length < 4) return;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 1; i < dragonTrail.length; i++) {
            const p0 = dragonTrail[i - 1];
            const p1 = dragonTrail[i];
            const frac = 1 - i / dragonTrail.length;
            const lw = (isMobile ? 4.5 : 6.2) * Math.pow(frac, 1.35);

            ctx.strokeStyle = 'rgba(255, 206, 92, ' + (frac * 0.34).toFixed(3) + ')';
            ctx.lineWidth = lw * 2.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 246, 206, ' + (frac * 0.65).toFixed(3) + ')';
            ctx.lineWidth = lw * 0.7;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            if (i % 3 === 0) {
                const off = Math.sin(elapsed * 5 + i) * 7 * frac;
                ctx.fillStyle = 'rgba(255, 224, 134, ' + (frac * 0.72).toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(p1.x + off, p1.y - off * 0.5, 1.5 * frac + 0.6, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        const hg = ctx.createRadialGradient(headX, headY, 0, headX, headY, 22);
        hg.addColorStop(0, 'rgba(255, 252, 232, 0.92)');
        hg.addColorStop(0.35, 'rgba(255, 208, 92, 0.45)');
        hg.addColorStop(1, 'rgba(255, 140, 48, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(headX, headY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // ============================================
    // 4. 三层景深孔明灯、许愿灯与御制求签大天灯
    // ============================================
    function createLantern(layer, startY, customX, wishWord, isImperial) {
        const depth = isImperial ? 1.38
            : (layer === 0 ? (0.36 + Math.random() * 0.16)
            : (layer === 1 ? (0.58 + Math.random() * 0.22) : (0.86 + Math.random() * 0.28)));
        const baseW = (isMobile ? 22 : 28) * depth;
        const baseH = baseW * 1.38;
        return {
            layer: layer,
            depth: depth,
            x: customX !== undefined ? customX : (width * 0.05 + Math.random() * width * 0.90),
            y: startY !== undefined ? startY : (Math.random() * horizonY),
            w: baseW,
            h: baseH,
            vy: isImperial ? 22 : ((12 + Math.random() * 14) * depth),
            swayAmp: (8 + Math.random() * 12) * Math.min(depth, 1.15),
            swayFreq: 0.45 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            flickerPhase: Math.random() * Math.PI * 2,
            wishWord: wishWord || '',
            isWish: Boolean(wishWord),
            isImperial: Boolean(isImperial),
            alpha: (wishWord || isImperial) ? 1.0 : (0.52 + depth * 0.42)
        };
    }

    function initLanterns() {
        lanterns = [];
        const total = CONFIG.lanternCount;
        for (let i = 0; i < total; i++) {
            const layer = i < total * 0.42 ? 0 : (i < total * 0.78 ? 1 : 2);
            lanterns.push(createLantern(layer));
        }
        lanterns.sort(function (a, b) { return a.depth - b.depth; });
    }

    function releaseWishLantern(x, y, customWord, isImperial) {
        const word = customWord || WISH_WORDS[Math.floor(Math.random() * WISH_WORDS.length)];
        const lantern = createLantern(2, Math.min(y, horizonY - 12), x, word, isImperial);
        if (!isImperial) {
            lantern.w *= 1.18;
            lantern.h *= 1.18;
            lantern.vy = 26 + Math.random() * 8;
        }
        lanterns.push(lantern);
        if (lanterns.length > CONFIG.lanternCount + 24) {
            for (let i = 0; i < lanterns.length; i++) {
                if (lanterns[i].isWish && !lanterns[i].isImperial) {
                    lanterns.splice(i, 1);
                    break;
                }
            }
        }
        lanterns.sort(function (a, b) { return a.depth - b.depth; });
    }

    function initFoils() {
        foils = [];
        for (let i = 0; i < CONFIG.foilCount; i++) {
            foils.push({
                x: Math.random() * width,
                y: Math.random() * horizonY,
                vy: 12 + Math.random() * 20,
                vx: (Math.random() - 0.5) * 14,
                size: 2.3 + Math.random() * 3.4,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 2.4,
                flipPhase: Math.random() * Math.PI * 2,
                flipSpeed: 2.2 + Math.random() * 3.0
            });
        }
    }

    function drawSingleLantern(l, elapsed) {
        const swayX = Math.sin(elapsed * l.swayFreq + l.phase) * l.swayAmp;
        const cx = l.x + swayX;
        const cy = l.y;
        const tilt = Math.cos(elapsed * l.swayFreq + l.phase) * 0.06;
        const flicker = 0.90 + 0.10 * Math.sin(elapsed * 7.5 + l.flickerPhase);

        const topFade = Math.min(1, Math.max(0, (cy + l.h) / (l.h * 2.2)));
        const bottomFade = Math.min(1, Math.max(0, (horizonY + l.h * 0.5 - cy) / (l.h * 1.4)));
        const alpha = l.alpha * topFade * bottomFade;
        if (alpha <= 0.01) return;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.globalAlpha = alpha;

        const w = l.w, h = l.h;
        const halfTop = w * 0.45, halfMid = w * 0.55, halfBot = w * 0.30;

        // 御制大天灯带更璀璨的金色圣光晕
        const glowR = w * (l.isImperial ? 3.2 : (l.isWish ? 2.45 : 1.9)) * flicker;
        const halo = ctx.createRadialGradient(0, h * 0.10, w * 0.08, 0, h * 0.08, glowR);
        halo.addColorStop(0, 'rgba(255, 224, 134, ' + (l.isImperial ? 0.58 : (l.isWish ? 0.44 : 0.30)) + ')');
        halo.addColorStop(0.45, 'rgba(242, 118, 44, ' + (l.isImperial ? 0.22 : 0.13) + ')');
        halo.addColorStop(1, 'rgba(217, 59, 43, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, h * 0.08, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-halfTop, -h * 0.44);
        ctx.quadraticCurveTo(0, -h * 0.58, halfTop, -h * 0.44);
        ctx.quadraticCurveTo(halfMid, -h * 0.06, halfBot, h * 0.44);
        ctx.lineTo(-halfBot, h * 0.44);
        ctx.quadraticCurveTo(-halfMid, -h * 0.06, -halfTop, -h * 0.44);
        ctx.closePath();

        const bodyGrad = ctx.createRadialGradient(0, h * 0.24, w * 0.05, 0, -h * 0.05, h * 0.74);
        if (l.isImperial) {
            bodyGrad.addColorStop(0, '#fffef2');
            bodyGrad.addColorStop(0.32, '#ffe08a');
            bodyGrad.addColorStop(0.72, '#e85a2a');
            bodyGrad.addColorStop(1, '#9c1618');
        } else {
            bodyGrad.addColorStop(0, '#fffce3');
            bodyGrad.addColorStop(0.28, '#ffd272');
            bodyGrad.addColorStop(0.68, '#eb6f2d');
            bodyGrad.addColorStop(1, '#a8221c');
        }
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        if (l.isImperial) {
            ctx.strokeStyle = 'rgba(255, 232, 152, 0.72)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(130, 26, 20, 0.32)';
        ctx.lineWidth = Math.max(0.6, w * 0.024);
        ctx.beginPath();
        ctx.moveTo(-halfTop * 0.45, -h * 0.47);
        ctx.quadraticCurveTo(-halfMid * 0.46, -h * 0.05, -halfBot * 0.45, h * 0.43);
        ctx.moveTo(halfTop * 0.45, -h * 0.47);
        ctx.quadraticCurveTo(halfMid * 0.46, -h * 0.05, halfBot * 0.45, h * 0.43);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(92, 24, 16, 0.75)';
        ctx.lineWidth = Math.max(1, w * 0.045);
        ctx.beginPath();
        ctx.ellipse(0, h * 0.44, halfBot, h * 0.055, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 252, 224, ' + (0.94 * flicker).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(0, h * 0.38, Math.max(1.5, w * 0.09 * flicker), 0, Math.PI * 2);
        ctx.fill();

        // 灯面祈愿字：普通许愿灯 2 字横排；御制上上签天灯 4 字竖排书卷感
        if (l.wishWord) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(104, 14, 14, 0.86)';
            if (l.wishWord.length >= 4) {
                const fs = Math.round(Math.max(10, w * 0.25));
                ctx.font = '600 ' + fs + 'px "STKaiti", "Songti SC", serif';
                const chars = l.wishWord.split('');
                const startY = -h * 0.27;
                const stepY = fs * 1.08;
                for (let k = 0; k < chars.length; k++) {
                    ctx.fillText(chars[k], 0, startY + k * stepY);
                }
            } else {
                const fs = Math.round(Math.max(10, w * 0.34));
                ctx.font = '600 ' + fs + 'px "STKaiti", "Songti SC", serif';
                ctx.fillText(l.wishWord, 0, -h * 0.02);
            }
        }
        ctx.restore();
    }

    // ============================================
    // 5. 盛世多彩国风礼花
    // ============================================
    const rockets = [];
    const sparks = [];

    function launchFestiveFirework(tx, ty, palIndex) {
        const x = Math.max(width * 0.08, Math.min(width * 0.92, tx));
        const y = Math.max(height * 0.10, Math.min(horizonY * 0.56, ty));
        const startX = x + (Math.random() - 0.5) * 90;
        const startY = horizonY + 4;
        const flightTime = 0.65 + Math.random() * 0.24;
        const gravity = 270;
        const pal = FESTIVE_PALETTES[palIndex !== undefined ? palIndex % FESTIVE_PALETTES.length : Math.floor(Math.random() * FESTIVE_PALETTES.length)];
        const r = Math.random();
        const style = r < 0.34 ? 'willow' : (r < 0.64 ? 'chrysanthemum' : (r < 0.84 ? 'doubleRing' : 'crackle'));
        rockets.push({
            x: startX, y: startY, prevX: startX, prevY: startY,
            vx: (x - startX) / flightTime,
            vy: (y - startY - 0.5 * gravity * flightTime * flightTime) / flightTime,
            gravity: gravity, age: 0, flightTime: flightTime,
            pal: pal, style: style
        });
    }

    function pushSpark(s) {
        if (sparks.length >= CONFIG.maxSparks) sparks.shift();
        sparks.push(s);
    }

    function detonateFestive(r) {
        const scale = Math.min(1.18, Math.max(0.7, Math.min(width, height) / 760));
        skyGlow.r = r.pal.glow[0];
        skyGlow.g = r.pal.glow[1];
        skyGlow.b = r.pal.glow[2];
        skyGlow.x = r.x / Math.max(width, 1);
        skyGlow.y = r.y / Math.max(height, 1);
        skyGlow.alpha = Math.min(0.24, skyGlow.alpha + 0.13);
        playFireworkSound();

        const altPal = FESTIVE_PALETTES[(FESTIVE_PALETTES.indexOf(r.pal) + 2) % FESTIVE_PALETTES.length];

        if (r.style === 'doubleRing') {
            const outN = isMobile ? 42 : 66;
            const inN = isMobile ? 24 : 38;
            const tilt = (Math.random() - 0.5) * 0.65;
            const sq = 0.55 + Math.random() * 0.25;
            for (let i = 0; i < outN; i++) {
                const a = (i / outN) * Math.PI * 2;
                const rx = Math.cos(a) * 185 * scale;
                const ry = Math.sin(a) * 185 * scale * sq;
                const life = 1.15 + Math.random() * 0.35;
                pushSpark({
                    x: r.x, y: r.y, prevX: r.x, prevY: r.y,
                    vx: rx * Math.cos(tilt) - ry * Math.sin(tilt),
                    vy: rx * Math.sin(tilt) + ry * Math.cos(tilt),
                    drag: 0.96, gravity: 88, life: life, maxLife: life,
                    size: 1.65, rgb: r.pal.primary, sec: r.pal.secondary,
                    phase: Math.random() * Math.PI * 2, strobe: false, crackle: false
                });
            }
            for (let j = 0; j < inN; j++) {
                const a = (j / inN) * Math.PI * 2;
                const life = 1.0 + Math.random() * 0.3;
                pushSpark({
                    x: r.x, y: r.y, prevX: r.x, prevY: r.y,
                    vx: Math.cos(a) * 98 * scale, vy: Math.sin(a) * 98 * scale,
                    drag: 0.955, gravity: 92, life: life, maxLife: life,
                    size: 1.45, rgb: altPal.primary, sec: altPal.secondary,
                    phase: Math.random() * Math.PI * 2, strobe: true, crackle: false
                });
            }
        } else if (r.style === 'crackle') {
            const count = isMobile ? 38 : 56;
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
                const spd = (130 + Math.random() * 110) * scale;
                const life = 0.78 + Math.random() * 0.28;
                pushSpark({
                    x: r.x, y: r.y, prevX: r.x, prevY: r.y,
                    vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                    drag: 0.956, gravity: 112, life: life, maxLife: life,
                    size: 1.7, rgb: r.pal.primary, sec: altPal.primary,
                    phase: Math.random() * Math.PI * 2, strobe: false, crackle: true
                });
            }
        } else {
            const isWillow = r.style === 'willow';
            const count = isMobile ? 58 : 96;
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
                const spd = (isWillow ? (88 + Math.random() * 145) : (145 + Math.random() * 92)) * scale;
                const life = (isWillow ? 1.75 : 1.15) + Math.random() * 0.65;
                pushSpark({
                    x: r.x, y: r.y, prevX: r.x, prevY: r.y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - (isWillow ? 20 * scale : 0),
                    drag: isWillow ? 0.946 : 0.962,
                    gravity: isWillow ? 92 : 116,
                    life: life, maxLife: life,
                    size: 1.45 + Math.random() * 0.95,
                    rgb: r.pal.primary, sec: r.pal.secondary,
                    phase: Math.random() * Math.PI * 2, strobe: Math.random() < 0.3, crackle: false
                });
            }
            if (!isWillow) {
                const innerN = isMobile ? 22 : 34;
                for (let j = 0; j < innerN; j++) {
                    const a = Math.random() * Math.PI * 2;
                    const sp = (42 + Math.random() * 78) * scale;
                    const life = 0.95 + Math.random() * 0.4;
                    pushSpark({
                        x: r.x, y: r.y, prevX: r.x, prevY: r.y,
                        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                        drag: 0.955, gravity: 108, life: life, maxLife: life,
                        size: 1.35, rgb: altPal.primary, sec: altPal.secondary,
                        phase: Math.random() * Math.PI * 2, strobe: false, crackle: false
                    });
                }
            }
        }
    }

    function updateAndDrawFireworks(dt, elapsed) {
        tCtx.save();
        tCtx.globalCompositeOperation = 'destination-out';
        tCtx.fillStyle = 'rgba(0, 0, 0, ' + Math.min(0.32, 1 - Math.pow(0.035, dt)).toFixed(3) + ')';
        tCtx.fillRect(0, 0, width, height);
        tCtx.restore();

        tCtx.save();
        tCtx.globalCompositeOperation = 'source-over';
        tCtx.lineCap = 'round';

        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.prevX = r.x; r.prevY = r.y;
            r.age += dt;
            r.vy += r.gravity * dt;
            r.x += r.vx * dt;
            r.y += r.vy * dt;

            tCtx.strokeStyle = 'rgba(' + r.pal.primary[0] + ',' + r.pal.primary[1] + ',' + r.pal.primary[2] + ', 0.85)';
            tCtx.lineWidth = 1.9;
            tCtx.beginPath();
            tCtx.moveTo(r.prevX, r.prevY);
            tCtx.lineTo(r.x, r.y);
            tCtx.stroke();

            if (r.age >= r.flightTime) {
                detonateFestive(r);
                rockets.splice(i, 1);
            }
        }

        const frameScale = dt * 60;
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.prevX = s.x; s.prevY = s.y;
            s.life -= dt;
            if (s.life <= 0) {
                if (s.crackle) {
                    for (let k = 0; k < 4; k++) {
                        const a = Math.random() * Math.PI * 2;
                        const sp = 28 + Math.random() * 64;
                        const life = 0.28 + Math.random() * 0.22;
                        pushSpark({
                            x: s.x, y: s.y, prevX: s.x, prevY: s.y,
                            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                            drag: 0.92, gravity: 88, life: life, maxLife: life,
                            size: 1.2, rgb: s.sec, sec: [255, 246, 206],
                            phase: Math.random() * Math.PI * 2, strobe: true, crackle: false
                        });
                    }
                }
                sparks.splice(i, 1);
                continue;
            }
            if (s.y > horizonY) { sparks.splice(i, 1); continue; }
            const dp = Math.pow(s.drag, frameScale);
            s.vx *= dp;
            s.vy = s.vy * dp + s.gravity * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;

            const ratio = s.life / s.maxLife;
            let a = Math.pow(ratio, 0.72);
            if (s.strobe && ratio < 0.65) a *= (0.4 + 0.6 * Math.abs(Math.sin(elapsed * 24 + s.phase)));

            const cr = Math.round(s.rgb[0] * ratio + s.sec[0] * (1 - ratio));
            const cg = Math.round(s.rgb[1] * ratio + s.sec[1] * (1 - ratio));
            const cb = Math.round(s.rgb[2] * ratio + s.sec[2] * (1 - ratio));

            tCtx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (a * 0.92).toFixed(3) + ')';
            tCtx.lineWidth = Math.max(0.7, s.size * (0.4 + 0.6 * ratio));
            tCtx.beginPath();
            tCtx.moveTo(s.prevX, s.prevY);
            tCtx.lineTo(s.x, s.y);
            tCtx.stroke();
        }
        tCtx.restore();
    }

    // ============================================
    // 6. 五层重檐宝塔、临水楼阁与万家灯火（Pagoda Skyline）
    // ============================================
    function drawPagoda(cx, baseY, sc, elapsed) {
        ctx.save();
        ctx.translate(cx, baseY);
        const tiers = 5;
        let curY = 0;

        for (let t = 0; t < tiers; t++) {
            const tierW = (30 - t * 4.4) * sc;
            const tierH = (16 - t * 1.4) * sc;
            const eaveOver = (11 - t * 1.1) * sc;

            ctx.fillStyle = '#16040c';
            ctx.fillRect(-tierW * 0.5, curY - tierH, tierW, tierH + 1);

            ctx.beginPath();
            ctx.moveTo(-tierW * 0.5 - eaveOver, curY - tierH + 2 * sc);
            ctx.quadraticCurveTo(-tierW * 0.35, curY - tierH - 2 * sc, 0, curY - tierH - 6 * sc);
            ctx.quadraticCurveTo(tierW * 0.35, curY - tierH - 2 * sc, tierW * 0.5 + eaveOver, curY - tierH + 2 * sc);
            ctx.lineTo(tierW * 0.5 + eaveOver * 0.4, curY - tierH + 4 * sc);
            ctx.lineTo(-tierW * 0.5 - eaveOver * 0.4, curY - tierH + 4 * sc);
            ctx.closePath();
            ctx.fill();

            const glow = 0.72 + 0.22 * Math.sin(elapsed * 2.4 + t * 1.3);
            ctx.fillStyle = 'rgba(255, 212, 114, ' + glow.toFixed(3) + ')';
            const winW = Math.max(2.2, 4.2 * sc);
            const winH = Math.max(3.5, tierH * 0.45);
            ctx.fillRect(-winW * 0.5, curY - tierH * 0.68, winW, winH);

            ctx.fillStyle = 'rgba(255, 146, 66, ' + (glow * 0.9).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(-tierW * 0.5 - eaveOver * 0.85, curY - tierH + 4.5 * sc, Math.max(1.2, 1.8 * sc), 0, Math.PI * 2);
            ctx.arc(tierW * 0.5 + eaveOver * 0.85, curY - tierH + 4.5 * sc, Math.max(1.2, 1.8 * sc), 0, Math.PI * 2);
            ctx.fill();

            curY -= tierH + 2 * sc;
        }

        ctx.strokeStyle = 'rgba(246, 204, 110, 0.75)';
        ctx.lineWidth = Math.max(1.2, 1.8 * sc);
        ctx.beginPath();
        ctx.moveTo(0, curY);
        ctx.lineTo(0, curY - 15 * sc);
        ctx.stroke();
        ctx.fillStyle = '#ffe8a8';
        ctx.beginPath();
        ctx.arc(0, curY - 15 * sc, Math.max(1.6, 2.2 * sc), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawPavilionCluster(startX, baseY, sc, elapsed) {
        ctx.save();
        const roofs = [
            { x: startX, w: 62 * sc, h: 22 * sc },
            { x: startX + 54 * sc, w: 78 * sc, h: 30 * sc },
            { x: startX + 122 * sc, w: 56 * sc, h: 20 * sc }
        ];
        for (let i = 0; i < roofs.length; i++) {
            const rf = roofs[i];
            ctx.fillStyle = '#15040b';
            ctx.fillRect(rf.x - rf.w * 0.42, baseY - rf.h, rf.w * 0.84, rf.h + 2);

            ctx.beginPath();
            ctx.moveTo(rf.x - rf.w * 0.62, baseY - rf.h + 2 * sc);
            ctx.quadraticCurveTo(rf.x - rf.w * 0.25, baseY - rf.h - 4 * sc, rf.x, baseY - rf.h - 11 * sc);
            ctx.quadraticCurveTo(rf.x + rf.w * 0.25, baseY - rf.h - 4 * sc, rf.x + rf.w * 0.62, baseY - rf.h + 2 * sc);
            ctx.lineTo(rf.x + rf.w * 0.46, baseY - rf.h + 5 * sc);
            ctx.lineTo(rf.x - rf.w * 0.46, baseY - rf.h + 5 * sc);
            ctx.closePath();
            ctx.fill();

            for (let k = 0; k < 4; k++) {
                const lx = rf.x - rf.w * 0.32 + (k / 3) * rf.w * 0.64;
                const ly = baseY - rf.h * 0.48;
                const tw = 0.72 + 0.28 * Math.sin(elapsed * 2.2 + i * 2 + k);
                ctx.fillStyle = 'rgba(255, 206, 108, ' + tw.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(lx, ly, Math.max(1.5, 2.3 * sc), 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function drawPagodaSkyline(elapsed) {
        ctx.save();
        ctx.fillStyle = 'rgba(34, 9, 18, 0.78)';
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let x = 0; x <= width; x += 24) {
            const n = x / Math.max(width, 1);
            const hill = Math.sin(n * Math.PI * 2.3 + 0.4) * 24 + Math.sin(n * Math.PI * 5.0) * 10 + 30;
            ctx.lineTo(x, horizonY - hill);
        }
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#14040b';
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 1);
        for (let x = 0; x <= width; x += 20) {
            const n = x / Math.max(width, 1);
            const ridge = Math.sin(n * Math.PI * 3.0 + 1.8) * 9 + 10;
            ctx.lineTo(x, horizonY - ridge);
        }
        ctx.lineTo(width, horizonY + 1);
        ctx.closePath();
        ctx.fill();

        const sc = Math.min(1.15, Math.max(0.62, width / 1080));
        drawPagoda(width * (isMobile ? 0.16 : 0.14), horizonY - 4, sc, elapsed);
        drawPavilionCluster(width * (isMobile ? 0.62 : 0.74), horizonY - 2, sc, elapsed);

        const shoreCount = isMobile ? 12 : 24;
        for (let i = 0; i < shoreCount; i++) {
            const lx = width * (0.04 + (i / (shoreCount - 1)) * 0.92);
            const ly = horizonY - 3 - (i % 3) * 2.5;
            const tw = 0.55 + 0.4 * Math.sin(elapsed * 2.6 + i * 1.7);
            ctx.fillStyle = i % 3 === 0
                ? 'rgba(255, 118, 72, ' + tw.toFixed(3) + ')'
                : 'rgba(255, 214, 122, ' + tw.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(lx, ly, isMobile ? 1.4 : 1.9, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // ============================================
    // 7. 场景总合成
    // ============================================
    function renderScene(dt, elapsed) {
        const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
        sky.addColorStop(0, '#0a0514');
        sky.addColorStop(0.45, '#260b19');
        sky.addColorStop(0.82, '#4f1520');
        sky.addColorStop(1, '#6a1e24');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, horizonY + 1);

        if (skyGlow.alpha > 0.003) {
            const gr = Math.max(width, horizonY) * 0.65;
            const gg = ctx.createRadialGradient(skyGlow.x * width, skyGlow.y * height, 0, skyGlow.x * width, skyGlow.y * height, gr);
            gg.addColorStop(0, 'rgba(' + Math.round(skyGlow.r) + ',' + Math.round(skyGlow.g) + ',' + Math.round(skyGlow.b) + ',' + skyGlow.alpha.toFixed(3) + ')');
            gg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gg;
            ctx.fillRect(0, 0, width, horizonY);
            skyGlow.alpha *= Math.exp(-2.8 * dt);
        }

        for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            ctx.globalAlpha = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(elapsed * st.speed + st.phase));
            ctx.fillStyle = st.color;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        drawFullMoon(elapsed);

        for (let i = 0; i < clouds.length; i++) {
            const c = clouds[i];
            c.x += c.speed * dt;
            if (c.x > width + 140) c.x = -140;
            drawAuspiciousCloud(c);
        }

        for (let i = 0; i < lanterns.length; i++) {
            const l = lanterns[i];
            l.y -= l.vy * dt;
            if (l.y < -l.h * 1.4) {
                if (l.isWish) {
                    lanterns.splice(i, 1);
                    i--;
                    continue;
                }
                l.y = horizonY + l.h * 0.8;
                l.x = width * 0.05 + Math.random() * width * 0.90;
            }
            if (l.layer === 0) drawSingleLantern(l, elapsed);
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, horizonY);
        ctx.clip();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(trailsCanvas, 0, 0, width, height);
        ctx.restore();

        updateAndDrawDragonRibbon(dt, elapsed);

        for (let i = 0; i < lanterns.length; i++) {
            if (lanterns[i].layer === 1) drawSingleLantern(lanterns[i], elapsed);
        }

        for (let i = 0; i < lanterns.length; i++) {
            if (lanterns[i].layer === 2) drawSingleLantern(lanterns[i], elapsed);
        }

        for (let i = 0; i < foils.length; i++) {
            const f = foils[i];
            f.y += f.vy * dt;
            f.x += (f.vx + Math.sin(elapsed * 0.9 + f.flipPhase) * 8) * dt;
            f.rot += f.rotSpeed * dt;
            if (f.y > horizonY) { f.y = -8; f.x = Math.random() * width; }
            const flipScale = Math.cos(elapsed * f.flipSpeed + f.flipPhase);
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            ctx.scale(1, Math.max(0.18, Math.abs(flipScale)));
            ctx.fillStyle = flipScale > 0 ? 'rgba(255, 226, 134, 0.78)' : 'rgba(235, 162, 58, 0.68)';
            ctx.fillRect(-f.size * 0.5, -f.size * 0.5, f.size, f.size * 0.75);
            ctx.restore();
        }

        drawPagodaSkyline(elapsed);

        const waterH = height - horizonY;
        const waterBase = ctx.createLinearGradient(0, horizonY, 0, height);
        waterBase.addColorStop(0, '#2a0913');
        waterBase.addColorStop(0.55, '#14040b');
        waterBase.addColorStop(1, '#080206');
        ctx.fillStyle = waterBase;
        ctx.fillRect(0, horizonY, width, waterH);

        const slices = isMobile ? 24 : 36;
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
            const waveX = Math.sin(elapsed * 1.9 + s * 0.45) * (1.4 + frac * 5.2);
            const alpha = (1 - frac) * 0.48;
            if (alpha <= 0.01 || srcY < 0) continue;
            ctx.globalAlpha = alpha;
            ctx.save();
            ctx.translate(waveX, dstY + dstSliceH);
            ctx.scale(1, -1);
            ctx.drawImage(canvas, 0, srcY * dpr, width * dpr, srcSliceH * dpr, 0, 0, width, dstSliceH);
            ctx.restore();
        }
        ctx.restore();
        ctx.globalAlpha = 1;

        const shade = ctx.createLinearGradient(0, horizonY, 0, height);
        shade.addColorStop(0, 'rgba(34, 8, 16, 0.16)');
        shade.addColorStop(0.55, 'rgba(16, 4, 10, 0.46)');
        shade.addColorStop(1, 'rgba(6, 2, 5, 0.85)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, horizonY, width, waterH);

        drawAllPalaceLanterns(elapsed);
    }

    // ============================================
    // 8. 新春上上签卷轴互动（Fortune Scroll → 御制天灯升空）
    // ============================================
    let currentFortuneIdx = -1;
    let lastReleasedFortune = null;

    function pickFortune() {
        let next = Math.floor(Math.random() * FORTUNES.length);
        if (next === currentFortuneIdx) next = (next + 1) % FORTUNES.length;
        currentFortuneIdx = next;
        const f = FORTUNES[next];

        if (fortuneTitleEl) fortuneTitleEl.textContent = f.title;
        if (fortunePoemEl) fortunePoemEl.innerHTML = f.poem.replace('\n', '<br>');
        if (fortuneNoteEl) fortuneNoteEl.textContent = f.note;
        return f;
    }

    function openFortuneScroll() {
        maybeUnlockAudioOnGesture();
        fadeHintOnce();
        pickFortune();
        if (fortuneOverlay) fortuneOverlay.hidden = false;
        playLanternChime();
    }

    function closeFortuneScroll() {
        if (fortuneOverlay) fortuneOverlay.hidden = true;
    }

    function releaseFortuneAsLantern() {
        const f = FORTUNES[currentFortuneIdx >= 0 ? currentFortuneIdx : 0];
        lastReleasedFortune = f;
        closeFortuneScroll();

        // 从画面中央下方冉冉升起一盏特大号鎏金御制天灯，承载 4 字上上签！
        releaseWishLantern(width * 0.5, horizonY * 0.66, f.title, true);
        // 左右再伴飞两盏吉祥灯
        releaseWishLantern(width * 0.30, horizonY * 0.76);
        releaseWishLantern(width * 0.70, horizonY * 0.76);

        playTempleBlessingChord();

        // 齐放 5 朵国风盛世礼花庆贺上上签
        const xs = [0.18, 0.36, 0.50, 0.64, 0.82];
        for (let i = 0; i < xs.length; i++) {
            (function (rx, idx) {
                setTimeout(function () {
                    launchFestiveFirework(width * rx, horizonY * (0.16 + (idx % 2) * 0.08), idx);
                }, idx * 140);
            })(xs[i], i);
        }
    }

    if (drawFortuneBtn) {
        drawFortuneBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            openFortuneScroll();
        });
    }

    if (drawFortunePill) {
        drawFortunePill.addEventListener('click', function (e) {
            e.stopPropagation();
            openFortuneScroll();
        });
    }

    if (redrawBtn) {
        redrawBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            pickFortune();
            playLanternChime();
            if (fortuneScroll) {
                fortuneScroll.classList.remove('is-redrawing');
                void fortuneScroll.offsetWidth;
                fortuneScroll.classList.add('is-redrawing');
            }
        });
    }

    if (releaseBtn) {
        releaseBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            releaseFortuneAsLantern();
        });
    }

    if (fortuneOverlay) {
        fortuneOverlay.addEventListener('click', function (e) {
            if (e.target === fortuneOverlay) closeFortuneScroll();
        });
    }

    window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && fortuneOverlay && !fortuneOverlay.hidden) {
            closeFortuneScroll();
        }
    });

    // ============================================
    // 点击夜空放许愿灯 & 导出新春贺卡（含已抽上上签朱印）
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
        releaseWishLantern(e.clientX, e.clientY);
        playLanternChime();
        launchFestiveFirework(
            Math.max(width * 0.12, Math.min(width * 0.88, e.clientX + (Math.random() - 0.5) * 140)),
            horizonY * (0.14 + Math.random() * 0.24)
        );
    });

    function exportSpringCard() {
        const maxSide = 2200;
        const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
        const outW = Math.max(1, Math.round(canvas.width * scale));
        const outH = Math.max(1, Math.round(canvas.height * scale));

        const card = document.createElement('canvas');
        card.width = outW;
        card.height = outH;
        const c = card.getContext('2d');
        if (!c) return;

        c.drawImage(canvas, 0, 0, outW, outH);

        const minDim = Math.min(outW, outH);
        const pad = Math.round(minDim * 0.032);
        c.strokeStyle = 'rgba(243, 194, 94, 0.36)';
        c.lineWidth = Math.max(1, Math.round(minDim * 0.002));
        c.strokeRect(pad, pad, outW - pad * 2, outH - pad * 2);
        c.strokeStyle = 'rgba(243, 194, 94, 0.16)';
        c.strokeRect(pad + 6, pad + 6, outW - (pad + 6) * 2, outH - (pad + 6) * 2);

        const subFont = Math.round(Math.max(16, minDim * 0.026));
        const subY = pad + subFont * 2.1;
        c.save();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '500 ' + subFont + 'px "Songti SC", "STKaiti", serif';
        c.fillStyle = '#ffebb8';
        c.shadowColor = 'rgba(243, 194, 94, 0.55)';
        c.shadowBlur = Math.round(subFont * 0.6);
        c.fillText(lunarInfo.subtitle, outW * 0.5, subY);

        // 若已抽上上签，将签号朱印雅致印在抬头下方
        const activeFortune = currentFortuneIdx >= 0 ? FORTUNES[currentFortuneIdx] : lastReleasedFortune;
        if (activeFortune) {
            const sealFont = Math.round(Math.max(13, minDim * 0.02));
            c.font = '500 ' + sealFont + 'px "STKaiti", "Songti SC", serif';
            c.fillStyle = '#ffd784';
            c.fillText('上上签 · ' + activeFortune.title, outW * 0.5, subY + subFont * 1.45);
        }

        const mainFont = Math.round(Math.max(18, minDim * 0.028));
        const text = blessingEl ? blessingEl.textContent.trim() : '万家灯火处，岁岁有你在身旁；愿新年胜旧年，欢愉且胜意';
        c.font = '500 ' + mainFont + 'px "Songti SC", "STKaiti", "PingFang SC", serif';
        c.fillStyle = '#fff9ee';
        c.shadowColor = 'rgba(217, 59, 43, 0.55)';
        c.shadowBlur = Math.round(mainFont * 0.65);
        c.fillText(text, outW * 0.5, outH - pad - mainFont * 1.45);
        c.restore();

        const saveUrl = function (url, revoke) {
            const link = document.createElement('a');
            link.download = 'spring-card.png';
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
            exportSpringCard();
        });
    }

    function resize() {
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

        initStars();
        initClouds();
        initLanterns();
        initFoils();
        dragonTrail.length = 0;
    }

    window.addEventListener('resize', resize);
    resize();

    // 开场三朵盛世国风烟花点亮夜空
    setTimeout(function () { launchFestiveFirework(width * 0.22, horizonY * 0.22, 0); }, 200);
    setTimeout(function () { launchFestiveFirework(width * 0.78, horizonY * 0.19, 4); }, 650);
    setTimeout(function () { launchFestiveFirework(width * 0.50, horizonY * 0.16, 1); }, 1150);

    let fwTimer = 1.1;
    let lastTime = performance.now();
    let elapsed = 0;
    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        elapsed += dt;

        fwTimer -= dt;
        if (fwTimer <= 0) {
            launchFestiveFirework(width * (0.14 + Math.random() * 0.72), horizonY * (0.14 + Math.random() * 0.28));
            if (Math.random() < 0.36) {
                launchFestiveFirework(width * (0.16 + Math.random() * 0.68), horizonY * (0.16 + Math.random() * 0.26));
            }
            fwTimer = 0.95 + Math.random() * 0.95;
        }

        updateAndDrawFireworks(dt, elapsed);
        renderScene(dt, elapsed);
    }
    requestAnimationFrame(animate);
})();
