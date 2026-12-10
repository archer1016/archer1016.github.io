// variables
var $window = $(window), gardenCtx, gardenCanvas, $garden, garden;
var clientWidth = $(window).width();
var clientHeight = $(window).height();
var offsetX, offsetY;

// 统一的圣诞展示时间配置与判断（12月6日-26日）
var ChristmasConfig = {
	startMonth: 11, // 12月（0-11）
	startDay: 6,
	endMonth: 11,   // 同月
	endDay: 26
};

function isChristmasPeriod(date) {
	var d = date || new Date();
	var m = d.getMonth();
	var day = d.getDate();
	return m === ChristmasConfig.startMonth && day >= ChristmasConfig.startDay && day <= ChristmasConfig.endDay;
}

// 导出到全局，便于 index.html 等处调用
window.isChristmasPeriod = isChristmasPeriod;

// 情人节展示时间配置与判断（2月12日-14日）
var ValentineConfig = {
	startMonth: 1,  // 2月（0-11）
	startDay: 12,
	endMonth: 1,
	endDay: 14
};

function isValentinePeriod(date) {
	var d = date || new Date();
	var m = d.getMonth();
	var day = d.getDate();
	return m === ValentineConfig.startMonth && day >= ValentineConfig.startDay && day <= ValentineConfig.endDay;
}

// 导出到全局
window.isValentinePeriod = isValentinePeriod;

// 元旦跨年展示时间配置与判断（12月28日-次年1月3日）
var NewYearConfig = {
	startMonth: 11, // 12月（0-11）
	startDay: 28,
	endMonth: 0,    // 次年1月
	endDay: 3
};

function isNewYearPeriod(date) {
	var d = date || new Date();
	var m = d.getMonth();
	var day = d.getDate();
	return (m === NewYearConfig.startMonth && day >= NewYearConfig.startDay) ||
		(m === NewYearConfig.endMonth && day <= NewYearConfig.endDay);
}

// 导出到全局
window.isNewYearPeriod = isNewYearPeriod;

// 农历新年（春节）动态历法判定（除夕前 1 天至正月初六）
var LunarNewYearFallback = {
	2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3],
	2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8],
	2036: [1, 28], 2037: [2, 15], 2038: [2, 4], 2039: [1, 24], 2040: [2, 12]
};
var lunarNewYearCache = {};

function getLunarNewYearDate(year) {
	if (lunarNewYearCache[year]) return lunarNewYearCache[year];
	var resolved = null;
	// 优先使用权威紫金山天文台精确初一日期（避免 2027 年等临近午夜朔望时浏览器 ICU 偏差 1 天）
	if (LunarNewYearFallback[year]) {
		var exact = LunarNewYearFallback[year];
		resolved = new Date(year, exact[0] - 1, exact[1], 0, 0, 0, 0);
	}
	if (!resolved && typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
		try {
			var fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric' });
			for (var m = 0; m <= 1 && !resolved; m++) {
				for (var d = 1; d <= 31; d++) {
					var probe = new Date(year, m, d, 12, 0, 0);
					if (probe.getMonth() !== m) continue;
					var parts = fmt.formatToParts(probe);
					var lm = '', ld = '';
					for (var i = 0; i < parts.length; i++) {
						if (parts[i].type === 'month') lm = parts[i].value;
						if (parts[i].type === 'day') ld = parts[i].value;
					}
					if ((lm === '正月' || lm === '1') && ld === '1') {
						resolved = new Date(year, m, d, 0, 0, 0, 0);
						break;
					}
				}
			}
		} catch (_err) {
			resolved = null;
		}
	}
	if (resolved) lunarNewYearCache[year] = resolved;
	return resolved;
}

function isLunarNewYearPeriod(date) {
	var d = date || new Date();
	var cny = getLunarNewYearDate(d.getFullYear());
	if (!cny) return false;
	var cur = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
	var diffDays = Math.round((cur.getTime() - cny.getTime()) / 86400000);
	return diffDays >= -2 && diffDays <= 5;
}

// 统一解析当前生效的节日场景页面（撞期规则：2 月 14 日优先情人节，其余重叠日优先春节）
function resolveActiveHolidayPage(date) {
	var d = date || new Date();
	if (d.getMonth() === 1 && d.getDate() === 14) {
		return 'valentine.html';
	}
	if (isLunarNewYearPeriod(d)) {
		return 'spring.html';
	}
	if (isValentinePeriod(d)) {
		return 'valentine.html';
	}
	if (isChristmasPeriod(d)) {
		return 'xmas.html';
	}
	if (isNewYearPeriod(d)) {
		return 'newyear.html';
	}
	return null;
}

window.getLunarNewYearDate = getLunarNewYearDate;
window.isLunarNewYearPeriod = isLunarNewYearPeriod;
window.resolveActiveHolidayPage = resolveActiveHolidayPage;

$(function () {
	function initLoveScene() {
		// 节日场景已独立，在节日展示期内跳过爱心初始化
		if (resolveActiveHolidayPage(new Date())) return;

		$loveHeart = $("#loveHeart");
		offsetX = $loveHeart.width() / 2;
		offsetY = $loveHeart.height() / 2 - 55;
    $garden = $("#garden");
    gardenCanvas = $garden[0];
	gardenCanvas.width = $("#loveHeart").width();
    gardenCanvas.height = $("#loveHeart").height()
    gardenCtx = gardenCanvas.getContext("2d");
    gardenCtx.globalCompositeOperation = "source-over";
    garden = new Garden(gardenCtx, gardenCanvas);
	
		var contentWidth = $loveHeart.outerWidth(true) + $("#code").outerWidth(true);
		$("#content").css("width", contentWidth);
		var contentHeight = Math.max($loveHeart.outerHeight(true), $("#code").outerHeight(true));
		$("#content").css("height", contentHeight);
	$("#content").css("margin-top", Math.max(($window.height() - $("#content").height()) / 2, 10));
	$("#content").css("margin-left", Math.max(($window.width() - $("#content").width()) / 2, 10));

    // renderLoop
    setInterval(function () {
        garden.render();
    }, Garden.options.renderSpeed);
	}

    LoveLock.init(initLoveScene);
});

$(window).resize(function() {
    var newWidth = $(window).width();
    var newHeight = $(window).height();
    if (newWidth != clientWidth && newHeight != clientHeight) {
        location.replace(location);
    }
});

function getHeartPoint(angle) {
	var t = angle / Math.PI;
	var x = 19.5 * (16 * Math.pow(Math.sin(t), 3));
	var y = - 20 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
	return new Array(offsetX + x, offsetY + y);
}

function startHeartAnimation() {
	var interval = 30;
	var angle = 10;
	var heart = new Array();
	var totalStars = 0;
	// 略微提高填充密度
	var maxStars = 260;
	var animationTimer = setInterval(function () {
		var point = getHeartPoint(angle);
		var draw = true;
		// 减小最小距离，让星星更密集一些
		var minDistance = 5;
		
		// 检查距离，避免星星太密集
		for (var i = 0; i < heart.length; i++) {
			var p = heart[i];
			var distance = Math.sqrt(Math.pow(p[0] - point[0], 2) + Math.pow(p[1] - point[1], 2));
			if (distance < minDistance) {
				draw = false;
				break;
			}
		}
		
		if (draw && totalStars < maxStars) {
			heart.push(point);
			garden.createParticle(point[0], point[1]);
			totalStars++;
		}
		
		angle += 0.2;
		if (angle >= 30) {
			clearInterval(animationTimer);
			// 继续渲染动画，让星星闪烁
			setTimeout(function() {
			showMessages();
			}, 2000);
		}
	}, interval);
}

var LoveLock = (function () {
	var overlay, card, input, hint, button, toggle, expectedPass, expectedCompact;
	var unlocked = false;
	var unlockCallbacks = [];

	function addUnlockCallback(callback) {
		if (typeof callback !== 'function') {
			return;
		}
		if (unlocked) {
			callback();
		} else {
			unlockCallbacks.push(callback);
		}
	}

	function flushUnlockCallbacks() {
		if (!unlockCallbacks.length) {
			return;
		}
		var queue = unlockCallbacks.slice(0);
		unlockCallbacks = [];
		for (var i = 0; i < queue.length; i++) {
			try {
				queue[i]();
			} catch (err) {
				if (window.console && console.error) {
					console.error(err);
				}
			}
		}
	}

	function normalize(str) {
		return str.replace(/\s+/g, ' ').trim().toLowerCase();
	}

	function setHint(message, color) {
		if (!hint) return;
		hint.text(message).css('color', color || '#999');
	}

	function showError(message) {
		card && card.addClass('love-lock-error');
		setTimeout(function () { card && card.removeClass('love-lock-error'); }, 400);
		setHint(message || '暗号好像不太对，再试试看～', '#d63384');
	}

	function bindInputEvents() {
		if (!input || !input.length) return;
		input.unbind('keypress');
		input.bind('keypress', function (e) {
			var key = e.key || e.keyCode;
			if (key === 'Enter' || key === 13) {
				handleSubmit();
			}
		});
	}

	function changeInputType(targetType) {
		if (!input || !input.length) return;
		var domInput = input[0];
		var typeChanged = true;
		try {
			domInput.setAttribute('type', targetType);
		} catch (err) {
			typeChanged = false;
		}
		if (typeChanged && domInput.type === targetType) {
			return;
		}
		var newInput = input.clone();
		newInput.attr('type', targetType);
		newInput.val(input.val());
		input.replaceWith(newInput);
		input = newInput;
		bindInputEvents();
	}

	function togglePasswordVisibility() {
		if (!input || !toggle) return;
		var isHidden = toggle.hasClass('is-hidden');
		if (isHidden) {
			changeInputType('text');
			toggle.removeClass('is-hidden');
		} else {
			changeInputType('password');
			toggle.addClass('is-hidden');
		}
		var dom = input[0];
		if (dom && dom.focus) {
			dom.focus();
			var length = input.val().length;
			if (dom.setSelectionRange) {
				dom.setSelectionRange(length, length);
			}
		}
	}

	function unlock() {
		if (!overlay) return;
		card && card.addClass('love-lock-success');
		setHint('欢迎回到我们的秘密花园 💗', '#2ec4b6');
		overlay.addClass('love-lock-hidden');
		$('body').removeClass('love-locked');
		setTimeout(function () { overlay.remove(); }, 700);
		unlocked = true;
		flushUnlockCallbacks();
	}

	function handleSubmit() {
		if (!input) return;
		var value = input.val();
		if (!value.trim()) {
			showError('先写下一句暗号吧～');
			return;
		}
		var normalized = normalize(value);
		var compact = normalized.replace(/\s+/g, '');
		if (normalized === expectedPass || compact === expectedCompact) {
			unlock();
		} else {
			showError('暗号好像不太对，再想想？');
		}
	}

	return {
		init: function (onReady) {
			if (onReady) addUnlockCallback(onReady);
			overlay = $('#loveLockOverlay');
			if (!overlay.length) {
				unlocked = true;
				$('body').removeClass('love-locked');
				flushUnlockCallbacks();
				return;
			}
			card = $('#loveLockCard');
			input = $('#loveLockInput');
			hint = $('#loveLockHint');
			button = $('#loveLockBtn');
			toggle = $('#loveLockToggle');
			expectedPass = normalize(window.atob('aSBsb3ZlIHlvdSBtb3JlIHRoYW4gaSBjYW4gc2F5'));
			expectedCompact = expectedPass.replace(/\s+/g, '');
			$('body').addClass('love-locked');
			button.bind('click', handleSubmit);
			bindInputEvents();
			if (toggle.length) {
				toggle.addClass('is-hidden');
				toggle.bind('click', togglePasswordVisibility);
			}
			setTimeout(function () {
				input.trigger('focus');
			}, 500);
		},
		onUnlock: addUnlockCallback
	};
})();

(function($) {
	$.fn.typewriter = function() {
		this.each(function() {
			var $ele = $(this), str = $ele.html(), progress = 0;
			$ele.html('');
			var timer = setInterval(function() {
				var current = str.substr(progress, 1);
				if (current == '<') {
					progress = str.indexOf('>', progress) + 1;
				} else {
					progress++;
				}
				$ele.html(str.substring(0, progress) + (progress & 1 ? '_' : ''));
				if (progress >= str.length) {
					clearInterval(timer);
				}
			}, 75);
		});
		return this;
	};
})(jQuery);

function timeElapse(date){
	var current = Date();
	var seconds = (Date.parse(current) - Date.parse(date)) / 1000;
	var days = Math.floor(seconds / (3600 * 24));
	seconds = seconds % (3600 * 24);
	var hours = Math.floor(seconds / 3600);
	if (hours < 10) {
		hours = "0" + hours;
	}
	seconds = seconds % 3600;
	var minutes = Math.floor(seconds / 60);
	if (minutes < 10) {
		minutes = "0" + minutes;
	}
	seconds = seconds % 60;
	if (seconds < 10) {
		seconds = "0" + seconds;
	}
	var result = "<span class=\"digit\">" + days + "</span> days <span class=\"digit\">" + hours + "</span> hours <span class=\"digit\">" + minutes + "</span> minutes <span class=\"digit\">" + seconds + "</span> seconds"; 
	$("#elapseClock").html(result);
}

function showMessages() {
	adjustWordsPosition();
	$('#messages').fadeIn(5000, function() {
		showLoveU();
	});
}

function adjustWordsPosition() {
	$('#words').css("position", "absolute");
	$('#words').css("top", $("#garden").position().top + 195);
	$('#words').css("left", $("#garden").position().left + 70);
}

function adjustCodePosition() {
	$('#code').css("margin-top", ($("#garden").height() - $("#code").height()) / 2);
}

function showLoveU() {
	$('#loveu').fadeIn(3000);
}