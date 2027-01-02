'use strict';
'require baseclass';
'require maofan.core as core';
'require maofan.overlays as overlays';
'require maofan.client_insight as clientInsight';

var VERSION = '2.7.0';
var REPO_URL = 'https://github.com/lexin8/luci-theme-maofan-glass';
var REPO_RELEASES_URL = REPO_URL + '/releases';
var UPDATE_API_URL = 'https://api.github.com/repos/lexin8/luci-theme-maofan-glass/releases/latest';
var INSTALL_SH_URL = 'https://raw.githubusercontent.com/lexin8/luci-theme-maofan-glass/main/install.sh';
var INSTALL_CMD = 'sh -c "$(curl -fsSL ' + INSTALL_SH_URL + ' || wget -qO- ' + INSTALL_SH_URL + ')"';
var SVG_NS = 'http://www.w3.org/2000/svg';
var DEFAULT_VISIBLE_DEVICES = 6;
var QUICK_MAX = 12;
var QUICK_CATEGORIES = [
	{ key: 'status', title: '状态', iconName: 'chart', href: '/cgi-bin/luci/admin/status/overview' },
	{ key: 'system', title: '系统', iconName: 'settings', href: '/cgi-bin/luci/admin/system/system' },
	{ key: 'services', title: '服务', iconName: 'router', href: '/cgi-bin/luci/admin/services' },
	{ key: 'network', title: '网络', iconName: 'wired', href: '/cgi-bin/luci/admin/network/network' }
];

function quickCategoryByKey(key) {
	for (var qi = 0; qi < QUICK_CATEGORIES.length; qi++) {
		if (QUICK_CATEGORIES[qi].key === key)
			return QUICK_CATEGORIES[qi];
	}
	return null;
}

function quickIconFor(entry) {
	entry = entry || {};
	var text = String((entry.title || '') + ' ' + (entry.path || '') + ' ' + (entry.key || '')).toLowerCase();
	if (/docker|container|podman/.test(text)) return 'globe';
	if (/ddns|域名|dns|acme|cert|证书/.test(text)) return 'globe';
	if (/firewall|防火墙|banip|adblock|acl/.test(text)) return 'shield';
	if (/vpn|wireguard|openvpn|passwall|ssr|proxy|代理/.test(text)) return 'globe';
	if (/disk|挂载|存储|samba|nfs|share|webdav|raid/.test(text)) return 'disk';
	if (/nas|usb|硬盘/.test(text)) return 'nas';
	if (/wifi|wireless|无线/.test(text)) return 'wifi';
	if (/network|interface|网络|接口|路由/.test(text)) return 'wired';
	if (/log|日志|temp|温度|overview|状态|图表/.test(text)) return 'chart';
	if (/reboot|power|电源|重启/.test(text)) return 'power';
	if (/system|系统|软件|package|opkg|备份|backup/.test(text)) return 'settings';
	if (/service|服务/.test(text)) return 'router';
	if (/device|client|终端|主机/.test(text)) return 'devices';
	return 'router';
}

var ICONS = {
	home: 'M3 10l9-7 9 7M5 9v12h14V9M9 21v-7h6v7',
	down: 'M12 5v14M6 13l6 6 6-6',
	up: 'M12 19V5M6 11l6-6 6 6',
	link: 'M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.2M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07l1.4-1.4',
	nat: 'M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM5 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM19 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM10.5 7.5L6.5 16M13.5 7.5l4 8.5',
	refresh: 'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5',
	reboot: 'M12 3v7M6.8 6.2a8 8 0 1 0 10.4 0',
	chart: 'M4 19V11M9.5 19V6M15 19v-8M20.5 19V4',
	globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18',
	devices: 'M3 5.5A1.5 1.5 0 0 1 4.5 4h15A1.5 1.5 0 0 1 21 5.5v9A1.5 1.5 0 0 1 19.5 16h-15A1.5 1.5 0 0 1 3 14.5v-9zM8 20h8M12 16v4',
	router: 'M4 14h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zM7 17h.01M11 17h.01M16 14V6M12 14V9M8 14v-3',
	clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
	wifi: 'M5 12.5a10 10 0 0 1 14 0M8.2 15.8a5.5 5.5 0 0 1 7.6 0M12 19h.01',
	wired: 'M5.5 3h13A1.5 1.5 0 0 1 20 4.5V13a1 1 0 0 1-1 1h-3.2l-1.8 3h-4l-1.8-3H5a1 1 0 0 1-1-1V4.5A1.5 1.5 0 0 1 5.5 3zM8 7v3M12 7v3M16 7v3',
	tv: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v9A1.5 1.5 0 0 1 19.5 17h-15A1.5 1.5 0 0 1 3 15.5v-9zM8 20h8',
	laptop: 'M4 6a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 6v9H4V6zM2 18h20',
	phone: 'M7.5 3h9A1.5 1.5 0 0 1 18 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3zM12 17.5h.01',
	tablet: 'M5.5 3.5h13A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V5a1.5 1.5 0 0 1 1.5-1.5zM12 17.5h.01',
	nas: 'M4 4h16v6H4zM4 14h16v6H4zM7.5 7h.01M7.5 17h.01',
	speaker: 'M7 3h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3zM12 7.5h.01M12 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
	server: 'M4 4h16v6H4zM4 14h16v6H4zM7.5 7h.01M7.5 17h.01M11 7h5M11 17h5',
	watch: 'M9 3h6l1 4H8l1-4zM9 21h6l1-4H8l1 4zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 9.5V12l1.8 1',
	car: 'M4 16h16v3h-2.5v-1.5h-11V19H4v-3zM6.5 16l1.4-4.6A2 2 0 0 1 9.8 10h4.4a2 2 0 0 1 1.9 1.4L17.5 16M7 13.5h.01M17 13.5h.01',
	headphone: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5.5A1.5 1.5 0 0 1 4 17.5V14zM20 14h-3v5h1.5a1.5 1.5 0 0 0 1.5-1.5V14z',
	projector: 'M4 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6.5 10.5h.01M6.5 13.5h.01M9 20h6',
	doorbell: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 16h.01',
	bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.6 1.5 1.6 2.7h4c0-1.2.8-2.1 1.6-2.7A6 6 0 0 0 12 3z',
	vacuum: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 19l2.5-2.5M19 19l-2.5-2.5',
	fridge: 'M6 3h12a1 1 0 0 1 1 1v17H5V4a1 1 0 0 1 1-1zM5 10h14M8.5 6.5v2M8.5 13.5v3',
	washer: 'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM4 8h16M12 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 5.5h.01M10 5.5h.01',
	switch: 'M3 8h18v8H3zM6 12h.01M9.5 12h.01M13 12h.01M16.5 12h.01M7 16v3M17 16v3',
	ap: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13M12 14v6',
	reader: 'M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4zM5 17a2 2 0 0 1 2-2h11M8.5 8h6M8.5 11h4',
	vpn: 'M12 3l7 3v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6l7-3zM9 12l2 2 4-4',
	thermometer: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a3.5 3.5 0 1 0 4 0z',
	disk: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zM4 15h16M8 17.5h.01',
	check: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12.5l2.3 2.3 4.7-4.8',
	alert: 'M12 3L2.5 19.5h19L12 3zM12 9.5v4.5M12 17h.01',
	info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
	exclaim: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16.3h.01',
	sort: 'M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3',
	chevDown: 'M6 9l6 6 6-6',
	close: 'M6 6l12 12M18 6L6 18',
	logout: 'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M15 8l4 4-4 4M9 12h10',
	sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41',
	moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
	palette: 'M12 3a9 9 0 1 0 0 18c1.5 0 2.2-1 2.2-2.2 0-.7-.3-1.2-.3-1.8 0-.8.6-1.4 1.4-1.4H17a4 4 0 0 0 4-4c0-4.4-4-8.6-9-8.6zM7.5 11.5h.01M10 8h.01M14 8h.01M16.5 11h.01',
	settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
	search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20',
	shield: 'M12 3l7 3v5.2c0 4.4-2.9 7.9-7 9.8-4.1-1.9-7-5.4-7-9.8V6l7-3z',
	speed: 'M4.5 17a8 8 0 1 1 15 0M12 13l4.2-4.2M7.5 17h9',
	plus: 'M12 5v14M5 12h14',
	trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5',
	play: 'M8 5l11 7-11 7V5z',
	stop: 'M7 7h10v10H7z',
	power: 'M12 3v9M6.3 6.5a8 8 0 1 0 11.4 0'
};

var WALL_PALETTES = [
	{ id: 'morandi', name: '莫兰迪', label: '莫兰迪', darkWall: false, stops: ['#f4ece5', '#e6c6cc', '#bacdd8'], sheen: 'rgba(255,255,255,0.06)' },
	{ id: 'navy-silver', name: '深海军蓝 + 月光银', label: '海军蓝', darkWall: true, stops: ['#0e2137', '#16324f', '#091727'], sheen: 'rgba(205,225,250,0.08)' },
	{ id: 'beige-gold', name: '米色 + 金色', label: '米金色', darkWall: false, stops: ['#f6efe2', '#eedfc8', '#dfc8a4'], sheen: 'rgba(255,255,255,0.06)' },
	{ id: 'navy-apricot', name: '午夜深蓝 + 柔和杏色', label: '午夜蓝', darkWall: false, stops: ['#f9dec9', '#f2c8ab', '#e6ad8b'], sheen: 'rgba(255,255,255,0.05)' },
	{ id: 'cream-caramel', name: '奶油白 + 焦糖棕', label: '奶油棕', darkWall: false, stops: ['#fcf6ec', '#f4e8d4', '#e8d1b3'], sheen: 'rgba(255,255,255,0.06)' }
];

function paletteByIndex(idx) {
	var n = WALL_PALETTES.length;
	var i = ((Number(idx) || 0) % n + n) % n;
	return WALL_PALETTES[i];
}

function el(tag, cls, text) {
	var n = document.createElement(tag);
	if (cls)
		n.className = cls;
	if (text != null)
		n.textContent = String(text);
	return n;
}

function add(parent, children) {
	children.forEach(function(n) {
		if (n)
			parent.appendChild(n);
	});
	return parent;
}

function setText(node, value) {
	var text = value == null ? '—' : String(value);
	if (node.textContent !== text)
		node.textContent = text;
}

function prefersReducedMotion() {
	try {
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	} catch (e) {
		return false;
	}
}

function isDarkThemeActive() {
	return document.documentElement.getAttribute('data-darkmode') === 'true';
}

function flashKpiRefresh(node) {
	if (!node || !node.closest || !isDarkThemeActive())
		return;
	var card = node.closest('.mf-card.mf-kpi');
	if (!card)
		return;
	card.classList.remove('is-refreshed');
	void card.offsetWidth;
	card.classList.add('is-refreshed');
	if (card.__mfRefTimer)
		clearTimeout(card.__mfRefTimer);
	card.__mfRefTimer = setTimeout(function() {
		card.classList.remove('is-refreshed');
	}, 760);
}

function setNumText(node, value) {
	if (!node)
		return;
	var target = value == null ? '—' : String(value);
	if (prefersReducedMotion() || target === '—' || !/\d/.test(target)) {
		node.__mfOdoText = '';
		node.classList.remove('mf-odo');
		node.removeAttribute('aria-label');
		setText(node, target);
		return;
	}
	if (node.__mfOdoText === target && node.querySelector && node.querySelector('.mf-odo-d')) {
		flashKpiRefresh(node);
		return;
	}
	var prev = node.__mfOdoText || '';
	var animate = !!prev && !!(node.querySelector && node.querySelector('.mf-odo-d'));
	var frag = document.createDocumentFragment();
	var cells = [];
	var rowH = 1.12;
	for (var i = 0; i < target.length; i++) {
		var ch = target.charAt(i);
		if (ch >= '0' && ch <= '9') {
			var rightIdx = target.length - 1 - i;
			var prevCh = prev.length > rightIdx ? prev.charAt(prev.length - 1 - rightIdx) : '';
			var prevD = (prevCh >= '0' && prevCh <= '9') ? Number(prevCh) : 0;
			var dcell = el('span', 'mf-odo-d');
			dcell.setAttribute('aria-hidden', 'true');
			var strip = el('span', 'mf-odo-strip');
			for (var d = 0; d < 10; d++)
				strip.appendChild(el('span', 'mf-odo-n', String(d)));
			strip.style.transform = 'translate3d(0,' + (-(animate ? prevD : Number(ch)) * rowH) + 'em,0)';
			dcell.appendChild(strip);
			frag.appendChild(dcell);
			cells.push({ strip: strip, digit: Number(ch) });
		} else {
			frag.appendChild(el('span', 'mf-odo-sep', ch));
		}
	}
	node.__mfOdoText = target;
	node.classList.add('mf-odo');
	node.setAttribute('aria-label', target);
	node.replaceChildren(frag);
	if (animate) {
		requestAnimationFrame(function() {
			cells.forEach(function(c) {
				c.strip.style.transform = 'translate3d(0,' + (-c.digit * rowH) + 'em,0)';
			});
		});
	}
	flashKpiRefresh(node);
}

function svgNode(tag, attrs) {
	var n = document.createElementNS(SVG_NS, tag);
	Object.keys(attrs || {}).forEach(function(k) {
		n.setAttribute(k, attrs[k]);
	});
	return n;
}

var ICON_ALIASES = { gamepad: 'game', plug: 'iot', mobile: 'phone', phone_android: 'phone' };

function normalizeDeviceIconKey(key) {
	key = String(key || '').trim();
	if (!key || key === 'auto')
		return '';
	return ICON_ALIASES[key] || key;
}

function deviceIconGroup(key) {
	switch (normalizeDeviceIconKey(key)) {
	case 'phone': case 'tablet': case 'watch': case 'reader':
		return 'personal';
	case 'tv': case 'projector': case 'game': case 'speaker': case 'headphone': case 'car':
		return 'media';
	case 'laptop': case 'desktop': case 'server': case 'nas': case 'docker':
		return 'compute';
	case 'router': case 'ap': case 'switch': case 'vpn':
		return 'network';
	case 'camera': case 'doorbell': case 'printer': case 'ac': case 'fridge': case 'washer': case 'vacuum': case 'bulb': case 'iot':
		return 'home';
	default:
		return 'generic';
	}
}

function icon(name, cls) {
	var resolved = ICON_ALIASES[name] || name;
	var svg = svgNode('svg', {
		viewBox: '0 0 24 24',
		'aria-hidden': 'true',
		class: 'mf-ico' + (cls ? ' ' + cls : '')
	});
	var d = ICONS[resolved] || (overlays.EXTRA_ICONS && overlays.EXTRA_ICONS[resolved]) || ICONS.info;
	svg.appendChild(svgNode('path', { d: d }));
	return svg;
}

function button(text, fn, cls, iconName) {
	var b = el('button', cls || 'mf-btn');
	b.type = 'button';
	if (iconName)
		b.appendChild(icon(iconName, 'mf-btn-ico'));
	b.appendChild(el('span', '', text));
	b.onclick = fn;
	return b;
}

function setButtonIcon(btn, name) {
	var path = btn && btn.querySelector('svg.mf-btn-ico path');
	if (path)
		path.setAttribute('d', ICONS[name] || ICONS.info);
}

function cardHeader(iconName, title, iconCls, extra) {
	var left = add(el('div', 'mf-card-title-left'), [
		iconName ? icon(iconName, 'mf-card-ico ' + (iconCls || '')) : null,
		el('h3', '', title)
	]);
	var head = add(el('div', 'mf-card-head'), [left]);
	if (extra)
		head.appendChild(extra);
	return head;
}

function formatUptime(v) {
	if (v == null)
		return '—';
	var d = Math.floor(v / 86400);
	var h = Math.floor((v % 86400) / 3600);
	var m = Math.floor((v % 3600) / 60);
	if (d > 0)
		return d + ' 天 ' + h + ' 小时';
	return h + ' 小时 ' + m + ' 分钟';
}

function formatWanUptime(v) {
	if (v == null || !Number.isFinite(Number(v)) || Number(v) < 0)
		return '—';
	var total = Math.floor(Number(v));
	var d = Math.floor(total / 86400);
	var h = Math.floor((total % 86400) / 3600);
	var m = Math.floor((total % 3600) / 60);
	var s = total % 60;
	function p2(n) { return String(n).padStart(2, '0'); }
	var clock = p2(h) + ':' + p2(m) + ':' + p2(s);
	return d > 0 ? (d + ' 天 ' + clock) : clock;
}

function maskIpValue(v) {
	return String(v == null ? '' : v).replace(/[0-9A-Fa-f]/g, '*');
}

function formatClock(unixSec, withSeconds) {
	var d = new Date(unixSec * 1000);
	var hh = String(d.getHours()).padStart(2, '0');
	var mm = String(d.getMinutes()).padStart(2, '0');
	if (!withSeconds)
		return hh + ':' + mm;
	var ss = String(d.getSeconds()).padStart(2, '0');
	return hh + ':' + mm + ':' + ss;
}

function formatLastSeen(ts, nowSec) {
	if (!ts || !Number.isFinite(ts))
		return '近期曾在线';
	var diff = Math.max(0, (nowSec || Math.floor(Date.now() / 1000)) - ts);
	var d = new Date(ts * 1000);
	var hh = String(d.getHours()).padStart(2, '0');
	var mm = String(d.getMinutes()).padStart(2, '0');
	if (diff < 120)
		return '刚刚离线';
	if (diff < 3600)
		return Math.floor(diff / 60) + ' 分钟前 · ' + hh + ':' + mm;
	if (diff < 86400)
		return Math.floor(diff / 3600) + ' 小时前 · ' + hh + ':' + mm;
	var days = Math.floor(diff / 86400);
	if (days === 1)
		return '昨天 ' + hh + ':' + mm;
	return days + ' 天前 · ' + (d.getMonth() + 1) + '-' + d.getDate();
}

function guessDeviceIcon(name, extra) {
	var s = (String(name || '') + ' ' + String(extra || '')).toLowerCase();
	if (/wireguard|openvpn|\bvpn\b|tailscale|隧道/.test(s))
		return 'vpn';
	if (/投影|projector|xgimi|极米|当贝|坚果投影/.test(s))
		return 'projector';
	if (/门铃|猫眼|doorbell|ring-?door/.test(s))
		return 'doorbell';
	if (/扫地|扫拖|roborock|石头机器人|irobot|追觅|dreame|ecovacs|科沃斯|vacuum/.test(s))
		return 'vacuum';
	if (/洗衣机|washer|washing/.test(s))
		return 'washer';
	if (/冰箱|fridge|refrigerator/.test(s))
		return 'fridge';
	if (/电纸书|阅读器|kindle|kobo|boox|掌阅|reader/.test(s))
		return 'reader';
	if (/耳机|headphone|airpods|earbuds|beats|sony-?wh|bose-?qc|韶音|shokz/.test(s))
		return 'headphone';
	if (/车机|车载|carplay|carlife|tesla|特斯拉|比亚迪|byd/.test(s))
		return 'car';
	if (/智能灯|台灯|灯泡|吸顶灯|yeelight|philips-?hue|\bbulb|light-?strip/.test(s))
		return 'bulb';
	if (/手表|手环|watch|amazfit|garmin|fitbit|mi-?band|华为手环|小米手环/.test(s))
		return 'watch';
	if (/交换机|switch-|sw-\d| gigabit switch/.test(s))
		return 'switch';
	if (/无线ap|无线 ap|access-?point|access point|\bap-|\bap\d|unifi|ubiquiti|mesh/.test(s))
		return 'ap';
	if (/机顶盒|电视盒|tvbox|tv-?box|settop|小米盒子|chromecast|appletv|apple tv|roku|firetv|fire tv|电视|tv\b|bravia|mitv/.test(s))
		return 'tv';
	if (/ps5|ps4|playstation|xbox|switch|nintendo|steamdeck|steam deck|游戏机|掌机|游戏/.test(s))
		return 'game';
	if (/camera|摄像|监控|ipc|ezviz|萤石|tapo|imou|hikvision|海康|dahua|大华|cam\b/.test(s))
		return 'camera';
	if (/printer|打印|epson|canon|brother|hp-?laser|hp-?desk|hp-?envy/.test(s))
		return 'printer';
	if (/空调|aircon|air-?condition|gree|格力|midea|美的|haier|海尔|daikin|大金|hisense-?ac|奥克斯|aux-?ac/.test(s))
		return 'ac';
	if (/docker|proxmox|pve|qemu|esxi|lxc|k8s|container|容器|虚拟机|ubuntu|debian|centos|alpine|vm-/.test(s))
		return 'docker';
	if (/nas|synology|群晖|qnap|威联通|fnos|飞牛|truenas|unraid|ds\d+|绿联.*nas|极空间/.test(s))
		return 'nas';
	if (/服务器|server|rack-?server|rackmount/.test(s))
		return 'server';
	if (/路由|router|openwrt|immortalwrt|网关|gateway|mesh|ax\d+|be\d+/.test(s))
		return 'router';
	if (/ipad|tablet|平板|\bpad\b|matepad|galaxy-?tab/.test(s))
		return 'tablet';
	if (/iphone|xiaomi|小米|redmi|红米|huawei|华为|honor|荣耀|oppo|vivo|oneplus|一加|pixel|galaxy|phone|android|手机/.test(s))
		return 'phone';
	if (/macbook|laptop|notebook|thinkpad|thinkbook|surface|笔记本|便携/.test(s))
		return 'laptop';
	if (/desktop|imac|workstation|win-|windows|\bpc\b|台式|电脑|主机/.test(s))
		return 'desktop';
	if (/soundbox|homepod|echo|speaker|音箱|音响|soundbar|sound|audio|小爱|小度|天猫精灵/.test(s))
		return 'speaker';
	if (/lumi|aqara|米家|mijia|yeelight|plug|插座|sensor|传感器|esp|tuya|涂鸦|iot|smart|智能/.test(s))
		return 'iot';
	return 'devices';
}

function deviceLimitInfo(d, limits) {
	if (!d || !d.client)
		return null;
	if (!limits || typeof limits !== 'object')
		return null;
	var mac = String(d.client.mac || '').toLowerCase();
	var lim = limits[mac];
	if (!lim)
		return null;
	var down = Number(lim.down_kbps) || 0;
	var up = Number(lim.up_kbps) || 0;
	if (down <= 0 && up <= 0)
		return null;
	var parts = [];
	var desc = [];
	if (down > 0) {
		var downText = formatLimitRate(down);
		parts.push('↓' + downText);
		desc.push('下载 ' + downText + 'bps');
	}
	if (up > 0) {
		var upText = formatLimitRate(up);
		parts.push('↑' + upText);
		desc.push('上传 ' + upText + 'bps');
	}
	return {
		text: '限速 ' + parts.join(' '),
		title: '已限速 · ' + desc.join(' / ')
	};
}

function formatLimitRate(kbps) {
	var n = Number(kbps) || 0;
	if (n <= 0)
		return '';
	var mbps = n / 1000;
	if (Math.abs(mbps - Math.round(mbps)) < 0.05)
		return Math.round(mbps) + 'M';
	return mbps.toFixed(1).replace(/\.0$/, '') + 'M';
}

function formatLinkSpeed(mbps) {
	var n = Number(mbps) || 0;
	if (n <= 0)
		return '';
	// 2.5G 及以上显示 G（如 2.5G、10G）；2.5G 以下显示 M（如 2401M、1201M、1000M）
	if (n >= 2500) {
		var g = n / 1000;
		return (Math.abs(g - Math.round(g)) < 0.05 ? String(Math.round(g)) : g.toFixed(1).replace(/\.0$/, '')) + 'G';
	}
	return Math.round(n) + 'M';
}

function linkRateTone(speed) {
	var n = Number(speed) || 0;
	if (n >= 1000)
		return 'ok';
	if (n >= 100)
		return 'warn';
	return 'danger';
}

function accessSignalQuality(dbm) {
	if (dbm == null)
		return { bars: 0, text: '未知', cls: 'muted' };
	if (dbm >= -60)
		return { bars: 4, text: '极佳', cls: 'ok' };
	if (dbm >= -70)
		return { bars: 3, text: '良好', cls: 'ok' };
	if (dbm >= -80)
		return { bars: 2, text: '一般', cls: 'warn' };
	return { bars: 1, text: '较弱', cls: 'danger' };
}

function createAccessSignalBars(bars, tone) {
	var svg = svgNode('svg', { viewBox: '0 0 20 16', 'aria-hidden': 'true', class: 'mf-sig-bars mf-access-sig tone-' + (tone || 'muted') });
	var heights = [4, 7, 10, 14];
	heights.forEach(function(h, idx) {
		svg.appendChild(svgNode('rect', {
			x: 1 + idx * 5,
			y: 15 - h,
			width: 3.4,
			height: h,
			rx: 1,
			class: idx < bars ? 'is-on' : 'is-off'
		}));
	});
	return svg;
}

function deviceAccessRate(d, isOfflineTab) {
	if (!d || !d.client || isOfflineTab)
		return null;
	var c = d.client;
	if (c.wireless) {
		var rx = Number(c.wireless.rx_rate) || 0;
		var tx = Number(c.wireless.tx_rate) || 0;
		var wrate = Math.max(rx, tx);
		if (wrate > 0) {
			var wlabel = formatLinkSpeed(wrate);
			return { speed: wrate, label: wlabel, title: 'Wi-Fi 协商速率 ' + wlabel + '（' + Math.round(wrate) + ' Mbps）' };
		}
	}
	var ls = Number(c.link_speed) || 0;
	if (ls > 0) {
		var label = formatLinkSpeed(ls);
		if (label)
			return { speed: ls, label: label, title: (c.vpn ? 'VPN 隧道' : '接入速率 ') + label + (c.vpn ? '' : ('（' + Math.round(ls) + ' Mbps）')) };
	}
	return null;
}

function formatCores(n) {
	if (!n)
		return '';
	var zh = { 1: '单核', 2: '双核', 4: '四核', 6: '六核', 8: '八核', 12: '十二核', 16: '十六核' };
	return zh[n] || (n + ' 核');
}

function formatWanProto(proto) {
	var p = String(proto || '').toLowerCase();
	if (p === 'pppoe')
		return 'PPPoE 拨号';
	if (p === 'dhcp')
		return 'DHCP 动态';
	if (p === 'static')
		return '静态 IP';
	if (p === 'dhcpv6')
		return 'DHCPv6';
	return p ? p.toUpperCase() : '未知协议';
}

function wanModeLabel(proto) {
	var p = String(proto || '').toLowerCase();
	if (p === 'pppoe' || p === 'pptp' || p === 'l2tp' || p === 'wwan' || p === 'qmi' || p === 'mbim' || p === 'ncm' || p === '3g' || p === 'lte')
		return '拨号';
	return '桥接 / 重连';
}

function formatHtmode(mode) {
	var s = String(mode || '').trim().toUpperCase();
	if (!s)
		return '';
	if (s === 'NOHT')
		return '基础模式 · 20 MHz';
	var m = s.match(/^(EHT|HE|VHT|HT)(\d+)/);
	if (m) {
		var genMap = { EHT: 'Wi-Fi 7', HE: 'Wi-Fi 6', VHT: 'Wi-Fi 5', HT: 'Wi-Fi 4' };
		return genMap[m[1]] + ' · ' + m[2] + ' MHz';
	}
	return mode;
}

function formatPortSpeed(speed, up) {
	if (!up)
		return '未连接';
	if (speed == null || speed <= 0)
		return '已连接';
	if (speed >= 10000)
		return (speed / 1000).toFixed(0) + 'G';
	if (speed >= 1000)
		return (speed % 1000 === 0 ? (speed / 1000).toFixed(0) : (speed / 1000).toFixed(1)) + 'G';
	return speed + 'M';
}

function createPortSvg(media) {
	var svg = svgNode('svg', { viewBox: '0 0 28 24', 'aria-hidden': 'true', class: 'mf-port-svg' });
	if (media === 'usb') {
		svg.appendChild(svgNode('line', { x1: 14, y1: 19.5, x2: 14, y2: 5.5, stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
		svg.appendChild(svgNode('path', { d: 'M11.5 7.5L14 4.5l2.5 3', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('path', { d: 'M14 15.5l-5-3.2V9.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('circle', { cx: 9, cy: 9, r: 1.6, fill: 'currentColor' }));
		svg.appendChild(svgNode('path', { d: 'M14 13.5l5-2.6V9.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
		svg.appendChild(svgNode('rect', { x: 17.5, y: 7.4, width: 3, height: 3, rx: 0.6, fill: 'currentColor' }));
		svg.appendChild(svgNode('circle', { cx: 14, cy: 19.5, r: 2, fill: 'currentColor' }));
	} else if (media === 'sfp') {
		svg.appendChild(svgNode('rect', { x: 2, y: 4, width: 24, height: 16, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }));
		svg.appendChild(svgNode('rect', { x: 6, y: 8, width: 6, height: 8, rx: 1, fill: 'currentColor', opacity: '0.85' }));
		svg.appendChild(svgNode('rect', { x: 16, y: 8, width: 6, height: 8, rx: 1, fill: 'currentColor', opacity: '0.85' }));
		svg.appendChild(svgNode('line', { x1: 14, y1: 5, x2: 14, y2: 19, stroke: 'currentColor', 'stroke-width': 1.3, opacity: '0.5' }));
	} else {
		svg.appendChild(svgNode('path', {
			d: 'M4 5.5C4 4.4 4.9 3.5 6 3.5h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2h-3.5l-1.5 2.5h-6L9.5 17.5H6c-1.1 0-2-.9-2-2v-10z',
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': 1.8,
			'stroke-linejoin': 'round'
		}));
		[8.5, 11.5, 14.5, 17.5, 19.5].forEach(function(px) {
			svg.appendChild(svgNode('line', { x1: px, y1: 6.5, x2: px, y2: 11, stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
		});
	}
	return svg;
}

function createSparkline(values, colorVar) {
	var w = 60, h = 17;
	var svg = svgNode('svg', { viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true', class: 'mf-spark' });
	var pts = (values || []).filter(function(v) { return v != null && Number.isFinite(v); });
	if (pts.length < 2) {
		svg.appendChild(svgNode('line', {
			x1: 2,
			x2: w - 2,
			y1: h - 3,
			y2: h - 3,
			stroke: 'var(--mf-border)',
			'stroke-width': 1.4,
			'stroke-linecap': 'round'
		}));
		return svg;
	}
	var max = Math.max.apply(null, pts);
	if (max <= 0)
		max = 1;
	var d = '';
	pts.forEach(function(v, idx) {
		var x = 2 + (idx / (pts.length - 1)) * (w - 4);
		var y = (h - 2.5) - (v / max) * (h - 5);
		d += (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
	});
	svg.appendChild(svgNode('path', {
		d: d,
		fill: 'none',
		stroke: colorVar,
		'stroke-width': 1.6,
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round'
	}));
	return svg;
}

function buildDetailText(client) {
	var parts = ['MAC ' + client.mac, '状态 ' + client.state];
	if (client.ipv6 && client.ipv6 !== client.ip)
		parts.push('IPv6 ' + client.ipv6);
	if (client.signal != null)
		parts.push('无线信号 ' + client.signal + ' dBm');
	parts.push('速率按 30 秒周期估算，受硬件加速影响');
	return parts.join('　·　');
}

function createTrafficChart(container, idPrefix) {
	var state = { mode: 'line', samples: [], seconds: 300, start: 0, end: 0, max: 10, hoverX: null, barSig: null };
	var gradPrefix = idPrefix || 'mf';
	var svg = svgNode('svg', { viewBox: '0 0 720 218', role: 'img', class: 'mf-chart-svg' });
	var tooltip = el('div', 'mf-chart-tip');
	tooltip.style.display = 'none';
	add(container, [svg, tooltip]);

	var X0 = 58, X1 = 706, W = X1 - X0, Y0 = 18, Y1 = 178, H = Y1 - Y0;
	function setAxisLeft(val) {
		X0 = val;
		W = X1 - X0;
	}

	var defs = svgNode('defs');
	var gDown = svgNode('linearGradient', { id: gradPrefix + '-grad-down', x1: '0', y1: '0', x2: '0', y2: '1' });
	gDown.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.26' }));
	gDown.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-down)', 'stop-opacity': '0.01' }));
	var gUp = svgNode('linearGradient', { id: gradPrefix + '-grad-up', x1: '0', y1: '0', x2: '0', y2: '1' });
	gUp.appendChild(svgNode('stop', { offset: '0%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.16' }));
	gUp.appendChild(svgNode('stop', { offset: '100%', 'stop-color': 'var(--mf-up)', 'stop-opacity': '0.01' }));
	var sDown = svgNode('linearGradient', { id: gradPrefix + '-stroke-down', x1: '0%', y1: '0', x2: '100%', y2: '0' });
	sDown.appendChild(svgNode('stop', { offset: '0%', 'stop-color': '#ffb86b' }));
	sDown.appendChild(svgNode('stop', { offset: '55%', 'stop-color': '#ff6b9d' }));
	sDown.appendChild(svgNode('stop', { offset: '100%', 'stop-color': '#b44aff' }));
	var sUp = svgNode('linearGradient', { id: gradPrefix + '-stroke-up', x1: '0%', y1: '0', x2: '100%', y2: '0' });
	sUp.appendChild(svgNode('stop', { offset: '0%', 'stop-color': '#00ff88' }));
	sUp.appendChild(svgNode('stop', { offset: '55%', 'stop-color': '#00e5ff' }));
	sUp.appendChild(svgNode('stop', { offset: '100%', 'stop-color': '#0088ff' }));
	defs.appendChild(gDown);
	defs.appendChild(gUp);
	defs.appendChild(sDown);
	defs.appendChild(sUp);

	var gridLayer = svgNode('g', { class: 'mf-chart-grid' });
	var areaLayer = svgNode('g', { class: 'mf-chart-area' });
	var lineLayer = svgNode('g', { class: 'mf-chart-lines' });
	var axisLayer = svgNode('g', { class: 'mf-chart-axis' });
	var hoverLayer = svgNode('g', { class: 'mf-chart-hover' });

	var hoverLine = svgNode('line', { y1: Y0, y2: Y1, stroke: 'var(--mf-muted)', 'stroke-width': 1, 'stroke-dasharray': '3,3', opacity: '0.65', class: 'mf-chart-guide' });
	var dotDown = svgNode('circle', { r: 4, fill: 'var(--mf-down)', stroke: 'var(--mf-card)', 'stroke-width': 2, class: 'mf-chart-hdot mf-hdot-down' });
	var dotUp = svgNode('circle', { r: 4, fill: 'var(--mf-up)', stroke: 'var(--mf-card)', 'stroke-width': 2, class: 'mf-chart-hdot mf-hdot-up' });
	hoverLayer.style.display = 'none';
	hoverLayer.appendChild(hoverLine);
	hoverLayer.appendChild(dotDown);
	hoverLayer.appendChild(dotUp);

	svg.appendChild(defs);
	svg.appendChild(gridLayer);
	svg.appendChild(areaLayer);
	svg.appendChild(lineLayer);
	svg.appendChild(axisLayer);
	svg.appendChild(hoverLayer);

	function calcY(bytesPerSec) {
		var mbps = Math.min(state.max, Math.max(0, bytesPerSec || 0));
		return Y1 - (mbps / state.max) * H;
	}

	function updateHover(clientX) {
		if (state.mode !== 'line')
			return;
		var rect = svg.getBoundingClientRect();
		if (!rect.width)
			return;
		var svgX = ((clientX - rect.left) / rect.width) * 720;
		if (svgX < X0 || svgX > X1 || !state.samples.length) {
			hideHover();
			return;
		}
		var targetTime = state.start + ((svgX - X0) / W) * state.seconds;
		var best = null;
		var bestDist = Infinity;
		state.samples.forEach(function(s) {
			if (s.time < state.start || s.rx == null)
				return;
			var dist = Math.abs(s.time - targetTime);
			if (dist < bestDist) {
				bestDist = dist;
				best = s;
			}
		});
		if (!best || bestDist > Math.max(15, state.seconds / 25)) {
			hideHover();
			return;
		}
		var px = X0 + ((best.time - state.start) / state.seconds) * W;
		var yDown = calcY(best.rx);
		var yUp = calcY(best.tx);

		hoverLine.setAttribute('x1', px.toFixed(1));
		hoverLine.setAttribute('x2', px.toFixed(1));
		dotDown.setAttribute('cx', px.toFixed(1));
		dotDown.setAttribute('cy', yDown.toFixed(1));
		dotUp.setAttribute('cx', px.toFixed(1));
		dotUp.setAttribute('cy', yUp.toFixed(1));
		hoverLayer.style.display = '';

		tooltip.replaceChildren(
			el('div', 'mf-tip-time', formatClock(best.time, true)),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', '下载'), el('strong', '', core.rate(best.rx))]),
			add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', '上传'), el('strong', '', core.rate(best.tx))])
		);
		tooltip.style.display = '';
		var leftPct = (px / 720) * 100;
		tooltip.style.left = leftPct > 72 ? '' : (leftPct + '%');
		tooltip.style.right = leftPct > 72 ? ((100 - leftPct) + '%') : '';
		tooltip.classList.toggle('is-right', leftPct > 72);
	}

	function hideHover() {
		state.hoverX = null;
		hoverLayer.style.display = 'none';
		tooltip.style.display = 'none';
	}

	function replayPeriodMorph() {
		if (prefersReducedMotion())
			return;
		svg.classList.remove('is-period-morph');
		void svg.getBoundingClientRect();
		svg.classList.add('is-period-morph');
		if (state.morphTimer)
			clearTimeout(state.morphTimer);
		state.morphTimer = setTimeout(function() {
			svg.classList.remove('is-period-morph');
		}, 620);
	}

	svg.addEventListener('mousemove', function(e) {
		if (state.mode !== 'line')
			return;
		state.hoverX = e.clientX;
		updateHover(e.clientX);
	});
	svg.addEventListener('mouseleave', hideHover);

	function niceByteCeiling(peakBytes) {
		if (peakBytes <= 0)
			return 8 * 1048576;
		var targetMb = (peakBytes * 1.12) / 1048576;
		var steps = [
			4, 8, 12, 20, 40, 80, 120, 200, 400, 600, 800,
			1024, 2048, 4096, 6144, 8192, 10240, 12288, 16384, 20480,
			28672, 32768, 40960, 49152, 61440, 81920, 102400,
			122880, 163840, 204800, 286720, 409600, 614400, 819200, 1024000
		];
		for (var i = 0; i < steps.length; i++) {
			if (targetMb <= steps[i])
				return steps[i] * 1048576;
		}
		return Math.ceil(targetMb / 204800) * 204800 * 1048576;
	}

	function formatAxisBytes(b) {
		if (b <= 0)
			return '0 MB';
		if (b >= 1073741824) {
			var g = b / 1073741824;
			var gs = (g >= 10 || Math.abs(g - Math.round(g)) < 0.05) ? String(Math.round(g)) : g.toFixed(1);
			return gs + ' GB';
		}
		var m = b / 1048576;
		var ms = (m >= 10 || Math.abs(m - Math.round(m)) < 0.05) ? String(Math.round(m)) : m.toFixed(1);
		return ms + ' MB';
	}

	function updateBars(mode, stats) {
		var rows = [];
		var labels = [];
		var tipTitles = [];
		var curIdx = -1;
		if (mode === 'today') {
			var hourly = (stats && Array.isArray(stats.hourly) && stats.hourly.length === 24) ? stats.hourly : [];
			curIdx = stats && stats.current_hour != null ? stats.current_hour : -1;
			for (var h = 0; h < 24; h++) {
				var pair = hourly[h] || [0, 0];
				var hh = String(h).padStart(2, '0');
				var hhNext = String((h + 1) % 24).padStart(2, '0');
				rows.push([pair[0] || 0, pair[1] || 0]);
				labels.push(h % 3 === 0 || h === 23 ? (hh + ':00') : '');
				tipTitles.push('今日 ' + hh + ':00 - ' + hhNext + ':00');
			}
		} else {
			var dates = (stats && Array.isArray(stats.dates)) ? stats.dates : [];
			var daily = (stats && Array.isArray(stats.daily)) ? stats.daily : [];
			curIdx = 6;
			for (var d = 0; d < 7; d++) {
				var dp = daily[d] || [0, 0];
				var ds = dates[d] || '';
				rows.push([dp[0] || 0, dp[1] || 0]);
				labels.push(d === 6 ? '今日' : (ds.length >= 10 ? ds.slice(5) : ds));
				tipTitles.push(d === 6 && ds ? ('今日 · ' + ds.slice(5)) : (ds || ('第 ' + (d + 1) + ' 天')));
			}
		}

		var sig = mode + '|' + curIdx + '|' + JSON.stringify(rows) + '|' + JSON.stringify(labels);
		if (state.mode === mode && state.barSig === sig)
			return;
		var wasMode = state.mode;
		state.mode = mode;
		state.barSig = sig;
		hideHover();

		svg.setAttribute('aria-label', mode === 'today' ? '今日全家庭每小时上下行流量' : '最近 7 天全家庭每日上下行流量');
		gridLayer.replaceChildren();
		areaLayer.replaceChildren();
		lineLayer.replaceChildren();
		axisLayer.replaceChildren();

		var peak = 0;
		rows.forEach(function(r) {
			if (r[0] > peak) peak = r[0];
			if (r[1] > peak) peak = r[1];
		});
		var maxBytes = niceByteCeiling(peak);
		setAxisLeft(formatAxisBytes(maxBytes).length >= 7 ? 62 : 58);

		for (var i = 0; i < 5; i++) {
			var y = Y0 + (i / 4) * H;
			gridLayer.appendChild(svgNode('line', {
				x1: X0, x2: X1, y1: y.toFixed(1), y2: y.toFixed(1),
				stroke: 'var(--mf-border)', 'stroke-dasharray': i === 4 ? '' : '3,3', 'stroke-width': 1
			}));
			var val = maxBytes * (1 - i / 4);
			var yt = svgNode('text', { x: X0 - 8, y: (y + 4).toFixed(1), 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mf-muted)' });
			yt.textContent = formatAxisBytes(val);
			axisLayer.appendChild(yt);
		}

		var n = rows.length;
		var slotW = W / n;

		function showTipAt(idx, cx, rx, tx) {
			tooltip.replaceChildren(
				el('div', 'mf-tip-time', tipTitles[idx]),
				add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot down'), el('span', '', '下载'), el('strong', '', core.bytes(rx))]),
				add(el('div', 'mf-tip-row'), [el('i', 'mf-tip-dot up'), el('span', '', '上传'), el('strong', '', core.bytes(tx))]),
				add(el('div', 'mf-tip-row mf-tip-total'), [el('span', '', '全家合计'), el('strong', '', core.bytes(rx + tx))])
			);
			tooltip.style.display = '';
			var leftPct = (cx / 720) * 100;
			tooltip.style.left = leftPct > 68 ? '' : (leftPct + '%');
			tooltip.style.right = leftPct > 68 ? ((100 - leftPct) + '%') : '';
			tooltip.classList.toggle('is-right', leftPct > 68);
		}

		function buildSmoothPath(pts) {
			if (!pts.length) return '';
			if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
			var m = [];
			var d = [];
			for (var i = 0; i < pts.length - 1; i++) {
				var dx = pts[i + 1].x - pts[i].x || 1;
				d.push((pts[i + 1].y - pts[i].y) / dx);
			}
			m.push(d[0]);
			for (var j = 1; j < pts.length - 1; j++) {
				if (d[j - 1] * d[j] <= 0)
					m.push(0);
				else
					m.push((d[j - 1] + d[j]) / 2);
			}
			m.push(d[d.length - 1]);
			for (var k = 0; k < d.length; k++) {
				if (d[k] === 0) {
					m[k] = 0;
					m[k + 1] = 0;
				} else {
					var a = m[k] / d[k], b = m[k + 1] / d[k];
					var s = a * a + b * b;
					if (s > 9) {
						var t = 3 / Math.sqrt(s);
						m[k] = t * a * d[k];
						m[k + 1] = t * b * d[k];
					}
				}
			}
			var path = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
			for (var p = 0; p < pts.length - 1; p++) {
				var step = (pts[p + 1].x - pts[p].x) / 3;
				var cp1x = pts[p].x + step;
				var cp1y = Math.max(Y0, Math.min(Y1, pts[p].y + m[p] * step));
				var cp2x = pts[p + 1].x - step;
				var cp2y = Math.max(Y0, Math.min(Y1, pts[p + 1].y - m[p + 1] * step));
				path += 'C' + cp1x.toFixed(1) + ',' + cp1y.toFixed(1) +
					' ' + cp2x.toFixed(1) + ',' + cp2y.toFixed(1) +
					' ' + pts[p + 1].x.toFixed(1) + ',' + pts[p + 1].y.toFixed(1);
			}
			return path;
		}

		var isToday = mode === 'today';
		var lastActive = isToday ? ((curIdx >= 0 && curIdx < n) ? curIdx : (n - 1)) : (n - 1);
		if (isToday) {
			for (var hi = n - 1; hi > lastActive; hi--) {
				if (rows[hi][0] > 0 || rows[hi][1] > 0) {
					lastActive = hi;
					break;
				}
			}
		}
		var rxPts = [], txPts = [];
		for (var idx = 0; idx <= lastActive; idx++) {
			var cx = X0 + slotW * (idx + 0.5);
			var ry = Y1 - (rows[idx][0] / maxBytes) * H;
			var ty = Y1 - (rows[idx][1] / maxBytes) * H;
			rxPts.push({ x: cx, y: Math.max(Y0, Math.min(Y1, ry)) });
			txPts.push({ x: cx, y: Math.max(Y0, Math.min(Y1, ty)) });
		}

		var guideLine = svgNode('line', {
			y1: Y0, y2: Y1, stroke: 'var(--mf-muted)', 'stroke-dasharray': '3,3', 'stroke-width': 1, opacity: '0.6'
		});
		guideLine.style.display = 'none';
		var hoverR = isToday ? 4 : 5.2;
		var dotRx = svgNode('circle', { r: hoverR, fill: 'var(--mf-down)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
		var dotTx = svgNode('circle', { r: hoverR, fill: 'var(--mf-up)', stroke: 'var(--mf-card)', 'stroke-width': 2 });
		dotRx.style.display = 'none';
		dotTx.style.display = 'none';

		[[rxPts, 'url(#' + gradPrefix + '-grad-down)', 'var(--mf-down)'], [txPts, 'url(#' + gradPrefix + '-grad-up)', 'var(--mf-up)']].forEach(function(series) {
			var pts = series[0];
			if (!pts.length) return;
			var lineD = buildSmoothPath(pts);
			if (pts.length >= 2) {
				var areaD = lineD + 'L' + pts[pts.length - 1].x.toFixed(1) + ',' + Y1 + 'L' + pts[0].x.toFixed(1) + ',' + Y1 + 'Z';
				areaLayer.appendChild(svgNode('path', { d: areaD, fill: series[1] }));
			}
			lineLayer.appendChild(svgNode('path', {
				d: lineD,
				fill: 'none',
				stroke: series[2],
				'stroke-width': 2.2,
				'stroke-linejoin': 'round',
				'stroke-linecap': 'round'
			}));
			if (!isToday) {
				pts.forEach(function(pt) {
					lineLayer.appendChild(svgNode('circle', {
						cx: pt.x.toFixed(1),
						cy: pt.y.toFixed(1),
						r: 3.6,
						fill: series[2],
						stroke: 'var(--mf-card)',
						'stroke-width': 2
					}));
				});
			} else if (pts.length === 1) {
				lineLayer.appendChild(svgNode('circle', { cx: pts[0].x.toFixed(1), cy: pts[0].y.toFixed(1), r: 3.2, fill: series[2] }));
			}
		});
		lineLayer.appendChild(guideLine);
		lineLayer.appendChild(dotRx);
		lineLayer.appendChild(dotTx);

		rows.forEach(function(pair, i) {
			var cx = X0 + slotW * (i + 0.5);
			if (labels[i]) {
				var xl = svgNode('text', {
					x: cx.toFixed(1),
					y: 204,
					'font-size': 11,
					'text-anchor': 'middle',
					fill: i === curIdx ? 'var(--mf-ink)' : 'var(--mf-muted)',
					'font-weight': i === curIdx ? '650' : '400'
				});
				xl.textContent = labels[i];
				axisLayer.appendChild(xl);
			}
			var hit = svgNode('rect', {
				x: (X0 + slotW * i).toFixed(1),
				y: Y0 - 4,
				width: slotW.toFixed(1),
				height: H + 30,
				fill: 'transparent',
				class: 'mf-bar-hover-slot'
			});
			function focusSlot() {
				guideLine.setAttribute('x1', cx.toFixed(1));
				guideLine.setAttribute('x2', cx.toFixed(1));
				guideLine.style.display = '';
				if (i <= lastActive) {
					dotRx.setAttribute('cx', cx.toFixed(1));
					dotRx.setAttribute('cy', rxPts[i].y.toFixed(1));
					dotTx.setAttribute('cx', cx.toFixed(1));
					dotTx.setAttribute('cy', txPts[i].y.toFixed(1));
					dotRx.style.display = '';
					dotTx.style.display = '';
				} else {
					dotRx.style.display = 'none';
					dotTx.style.display = 'none';
				}
				showTipAt(i, cx, pair[0], pair[1]);
			}
			hit.addEventListener('mouseenter', focusSlot);
			hit.addEventListener('click', focusSlot);
			lineLayer.appendChild(hit);
		});

		if (peak <= 0) {
			var emptyNote = svgNode('text', { x: 380, y: 102, 'font-size': 12, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
			emptyNote.textContent = isToday ? '今日按小时统计已启动，随家庭流量自动累积' : '近 7 天统计已启动，随家庭流量自动累积';
			axisLayer.appendChild(emptyNote);
		}

		svg.onmouseleave = function() {
			guideLine.style.display = 'none';
			dotRx.style.display = 'none';
			dotTx.style.display = 'none';
			tooltip.style.display = 'none';
		};
		if (wasMode !== mode)
			replayPeriodMorph();
	}

	function update(samples, seconds) {
		var wasMode = state.mode;
		state.mode = 'line';
		state.barSig = null;
		svg.onmouseleave = null;
		state.samples = samples;
		state.seconds = seconds;
		svg.setAttribute('aria-label', '最近 ' + (seconds / 60) + ' 分钟上下行流量曲线');

		gridLayer.replaceChildren();
		areaLayer.replaceChildren();
		lineLayer.replaceChildren();
		axisLayer.replaceChildren();

		var valid = samples.filter(function(s) { return s.rx != null; });
		if (!valid.length) {
			var emptyText = svgNode('text', { x: 360, y: 108, 'font-size': 13, 'text-anchor': 'middle', fill: 'var(--mf-muted)' });
			emptyText.textContent = '正在采集真实流量…';
			axisLayer.appendChild(emptyText);
			hideHover();
			return;
		}

		var end = samples[samples.length - 1].time;
		var start = end - seconds;
		var inWindow = valid.filter(function(s) { return s.time >= start; });
		var peakBytes = inWindow.length
			? Math.max.apply(null, inWindow.map(function(s) { return Math.max(s.rx || 0, s.tx || 0); }))
			: 0;
		var peakMB = peakBytes / 1048576;
		var maxMB = peakMB <= 0.125 ? 0.125
			: peakMB <= 0.25 ? 0.25
			: peakMB <= 0.625 ? 0.625
			: peakMB <= 1.25 ? 1.25
			: peakMB <= 12.5 ? Math.ceil(peakMB / 1.25) * 1.25
			: peakMB <= 50 ? Math.ceil(peakMB / 5) * 5
			: Math.ceil(peakMB / 12.5) * 12.5;

		state.start = start;
		state.end = end;
		state.max = maxMB * 1048576; // bytes/s, used by calcY()
		var max = state.max;
		setAxisLeft(maxMB >= 1000 ? 62 : (maxMB >= 100 ? 65 : 58));

		for (var i = 0; i < 5; i++) {
			var y = Y0 + (i / 4) * H;
			gridLayer.appendChild(svgNode('line', {
				x1: X0,
				x2: X1,
				y1: y.toFixed(1),
				y2: y.toFixed(1),
				stroke: 'var(--mf-border)',
				'stroke-dasharray': i === 4 ? '' : '3,3',
				'stroke-width': 1
			}));
			var labelMB = (max * (1 - i / 4)) / 1048576;
			var labelText;
			if (labelMB >= 1000) {
				var gbs = labelMB / 1000;
				labelText = (gbs >= 10 ? Math.round(gbs) : gbs.toFixed(1).replace(/\.0$/, '')) + ' GB/s';
			} else if (labelMB >= 1) {
				labelText = (labelMB >= 10 ? Math.round(labelMB) : labelMB.toFixed(1).replace(/\.0$/, '')) + ' MB/s';
			} else {
				labelText = Math.round(labelMB * 1024) + ' KB/s';
			}
			var t = svgNode('text', { x: X0 - 8, y: (y + 4).toFixed(1), 'font-size': 11, 'text-anchor': 'end', fill: 'var(--mf-muted)' });
			t.textContent = labelText;
			axisLayer.appendChild(t);
		}

		var gapLimit = Math.max(15, seconds / 20);
		var darkChart = isDarkThemeActive();
		['rx', 'tx'].forEach(function(key) {
			var segments = [];
			var seg = [];
			samples.forEach(function(s) {
				if (s.time < start || s[key] == null) {
					if (seg.length) {
						segments.push(seg);
						seg = [];
					}
					return;
				}
				if (seg.length && (s.time - seg[seg.length - 1].time) > gapLimit) {
					segments.push(seg);
					seg = [];
				}
				seg.push(s);
			});
			if (seg.length)
				segments.push(seg);

			var lastPt = null;
			segments.forEach(function(pts) {
				var lineD = '';
				var firstX = 0, lastX = 0;
				pts.forEach(function(s, idx) {
					var x = X0 + ((s.time - start) / seconds) * W;
					var y = calcY(s[key]);
					if (idx === 0)
						firstX = x;
					lastX = x;
					lineD += (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
					if (idx === pts.length - 1)
						lastPt = { x: x, y: y };
				});
				if (pts.length >= 2) {
					var areaD = lineD + 'L' + lastX.toFixed(1) + ',' + Y1 + 'L' + firstX.toFixed(1) + ',' + Y1 + 'Z';
					areaLayer.appendChild(svgNode('path', {
						d: areaD,
						fill: key === 'rx' ? 'url(#' + gradPrefix + '-grad-down)' : 'url(#' + gradPrefix + '-grad-up)'
					}));
				}
				lineLayer.appendChild(svgNode('path', {
					d: lineD,
					fill: 'none',
					stroke: darkChart
						? (key === 'rx' ? 'url(#' + gradPrefix + '-stroke-down)' : 'url(#' + gradPrefix + '-stroke-up)')
						: (key === 'rx' ? 'var(--mf-down)' : 'var(--mf-up)'),
					'stroke-width': 2.2,
					'stroke-linejoin': 'round',
					'stroke-linecap': 'round'
				}));
			});
			if (darkChart && lastPt) {
				lineLayer.appendChild(svgNode('circle', {
					cx: lastPt.x.toFixed(1),
					cy: lastPt.y.toFixed(1),
					r: 3.2,
					fill: key === 'rx' ? 'var(--mf-down)' : 'var(--mf-up)',
					stroke: 'var(--mf-card)',
					'stroke-width': 2,
					class: 'mf-chart-latest mf-latest-' + key
				}));
			}
		});

		var ticks = 5;
		for (var k = 0; k <= ticks; k++) {
			var txPos = X0 + (k / ticks) * W;
			var ts = Math.round(start + (k / ticks) * seconds);
			var anchor = k === 0 ? 'start' : (k === ticks ? 'end' : 'middle');
			var xLabel = svgNode('text', {
				x: txPos.toFixed(1),
				y: 204,
				'font-size': 11,
				'text-anchor': anchor,
				fill: 'var(--mf-muted)'
			});
			xLabel.textContent = formatClock(ts, false);
			axisLayer.appendChild(xLabel);
		}

		if (state.hoverX != null)
			updateHover(state.hoverX);
		if (wasMode !== 'line')
			replayPeriodMorph();
	}

	return { update: update, updateBars: updateBars };
}

function mount(root, api) {
	try { document.documentElement.classList.add('mf-dashboard-page'); } catch (e) {}
	var deviceBase = null;
	var fallbackDeviceRates = {};
	var last = null;
	var selectedWanName = null;
	var samples = [];
	var trafficView = '15m'; // '15m' | 'today' | '7d'
	var showAllDevices = false;
	var alignedDeviceLimit = 0;
	var clientTabMode = 'online'; // 'online' | 'offline'
	var clientSortMode = 'rate'; // 'rate' | 'traffic' | 'name' (#36)
	try {
		var savedSort = localStorage.getItem('maofan.clientSort');
		if (savedSort === 'rate' || savedSort === 'traffic' || savedSort === 'name')
			clientSortMode = savedSort;
	} catch (e) {}
	var wifiFilter = null; // { device, ssid, band } (#31)
	var trafficPeriodMode = 'today'; // 'today' | 'period' (month)
	var stopped = false;
	var busy = false;
	var refreshQueued = false;
	var first = true;
	var needHistory = true;
	var lastTickTime = 0;
	var timer = null;
	var latest = null;
	var errorText = '';
	var ui = null;
	var rowMap = new Map();
	var latestDeviceList = [];
	var allDeviceList = [];
	var selectedMac = null;
	var connModal = null;
	var deviceDrawer = null;
	var updateChecked = false;
	var updateModal = null;
	var settingsModal = null;
	var rateModal = null;
	var fx = null;
	var qg = null;
	var settingsEpoch = 0;
	var latestUpdateInfo = null;
	var urlState = null;
	var appTimeState = null;
	var clientFingerprintMap = {};
	var clientFingerprintSig = '';
	var urlPollTimer = null;
	var URL_REFRESH_MS = 5000;
	var clientSearchQuery = '';
	var clientSearchTimer = null;
	var latencyState = { data: null, loading: false, last: 0, editorOpen: false, saving: false };
	var behaviorState = { data: null, loading: false, last: 0, saving: false, tab: 'records', filter: '', busy: false };
	var behaviorModal = null;
	var speedtestModal = null;
	var latencyModal = null;
	var offlineClearModal = null;
	var offlineClearing = false;
	var alertModal = null;
	var alertsSeen = {};
	var alertsDismissing = false;
	var alertsRenderSig = '';
	var alertsCurrent = [];
	var alertsCard = null;
	var alertsListEl = null;
	var alertsToggleEl = null;
	var alertsCountEl = null;
	var alertsErrorEl = null;
	var alertsExpanded = false;
	var ALERT_VISIBLE_LIMIT = 2;
	var wanRedialing = false;
	var ipHidden = false;
	try { ipHidden = localStorage.getItem('maofan.ipHidden') === '1'; } catch (e) {}

	var css = document.createElement('link');
	css.rel = 'stylesheet';
	css.href = (typeof L !== 'undefined' ? L.resource() : '/resources') + '/maofan/dashboard.css?v=' + VERSION + '-2';
	document.head.appendChild(css);
	root.classList.add('mf-dashboard');

	var observer = new MutationObserver(function() {
		if (!root.isConnected && !first)
			cleanup();
	});
	observer.observe(document.body, { childList: true, subtree: true });

	function syncModalOpenClass() {
		var anyOpen = !!document.querySelector('.mf-overlay-backdrop.is-open');
		document.documentElement.classList.toggle('mf-modal-open', anyOpen);
	}
	var modalObserver = new MutationObserver(syncModalOpenClass);
	modalObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

	function closeSortMenu() {
		if (ui && ui.sortWrap)
			ui.sortWrap.classList.remove('is-open');
	}

	function onDocClick(ev) {
		if (ui && ui.sortWrap && ui.sortWrap.classList.contains('is-open') && !ui.sortWrap.contains(ev.target))
			closeSortMenu();
	}
	document.addEventListener('click', onDocClick);

	function onKeyDown(ev) {
		if (ev.key === 'Escape') {
			closeSortMenu();
			if (alertModal && alertModal.isOpen())
				alertModal.close();
			else if (latencyModal && latencyModal.isOpen())
				latencyModal.close();
			else if (behaviorModal && behaviorModal.isOpen())
				behaviorModal.close();
			else if (speedtestModal && speedtestModal.isOpen())
				speedtestModal.close();
			else if (rateModal && rateModal.isOpen())
				rateModal.close();
			else if (settingsModal && settingsModal.isOpen())
				(settingsModal.handleEscape ? settingsModal.handleEscape() : settingsModal.close());
			else if (updateModal && updateModal.isOpen())
				updateModal.close();
			else if (connModal && connModal.isOpen())
				(connModal.handleEscape ? connModal.handleEscape() : connModal.close());
			else if (deviceDrawer && deviceDrawer.isOpen())
				deviceDrawer.close();
		}
	}
	document.addEventListener('keydown', onKeyDown);

	function onVisibilityChange() {
		if (stopped || document.hidden)
			return;
		var nowSec = Math.floor(Date.now() / 1000);
		if (lastTickTime && (nowSec - lastTickTime) > 15)
			needHistory = true;
		schedule(100);
		maybeLoadUrlSummary();
	}
	document.addEventListener('visibilitychange', onVisibilityChange);

	function onOpenSettingsEvent(ev) {
		if (ev && typeof ev.preventDefault === 'function')
			ev.preventDefault();
		if (settingsModal)
			settingsModal.open();
	}
	window.addEventListener('maofan-open-settings', onOpenSettingsEvent);

	function cleanup() {
		stopped = true;
		clearTimeout(timer);
		clearInterval(urlPollTimer);
		observer.disconnect();
		document.removeEventListener('visibilitychange', onVisibilityChange);
		document.removeEventListener('keydown', onKeyDown);
		document.removeEventListener('click', onDocClick);
		window.removeEventListener('maofan-open-settings', onOpenSettingsEvent);
		if (fx && fx.destroy)
			fx.destroy();
		fx = null;
		if (qg && qg.destroy)
			qg.destroy();
		qg = null;
		if (settingsModal)
			settingsModal.close();
		if (rateModal)
			rateModal.close();
		if (updateModal)
			updateModal.close();
		if (connModal && connModal.destroy)
			connModal.destroy();
		else if (connModal)
			connModal.close();
		if (deviceDrawer)
			deviceDrawer.close();
		if (modalObserver)
			modalObserver.disconnect();
		document.documentElement.classList.remove('mf-modal-open');
	}

	function normalizeUpdatePayload(raw) {
		if (!raw || typeof raw !== 'object')
			return null;
		var ver = String(raw.version || raw.tag_name || '').trim().replace(/^v/i, '');
		if (!ver)
			return null;
		var notes = [];
		if (Array.isArray(raw.notes)) {
			notes = raw.notes.filter(Boolean).map(String);
		} else if (typeof raw.body === 'string' && raw.body.trim()) {
			notes = raw.body.split(/\r?\n/).map(function(line) {
				return line.replace(/^\s*[-*•]\s*/, '').trim();
			}).filter(Boolean).slice(0, 8);
		}
		var date = String(raw.date || (raw.published_at ? String(raw.published_at).slice(0, 10) : '') || '').trim();
		var releaseUrl = String(raw.release_url || raw.html_url || '').trim();
		if (!/^https?:\/\//i.test(releaseUrl) || !/lexin8\/luci-theme-maofan-glass/i.test(releaseUrl))
			releaseUrl = REPO_RELEASES_URL;
		var installCmd = String(raw.install_cmd || '').trim();
		if (!installCmd || !/lexin8\/luci-theme-maofan-glass/i.test(installCmd))
			installCmd = INSTALL_CMD;
		return {
			version: ver,
			date: date,
			notes: notes,
			release_url: releaseUrl,
			install_cmd: installCmd
		};
	}

	function copyText(text) {
		var str = String(text || '');
		if (!str)
			return Promise.resolve(false);
		function fallbackCopy() {
			try {
				var ta = document.createElement('textarea');
				ta.value = str;
				ta.setAttribute('readonly', '');
				ta.style.position = 'fixed';
				ta.style.top = '0';
				ta.style.left = '-9999px';
				ta.style.fontSize = '16px';
				ta.style.opacity = '0';
				document.body.appendChild(ta);
				ta.focus({ preventScroll: true });
				ta.select();
				ta.setSelectionRange(0, str.length);
				var ok = false;
				try {
					ok = document.execCommand('copy');
				} catch (e) {
					ok = false;
				}
				document.body.removeChild(ta);
				return ok;
			} catch (e) {
				return false;
			}
		}
		if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
			return navigator.clipboard.writeText(str).then(function() {
				return true;
			}).catch(function() {
				return fallbackCopy();
			});
		}
		return Promise.resolve(fallbackCopy());
	}

	function selectElementText(node) {
		try {
			var range = document.createRange();
			range.selectNodeContents(node);
			var sel = window.getSelection();
			if (sel) {
				sel.removeAllRanges();
				sel.addRange(range);
			}
		} catch (e) {}
	}

	function createUpdateModal() {
		var openState = false;
		var currentInfo = null;
		var upgrading = false;
		var pollTimer = null;
		var reloadTimer = null;
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';

		var modal = el('div', 'mf-modal mf-update-modal');
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', '发现新版本');

		var titleEl = el('h3', '', '发现新版本');
		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', '关闭');
		closeBtn.appendChild(icon('close', 'mf-ico'));
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [titleEl]),
			closeBtn
		]);

		var verBadge = el('span', 'mf-badge-sm ok', '');
		var dateEl = el('span', 'mf-note', '');
		var notesList = el('ol', 'mf-upd-notes');

		var mirrorCheck = document.createElement('input');
		mirrorCheck.type = 'checkbox';
		mirrorCheck.className = 'mf-set-checkbox';
		mirrorCheck.checked = true;
		var mirrorRow = add(el('label', 'mf-set-check-row mf-upg-mirror'), [
			mirrorCheck,
			el('span', '', '使用 gh-proxy.com 镜像加速（失败自动切换 GitHub 直连）')
		]);

		var upgStageEl = el('span', 'mf-upg-stage', '');
		var upgPctEl = el('strong', 'mf-upg-pct', '0%');
		var upgFillEl = el('div', 'mf-bar-fill mf-bar-down');
		var upgLogEl = el('pre', 'mf-upg-log', '');
		var upgBox = add(el('div', 'mf-upg-box'), [
			add(el('div', 'mf-upg-head'), [upgStageEl, upgPctEl]),
			add(el('div', 'mf-bar-track mf-upg-bar'), [upgFillEl]),
			upgLogEl
		]);
		upgBox.style.display = 'none';

		var cmdLabel = el('div', 'mf-upg-cmd-label', '或通过 SSH 手动升级：');
		var cmdBox = el('div', 'mf-upd-cmd-box');
		var cmdCode = el('code', 'mf-upd-cmd-code', '');
		var copyCmdBtn = el('button', 'mf-btn mf-btn-xs', '复制');
		copyCmdBtn.type = 'button';
		add(cmdBox, [cmdCode, copyCmdBtn]);
		var cmdWrap = add(el('div', 'mf-upg-cmd-wrap'), [cmdLabel, cmdBox]);
		cmdWrap.style.display = 'none';

		var body = add(el('div', 'mf-upd-body'), [
			add(el('div', 'mf-upd-meta'), [verBadge, dateEl]),
			notesList,
			mirrorRow,
			upgBox,
			cmdWrap
		]);

		var ignoreBtn = el('button', 'mf-btn mf-btn-sm', '忽略此版本');
		ignoreBtn.type = 'button';
		var goLink = el('a', 'mf-btn mf-btn-sm mf-upd-go', '发布页 ↗');
		goLink.target = '_blank';
		goLink.rel = 'noreferrer';
		var upgBtn = el('button', 'mf-btn mf-btn-sm mf-primary', '立即在线升级');
		upgBtn.type = 'button';
		var foot = add(el('div', 'mf-upd-foot mf-upg-foot'), [
			add(el('div', 'mf-upg-foot-left'), [ignoreBtn, goLink]),
			upgBtn
		]);

		add(modal, [head, body, foot]);
		backdrop.appendChild(modal);
		root.appendChild(backdrop);

		function stopPolling() {
			clearTimeout(pollTimer);
			pollTimer = null;
		}

		function setUpgradingUI(active) {
			upgrading = !!active;
			mirrorCheck.disabled = upgrading;
			ignoreBtn.disabled = upgrading;
			upgBtn.disabled = upgrading;
		}

		function renderUpgradeState(st) {
			if (!st || st.state === 'idle')
				return;
			upgBox.style.display = '';
			var pct = Math.max(0, Math.min(100, Number(st.percent) || 0));
			setText(upgStageEl, st.message || (st.state === 'running' ? '正在执行在线升级…' : ''));
			setText(upgPctEl, pct + '%');
			upgFillEl.style.width = pct + '%';
			if (st.log) {
				upgLogEl.textContent = st.log;
				upgLogEl.style.display = '';
				upgLogEl.scrollTop = upgLogEl.scrollHeight;
			} else {
				upgLogEl.style.display = 'none';
			}

			if (st.state === 'running') {
				setUpgradingUI(true);
				upgBox.className = 'mf-upg-box is-running';
				upgFillEl.className = 'mf-bar-fill mf-bar-down';
				setText(upgBtn, '升级中…');
				clearTimeout(pollTimer);
				pollTimer = setTimeout(pollUpgradeStatus, 1000);
			} else if (st.state === 'done') {
				stopPolling();
				setUpgradingUI(false);
				upgBox.className = 'mf-upg-box is-done';
				upgFillEl.className = 'mf-bar-fill mf-bar-ok';
				upgFillEl.style.width = '100%';
				setText(upgPctEl, '100%');
				setText(upgBtn, '立即刷新页面');
				upgBtn.onclick = function() {
					clearTimeout(reloadTimer);
					window.location.reload();
				};
				try {
					localStorage.removeItem('maofan-update-cache');
					localStorage.removeItem('maofan-update-dismissed');
				} catch (e) {}
				clearTimeout(reloadTimer);
				reloadTimer = setTimeout(function() {
					window.location.reload();
				}, 3200);
			} else if (st.state === 'error') {
				stopPolling();
				setUpgradingUI(false);
				upgBox.className = 'mf-upg-box is-err';
				upgFillEl.className = 'mf-bar-fill mf-bar-danger';
				setText(upgBtn, '重试在线升级');
				upgBtn.onclick = startOnlineUpgrade;
			}
		}

		async function pollUpgradeStatus() {
			if (!openState || !api.upgradeStatus)
				return;
			try {
				var st = await api.upgradeStatus();
				if (!openState)
					return;
				if (st && st.ok !== false)
					renderUpgradeState(st);
			} catch (e) {
				if (upgrading && openState) {
					clearTimeout(pollTimer);
					pollTimer = setTimeout(pollUpgradeStatus, 1500);
				}
			}
		}

		async function startOnlineUpgrade() {
			if (upgrading || !api.upgradeStart)
				return;
			clearTimeout(reloadTimer);
			setUpgradingUI(true);
			upgBox.style.display = '';
			upgBox.className = 'mf-upg-box is-running';
			upgFillEl.className = 'mf-bar-fill mf-bar-down';
			upgFillEl.style.width = '8%';
			setText(upgPctEl, '8%');
			setText(upgStageEl, '正在启动后台升级任务…');
			upgLogEl.textContent = '';
			upgLogEl.style.display = 'none';
			setText(upgBtn, '升级中…');
			try {
				var res = await api.upgradeStart({
					use_mirror: !!mirrorCheck.checked,
					target: (currentInfo && currentInfo.version) ? currentInfo.version : ''
				});
				if (!res || res.ok === false)
					throw Error((res && res.error) || '无法启动在线升级');
				clearTimeout(pollTimer);
				pollTimer = setTimeout(pollUpgradeStatus, 700);
			} catch (e) {
				renderUpgradeState({
					state: 'error',
					percent: 0,
					message: '启动失败：' + (e.message || e),
					log: ''
				});
			}
		}

		upgBtn.onclick = startOnlineUpgrade;

		function close() {
			if (!openState)
				return;
			openState = false;
			stopPolling();
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
		}

		closeBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop && !upgrading)
				close();
		};

		copyCmdBtn.onclick = function() {
			var txt = cmdCode.textContent || '';
			if (!txt)
				return;
			copyText(txt).then(function(ok) {
				if (ok) {
					setText(copyCmdBtn, '已复制 ✓');
				} else {
					selectElementText(cmdCode);
					setText(copyCmdBtn, '请手动复制');
				}
				setTimeout(function() { setText(copyCmdBtn, '复制'); }, 1800);
			});
		};

		ignoreBtn.onclick = function() {
			if (latestUpdateInfo && latestUpdateInfo.version) {
				try { localStorage.setItem('maofan-update-dismissed', latestUpdateInfo.version); } catch (e) {}
			}
			if (ui && ui.updatePill)
				ui.updatePill.style.display = 'none';
			close();
		};

		return {
			open: function(info) {
				if (!info)
					return;
				currentInfo = info;
				var canOnline = !!(api.upgradeStart && api.upgradeStatus);
				mirrorRow.style.display = canOnline ? '' : 'none';
				upgBtn.style.display = canOnline ? '' : 'none';
				if (!upgrading) {
					upgBox.style.display = 'none';
					setText(upgBtn, '立即在线升级');
					upgBtn.onclick = startOnlineUpgrade;
				}
				setText(verBadge, 'v' + VERSION + ' → v' + info.version);
				setText(dateEl, info.date ? ('发布于 ' + info.date) : '');
				var lis = (info.notes && info.notes.length ? info.notes : ['包含界面优化与问题修复，建议升级到最新版本。']).map(function(item) {
					return el('li', '', item);
				});
				notesList.replaceChildren.apply(notesList, lis);
				if (info.install_cmd) {
					setText(cmdCode, info.install_cmd);
					cmdWrap.style.display = '';
				} else {
					cmdWrap.style.display = 'none';
				}
				if (info.release_url) {
					goLink.href = info.release_url;
					goLink.style.display = '';
				} else {
					goLink.style.display = 'none';
				}
				openState = true;
				backdrop.style.display = 'flex';
				requestAnimationFrame(function() {
					backdrop.classList.add('is-open');
				});
				if (canOnline) {
					api.upgradeStatus().then(function(st) {
						if (openState && st && st.state === 'running')
							renderUpgradeState(st);
					}).catch(function() {});
				}
			},
			close: close,
			isOpen: function() { return openState; }
		};
	}

	function createSettingsModal() {
		var openState = false;
		var saving = false;
		var importing = false;
		var bgBusy = false;
		var pendingBgData = null;
		var savedBgMode = 'default';
		var savedBgUrl = '';
		var selectedQuick = [];
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';
		var modal = el('div', 'mf-modal mf-update-modal mf-set-modal');
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', 'MaoFan Glass 设置');

		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', '关闭');
		closeBtn.appendChild(icon('close', 'mf-ico'));
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [
				icon('settings', 'mf-ico'),
				el('h3', '', 'MaoFan Glass 设置')
			]),
			closeBtn
		]);

		var wanSelect = el('select', 'mf-set-input');
		var wanCustomInput = el('input', 'mf-set-input mf-set-sub-input');
		wanCustomInput.type = 'text';
		wanCustomInput.placeholder = '例如：wan1,wan2 或 eth0 对应接口名';
		wanCustomInput.style.display = 'none';
		var wanHint = el('p', 'mf-set-hint', '自动识别单/多 WAN，旁路由自动回退到 LAN，也可手动指定接口。');

		wanSelect.onchange = function() {
			wanCustomInput.style.display = wanSelect.value === '__custom__' ? '' : 'none';
		};

		var navSelect = el('select', 'mf-set-input');
		[
			['side', '左侧边栏（默认，支持 68px 折叠图标栏）'],
			['top', '顶部导航栏（桌面端横排菜单，正文全宽展示）']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			navSelect.appendChild(o);
		});

		var tempSelect = el('select', 'mf-set-input');
		[
			['grid', '双列并排（默认，紧凑单行）'],
			['stack', '纵向对齐（与 CPU / 内存 / 存储等宽对齐）']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			tempSelect.appendChild(o);
		});

		var brandInput = el('input', 'mf-set-input');
		brandInput.type = 'text';
		brandInput.maxLength = 48;
		brandInput.placeholder = '留空自动读取系统固件名（如 OpenWrt / ImmortalWrt）';

		var loginStyleSelect = el('select', 'mf-set-input');
[
			['lamp', '台灯登录（默认 · 拉绳开灯）'],
			['glass', '液态玻璃登录（支持 4K 壁纸）']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			loginStyleSelect.appendChild(o);
		});

		var wpSelect = el('select', 'mf-set-input');
		[
			['bing', '必应每日 4K UHD 风景（默认）'],
			['custom', '指定 4K 壁纸地址（HTTP / HTTPS）'],
			['local', '本地目录轮播（/www/luci-static/maofan/background/）'],
			['gradient', '内置纯流体渐变（零网络请求）']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			wpSelect.appendChild(o);
		});
		var wpUrlInput = el('input', 'mf-set-input');
		wpUrlInput.type = 'url';
		wpUrlInput.maxLength = 512;
		wpUrlInput.placeholder = 'https://example.com/wallpaper-4k.jpg';
		wpUrlInput.style.marginTop = '8px';
		var wpGlassHint = el('p', 'mf-set-hint', '仅液态玻璃登录生效；台灯登录使用内置光影背景，不支持替换壁纸。必应每日自动获取 4K UHD 风景，选择“指定 4K 壁纸地址”可填写图片直链。');
		var wpField = null;

		var bgSelect = el('select', 'mf-set-input');
		[
			['default', '默认动态背景（Starmoon 流光）'],
			['custom', '自定义图片（手动上传）']
		].forEach(function(opt) {
			var o = document.createElement('option');
			o.value = opt[0];
			o.textContent = opt[1];
			bgSelect.appendChild(o);
		});

		var bgPreviewImg = document.createElement('img');
		bgPreviewImg.alt = '';
		var bgEmpty = el('span', 'mf-set-bg-empty', '当前使用默认动态背景');
		var bgPreview = add(el('div', 'mf-set-bg-preview'), [bgPreviewImg, bgEmpty]);
		var bgPickBtn = el('button', 'mf-set-bg-btn', '上传背景图片');
		bgPickBtn.type = 'button';
		var bgResetBtn = el('button', 'mf-set-bg-btn is-ghost', '恢复默认背景');
		bgResetBtn.type = 'button';
		var bgStatus = el('span', 'mf-set-bg-status', '当前使用默认动态背景');
		var bgFileInput = document.createElement('input');
		bgFileInput.type = 'file';
		bgFileInput.accept = 'image/jpeg,image/png,image/webp';
		bgFileInput.style.display = 'none';
		var bgTools = add(el('div', 'mf-set-bg-tools'), [bgPickBtn, bgResetBtn, bgStatus, bgFileInput]);
		var bgHint = el('p', 'mf-set-hint', '支持 JPG / PNG / WebP，自动裁切压缩并以玻璃折射方式呈现；仅影响登录后的仪表盘，登录页壁纸由上方设置控制。');

		function bgDisplayUrl(url) {
			if (!url)
				return '';
			if (/^data:|^blob:/i.test(url))
				return url;
			var ver = latest && latest.settings && latest.settings.dashboard_bg_version;
			return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(ver || String(Date.now()));
		}

		function updateBgPreview(url, statusText) {
			if (url) {
				bgPreviewImg.src = url;
				bgPreview.classList.add('has-image');
			} else {
				bgPreviewImg.removeAttribute('src');
				bgPreview.classList.remove('has-image');
			}
			bgEmpty.textContent = url ? '' : (statusText || '当前使用默认动态背景');
			if (statusText)
				bgStatus.textContent = statusText;
		}

		function compressBgImage(file) {
			return new Promise(function(resolve, reject) {
				if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type || '')) {
					reject(Error('仅支持 JPG / PNG / WebP 图片'));
					return;
				}
				if (file.size > 15 * 1024 * 1024) {
					reject(Error('图片过大，请选择 15 MB 以内的图片'));
					return;
				}
				var objUrl = URL.createObjectURL(file);
				var img = new Image();
				img.onload = function() {
					try {
						var iw = img.naturalWidth || img.width || 0;
						var ih = img.naturalHeight || img.height || 0;
						if (!iw || !ih)
							throw Error('无法读取图片尺寸');
						var ratio = 16 / 9;
						var cropW = iw;
						var cropH = ih;
						if (iw / ih > ratio)
							cropW = ih * ratio;
						else
							cropH = iw / ratio;
						var sx = (iw - cropW) / 2;
						var sy = (ih - cropH) / 2;
						var outW = Math.min(2560, Math.max(640, Math.round(cropW)));
						var outH = Math.max(1, Math.round(outW / ratio));
						var canvas = document.createElement('canvas');
						canvas.width = outW;
						canvas.height = outH;
						var c = canvas.getContext('2d');
						if (!c)
							throw Error('当前浏览器不支持图片处理');
						c.imageSmoothingEnabled = true;
						try { c.imageSmoothingQuality = 'high'; } catch (e) {}
						c.fillStyle = '#0b1220';
						c.fillRect(0, 0, outW, outH);
						c.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);
						var dataUrl = canvas.toDataURL('image/jpeg', 0.86);
						if (dataUrl.length > 2200000)
							dataUrl = canvas.toDataURL('image/jpeg', 0.72);
						if (!/^data:image\/jpeg;base64,/i.test(dataUrl) || dataUrl.length > 2300000)
							throw Error('图片压缩后仍然过大，请换一张更小的图片');
						resolve(dataUrl);
					} catch (e) {
						reject(e);
					} finally {
						try { URL.revokeObjectURL(objUrl); } catch (e) {}
					}
				};
				img.onerror = function() {
					try { URL.revokeObjectURL(objUrl); } catch (e) {}
					reject(Error('图片读取失败，请换一张图片重试'));
				};
				img.src = objUrl;
			});
		}

		bgPickBtn.onclick = function() {
			if (bgBusy || saving)
				return;
			bgFileInput.value = '';
			bgFileInput.click();
		};

		bgResetBtn.onclick = function() {
			if (bgBusy || saving)
				return;
			pendingBgData = null;
			bgSelect.value = 'default';
			updateBgPreview('', savedBgMode === 'custom' ? '将恢复默认动态背景' : '当前使用默认动态背景');
			setMsg('已选择默认动态背景，点击“保存并应用”后生效', false);
		};

		bgSelect.onchange = function() {
			if (bgSelect.value === 'custom') {
				if (pendingBgData) {
					updateBgPreview(pendingBgData, '待保存（新上传）');
				} else if (savedBgMode === 'custom' && savedBgUrl) {
					updateBgPreview(bgDisplayUrl(savedBgUrl), '当前使用自定义图片');
				} else {
					updateBgPreview('', '请点击“上传背景图片”选择图片');
					bgEmpty.textContent = '尚未选择图片';
					setMsg('请点击下方“上传背景图片”选择一张图片', false);
				}
			} else {
				updateBgPreview('', savedBgMode === 'custom' ? '保存后恢复默认动态背景' : '当前使用默认动态背景');
			}
		};

		bgFileInput.onchange = async function() {
			var file = bgFileInput.files && bgFileInput.files[0];
			bgFileInput.value = '';
			if (!file || bgBusy || saving)
				return;
			bgBusy = true;
			bgPickBtn.disabled = true;
			bgStatus.textContent = '正在处理图片…';
			setMsg('', false);
			try {
				var dataUrl = await compressBgImage(file);
				pendingBgData = dataUrl;
				bgSelect.value = 'custom';
				updateBgPreview(dataUrl, '待保存（新上传）');
				setMsg('图片已处理，点击“保存并应用”后生效', false);
			} catch (e) {
				setMsg((e && e.message) || '图片处理失败', true);
				if (savedBgMode === 'custom' && savedBgUrl)
					updateBgPreview(bgDisplayUrl(savedBgUrl), '当前使用已保存的自定义图片');
				else
					updateBgPreview('', '当前使用默认动态背景');
			} finally {
				bgBusy = false;
				bgPickBtn.disabled = false;
			}
		};

		var updCheck = document.createElement('input');
		updCheck.type = 'checkbox';
		updCheck.className = 'mf-set-checkbox';
		var updLabel = add(el('label', 'mf-set-check-row'), [
			updCheck,
			el('span', '', '开启静默版本更新提醒（每 24 小时检查一次）')
		]);

		var quickField = el('div', 'mf-set-field mf-set-field-quick');
		quickField.appendChild(el('label', 'mf-set-label', '常用入口'));
		quickField.appendChild(el('p', 'mf-set-hint', '从已安装的 LuCI 菜单中挑选要固定在仪表盘的入口（如 Docker、DDNS、网络共享等），最多 12 个；保留“状态/系统/服务/网络”分类时点击会弹出二级菜单。'));
		var quickSearchInput = el('input', 'mf-set-input mf-set-quick-search');
		quickSearchInput.type = 'search';
		quickSearchInput.placeholder = '搜索功能，如 docker、ddns…';
		quickSearchInput.autocomplete = 'off';
		var quickCountEl = el('span', 'mf-set-quick-count', '已选 4 / ' + QUICK_MAX);
		var quickResetBtn = el('button', 'mf-set-link-btn mf-set-quick-reset', '恢复默认');
		quickResetBtn.type = 'button';
		var quickBar = add(el('div', 'mf-set-quick-bar'), [quickSearchInput, quickResetBtn, quickCountEl]);
		var quickList = el('div', 'mf-set-quick-list');
		var quickEmpty = el('div', 'mf-set-quick-empty', '没有匹配的菜单项，试试其他关键词');
		quickEmpty.style.display = 'none';
		quickField.appendChild(quickBar);
		quickField.appendChild(quickList);
		quickField.appendChild(quickEmpty);

		function quickSelectionKey(it) {
			if (!it || typeof it !== 'object')
				return '';
			return it.type === 'cat' ? ('cat:' + (it.key || '')) : ('page:' + (it.path || ''));
		}

		function quickDefaultSelection() {
			return QUICK_CATEGORIES.map(function(cat) {
				return { type: 'cat', key: cat.key, title: cat.title };
			});
		}

		function normalizeQuickSelection(raw) {
			if (!Array.isArray(raw))
				return quickDefaultSelection();
			var out = [];
			var seen = {};
			raw.forEach(function(it) {
				if (out.length >= QUICK_MAX || !it || typeof it !== 'object')
					return;
				if (it.type === 'cat') {
					var cat = quickCategoryByKey(it.key);
					if (!cat || seen['cat:' + cat.key])
						return;
					seen['cat:' + cat.key] = true;
					out.push({ type: 'cat', key: cat.key, title: cat.title });
				} else if (it.type === 'page' && typeof it.path === 'string' && it.path) {
					var path = it.path.replace(/^\/+/, '');
					if (!path || seen['page:' + path])
						return;
					seen['page:' + path] = true;
					var title = String(it.title || '').trim() || path;
					out.push({ type: 'page', path: path, title: title });
				}
			});
			return out;
		}

		function quickCandidates() {
			var list = QUICK_CATEGORIES.map(function(cat) {
				return { type: 'cat', key: cat.key, title: cat.title, group: '默认分类', path: '' };
			});
			var known = {};
			(Array.isArray(api.quickCatalog) ? api.quickCatalog : []).forEach(function(it) {
				if (!it || !it.path || !it.title || known['page:' + it.path])
					return;
				known['page:' + it.path] = true;
				list.push({
					type: 'page',
					path: it.path,
					title: String(it.title),
					group: String(it.group || '已安装菜单')
				});
			});
			selectedQuick.forEach(function(it) {
				if (it.type === 'page' && !known['page:' + it.path]) {
					known['page:' + it.path] = true;
					list.push({ type: 'page', path: it.path, title: it.title || it.path, group: '已保存入口' });
				}
			});
			return list;
		}

		function updateQuickCount() {
			setText(quickCountEl, '已选 ' + selectedQuick.length + ' / ' + QUICK_MAX);
			quickCountEl.classList.toggle('is-full', selectedQuick.length >= QUICK_MAX);
		}

		function renderQuickPicker() {
			var query = String(quickSearchInput.value || '').trim().toLowerCase();
			var selectedMap = {};
			selectedQuick.forEach(function(it) { selectedMap[quickSelectionKey(it)] = true; });
			var candidates = quickCandidates();
			var filtered = candidates.filter(function(c) {
				if (!query)
					return true;
				var hay = String((c.title || '') + ' ' + (c.group || '') + ' ' + (c.path || '') + ' ' + (c.key || '')).toLowerCase();
				return hay.indexOf(query) !== -1;
			});
			filtered.sort(function(a, b) {
				var sa = selectedMap[quickSelectionKey(a)] ? 0 : 1;
				var sb = selectedMap[quickSelectionKey(b)] ? 0 : 1;
				return sa - sb;
			});
			quickList.replaceChildren();
			filtered.forEach(function(c) {
				var key = quickSelectionKey(c);
				var checked = !!selectedMap[key];
				var row = el('label', 'mf-set-quick-item' + (checked ? ' is-selected' : ''));
				var cb = document.createElement('input');
				cb.type = 'checkbox';
				cb.className = 'mf-set-checkbox';
				cb.checked = checked;
				cb.onchange = function() {
					if (cb.checked) {
						if (selectedQuick.length >= QUICK_MAX) {
							cb.checked = false;
							setMsg('常用入口最多选择 ' + QUICK_MAX + ' 个，请先取消其他入口', true);
							return;
						}
						if (!selectedMap[key]) {
							selectedMap[key] = true;
							if (c.type === 'cat')
								selectedQuick.push({ type: 'cat', key: c.key, title: c.title });
							else
								selectedQuick.push({ type: 'page', path: c.path, title: c.title });
						}
						setMsg('', false);
					} else {
						delete selectedMap[key];
						selectedQuick = selectedQuick.filter(function(it) { return quickSelectionKey(it) !== key; });
					}
					row.classList.toggle('is-selected', cb.checked);
					updateQuickCount();
				};
				row.appendChild(cb);
				row.appendChild(icon(quickIconFor(c), 'mf-set-quick-ico'));
				var textWrap = add(el('span', 'mf-set-quick-text'), [
					el('strong', '', c.title),
					el('small', '', c.type === 'cat' ? '默认分类 · 点击弹出二级菜单' : ((c.group || '已安装菜单') + ' · ' + c.path))
				]);
				row.appendChild(textWrap);
				row.title = c.type === 'cat' ? c.title : (c.title + ' · ' + c.path);
				quickList.appendChild(row);
			});
			quickEmpty.style.display = filtered.length ? 'none' : '';
			updateQuickCount();
		}

		quickSearchInput.oninput = renderQuickPicker;
		quickResetBtn.onclick = function() {
			selectedQuick = quickDefaultSelection();
			quickSearchInput.value = '';
			renderQuickPicker();
			setMsg('', false);
		};

		var exportBtn = el('button', 'mf-set-link-btn', '下载备份');
		exportBtn.type = 'button';
		var importBtn = el('button', 'mf-set-link-btn', '从备份恢复');
		importBtn.type = 'button';
		var importInput = document.createElement('input');
		importInput.type = 'file';
		importInput.accept = '.json,application/json';
		importInput.style.display = 'none';

		var backupInfoBtn = el('button', 'mf-set-help-btn');
		backupInfoBtn.type = 'button';
		backupInfoBtn.setAttribute('aria-label', '查看配置备份说明');
		backupInfoBtn.setAttribute('aria-expanded', 'false');
		backupInfoBtn.setAttribute('aria-controls', 'mf-set-backup-pop');
		backupInfoBtn.title = '查看备份说明';
		backupInfoBtn.appendChild(icon('exclaim', 'mf-set-help-ico'));

		var backupPop = el('div', 'mf-set-help-pop', '备份自定义设备名称、图标、接入方式，以及已保存的主题和仪表盘设置。重装或换路由器后，可用此 JSON 文件恢复。');
		backupPop.id = 'mf-set-backup-pop';
		backupPop.setAttribute('role', 'note');
		backupPop.hidden = true;

		function setBackupPop(show) {
			var next = !!show;
			backupPop.hidden = !next;
			backupInfoBtn.setAttribute('aria-expanded', String(next));
			backupInfoBtn.classList.toggle('is-active', next);
		}

		backupInfoBtn.onclick = function(ev) {
			ev.stopPropagation();
			setBackupPop(backupPop.hidden);
		};
		backupPop.onclick = function(ev) {
			ev.stopPropagation();
		};
		modal.addEventListener('click', function() {
			if (!backupPop.hidden)
				setBackupPop(false);
		});

		var backupRow = add(el('div', 'mf-set-backup-row'), [
			add(el('span', 'mf-set-backup-title'), [
				el('span', 'mf-set-label', '配置备份与恢复'),
				backupInfoBtn
			]),
			exportBtn,
			el('span', 'mf-set-sep', '·'),
			importBtn,
			importInput,
			backupPop
		]);

		var msgEl = el('div', 'mf-set-msg', '');
		msgEl.style.display = 'none';
		msgEl.setAttribute('role', 'status');

		exportBtn.onclick = async function() {
			if (!api.configExport) {
				setMsg('当前后端暂不支持导出', true);
				return;
			}
			exportBtn.disabled = true;
			try {
				var res = await api.configExport();
				if (!res || !res.ok)
					throw Error((res && res.error) || '导出失败');
				var payload = {
					schema: res.schema || 'maofan-backup-v1',
					exported_at: res.exported_at || Math.floor(Date.now() / 1000),
					settings: res.settings || {},
					devices: res.devices || []
				};
				var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
				var url = URL.createObjectURL(blob);
				var a = document.createElement('a');
				var dt = new Date();
				var stamp = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') + String(dt.getDate()).padStart(2, '0');
				a.href = url;
				a.download = 'maofan-glass-backup-' + stamp + '.json';
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
				setMsg('已导出主题配置与 ' + payload.devices.length + ' 条自定义设备记录', false);
			} catch (e) {
				setMsg('导出失败：' + (e.message || e), true);
			} finally {
				exportBtn.disabled = false;
			}
		};

		importBtn.onclick = function() {
			if (saving || importing)
				return;
			importInput.value = '';
			importInput.click();
		};
		importInput.onchange = async function() {
			var file = importInput.files && importInput.files[0];
			if (!file || saving || importing)
				return;
			if (file.size > 65536) {
				setMsg('备份文件过大（上限 64 KB）', true);
				return;
			}
			if (!api.configImport) {
				setMsg('当前后端暂不支持导入', true);
				return;
			}
			importing = true;
			importBtn.disabled = true;
			var canSave = !saveBtn.disabled;
			saveBtn.disabled = true;
			setMsg('', false);
			try {
				var parsed = JSON.parse(await file.text());
				if (!parsed || (!Array.isArray(parsed.devices) &&
					(!parsed.settings || typeof parsed.settings !== 'object' || Array.isArray(parsed.settings))))
					throw Error('JSON 缺少 devices 或 settings 字段');
				var res = await api.configImport(JSON.stringify(parsed));
				if (!res || !res.ok)
					throw Error((res && res.error) || '导入失败');
				settingsEpoch++;
				needHistory = true;
				schedule(120);
				var note = '导入成功：已恢复 ' + (res.imported_devices || 0) + ' 条自定义设备记录';
				if (res.updated_settings) {
					canSave = false;
					var st = res.settings;
					if (!st && api.configExport) {
						try {
							var exported = await api.configExport();
							st = exported && exported.ok && exported.settings;
						} catch (e) {}
					}
					note += '及主题配置';
					if (st) {
						applySettings(st);
						populateForm(Object.assign({}, latest && latest.settings, st));
						canSave = true;
					} else {
						note += '。请重新打开设置查看已恢复的值';
					}
				}
				setMsg(note, false);
			} catch (e) {
				setMsg('导入失败：' + (e.message || e), true);
			} finally {
				importing = false;
				importBtn.disabled = false;
				saveBtn.disabled = !canSave;
			}
		};

		function makeField(title, nodes) {
			var f = el('div', 'mf-set-field');
			f.appendChild(el('label', 'mf-set-label', title));
			nodes.forEach(function(n) { f.appendChild(n); });
			return f;
		}

		function syncWpUrlVisibility() {
			wpUrlInput.style.display = wpSelect.value === 'custom' ? '' : 'none';
		}
		function syncLoginStyleUI() {
			if (wpField)
				wpField.style.display = loginStyleSelect.value === 'glass' ? '' : 'none';
			syncWpUrlVisibility();
		}
		loginStyleSelect.onchange = syncLoginStyleUI;
		wpSelect.onchange = syncWpUrlVisibility;

		wpField = makeField('液态玻璃登录壁纸', [wpSelect, wpUrlInput, wpGlassHint]);
		syncLoginStyleUI();

		var body = add(el('div', 'mf-upd-body mf-set-body'), [
			makeField('监控上联接口', [wanSelect, wanCustomInput, wanHint]),
			makeField('导航栏位置', [navSelect]),
			makeField('温度显示方式', [tempSelect]),
			makeField('自定义品牌标题', [brandInput]),
			makeField('登录页面风格', [loginStyleSelect, el('p', 'mf-set-hint', '台灯登录为默认效果：拉一下灯绳或按 L 开关灯后才能登录；液态玻璃登录支持 4K 壁纸切换。')]),
			wpField,
			makeField('登录后仪表盘背景', [bgSelect, bgPreview, bgTools, bgHint]),
			quickField,
			updLabel,
			backupRow,
			msgEl
		]);

		var verMeta = el('span', 'mf-set-ver', 'v' + VERSION);
		var ghSvg = svgNode('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', class: 'mf-gh-ico' });
		ghSvg.appendChild(svgNode('path', {
			fill: 'currentColor',
			d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z'
		}));
		var ghLink = el('a', 'mf-set-link mf-set-gh');
		ghLink.href = REPO_URL;
		ghLink.target = '_blank';
		ghLink.rel = 'noreferrer';
		ghLink.title = '查看 MaoFan Glass 当前仓库项目主页';
		ghLink.setAttribute('aria-label', 'GitHub 项目主页');
		ghLink.appendChild(ghSvg);

		var checkUpdBtn = el('button', 'mf-set-link-btn', '检查更新');
		checkUpdBtn.type = 'button';
		var footMeta = add(el('div', 'mf-set-foot-meta'), [
			add(el('span', 'mf-set-ver-group'), [ghLink, verMeta]),
			el('span', 'mf-set-sep', '·'),
			checkUpdBtn
		]);

		var cancelBtn = el('button', 'mf-btn mf-btn-sm', '取消');
		cancelBtn.type = 'button';
		var saveBtn = el('button', 'mf-btn mf-btn-sm mf-primary', '保存并应用');
		saveBtn.type = 'button';
		var foot = add(el('div', 'mf-upd-foot mf-set-foot'), [
			footMeta,
			add(el('div', 'mf-set-foot-actions'), [cancelBtn, saveBtn])
		]);

		checkUpdBtn.onclick = async function() {
			if (checkUpdBtn.disabled)
				return;
			checkUpdBtn.disabled = true;
			setText(checkUpdBtn, '检查中…');
			setMsg('', false);
			try {
				var updUrl = (latest && latest.update && latest.update.url) || UPDATE_API_URL;
				var info = await fetchUpdateInfo(updUrl);
				if (!info)
					throw Error('未能解析版本信息');
				if (core.compareVersion(info.version, VERSION) > 0) {
					try { localStorage.removeItem('maofan-update-dismissed'); } catch (e) {}
					applyUpdateInfo(info);
					close();
					if (updateModal)
						updateModal.open(info);
				} else {
					setMsg('当前已是最新版本 v' + VERSION, false);
				}
			} catch (e) {
				setMsg('检查更新失败，请确认外网连接后重试', true);
			} finally {
				checkUpdBtn.disabled = false;
				setText(checkUpdBtn, '检查更新');
			}
		};

		add(modal, [head, body, foot]);
		backdrop.appendChild(modal);
		root.appendChild(backdrop);

		function close() {
			setBackupPop(false);
			if (!openState)
				return;
			openState = false;
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
		}

		function populateWanOptions(curWan, ifaces) {
			wanSelect.replaceChildren();
			var known = {};
			function addOpt(val, label) {
				if (known[val])
					return;
				known[val] = true;
				var o = document.createElement('option');
				o.value = val;
				o.textContent = label;
				wanSelect.appendChild(o);
			}
			addOpt('auto', '自动识别（推荐：支持单/多 WAN 与旁路由）');
			(ifaces || []).forEach(function(it) {
				if (!it || !it.name)
					return;
				var meta = [];
				if (it.proto) meta.push(formatWanProto(it.proto));
				meta.push(it.up ? '在线' : '未连接');
				var suffix = it.name === 'lan' ? '（旁路由模式 · ' + meta.join(' / ') + '）' : ('（' + meta.join(' / ') + '）');
				addOpt(it.name, it.name + ' ' + suffix);
			});
			addOpt('lan', 'lan（强制旁路由模式）');
			addOpt('__custom__', '自定义多接口列表（如 wan1,wan2）…');

			var val = String(curWan || 'auto').trim() || 'auto';
			if (known[val] && val !== '__custom__') {
				wanSelect.value = val;
				wanCustomInput.value = '';
				wanCustomInput.style.display = 'none';
			} else {
				wanSelect.value = '__custom__';
				wanCustomInput.value = val;
				wanCustomInput.style.display = '';
			}
		}

		function setMsg(text, isErr) {
			if (!text) {
				msgEl.style.display = 'none';
				return;
			}
			msgEl.className = 'mf-set-msg ' + (isErr ? 'is-err' : 'is-ok');
			setText(msgEl, text);
			msgEl.style.display = '';
		}

		function populateForm(st) {
			populateWanOptions(st.wan || 'auto', st.interfaces || []);
			navSelect.value = st.nav_layout === 'top' ? 'top' : 'side';
			tempSelect.value = st.temp_layout === 'stack' ? 'stack' : 'grid';
			brandInput.value = st.brand_title || '';
			loginStyleSelect.value = st.login_style === 'glass' ? 'glass' : 'lamp';
			var wm = st.wallpaper_mode || 'bing';
			wpSelect.value = (wm === 'custom' || wm === 'local' || wm === 'gradient') ? wm : 'bing';
			wpUrlInput.value = st.wallpaper_url || '';
			syncLoginStyleUI();
			pendingBgData = null;
			savedBgMode = (st.dashboard_bg_mode === 'custom' && st.dashboard_bg_url) ? 'custom' : 'default';
			savedBgUrl = st.dashboard_bg_url || '';
			bgSelect.value = savedBgMode;
			if (savedBgMode === 'custom')
				updateBgPreview(bgDisplayUrl(savedBgUrl), '当前使用自定义图片');
			else
				updateBgPreview('', '当前使用默认动态背景');
			updCheck.checked = st.update_check !== false;
			quickSearchInput.value = '';
			selectedQuick = normalizeQuickSelection(st.quick_items);
			renderQuickPicker();
		}

		function applySettings(st) {
			if (latest)
				latest.settings = Object.assign({}, latest.settings || {}, st);
			if (st.nav_layout === 'top') {
				document.documentElement.setAttribute('data-nav', 'top');
				document.querySelectorAll('#topmenu li.mf-branch.mf-open').forEach(function(b) {
					b.classList.remove('mf-open');
				});
			} else {
				document.documentElement.removeAttribute('data-nav');
			}
			if (typeof st.brand_title === 'string') {
				var nextBrand = st.brand_title || (latest && latest.board && latest.board.release && latest.board.release.distribution) || 'OpenWrt';
				document.querySelectorAll('.mf-brand-name').forEach(function(n) {
					setText(n, nextBrand);
				});
			}
			if (latest)
				updateView(latest);
		}

		closeBtn.onclick = close;
		cancelBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop)
				close();
		};

		saveBtn.onclick = async function() {
			if (saving || importing || saveBtn.disabled || !api.settingsSave)
				return;
			var wanVal = wanSelect.value === '__custom__'
				? String(wanCustomInput.value || '').trim()
				: wanSelect.value;
			if (!wanVal)
				wanVal = 'auto';
			saving = true;
			saveBtn.disabled = true;
			setText(saveBtn, '保存中…');
			setMsg('', false);
			try {
				var loginStyleVal = loginStyleSelect.value === 'glass' ? 'glass' : 'lamp';
				var wpModeVal = wpSelect.value || 'bing';
				var wpUrlVal = String(wpUrlInput.value || '').trim();
				if (loginStyleVal === 'glass' && wpModeVal === 'custom' && !/^https?:\/\/\S+$/i.test(wpUrlVal))
					throw Error('请填写有效的 4K 壁纸地址（需以 http:// 或 https:// 开头）');
				var bgMode = bgSelect.value === 'custom' ? 'custom' : 'default';
				var uploadedBg = null;
				if (bgMode === 'custom') {
					if (pendingBgData) {
						if (!api.dashboardBgUpload)
							throw Error('当前后端暂不支持上传背景图片');
						bgStatus.textContent = '正在上传背景图片…';
						var upRes = await api.dashboardBgUpload(pendingBgData, 'upload');
						if (!upRes || upRes.ok === false)
							throw Error((upRes && upRes.error) || '上传背景图片失败');
						uploadedBg = {
							url: upRes.url || '/luci-static/maofan/dashboard-bg/dashboard-bg.jpg',
							version: upRes.version || Math.floor(Date.now() / 1000)
						};
						savedBgMode = 'custom';
						savedBgUrl = uploadedBg.url;
						pendingBgData = null;
						updateBgPreview(uploadedBg.url + '?v=' + encodeURIComponent(uploadedBg.version), '已上传，正在应用');
					} else if (savedBgMode !== 'custom' || !savedBgUrl) {
						throw Error('请先点击“上传背景图片”选择一张图片');
					}
				} else if (savedBgMode === 'custom' && api.dashboardBgUpload) {
					try {
						await api.dashboardBgUpload('', 'reset');
					} catch (e) {}
					savedBgMode = 'default';
					savedBgUrl = '';
				}
				var res = await api.settingsSave({
					wan: wanVal,
					nav_layout: navSelect.value === 'top' ? 'top' : 'side',
					temp_layout: tempSelect.value === 'stack' ? 'stack' : 'grid',
					brand_title: String(brandInput.value || '').trim(),
					login_style: loginStyleVal,
					wallpaper_mode: wpModeVal,
					wallpaper_url: wpUrlVal,
					dashboard_bg_mode: bgMode,
					update_check: !!updCheck.checked,
					quick_items: selectedQuick.map(function(it) {
						return it.type === 'cat'
							? { type: 'cat', key: it.key, title: it.title }
							: { type: 'page', path: it.path, title: it.title };
					})
				});
				if (!res || res.ok === false)
					throw Error((res && res.error) || '保存失败');
				if (uploadedBg) {
					res.settings = Object.assign({}, res.settings || {}, {
						dashboard_bg_mode: 'custom',
						dashboard_bg_url: uploadedBg.url,
						dashboard_bg_version: uploadedBg.version
					});
				} else if (bgMode === 'default' && res.settings) {
					res.settings.dashboard_bg_mode = 'default';
				}
				settingsEpoch++;
				setMsg('已保存并生效' + (res.restarted ? '，正在重新采集上联数据…' : ''), false);
				if (res.settings)
					applySettings(res.settings);
				selectedWanName = null;
				needHistory = true;
				samples = [];
				schedule(300);
				setTimeout(close, 700);
			} catch (e) {
				if (pendingBgData)
					bgStatus.textContent = '待保存（新上传）';
				else if (savedBgMode === 'custom' && savedBgUrl)
					bgStatus.textContent = '当前使用自定义图片';
				else
					bgStatus.textContent = '当前使用默认动态背景';
				setMsg('保存失败：' + (e.message || e), true);
			} finally {
				saving = false;
				saveBtn.disabled = false;
				setText(saveBtn, '保存并应用');
			}
		};

		return {
			open: function(focusSection) {
				populateForm((latest && latest.settings) || {});
				saveBtn.disabled = saving || importing;
				setBackupPop(false);
				setMsg('', false);
				openState = true;
				backdrop.style.display = 'flex';
				requestAnimationFrame(function() {
					backdrop.classList.add('is-open');
					if (focusSection === 'quick' && quickField) {
						try {
							quickField.scrollIntoView({ block: 'start', behavior: 'smooth' });
						} catch (e) {
							try { quickField.scrollIntoView(true); } catch (e2) {}
						}
						try { quickSearchInput.focus({ preventScroll: true }); } catch (e3) {}
					}
				});
			},
			close: close,
			handleEscape: function() {
				if (!backupPop.hidden) {
					setBackupPop(false);
					return;
				}
				close();
			},
			isOpen: function() { return openState; }
		};
	}

	function applyUpdateInfo(info) {
		if (!info || !ui || !ui.updatePill)
			return;
		if (core.compareVersion(info.version, VERSION) <= 0) {
			ui.updatePill.style.display = 'none';
			return;
		}
		var dismissed = '';
		try { dismissed = localStorage.getItem('maofan-update-dismissed') || ''; } catch (e) {}
		if (dismissed === info.version) {
			ui.updatePill.style.display = 'none';
			return;
		}
		latestUpdateInfo = info;
		setText(ui.updatePill, '新版本 v' + info.version + ' ↑');
		ui.updatePill.style.display = '';
	}

	function fetchUpdateInfo(url) {
		if (typeof fetch !== 'function' || !/^https?:\/\//i.test(String(url || '').trim()))
			return Promise.reject(Error('无法请求更新源'));
		var cleanUrl = String(url).trim();
		var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
		var tId = ctrl ? setTimeout(function() { ctrl.abort(); }, 4500) : null;
		return fetch(cleanUrl, {
			method: 'GET',
			cache: 'no-store',
			signal: ctrl ? ctrl.signal : undefined
		}).then(function(resp) {
			if (!resp.ok)
				throw Error('HTTP ' + resp.status);
			return resp.json();
		}).then(function(data) {
			var info = normalizeUpdatePayload(data);
			try {
				localStorage.setItem('maofan-update-cache', JSON.stringify({
					url: cleanUrl,
					ts: Date.now(),
					info: info
				}));
			} catch (e) {}
			return info;
		}).finally(function() {
			if (tId)
				clearTimeout(tId);
		});
	}

	function maybeCheckUpdate(cfgObj) {
		if (updateChecked || !cfgObj || cfgObj.enabled === false || !cfgObj.url)
			return;
		updateChecked = true;
		var url = String(cfgObj.url).trim();
		if (!/^https?:\/\//i.test(url))
			return;

		var nowMs = Date.now();
		try {
			var cachedRaw = localStorage.getItem('maofan-update-cache');
			if (cachedRaw) {
				var cached = JSON.parse(cachedRaw);
				if (cached && cached.url === url && (nowMs - (cached.ts || 0)) < 86400000) {
					if (cached.info)
						applyUpdateInfo(cached.info);
					return;
				}
			}
		} catch (e) {}

		if (typeof fetch !== 'function')
			return;

		setTimeout(function() {
			if (stopped)
				return;
			fetchUpdateInfo(url).then(function(info) {
				if (info && !stopped)
					applyUpdateInfo(info);
			}).catch(function() {
			});
		}, 1500);
	}

	async function triggerNat() {
		try {
			await api.nat();
			errorText = '';
			schedule(300);
		} catch (e) {
			errorText = '无法开始检测：' + (e.message || e);
			if (latest)
				updateView(latest);
		}
	}

	function drawTrafficChart(svg, downPts, upPts, focusKind, startT, endT) {
		while (svg.firstChild)
			svg.removeChild(svg.firstChild);
		var W = 680, H = 200, padL = 14, padR = 14, padT = 16, padB = 28;
		var i, gy;
		for (i = 0; i <= 3; i++) {
			gy = padT + (H - padT - padB) * i / 3;
			svg.appendChild(svgNode('line', {
				x1: padL, y1: gy, x2: W - padR, y2: gy,
				stroke: 'var(--mf-border)', 'stroke-width': '1',
				'stroke-dasharray': i === 3 ? '0' : '3 5'
			}));
		}
		function xLabel(text, x, anchor) {
			var t = svgNode('text', {
				x: x, y: H - 8, fill: 'var(--mf-muted)', 'font-size': '10',
				'text-anchor': anchor || 'start'
			});
			t.textContent = text;
			svg.appendChild(t);
		}
		xLabel(formatClock(startT, false), padL, 'start');
		xLabel(formatClock(Math.round((startT + endT) / 2), false), W / 2, 'middle');
		xLabel(formatClock(endT, false), W - padR, 'end');
		if (!downPts.length && !upPts.length) {
			var empty = svgNode('text', {
				x: W / 2, y: (H - padB + padT) / 2 + 4, fill: 'var(--mf-muted)',
				'font-size': '12', 'text-anchor': 'middle'
			});
			empty.textContent = '暂无该时间段采样数据';
			svg.appendChild(empty);
			return;
		}
		var max = 0;
		downPts.concat(upPts).forEach(function(p) { if (p.v > max) max = p.v; });
		max = max > 0 ? max * 1.18 : 1024;
		var span = Math.max(1, endT - startT);
		function project(pts) {
			return pts.map(function(p) {
				return {
					x: padL + Math.max(0, Math.min(1, (p.t - startT) / span)) * (W - padL - padR),
					y: H - padB - Math.max(0, p.v / max) * (H - padT - padB)
				};
			});
		}
		function drawSeries(pts, color, focused) {
			if (!pts.length)
				return;
			var coords = project(pts);
			if (!coords.length)
				return;
			var lineD = coords.map(function(c, idx) {
				return (idx ? 'L' : 'M') + c.x.toFixed(1) + ' ' + c.y.toFixed(1);
			}).join(' ');
			var first = coords[0];
			var last = coords[coords.length - 1];
			var areaD = lineD + ' L' + last.x.toFixed(1) + ' ' + (H - padB) +
				' L' + first.x.toFixed(1) + ' ' + (H - padB) + ' Z';
			svg.appendChild(svgNode('path', {
				d: areaD, fill: color, 'fill-opacity': focused ? '0.16' : '0.06', stroke: 'none'
			}));
			svg.appendChild(svgNode('path', {
				d: lineD, fill: 'none', stroke: color,
				'stroke-width': focused ? '2.6' : '1.6',
				'stroke-linecap': 'round', 'stroke-linejoin': 'round',
				'stroke-opacity': focused ? '1' : '0.62',
				style: 'filter: drop-shadow(0 0 ' + (focused ? '6px' : '3px') + ' ' + color + ');'
			}));
			svg.appendChild(svgNode('circle', {
				cx: last.x, cy: last.y, r: focused ? '4.2' : '3.2', fill: color,
				stroke: 'var(--mf-card)', 'stroke-width': '2'
			}));
		}
		if (focusKind === 'up') {
			drawSeries(downPts, 'var(--mf-down)', false);
			drawSeries(upPts, 'var(--mf-up)', true);
		} else {
			drawSeries(upPts, 'var(--mf-up)', false);
			drawSeries(downPts, 'var(--mf-down)', true);
		}
	}

	function createRateModal() {
		var openState = false;
		var currentKind = 'down';
		var trafficMode = 'realtime';
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';
		var modal = el('div', 'mf-modal mf-rate-modal is-down');
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', '实时流量');

		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', '关闭');
		closeBtn.appendChild(icon('close'));
		var dotEl = el('i', 'mf-rate-head-dot dual');
		var titleEl = el('h3', '', '实时流量');
		var liveTextEl = el('span', '', '实时');
		var live = add(el('span', 'mf-rate-live'), [el('i', ''), liveTextEl]);
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [dotEl, titleEl, live]),
			closeBtn
		]);

		function makeMetric(kind, title, sub) {
			var numEl = el('span', 'mf-rate-num', '—');
			var unitEl = el('span', 'mf-rate-unit', '');
			var card = add(el('button', 'mf-rate-metric ' + kind), [
				add(el('div', 'mf-rate-metric-head'), [
					el('i', 'mf-line-mark ' + kind),
					el('span', '', title)
				]),
				add(el('div', 'mf-rate-metric-val'), [numEl, unitEl]),
				el('div', 'mf-rate-metric-sub', sub)
			]);
			card.type = 'button';
			card.title = '点击高亮' + title;
			card.onclick = function() {
				currentKind = kind;
				refresh();
			};
			return { card: card, numEl: numEl, unitEl: unitEl };
		}
		var downMetric = makeMetric('down', '下载速率', 'WAN 实际接收速率');
		var upMetric = makeMetric('up', '上传速率', 'WAN 实际发送速率');
		var metrics = add(el('div', 'mf-rate-metrics'), [downMetric.card, upMetric.card]);

		var chartTitleEl = el('span', 'mf-rate-chart-title', '近 15 分钟实时流量');
		var modeBtns = {};
		function makeModeBtn(key, label) {
			var b = el('button', 'mf-seg-btn' + (key === 'realtime' ? ' is-active' : ''), label);
			b.type = 'button';
			b.onclick = function() {
				trafficMode = key;
				refresh();
			};
			modeBtns[key] = b;
			return b;
		}
		var modeTabs = add(el('div', 'mf-seg mf-seg-xs mf-rate-tabs'), [
			makeModeBtn('realtime', '实时'),
			makeModeBtn('today', '今日'),
			makeModeBtn('7d', '7 天')
		]);
		var legendChips = add(el('div', 'mf-rate-legend-chips'), [
			add(el('span', 'down'), [el('i', 'mf-line-mark down'), el('span', '', '下载速率')]),
			add(el('span', 'up'), [el('i', 'mf-line-mark up'), el('span', '', '上传速率')])
		]);
		var chartHead = add(el('div', 'mf-rate-chart-head'), [chartTitleEl, modeTabs, legendChips]);
		var chartHost = el('div', 'mf-chart-wrap mf-rate-chart-wrap');
		var chartCtrl = createTrafficChart(chartHost, 'mf-rate');
		var chartBox = add(el('div', 'mf-rate-chart-box'), [chartHead, chartHost]);

		var downPeakLabelEl = el('span', '', '15 分钟下载峰值');
		var upPeakLabelEl = el('span', '', '15 分钟上传峰值');
		var totalLabelEl = el('span', '', '今日总流量');
		var downPeakEl = el('strong', '', '—');
		var upPeakEl = el('strong', '', '—');
		var todayEl = el('strong', '', '—');
		var stats = add(el('div', 'mf-rate-stats'), [
			add(el('div', 'mf-rate-stat'), [downPeakLabelEl, downPeakEl]),
			add(el('div', 'mf-rate-stat'), [upPeakLabelEl, upPeakEl]),
			add(el('div', 'mf-rate-stat'), [totalLabelEl, todayEl])
		]);
		var tip = el('div', 'mf-rate-tip', 'WAN 实时流量 · 15 分钟滑动窗口 · 数据随仪表盘自动刷新');
		var body = add(el('div', 'mf-rate-body'), [metrics, chartBox, stats, tip]);
		add(modal, [head, body]);
		backdrop.appendChild(modal);

		function sumRows(rows) {
			var down = 0, up = 0;
			(rows || []).forEach(function(row) {
				if (!row)
					return;
				down += Number(row[0]) || 0;
				up += Number(row[1]) || 0;
			});
			return { down: down, up: up, total: down + up };
		}

		function refresh() {
			if (!openState)
				return;
			var isDown = currentKind === 'down';
			modal.classList.toggle('is-down', isDown);
			modal.classList.toggle('is-up', !isDown);
			downMetric.card.classList.toggle('is-focus', isDown);
			upMetric.card.classList.toggle('is-focus', !isDown);

			var cur = samples.length ? samples[samples.length - 1] : null;
			var curDown = cur && cur.rx != null ? cur.rx : null;
			var curUp = cur && cur.tx != null ? cur.tx : null;
			if (latest && latest.latest_rate) {
				if (curDown == null)
					curDown = latest.latest_rate.rx;
				if (curUp == null)
					curUp = latest.latest_rate.tx;
			}
			var dp = core.rateParts(curDown == null ? 0 : curDown);
			var up = core.rateParts(curUp == null ? 0 : curUp);
			setNumText(downMetric.numEl, dp.num);
			setText(downMetric.unitEl, dp.unit);
			setNumText(upMetric.numEl, up.num);
			setText(upMetric.unitEl, up.unit);

			Object.keys(modeBtns).forEach(function(k) {
				modeBtns[k].classList.toggle('is-active', trafficMode === k);
			});
			var statsObj = latest && latest.traffic_stats;

			if (trafficMode === 'today') {
				titleEl.textContent = '今日流量';
				liveTextEl.textContent = '今日';
				chartTitleEl.textContent = '今日每小时流量';
				downPeakLabelEl.textContent = '今日下载总量';
				upPeakLabelEl.textContent = '今日上传总量';
				totalLabelEl.textContent = '今日总流量';
				var hourly = statsObj && Array.isArray(statsObj.hourly) ? statsObj.hourly : [];
				var hs = sumRows(hourly);
				setNumText(downPeakEl, hourly.length ? core.bytes(hs.down) : '—');
				setNumText(upPeakEl, hourly.length ? core.bytes(hs.up) : '—');
				setNumText(todayEl, hourly.length ? core.bytes(hs.total) : '—');
				chartCtrl.updateBars('today', statsObj);
				tip.textContent = '今日按小时统计 · 24 小时窗口 · 数据随仪表盘自动刷新';
			} else if (trafficMode === '7d') {
				titleEl.textContent = '近 7 天流量';
				liveTextEl.textContent = '7 天';
				chartTitleEl.textContent = '近 7 天每日流量';
				downPeakLabelEl.textContent = '7 天下载总量';
				upPeakLabelEl.textContent = '7 天上传总量';
				totalLabelEl.textContent = '7 天总流量';
				var daily = statsObj && Array.isArray(statsObj.daily) ? statsObj.daily : [];
				var ds = sumRows(daily);
				setNumText(downPeakEl, daily.length ? core.bytes(ds.down) : '—');
				setNumText(upPeakEl, daily.length ? core.bytes(ds.up) : '—');
				setNumText(todayEl, daily.length ? core.bytes(ds.total) : '—');
				chartCtrl.updateBars('7d', statsObj);
				tip.textContent = '近 7 天按天统计 · 包含今日 · 数据随仪表盘自动刷新';
			} else {
				titleEl.textContent = '实时流量';
				liveTextEl.textContent = '实时';
				chartTitleEl.textContent = '近 15 分钟实时流量';
				downPeakLabelEl.textContent = '15 分钟下载峰值';
				upPeakLabelEl.textContent = '15 分钟上传峰值';
				totalLabelEl.textContent = '今日总流量';
				var now = (latest && latest.time) ? Number(latest.time) : (cur ? Number(cur.time) : Math.floor(Date.now() / 1000));
				var startT = now - 900;
				var downPts = [], upPts = [];
				samples.forEach(function(sm) {
					if (!sm || sm.time < startT || sm.time > now + 5)
						return;
					if (sm.rx != null)
						downPts.push({ t: Number(sm.time), v: Number(sm.rx) || 0 });
					if (sm.tx != null)
						upPts.push({ t: Number(sm.time), v: Number(sm.tx) || 0 });
				});
				function peakOf(pts) {
					var peak = 0;
					pts.forEach(function(pt) { if (pt.v > peak) peak = pt.v; });
					return peak;
				}
				setNumText(downPeakEl, downPts.length ? core.rate(peakOf(downPts)) : '—');
				setNumText(upPeakEl, upPts.length ? core.rate(peakOf(upPts)) : '—');
				var arr = (statsObj && statsObj.hourly) || [];
				var todayTotal = 0;
				arr.forEach(function(row) {
					if (row)
						todayTotal += (Number(row[0]) || 0) + (Number(row[1]) || 0);
				});
				setNumText(todayEl, arr.length ? core.bytes(todayTotal) : '—');
				chartCtrl.update(samples, 900);
				tip.textContent = 'WAN 实时流量 · 15 分钟滑动窗口 · 数据随仪表盘自动刷新';
			}
			modal.setAttribute('aria-label', titleEl.textContent);
		}

		function open(kind) {
			currentKind = kind === 'up' ? 'up' : 'down';
			if (!openState) {
				openState = true;
				trafficMode = 'realtime';
				backdrop.style.display = 'flex';
				refresh();
				requestAnimationFrame(function() { backdrop.classList.add('is-open'); });
			} else {
				refresh();
			}
		}
		function close() {
			if (!openState)
				return;
			openState = false;
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
		}
		closeBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop)
				close();
		};
		root.appendChild(backdrop);
		return {
			open: open,
			close: close,
			refresh: refresh,
			handleEscape: close,
			isOpen: function() { return openState; }
		};
	}

	function createDropLens(wall, rootEl, isDarkNow) {
		var glCanvas = document.createElement('canvas');
		var gl = null;
		var glOpts = { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true };
		try {
			gl = glCanvas.getContext('webgl', glOpts) || glCanvas.getContext('experimental-webgl', glOpts);
		} catch (e) {
			gl = null;
		}
		if (!gl)
			return null;

		var vsSrc = [
			'attribute vec2 aPos;',
			'void main() { gl_Position = vec4(aPos, 0.0, 1.0); }'
		].join('\n');
		var fsSrc = [
			'precision highp float;',
			'uniform sampler2D uWall;',
			'uniform vec2 uRes;',
			'uniform vec4 uRect;',
			'uniform float uRadius;',
			'uniform float uMag;',
			'uniform float uEdge;',
			'uniform float uDpr;',
			'uniform float uDark;',
			'float sdRoundBox(vec2 p, vec2 b, float r) {',
			'	vec2 q = abs(p) - b + r;',
			'	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
			'}',
			'vec2 gradRoundBox(vec2 p, vec2 b, float r) {',
			'	vec2 q = abs(p) - b + r;',
			'	vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);',
			'	vec2 qq = max(q, 0.0);',
			'	if (qq.x > 0.0001 || qq.y > 0.0001)',
			'		return normalize(qq + vec2(1e-5)) * s;',
			'	if (q.x > q.y)',
			'		return vec2(s.x, 0.0);',
			'	return vec2(0.0, s.y);',
			'}',
			'vec3 sampleWall(vec2 uv) {',
			'	return texture2D(uWall, clamp(uv, 0.001, 0.999)).rgb;',
			'}',
			'void main() {',
			'	vec2 hs = uRect.zw * 0.5;',
			'	vec2 center = uRect.xy + hs;',
			'	vec2 local = gl_FragCoord.xy - center;',
			'	float sdf = sdRoundBox(local, hs, uRadius);',
			'	float aa = max(0.75, 0.6 * uDpr);',
			'	if (sdf > aa) discard;',
			'	float alpha = 1.0 - smoothstep(-aa, aa, sdf);',
			'	vec2 p = local / max(hs, vec2(1.0));',
			'	// Convex droplet body: center zoom, easing to neutral at the border.',
			'	float bell = pow(clamp((1.0 - p.x * p.x) * (1.0 - p.y * p.y), 0.0, 1.0), 0.38);',
			'	// Rolled rim: refraction peaks just inside the border and pulls in adjacent backdrop.',
			'	float rimW = clamp(min(hs.x, hs.y) * 0.40, 26.0 * uDpr, 92.0 * uDpr);',
			'	float e = clamp(-sdf / rimW, 0.0, 1.0);',
			'	float rim = pow(1.0 - e, 2.0);',
			'	vec2 n = gradRoundBox(local, hs, uRadius);',
			'	vec2 disp = -local * (uMag * bell);',
			'	disp += n * rim * uEdge;',
			'	// Gentle whole-surface barrel bend so straight lines bow like water.',
			'	float r2 = dot(p, p);',
			'	disp += p * (r2 * 3.4 * uDpr) * (0.35 + 0.65 * bell);',
			'	vec2 samplePos = center + local + disp;',
			'	vec2 uv = samplePos / uRes;',
			'	// Thin chromatic dispersion along the curved rim.',
			'	float ca = rim * 1.6 * uDpr + bell * 0.25 * uDpr;',
			'	vec3 col;',
			'	col.r = sampleWall(uv + n * (ca / uRes)).r;',
			'	col.g = sampleWall(uv).g;',
			'	col.b = sampleWall(uv - n * (ca / uRes)).b;',
			'	float l = dot(col, vec3(0.299, 0.587, 0.114));',
			'	col = mix(vec3(l), col, 1.14);',
			'	col *= 1.02;',
			'	// Bright bevel catch-light near the top, soft thickness shadow at the bottom.',
			'	col += rim * vec3(0.055, 0.075, 0.10) * (0.35 + 0.65 * smoothstep(-0.9, 0.9, p.y));',
			'	col *= 1.0 - 0.10 * smoothstep(0.15, 0.95, e) * smoothstep(0.0, 1.0, -p.y);',
			'	gl_FragColor = vec4(col * alpha, alpha);',
			'}'
		].join('\n');

		function compile(type, src) {
			var sh = gl.createShader(type);
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
				try { console.warn('DropLens shader compile failed:', gl.getShaderInfoLog(sh)); } catch (e) {}
				gl.deleteShader(sh);
				return null;
			}
			return sh;
		}
		var vs = compile(gl.VERTEX_SHADER, vsSrc);
		var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
		if (!vs || !fs)
			return null;
		var prog = gl.createProgram();
		gl.attachShader(prog, vs);
		gl.attachShader(prog, fs);
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
			return null;
		gl.useProgram(prog);

		var buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
		var aPos = gl.getAttribLocation(prog, 'aPos');
		gl.enableVertexAttribArray(aPos);
		gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

		var uWall = gl.getUniformLocation(prog, 'uWall');
		var uRes = gl.getUniformLocation(prog, 'uRes');
		var uRect = gl.getUniformLocation(prog, 'uRect');
		var uRadius = gl.getUniformLocation(prog, 'uRadius');
		var uMag = gl.getUniformLocation(prog, 'uMag');
		var uEdge = gl.getUniformLocation(prog, 'uEdge');
		var uDpr = gl.getUniformLocation(prog, 'uDpr');
		var uDark = gl.getUniformLocation(prog, 'uDark');

		var tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.uniform1i(uWall, 0);
		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.BLEND);
		gl.disable(gl.CULL_FACE);

		var destroyed = false;
		var pending = false;
		var rafId = 0;
		var ro = null;
		var cards = [];

		function ensureCanvases() {
			cards = Array.prototype.slice.call(rootEl.querySelectorAll('.mf-card'));
			cards.forEach(function(card) {
				if (!card.querySelector(':scope > .mf-drop-lens')) {
					var cv = document.createElement('canvas');
					cv.className = 'mf-drop-lens';
					cv.setAttribute('aria-hidden', 'true');
					card.insertBefore(cv, card.firstChild);
					card.classList.add('mf-drop-host');
				}
			});
		}

		function render() {
			if (destroyed || !wall || !wall.width || !wall.height)
				return;
			ensureCanvases();
			var vw = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
			var vh = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
			var glW = wall.width;
			var glH = wall.height;
			if (glCanvas.width !== glW || glCanvas.height !== glH) {
				glCanvas.width = glW;
				glCanvas.height = glH;
			}
			var sxRatio = glW / vw;
			var syRatio = glH / vh;
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			gl.viewport(0, 0, glW, glH);
			gl.useProgram(prog);
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.enableVertexAttribArray(aPos);
			gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			try {
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wall);
			} catch (e) {
				return;
			}
			gl.uniform2f(uRes, glW, glH);
			gl.uniform1f(uDpr, sxRatio);
			gl.uniform1f(uDark, isDarkNow() ? 1.0 : 0.0);
			gl.disable(gl.SCISSOR_TEST);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.enable(gl.SCISSOR_TEST);

			cards.forEach(function(card) {
				var cv = card.querySelector(':scope > .mf-drop-lens');
				if (!cv)
					return;
				var rect = card.getBoundingClientRect();
				if (rect.width < 2 || rect.height < 2) {
					cv.width = 1;
					cv.height = 1;
					return;
				}
				var cc = cv.getContext('2d');
				if (!cc)
					return;
				var cw = Math.max(1, Math.round(rect.width * sxRatio));
				var ch = Math.max(1, Math.round(rect.height * syRatio));
				if (cv.width !== cw || cv.height !== ch) {
					cv.width = cw;
					cv.height = ch;
				}
				cc.setTransform(1, 0, 0, 1, 0, 0);
				cc.clearRect(0, 0, cw, ch);

				var vx0 = Math.max(0, rect.left);
				var vy0 = Math.max(0, rect.top);
				var vx1 = Math.min(vw, rect.right);
				var vy1 = Math.min(vh, rect.bottom);
				if (vx1 - vx0 <= 1 || vy1 - vy0 <= 1)
					return;
				var gx0 = Math.max(0, Math.floor(rect.left * sxRatio));
				var gy0Top = Math.max(0, Math.floor(rect.top * syRatio));
				var gx1 = Math.min(glW, Math.ceil(rect.right * sxRatio));
				var gy1Bottom = Math.min(glH, Math.ceil(rect.bottom * syRatio));
				var gw = gx1 - gx0;
				var gh = gy1Bottom - gy0Top;
				if (gw <= 0 || gh <= 0)
					return;
				var rw = rect.width * sxRatio;
				var rh = rect.height * syRatio;
				var dense = card.classList.contains('mf-url-card') || card.classList.contains('mf-devices-card');
				var radiusCss = parseFloat(window.getComputedStyle(card).borderTopLeftRadius);
				if (!(radiusCss >= 0))
					radiusCss = 24;
				var radius = Math.min(radiusCss * sxRatio, Math.min(rw, rh) * 0.5);

				gl.scissor(gx0, glH - gy1Bottom, gw, gh);
				gl.uniform4f(uRect, rect.left * sxRatio, glH - (rect.top + rect.height) * syRatio, rw, rh);
				gl.uniform1f(uRadius, radius);
				gl.uniform1f(uMag, dense ? 0.19 : 0.29);
				gl.uniform1f(uEdge, Math.min(32 * sxRatio, Math.min(rw, rh) * 0.24));
				gl.drawArrays(gl.TRIANGLES, 0, 6);

				var scX = Math.max(0, Math.round(vx0 * sxRatio));
				var scY = Math.max(0, Math.round(vy0 * syRatio));
				var scW = Math.max(1, Math.min(glW - scX, Math.round((vx1 - vx0) * sxRatio)));
				var scH = Math.max(1, Math.min(glH - scY, Math.round((vy1 - vy0) * syRatio)));
				var dx = Math.max(0, Math.round((vx0 - rect.left) * sxRatio));
				var dy = Math.max(0, Math.round((vy0 - rect.top) * syRatio));
				cc.imageSmoothingEnabled = true;
				try { cc.imageSmoothingQuality = 'high'; } catch (e) {}
				cc.drawImage(glCanvas, scX, scY, scW, scH, dx, dy, scW, scH);
			});
			gl.disable(gl.SCISSOR_TEST);
		}

		function schedule() {
			if (destroyed || pending)
				return;
			pending = true;
			var raf = window.requestAnimationFrame || function(fn) { return setTimeout(fn, 16); };
			rafId = raf(function() {
				pending = false;
				render();
			});
		}

		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);
		if (window.ResizeObserver) {
			ro = new ResizeObserver(schedule);
			ro.observe(rootEl);
		}
		if (document.fonts && document.fonts.ready) {
			try { document.fonts.ready.then(schedule, function() {}); } catch (e) {}
		}
		schedule();
		setTimeout(schedule, 160);
		setTimeout(schedule, 600);

		return {
			schedule: schedule,
			render: render,
			destroy: function() {
				destroyed = true;
				try { (window.cancelAnimationFrame || clearTimeout)(rafId); } catch (e) {}
				window.removeEventListener('scroll', schedule);
				window.removeEventListener('resize', schedule);
				if (ro) {
					try { ro.disconnect(); } catch (e) {}
					ro = null;
				}
				cards.forEach(function(card) {
					var cv = card.querySelector(':scope > .mf-drop-lens');
					if (cv && cv.parentNode)
						cv.parentNode.removeChild(cv);
					card.classList.remove('mf-drop-host');
				});
				var ext = gl.getExtension('WEBGL_lose_context');
				if (ext) {
					try { ext.loseContext(); } catch (e) {}
				}
			}
		};
	}

	function setupStarmoonBackdrop() {
		var rootEl = root;
		if (!rootEl)
			return null;
		rootEl.classList.add('mf-starmoon');
		var canvas = document.createElement('canvas');
		canvas.id = 'ecosystem-canvas';
		canvas.className = 'mf-star-canvas';
		canvas.setAttribute('aria-hidden', 'true');
		rootEl.insertBefore(canvas, rootEl.firstChild);

		var particlesWrap = document.createElement('div');
		particlesWrap.className = 'mf-star-particles';
		particlesWrap.setAttribute('aria-hidden', 'true');
		rootEl.insertBefore(particlesWrap, canvas.nextSibling);
		var dotColors = ['#00ff88', '#00e5ff', '#33ffaa', '#b44aff', '#ff4a8d'];
		for (var pi = 0; pi < 26; pi++) {
			var dot = document.createElement('span');
			dot.className = 'mf-star-particle';
			dot.style.left = (Math.random() * 100).toFixed(2) + '%';
			dot.style.background = dotColors[pi % dotColors.length];
			var dsz = (1.5 + Math.random() * 2.2).toFixed(1);
			dot.style.width = dsz + 'px';
			dot.style.height = dsz + 'px';
			dot.style.boxShadow = '0 0 8px ' + dotColors[pi % dotColors.length];
			dot.style.animationDelay = (-Math.random() * 18).toFixed(2) + 's';
			dot.style.animationDuration = (12 + Math.random() * 16).toFixed(1) + 's';
			particlesWrap.appendChild(dot);
		}

		var customBg = document.createElement('img');
		customBg.className = 'mf-star-custom-bg';
		customBg.alt = '';
		customBg.style.display = 'none';
		rootEl.insertBefore(customBg, particlesWrap.nextSibling);

		var ctx = null;
		try { ctx = canvas.getContext('2d'); } catch (e) {}
		var W = 0, H = 0, tendrils = [], spores = [], raf = 0, destroyed = false, resizeTimer = 0;
		var reduceMotion = false;
		try {
			reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
		} catch (e) {}
		var themeColors = ['rgba(0, 255, 136, ', 'rgba(0, 229, 255, ', 'rgba(51, 255, 170, '];
		function pickColor() {
			return themeColors[Math.floor(Math.random() * themeColors.length)];
		}
		function makeTendril() {
			var segs = 5 + Math.floor(Math.random() * 5);
			var len = H * (0.2 + Math.random() * 0.45);
			return {
				baseX: W * (0.04 + Math.random() * 0.92),
				segments: segs,
				segLen: len / segs,
				speed: 0.0007 + Math.random() * 0.0018,
				offset: Math.random() * 1000,
				color: pickColor(),
				alpha: 0.10 + Math.random() * 0.35,
				width: 0.8 + Math.random() * 1.7
			};
		}
		function makeSpore(randomY) {
			return {
				x: Math.random() * W,
				y: randomY ? Math.random() * H : -30,
				vx: (Math.random() - 0.5) * 0.25,
				vy: 0.12 + Math.random() * 0.45,
				r: 0.6 + Math.random() * 2.0,
				color: pickColor(),
				phase: Math.random() * 6.283,
				alpha: 0.25 + Math.random() * 0.55
			};
		}
		function initScene() {
			tendrils = [];
			spores = [];
			var nt = Math.max(18, Math.round(W / 30));
			var np = Math.max(50, Math.round(W / 10));
			for (var i = 0; i < nt; i++)
				tendrils.push(makeTendril());
			for (var j = 0; j < np; j++)
				spores.push(makeSpore(true));
		}
		function drawDome() {
			var r = Math.min(W, H) * 0.5;
			var g = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, r);
			g.addColorStop(0, 'rgba(255, 100, 200, 0.15)');
			g.addColorStop(0.45, 'rgba(150, 50, 255, 0.05)');
			g.addColorStop(1, 'rgba(6, 10, 14, 0)');
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(W / 2, H, r, Math.PI, Math.PI * 2);
			ctx.fill();
		}
		function drawTendril(tr, time) {
			ctx.beginPath();
			var x = tr.baseX, y = H;
			ctx.moveTo(x, y);
			for (var i = 0; i < tr.segments; i++) {
				var nextY = y - tr.segLen;
				var sway = Math.sin(time * tr.speed + tr.offset + i * 0.55) * (i * 5.5);
				ctx.quadraticCurveTo(x + sway * 0.35, y - tr.segLen * 0.5, tr.baseX + sway, nextY);
				x = tr.baseX + sway;
				y = nextY;
			}
			ctx.strokeStyle = tr.color + tr.alpha + ')';
			ctx.lineWidth = tr.width;
			ctx.lineCap = 'round';
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(x, y, tr.width * 1.6 + 0.8, 0, Math.PI * 2);
			ctx.fillStyle = tr.color + Math.min(1, tr.alpha + 0.45) + ')';
			ctx.fill();
		}
		function drawSpore(sp, time) {
			sp.x += sp.vx + Math.sin(time * 0.0007 + sp.phase) * 0.12;
			sp.y += sp.vy;
			if (sp.y > H + 30) {
				sp.y = -30;
				sp.x = Math.random() * W;
			}
			if (sp.x < -20) sp.x = W + 20;
			else if (sp.x > W + 20) sp.x = -20;
			var pulse = sp.alpha * (0.55 + 0.45 * Math.sin(time * 0.0018 + sp.phase));
			ctx.beginPath();
			ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
			ctx.shadowBlur = 10;
			ctx.shadowColor = sp.color + '0.9)';
			ctx.fillStyle = sp.color + Math.max(0.06, pulse) + ')';
			ctx.fill();
			ctx.shadowBlur = 0;
		}
		function drawFrame(time) {
			ctx.fillStyle = 'rgba(5, 5, 5, 0.2)';
			ctx.fillRect(0, 0, W, H);
			drawDome();
			for (var i = 0; i < tendrils.length; i++)
				drawTendril(tendrils[i], time);
			for (var j = 0; j < spores.length; j++)
				drawSpore(spores[j], time);
			if (Math.random() > 0.955) {
				var rx = Math.random() * W;
				var rg = ctx.createLinearGradient(rx, H * 0.08, rx, H);
				rg.addColorStop(0, 'rgba(0, 229, 255, 0)');
				rg.addColorStop(0.5, 'rgba(0, 229, 255, 0.08)');
				rg.addColorStop(1, 'rgba(0, 255, 136, 0)');
				ctx.fillStyle = rg;
				ctx.fillRect(rx, H * 0.08, 1.2, H * 0.9);
			}
		}
		function isDarkThemeNow() {
			return document.documentElement.getAttribute('data-darkmode') === 'true';
		}
		function frame(time) {
			if (destroyed || !isDarkThemeNow())
				return;
			drawFrame(time || 0);
			raf = requestAnimationFrame(frame);
		}
		function start() {
			if (!ctx || destroyed)
				return;
			var dpr = Math.min(2, window.devicePixelRatio || 1);
			W = Math.max(1, window.innerWidth || 1280);
			H = Math.max(1, window.innerHeight || 800);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.fillStyle = '#060a0e';
			ctx.fillRect(0, 0, W, H);
			initScene();
			if (raf)
				cancelAnimationFrame(raf);
			raf = 0;
			if (reduceMotion) {
				drawDome();
				for (var i = 0; i < tendrils.length; i++)
					drawTendril(tendrils[i], 0);
				for (var j = 0; j < spores.length; j++)
					drawSpore(spores[j], 0);
				return;
			}
			if (isDarkThemeNow())
				raf = requestAnimationFrame(frame);
		}
		function onResize() {
			if (resizeTimer)
				clearTimeout(resizeTimer);
			resizeTimer = setTimeout(start, 120);
		}
		start();
		window.addEventListener('resize', onResize);

		var parallaxRaf = 0, lastParallaxT = 0, lastPx = 0, lastPy = 0;
		function onBackdropPointerMove(ev) {
			if (ev.pointerType && ev.pointerType !== 'mouse')
				return;
			var target = ev.target;
			var card = target && target.closest ? target.closest('.mf-card') : null;
			if (card) {
				var cr = card.getBoundingClientRect();
				card.style.setProperty('--mf-glow-x', (ev.clientX - cr.left).toFixed(1) + 'px');
				card.style.setProperty('--mf-glow-y', (ev.clientY - cr.top).toFixed(1) + 'px');
			}
			if (reduceMotion)
				return;
			var now = (window.performance && performance.now) ? performance.now() : Date.now();
			if (now - lastParallaxT < 80)
				return;
			lastParallaxT = now;
			var vw = window.innerWidth || 1;
			var vh = window.innerHeight || 1;
			lastPx = (ev.clientX / vw - 0.5) * 10;
			lastPy = (ev.clientY / vh - 0.5) * 8;
			if (!parallaxRaf) {
				parallaxRaf = requestAnimationFrame(function() {
					parallaxRaf = 0;
					if (!destroyed)
						canvas.style.transform = 'translate3d(' + lastPx.toFixed(1) + 'px,' + lastPy.toFixed(1) + 'px,0)';
				});
			}
		}
		function onBackdropPointerLeave() {
			if (parallaxRaf) {
				cancelAnimationFrame(parallaxRaf);
				parallaxRaf = 0;
			}
			lastParallaxT = 0;
			if (!destroyed)
				canvas.style.transform = 'translate3d(0,0,0)';
		}
		rootEl.addEventListener('pointermove', onBackdropPointerMove, { passive: true });
		rootEl.addEventListener('pointerleave', onBackdropPointerLeave);

		return {
			syncTheme: function(dark) {
				if (destroyed || !ctx)
					return;
				if (dark) {
					if (!raf && !reduceMotion)
						raf = requestAnimationFrame(frame);
				} else if (raf) {
					cancelAnimationFrame(raf);
					raf = 0;
				}
			},
			applyTheme: function(dark) {
				this.syncTheme(dark);
			},
			syncPalette: function() {},
			applyBackground: function(settings) {
				var s = settings || {};
				if (s.dashboard_bg_mode === 'custom' && s.dashboard_bg_url) {
					if (customBg.getAttribute('src') !== s.dashboard_bg_url)
						customBg.src = s.dashboard_bg_url;
					customBg.style.display = 'block';
				} else {
					customBg.style.display = 'none';
				}
			},
			destroy: function() {
				destroyed = true;
				if (raf)
					cancelAnimationFrame(raf);
				raf = 0;
				if (resizeTimer)
					clearTimeout(resizeTimer);
				window.removeEventListener('resize', onResize);
				rootEl.removeEventListener('pointermove', onBackdropPointerMove);
				rootEl.removeEventListener('pointerleave', onBackdropPointerLeave);
				if (parallaxRaf)
					cancelAnimationFrame(parallaxRaf);
				if (canvas.parentNode)
					canvas.parentNode.removeChild(canvas);
				if (particlesWrap.parentNode)
					particlesWrap.parentNode.removeChild(particlesWrap);
				if (customBg.parentNode)
					customBg.parentNode.removeChild(customBg);
				rootEl.classList.remove('mf-starmoon');
			}
		};
	}

	function setupSegmentedGlide() {
		var reduceMotion = false;
		try {
			reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
		} catch (e) {}

		function ensureGlide(seg) {
			if (!seg)
				return null;
			var pill = seg.querySelector(':scope > .mf-seg-glide');
			if (!pill) {
				pill = el('span', 'mf-seg-glide');
				pill.setAttribute('aria-hidden', 'true');
				seg.insertBefore(pill, seg.firstChild);
			}
			var glide = seg.querySelector(':scope > .mf-seg-underline');
			if (!glide) {
				glide = el('span', 'mf-seg-underline');
				glide.setAttribute('aria-hidden', 'true');
				seg.insertBefore(glide, seg.firstChild);
			}
			seg.classList.add('has-glide');
			return glide;
		}

		function positionSeg(seg, instant) {
			if (!seg)
				return;
			var glide = ensureGlide(seg);
			var active = seg.querySelector('.mf-seg-btn.is-active');
			var pill = seg.querySelector(':scope > .mf-seg-glide');
			if (!glide)
				return;
			if (!active || !seg.getClientRects().length) {
				glide.style.opacity = '0';
				if (pill)
					pill.style.opacity = '0';
				return;
			}
			var ar = active.getBoundingClientRect();
			var sr = seg.getBoundingClientRect();
			if (!ar.width || !ar.height) {
				glide.style.opacity = '0';
				if (pill)
					pill.style.opacity = '0';
				return;
			}
			var left = ar.left - sr.left - seg.clientLeft + 7;
			var top = ar.bottom - sr.top - seg.clientTop + 1;
			var useInstant = instant || reduceMotion;
			if (useInstant)
				glide.style.transition = 'none';
			glide.style.opacity = '1';
			glide.style.transform = 'translate3d(' + left.toFixed(2) + 'px,' + top.toFixed(2) + 'px,0)';
			glide.style.width = Math.max(0, ar.width - 14).toFixed(2) + 'px';
			if (useInstant) {
				void glide.offsetWidth;
				glide.style.transition = '';
			}

			if (pill) {
				var next = {
					left: ar.left - sr.left - seg.clientLeft,
					top: ar.top - sr.top - seg.clientTop,
					width: ar.width,
					height: ar.height
				};
				var prev = seg.__mfPillPos;
				var same = prev && Math.abs(prev.left - next.left) < 0.5 && Math.abs(prev.top - next.top) < 0.5 &&
					Math.abs(prev.width - next.width) < 0.5 && Math.abs(prev.height - next.height) < 0.5;
				if (pill.__mfTimer) {
					clearTimeout(pill.__mfTimer);
					pill.__mfTimer = 0;
				}
				if (same) {
					// 保持当前位置，仅确保尺寸与显隐同步
				} else if (useInstant || !prev) {
					pill.style.transition = 'none';
					pill.style.opacity = '1';
					pill.style.transform = 'translate3d(' + next.left.toFixed(2) + 'px,' + next.top.toFixed(2) + 'px,0)';
					pill.style.width = next.width.toFixed(2) + 'px';
					pill.style.height = next.height.toFixed(2) + 'px';
					void pill.offsetWidth;
					pill.style.transition = '';
				} else {
					// 先横向拉伸覆盖起点与终点，再收拢到目标按钮，形成 047 的拉伸滑块
					var farLeft = Math.min(prev.left, next.left);
					var spanW = Math.max(prev.width, next.width) + Math.abs(next.left - prev.left);
					pill.style.transition = 'none';
					pill.style.opacity = '1';
					pill.style.transform = 'translate3d(' + prev.left.toFixed(2) + 'px,' + prev.top.toFixed(2) + 'px,0)';
					pill.style.width = prev.width.toFixed(2) + 'px';
					pill.style.height = prev.height.toFixed(2) + 'px';
					void pill.offsetWidth;
					pill.style.transition = 'transform .16s cubic-bezier(.22,.61,.36,1), width .16s cubic-bezier(.22,.61,.36,1), height .16s ease, opacity .18s ease';
					pill.style.transform = 'translate3d(' + farLeft.toFixed(2) + 'px,' + next.top.toFixed(2) + 'px,0)';
					pill.style.width = spanW.toFixed(2) + 'px';
					pill.style.height = next.height.toFixed(2) + 'px';
					pill.__mfTimer = setTimeout(function() {
						pill.__mfTimer = 0;
						pill.style.transition = 'transform .24s cubic-bezier(.22,1.15,.36,1), width .24s cubic-bezier(.22,1.15,.36,1), height .2s ease, opacity .18s ease';
						pill.style.transform = 'translate3d(' + next.left.toFixed(2) + 'px,' + next.top.toFixed(2) + 'px,0)';
						pill.style.width = next.width.toFixed(2) + 'px';
						pill.style.height = next.height.toFixed(2) + 'px';
					}, 140);
				}
				seg.__mfPillPos = next;
			}
		}

		function syncAll(instant) {
			Array.prototype.forEach.call(root.querySelectorAll('.mf-seg'), function(seg) {
				positionSeg(seg, instant);
			});
		}

		var scheduled = false;
		function scheduleSync() {
			if (scheduled)
				return;
			scheduled = true;
			requestAnimationFrame(function() {
				scheduled = false;
				syncAll(false);
			});
		}

		var mo = new MutationObserver(function(muts) {
			for (var i = 0; i < muts.length; i++) {
				var m = muts[i];
				var t = m.target;
				if (m.type === 'attributes') {
					if (t && t.classList && t.classList.contains('mf-seg-btn')) {
						scheduleSync();
						return;
					}
				} else if (m.type === 'childList') {
					if (t && t.classList && t.classList.contains('mf-seg')) {
						var onlyGlide = !m.removedNodes.length;
						Array.prototype.forEach.call(m.addedNodes, function(node) {
							if (!(node.classList && node.classList.contains('mf-seg-underline')))
								onlyGlide = false;
						});
						if (onlyGlide)
							continue;
						scheduleSync();
						return;
					}
					for (var j = 0; j < m.addedNodes.length; j++) {
						var added = m.addedNodes[j];
						if (added.nodeType === 1 && ((added.classList && added.classList.contains('mf-seg')) || (added.querySelector && added.querySelector('.mf-seg')))) {
							scheduleSync();
							return;
						}
					}
				}
			}
		});
		mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });

		var resizeTimer = 0;
		function onResize() {
			clearTimeout(resizeTimer);
			resizeTimer = setTimeout(function() { syncAll(true); }, 90);
		}
		window.addEventListener('resize', onResize, { passive: true });
		if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
			document.fonts.ready.then(function() { syncAll(true); }).catch(function() {});
		}
		syncAll(true);
	}

	function setupThemeReveal() {
		var reduceMotion = prefersReducedMotion();
		var veil = null;
		var coverTimer = 0;
		var hideTimer = 0;
		var token = 0;
		function ensureVeil() {
			if (!veil) {
				veil = el('div', 'mf-theme-veil');
				veil.setAttribute('aria-hidden', 'true');
				document.body.appendChild(veil);
			}
			return veil;
		}
		function applyThemeWithReveal(nextDark, origin, onCover) {
			if (reduceMotion) {
				if (typeof onCover === 'function')
					onCover();
				return;
			}
			var v = ensureVeil();
			var x = (window.innerWidth || 1) / 2;
			var y = (window.innerHeight || 1) / 2;
			if (origin && typeof origin.clientX === 'number' && (origin.clientX || origin.clientY)) {
				x = origin.clientX;
				y = origin.clientY;
			} else if (origin && origin.getBoundingClientRect) {
				var r = origin.getBoundingClientRect();
				x = r.left + r.width / 2;
				y = r.top + r.height / 2;
			}
			var my = ++token;
			if (coverTimer)
				clearTimeout(coverTimer);
			if (hideTimer)
				clearTimeout(hideTimer);
			v.classList.remove('is-run');
			v.style.background = nextDark ? '#060a0e' : '#edf2fb';
			v.style.setProperty('--mf-veil-x', x.toFixed(0) + 'px');
			v.style.setProperty('--mf-veil-y', y.toFixed(0) + 'px');
			void v.offsetWidth;
			v.classList.add('is-run');
			coverTimer = setTimeout(function() {
				if (my === token && typeof onCover === 'function')
					onCover();
			}, 320);
			hideTimer = setTimeout(function() {
				if (my === token)
					v.classList.remove('is-run');
			}, 840);
		}
		return {
			ink: applyThemeWithReveal,
			destroy: function() {
				token++;
				if (coverTimer)
					clearTimeout(coverTimer);
				if (hideTimer)
					clearTimeout(hideTimer);
				if (veil && veil.parentNode)
					veil.parentNode.removeChild(veil);
				veil = null;
			}
		};
	}

	function setupVisualFx() {
		var reduceMotion = false;
		var finePointer = true;
		try {
			reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
			finePointer = !(window.matchMedia && !window.matchMedia('(hover: hover) and (pointer: fine)').matches);
		} catch (e) {}
		if (reduceMotion || !finePointer)
			return null;

		var topActions = root.querySelector('.mf-top-actions');
		var pill = null;
		if (topActions) {
			topActions.classList.add('has-liquid');
			pill = el('span', 'mf-liquid-pill');
			pill.setAttribute('aria-hidden', 'true');
			topActions.appendChild(pill);
		}

		Array.prototype.slice.call(root.querySelectorAll('.mf-card')).forEach(function(card) {
			if (!card.classList.contains('mf-url-card') && !card.classList.contains('mf-devices-card'))
				card.classList.add('mf-tiltable');
		});
		if (!qgMode) {
			Array.prototype.slice.call(root.querySelectorAll('.mf-quick-item')).forEach(function(item) {
				item.classList.add('mf-magnetic');
			});
		}

		var raf = 0;
		var lastEv = null;
		var activeMag = null;
		var activeTilt = null;
		var activePillBtn = null;
		var stackParent = null;
		var inkEl = null;
		var inkTimer1 = 0;
		var inkTimer2 = 0;
		var inkToken = 0;

		function setMag(node, x, y) {
			if (!node)
				return;
			node.style.setProperty('--mf-mag-x', x.toFixed(3));
			node.style.setProperty('--mf-mag-y', y.toFixed(3));
		}
		function clearMag(node) {
			if (!node)
				return;
			node.classList.remove('is-mag-active');
			node.style.setProperty('--mf-mag-x', '0');
			node.style.setProperty('--mf-mag-y', '0');
		}
		function clearTilt() {
			if (!activeTilt)
				return;
			activeTilt.classList.remove('is-tilting');
			activeTilt.style.removeProperty('--mf-tilt-rx');
			activeTilt.style.removeProperty('--mf-tilt-ry');
			activeTilt.style.removeProperty('--mf-tilt-x');
			activeTilt.style.removeProperty('--mf-tilt-y');
			activeTilt.style.removeProperty('--mf-lift');
			activeTilt = null;
		}
		function positionPill(btn, instant) {
			if (!pill || !btn)
				return;
			if (instant)
				pill.style.transition = 'none';
			pill.style.setProperty('--mf-pill-x', btn.offsetLeft + 'px');
			pill.style.setProperty('--mf-pill-y', btn.offsetTop + 'px');
			pill.style.setProperty('--mf-pill-w', btn.offsetWidth + 'px');
			pill.style.setProperty('--mf-pill-h', btn.offsetHeight + 'px');
			if (instant) {
				void pill.offsetWidth;
				pill.style.transition = '';
			}
		}
		function showPill(btn) {
			if (!pill || !btn)
				return;
			if (activePillBtn !== btn) {
				positionPill(btn, !activePillBtn);
				activePillBtn = btn;
			}
			pill.classList.add('is-on');
		}
		function hidePill() {
			if (pill)
				pill.classList.remove('is-on');
			activePillBtn = null;
		}

		if (topActions && !qgMode) {
			Array.prototype.slice.call(topActions.querySelectorAll('.mf-top-action-btn')).forEach(function(btn) {
				btn.addEventListener('pointerenter', function(ev) {
					if (ev.pointerType === 'touch')
						return;
					showPill(btn);
				});
				btn.addEventListener('focus', function() { showPill(btn); });
				btn.addEventListener('blur', function() {
					if (!topActions.matches(':hover'))
						hidePill();
				});
				btn.addEventListener('pointerdown', function() {
					if (!pill)
						return;
					pill.classList.remove('is-pulse');
					void pill.offsetWidth;
					pill.classList.add('is-pulse');
				});
			});
			topActions.addEventListener('pointerleave', function(ev) {
				if (ev.pointerType === 'touch')
					return;
				hidePill();
			});
		}

		var dockBtns = topActions ? Array.prototype.slice.call(topActions.querySelectorAll('.mf-top-action-btn')) : [];
		var dockRaf = 0;
		var dockCenters = null;
		var dockCur = dockBtns.map(function() { return { s: 1, l: 0 }; });
		var dockTgt = dockBtns.map(function() { return { s: 1, l: 0 }; });

		function measureDock() {
			dockCenters = dockBtns.map(function(btn) {
				var r = btn.getBoundingClientRect();
				return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
			});
		}
		function applyDock(i) {
			dockBtns[i].style.setProperty('--dock-s', dockCur[i].s.toFixed(3));
			dockBtns[i].style.setProperty('--dock-lift', dockCur[i].l.toFixed(2) + 'px');
		}
		function clearDockStyles() {
			dockBtns.forEach(function(btn, i) {
				btn.style.removeProperty('--dock-s');
				btn.style.removeProperty('--dock-lift');
				dockCur[i].s = 1;
				dockCur[i].l = 0;
				dockTgt[i].s = 1;
				dockTgt[i].l = 0;
			});
			if (topActions)
				topActions.classList.remove('is-dock-live');
		}
		function runDock() {
			dockRaf = 0;
			var moving = false;
			for (var i = 0; i < dockBtns.length; i++) {
				var c = dockCur[i];
				var t = dockTgt[i];
				c.s += (t.s - c.s) * 0.26;
				c.l += (t.l - c.l) * 0.26;
				if (Math.abs(t.s - c.s) > 0.0015 || Math.abs(t.l - c.l) > 0.015) {
					moving = true;
				} else {
					c.s = t.s;
					c.l = t.l;
				}
				applyDock(i);
			}
			if (moving) {
				dockRaf = requestAnimationFrame(runDock);
			} else if (topActions) {
				topActions.classList.remove('is-dock-live');
			}
		}
		function kickDock() {
			if (!dockRaf)
				dockRaf = requestAnimationFrame(runDock);
		}
		function onDockMove(ev) {
			if (!topActions || !dockBtns.length || ev.pointerType === 'touch' || !finePointer)
				return;
			if (!dockCenters)
				measureDock();
			var radius = 100;
			for (var i = 0; i < dockBtns.length; i++) {
				var c = dockCenters[i];
				var dx = ev.clientX - c.x;
				var dy = (ev.clientY - c.y) * 0.55;
				var d = Math.sqrt(dx * dx + dy * dy);
				var t = Math.max(0, 1 - d / radius);
				var smooth = t * t * (3 - 2 * t);
				dockTgt[i].s = 1 + 0.32 * smooth;
				dockTgt[i].l = -3.8 * smooth;
			}
			topActions.classList.add('is-dock-live');
			kickDock();
		}
		function resetDock(instant) {
			if (!topActions || !dockBtns.length)
				return;
			for (var i = 0; i < dockBtns.length; i++) {
				dockTgt[i].s = 1;
				dockTgt[i].l = 0;
			}
			if (instant) {
				if (dockRaf) {
					cancelAnimationFrame(dockRaf);
					dockRaf = 0;
				}
				clearDockStyles();
			} else {
				kickDock();
			}
		}
		function onDockResize() {
			dockCenters = null;
		}
		function onDockLeave() {
			resetDock(false);
		}
		if (topActions && dockBtns.length) {
			topActions.addEventListener('pointermove', onDockMove, { passive: true });
			topActions.addEventListener('pointerleave', onDockLeave);
			window.addEventListener('resize', onDockResize, { passive: true });
		}

		function processPointer() {
			raf = 0;
			var ev = lastEv;
			if (!ev)
				return;
			var vw = window.innerWidth || 1;
			var vh = window.innerHeight || 1;
			var nx = Math.max(-1, Math.min(1, (ev.clientX / vw - 0.5) * 2));
			var ny = Math.max(-1, Math.min(1, (ev.clientY / vh - 0.5) * 2));
			root.style.setProperty('--mf-para-x', nx.toFixed(3));
			root.style.setProperty('--mf-para-y', ny.toFixed(3));

			var target = ev.target && ev.target.nodeType === 1 ? ev.target : (ev.target && ev.target.parentElement);
			var mag = null;
			if (!qgMode) {
				mag = target && target.closest ? target.closest('.mf-top-action-btn, .mf-quick-item, .mf-kpi-clickable') : null;
				if (mag && root.contains(mag)) {
					if (activeMag && activeMag !== mag)
						clearMag(activeMag);
					activeMag = mag;
					mag.classList.add('is-mag-active');
					var mr = mag.getBoundingClientRect();
					var mx = mr.width ? (ev.clientX - mr.left) / mr.width - 0.5 : 0;
					var my = mr.height ? (ev.clientY - mr.top) / mr.height - 0.5 : 0;
					setMag(mag, Math.max(-0.5, Math.min(0.5, mx)), Math.max(-0.5, Math.min(0.5, my)));
				} else if (activeMag) {
					clearMag(activeMag);
					activeMag = null;
				}
			} else if (target && target.closest) {
				mag = target.closest('.mf-quick-item');
				if (mag && root.contains(mag)) {
					if (activeMag && activeMag !== mag)
						clearMag(activeMag);
					activeMag = mag;
					mag.classList.add('is-mag-active');
				} else if (activeMag) {
					clearMag(activeMag);
					activeMag = null;
					mag = null;
				}
			}

			var card = target && target.closest ? target.closest('.mf-tiltable') : null;
			if (card && root.contains(card)) {
				if (activeTilt && activeTilt !== card)
					clearTilt();
				activeTilt = card;
				card.classList.add('is-tilting');
				var cr = card.getBoundingClientRect();
				var px = cr.width ? (ev.clientX - cr.left) / cr.width - 0.5 : 0;
				var py = cr.height ? (ev.clientY - cr.top) / cr.height - 0.5 : 0;
				px = Math.max(-0.5, Math.min(0.5, px));
				py = Math.max(-0.5, Math.min(0.5, py));
				card.style.setProperty('--mf-tilt-ry', (px * 4.4).toFixed(2));
				card.style.setProperty('--mf-tilt-rx', (-py * 3.6).toFixed(2));
				card.style.setProperty('--mf-tilt-x', ((px + 0.5) * 100).toFixed(1) + '%');
				card.style.setProperty('--mf-tilt-y', ((py + 0.5) * 100).toFixed(1) + '%');
			} else if (activeTilt) {
				clearTilt();
			}

			var stackEl = (mag && mag.classList.contains('mf-quick-item') && mag.parentElement) ||
				(card && card.closest('.mf-metrics')) || null;
			if (stackParent && stackParent !== stackEl)
				stackParent.classList.remove('is-stack-hover');
			stackParent = stackEl;
			if (stackParent)
				stackParent.classList.add('is-stack-hover');
		}
		function onPointerMove(ev) {
			if (ev.pointerType === 'touch' || !finePointer)
				return;
			lastEv = ev;
			if (!raf)
				raf = requestAnimationFrame(processPointer);
		}
		function resetPointerFx() {
			lastEv = null;
			root.style.setProperty('--mf-para-x', '0');
			root.style.setProperty('--mf-para-y', '0');
			if (activeMag) {
				clearMag(activeMag);
				activeMag = null;
			}
			clearTilt();
			if (stackParent) {
				stackParent.classList.remove('is-stack-hover');
				stackParent = null;
			}
			hidePill();
			resetDock(false);
		}
		root.addEventListener('pointermove', onPointerMove, { passive: true });
		root.addEventListener('pointerleave', resetPointerFx);
		window.addEventListener('blur', resetPointerFx);

		function playInk(nextDark, origin, onCover) {
			if (!inkEl) {
				if (!root.querySelector('#mf-ink-filter')) {
					var svg = svgNode('svg', { class: 'mf-fx-svg', width: '0', height: '0', 'aria-hidden': 'true', focusable: 'false' });
					var defs = svgNode('defs', {});
					var filt = svgNode('filter', { id: 'mf-ink-filter', x: '-20%', y: '-20%', width: '140%', height: '140%' });
					filt.appendChild(svgNode('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.012 0.018', numOctaves: '2', seed: '7', result: 'noise' }));
					filt.appendChild(svgNode('feDisplacementMap', { in: 'SourceGraphic', in2: 'noise', scale: '42', xChannelSelector: 'R', yChannelSelector: 'G' }));
					defs.appendChild(filt);
					svg.appendChild(defs);
					root.appendChild(svg);
				}
				inkEl = el('div', 'mf-ink-veil');
				inkEl.setAttribute('aria-hidden', 'true');
				root.appendChild(inkEl);
			}
			var x = (window.innerWidth || 1) / 2;
			var y = (window.innerHeight || 1) / 2;
			if (origin && typeof origin.clientX === 'number' && (origin.clientX || origin.clientY)) {
				x = origin.clientX;
				y = origin.clientY;
			} else if (origin && origin.getBoundingClientRect) {
				var r = origin.getBoundingClientRect();
				x = r.left + r.width / 2;
				y = r.top + r.height / 2;
			}
			var token = ++inkToken;
			clearTimeout(inkTimer1);
			clearTimeout(inkTimer2);
			inkEl.classList.remove('is-run');
			inkEl.style.setProperty('--mf-ink-x', x.toFixed(0) + 'px');
			inkEl.style.setProperty('--mf-ink-y', y.toFixed(0) + 'px');
			inkEl.style.setProperty('--mf-ink-color', nextDark ? '#0b0f16' : '#edf2fb');
			void inkEl.offsetWidth;
			inkEl.classList.add('is-run');
			inkTimer1 = setTimeout(function() {
				if (token !== inkToken)
					return;
				if (typeof onCover === 'function')
					onCover();
			}, 390);
			inkTimer2 = setTimeout(function() {
				if (token !== inkToken)
					return;
				inkEl.classList.remove('is-run');
			}, 820);
		}

		return {
			ink: playInk,
			destroy: function() {
				root.removeEventListener('pointermove', onPointerMove);
				root.removeEventListener('pointerleave', resetPointerFx);
				window.removeEventListener('blur', resetPointerFx);
				if (raf)
					cancelAnimationFrame(raf);
				if (dockRaf)
					cancelAnimationFrame(dockRaf);
				if (topActions) {
					topActions.removeEventListener('pointermove', onDockMove);
					topActions.removeEventListener('pointerleave', onDockLeave);
				}
				window.removeEventListener('resize', onDockResize);
				resetDock(true);
				clearTimeout(inkTimer1);
				clearTimeout(inkTimer2);
				if (activeMag)
					clearMag(activeMag);
				clearTilt();
				if (stackParent)
					stackParent.classList.remove('is-stack-hover');
				if (inkEl && inkEl.parentNode)
					inkEl.parentNode.removeChild(inkEl);
				root.style.removeProperty('--mf-para-x');
				root.style.removeProperty('--mf-para-y');
			}
		};
	}

	function ensureSkeleton() {
		if (ui)
			return ui;

		root.replaceChildren();

		var wallPaletteIndex = 0;
		try {
			var savedPalette = localStorage.getItem('maofan-wall-palette');
			for (var pi = 0; pi < WALL_PALETTES.length; pi++) {
				if (WALL_PALETTES[pi].id === savedPalette) {
					wallPaletteIndex = pi;
					break;
				}
			}
		} catch (e) {}
		root.setAttribute('data-mf-palette', paletteByIndex(wallPaletteIndex).id);

		var modelEl = el('strong', 'mf-model', 'OpenWrt');
		var updatePill = el('button', 'mf-update-pill', '');
		updatePill.type = 'button';
		updatePill.style.display = 'none';
		updatePill.title = '查看新版本更新说明';
		updatePill.onclick = function() {
			if (latestUpdateInfo && updateModal)
				updateModal.open(latestUpdateInfo);
		};
		var topLeft = add(el('div', 'mf-top-left'), [modelEl, updatePill]);
		var settingsBtn = button('主题设置', function() {
			if (settingsModal)
				settingsModal.open();
		}, 'mf-btn mf-top-action-btn mf-settings-btn', 'settings');
		settingsBtn.title = '打开主题与仪表盘设置';

		function isDarkTheme() {
			return document.documentElement.getAttribute('data-darkmode') === 'true';
		}
		function syncThemeBtn() {
			var dark = isDarkTheme();
			setText(themeLabelEl, dark ? '浅色' : '深色');
			setButtonIcon(themeBtn, dark ? 'sun' : 'moon');
			themeBtn.title = dark ? '当前深色模式 · 点击切换为浅色' : '当前浅色模式 · 点击切换为深色';
		}
		function applyTheme(nextDark) {
			var mode = nextDark ? 'dark' : 'light';
			if (window.MaoFanTheme && typeof window.MaoFanTheme.setMode === 'function') {
				window.MaoFanTheme.setMode(mode);
			} else {
				if (nextDark)
					document.documentElement.setAttribute('data-darkmode', 'true');
				else
					document.documentElement.removeAttribute('data-darkmode');
				document.documentElement.setAttribute('data-theme-mode', mode);
				try {
					localStorage.setItem('maofan-mode', mode);
					localStorage.removeItem('maofan-theme');
				} catch (e) {}
			}
			syncThemeBtn();
			if (qg && qg.syncTheme)
				qg.syncTheme(nextDark);
			if (rateModal && rateModal.isOpen())
				rateModal.refresh();
		}
		function toggleTheme(ev) {
			var nextDark = !isDarkTheme();
			if (fx && fx.ink) {
				var origin = (ev && (ev.clientX || ev.clientY)) ? ev : themeBtn;
				fx.ink(nextDark, origin, function() { applyTheme(nextDark); });
			} else {
				applyTheme(nextDark);
			}
		}
		var themeBtn = button('浅色', toggleTheme, 'mf-btn mf-top-action-btn mf-theme-btn', 'sun');
		var themeLabelEl = themeBtn.querySelector('span');
		syncThemeBtn();
		window.addEventListener('maofan-theme-change', function() {
			syncThemeBtn();
			if (qg && qg.syncTheme)
				qg.syncTheme(isDarkTheme());
			if (rateModal && rateModal.isOpen())
				rateModal.refresh();
		});

		var paletteBtn = button(paletteByIndex(wallPaletteIndex).label, function() {
			wallPaletteIndex = (wallPaletteIndex + 1) % WALL_PALETTES.length;
			var pal = paletteByIndex(wallPaletteIndex);
			root.setAttribute('data-mf-palette', pal.id);
			try { localStorage.setItem('maofan-wall-palette', pal.id); } catch (e) {}
			setText(paletteLabelEl, pal.label);
			paletteBtn.title = '当前配色：' + pal.name + ' · 点击切换下一个';
			paletteBtn.setAttribute('aria-label', paletteBtn.title);
			if (!isDarkTheme()) {
				applyTheme(true);
			} else if (qg && qg.syncTheme) {
				qg.syncTheme(true);
			}
			if (rateModal && rateModal.isOpen())
				rateModal.refresh();
		}, 'mf-btn mf-top-action-btn mf-palette-btn', 'palette');
		var paletteLabelEl = paletteBtn.querySelector('span');
		paletteBtn.title = '当前配色：' + paletteByIndex(wallPaletteIndex).name + ' · 点击切换下一个';
		paletteBtn.setAttribute('aria-label', paletteBtn.title);

		var logoutBtn = button('退出', function() {
			if (typeof api.logout === 'function') {
				api.logout();
				return;
			}
			window.location.href = (api.urls && api.urls.logout) || '/cgi-bin/luci/admin/logout';
		}, 'mf-btn mf-top-action-btn mf-logout-btn', 'logout');
		logoutBtn.title = '退出登录';

		var rebootBtn = button('重启路由器', async function() {
			try {
				await api.reboot();
			} catch (e) {
				errorText = '重启失败：' + (e.message || e);
				if (latest)
					updateView(latest);
			}
		}, 'mf-btn mf-top-action-btn mf-reboot-btn', 'reboot');
		rebootBtn.title = '重启路由器';

		var topActions = add(el('div', 'mf-top-actions'), [paletteBtn, settingsBtn, themeBtn, logoutBtn, rebootBtn]);
		var top = add(el('div', 'mf-top'), [topLeft, topActions]);

		var statusDot = el('span', 'mf-pulse-dot');
		var statusWanText = el('strong', '', '网络检测中');
		var statusDevText = el('span', '', '0 台已发现设备');
		var statusUptimeText = el('span', '', '已运行 —');
		var statusEl = add(el('div', 'mf-status'), [
			add(el('span', 'mf-status-item'), [statusDot, statusWanText]),
			el('span', 'mf-status-sep', ''),
			add(el('span', 'mf-status-item'), [icon('devices', 'mf-status-ico'), statusDevText]),
			el('span', 'mf-status-sep', ''),
			add(el('span', 'mf-status-item'), [icon('clock', 'mf-status-ico'), statusUptimeText])
		]);

		var errorEl = el('div', 'mf-notice warn', '');
		errorEl.style.display = 'none';

		alertsCard = el('section', 'mf-card mf-alerts-card');
		alertsCard.style.display = 'none';
		alertsCountEl = el('span', 'mf-alerts-count', '');
		alertsListEl = el('div', 'mf-alert-list');
		alertsToggleEl = el('button', 'mf-more-btn mf-alerts-toggle', '');
		alertsToggleEl.type = 'button';
		alertsToggleEl.style.display = 'none';
		alertsToggleEl.setAttribute('aria-expanded', 'false');
		alertsToggleEl.onclick = function() {
			alertsExpanded = !alertsExpanded;
			renderAlerts(alertsCurrent, true);
		};
		alertsErrorEl = el('div', 'mf-notice warn mf-alerts-error', '');
		alertsErrorEl.style.display = 'none';
		var alertsPreviewBtn = button('全部预览', openAlertPreviewAll, 'mf-btn mf-btn-ghost mf-btn-xs', 'info');
		var alertsClearBtn = button('全部删除', function() { dismissAlerts([], true); }, 'mf-btn mf-btn-ghost mf-btn-xs mf-alerts-clear', 'trash');
		var alertsHead = add(el('div', 'mf-card-head mf-alerts-head'), [
			add(el('div', 'mf-card-title-left'), [
				icon('alert', 'mf-card-ico mf-alerts-ico'),
				el('h3', '', '重要提醒'),
				alertsCountEl
			]),
			add(el('div', 'mf-alerts-actions'), [alertsPreviewBtn, alertsClearBtn])
		]);
		add(alertsCard, [alertsHead, alertsListEl, alertsToggleEl, alertsErrorEl]);

		function makeRateCard(title, iconName, colorCls, noteText, kind) {
			var c = el('section', 'mf-card mf-kpi mf-kpi-clickable');
			c.setAttribute('role', 'button');
			c.setAttribute('tabindex', '0');
			c.title = '点击弹窗查看实时流量';
			var head = add(el('div', 'mf-kpi-head'), [
				icon(iconName, 'mf-kpi-ico ' + colorCls),
				el('span', 'mf-kpi-title', title),
				el('span', 'mf-kpi-link', '实时流量 ›')
			]);
			var numEl = el('span', 'mf-kpi-num ' + colorCls, '—');
			var unitEl = el('span', 'mf-kpi-unit', '');
			var valWrap = add(el('div', 'mf-kpi-val'), [numEl, unitEl]);
			var noteEl = el('div', 'mf-note', noteText);
			add(c, [head, valWrap, noteEl]);
			function openRate() {
				if (rateModal)
					rateModal.open(kind);
			}
			c.onclick = openRate;
			c.onkeydown = function(ev) {
				if (ev.key === 'Enter' || ev.key === ' ') {
					ev.preventDefault();
					openRate();
				}
			};
			return { card: c, numEl: numEl, unitEl: unitEl, noteEl: noteEl };
		}

		var downCard = makeRateCard('下载速率', 'down', 'mf-down', 'WAN 实际接收速率', 'down');
		var upCard = makeRateCard('上传速率', 'up', 'mf-up', 'WAN 实际发送速率', 'up');

		var connCard = el('section', 'mf-card mf-kpi mf-kpi-clickable');
		connCard.setAttribute('role', 'button');
		connCard.setAttribute('tabindex', '0');
		connCard.title = '点击查看实时连接明细';
		var connHead = add(el('div', 'mf-kpi-head'), [
			icon('link', 'mf-kpi-ico'),
			el('span', 'mf-kpi-title', '连接数'),
			el('span', 'mf-kpi-link', '查看明细 ›')
		]);
		var connNumEl = el('span', 'mf-kpi-num', '—');
		var connMaxEl = el('span', 'mf-kpi-max', '');
		var connValWrap = add(el('div', 'mf-kpi-val'), [connNumEl, connMaxEl]);
		var connFill = el('div', 'mf-bar-fill mf-bar-down');
		var connPctEl = el('span', 'mf-bar-pct', '0%');
		var connBarWrap = add(el('div', 'mf-bar-row'), [
			add(el('div', 'mf-bar-track'), [connFill]),
			connPctEl
		]);
		add(connCard, [connHead, connValWrap, connBarWrap]);
		connCard.onclick = function() {
			if (connModal)
				connModal.open('');
		};
		connCard.onkeydown = function(ev) {
			if (ev.key === 'Enter' || ev.key === ' ') {
				ev.preventDefault();
				if (connModal)
					connModal.open('');
			}
		};

		var natCard = el('section', 'mf-card mf-kpi');
		var natBtn = button('刷新', triggerNat, 'mf-btn mf-btn-xs', 'refresh');
		natBtn.title = '重新检测 NAT 类型';
		var natTitleEl = el('span', 'mf-kpi-title', 'NAT 类型');
		var natHead = add(el('div', 'mf-kpi-head'), [
			icon('nat', 'mf-kpi-ico'),
			natTitleEl,
			natBtn
		]);
		var natBadge = el('span', 'mf-badge muted', '尚未检测');
		var natValWrap = add(el('div', 'mf-kpi-val mf-kpi-badge-wrap'), [natBadge]);
		var natNote = el('span', 'mf-note', '等待检测');
		var natFoot = add(el('div', 'mf-nat-foot'), [natNote]);
		add(natCard, [natHead, natValWrap, natFoot]);

		var metrics = add(el('div', 'mf-metrics'), [
			downCard.card,
			upCard.card,
			connCard,
			natCard
		]);

		var portsCard = el('section', 'mf-card mf-ports-bar-card');
		var portsActivePill = el('span', 'mf-pill-muted', '');
		var usbStatusMobileEl = el('span', 'mf-usb-mobile-status', '');
		usbStatusMobileEl.style.display = 'none';
		var portsHeadLeft = add(el('div', 'mf-card-title-left'), [
			icon('wired', 'mf-card-ico'),
			el('h3', '', '物理接口'),
			portsActivePill,
			usbStatusMobileEl
		]);
		var portsLegend = add(el('span', 'mf-ports-legend'), [
			add(el('span', 'mf-legend-item'), [el('i', 'mf-dot is-up'), document.createTextNode('已连接')]),
			add(el('span', 'mf-legend-item'), [el('i', 'mf-dot is-down'), document.createTextNode('未连接')])
		]);
		var portsCardHead = add(el('div', 'mf-card-head mf-ports-card-head'), [portsHeadLeft, portsLegend]);
		var ethStripEl = el('div', 'mf-eth-strip');
		var portsDivider = el('div', 'mf-ports-divider');
		var usbStripEl = el('div', 'mf-usb-strip');
		var hwPortsRow = add(el('div', 'mf-hwports-row'), [ethStripEl, portsDivider, usbStripEl]);
		add(portsCard, [portsCardHead, hwPortsRow]);

		var trafficCard = el('section', 'mf-card mf-equal-card');
		var trafficSubEl = el('span', 'mf-title-sub', '');
		trafficSubEl.style.display = 'none';
		var trafficHeadLeft = add(el('div', 'mf-card-title-left'), [
			icon('chart', 'mf-card-ico mf-down'),
			el('h3', '', '实时流量'),
			trafficSubEl
		]);
		var trafficViewBtns = {};
		function makeTrafficBtn(key, label) {
			var b = el('button', 'mf-seg-btn' + (key === '15m' ? ' is-active' : ''), label);
			b.type = 'button';
			b.onclick = function() {
				trafficView = key;
				renderTrafficChart();
			};
			trafficViewBtns[key] = b;
			return b;
		}
		function makeRateLegendBtn(kind, label) {
			var b = el('button', 'mf-rate-legend ' + kind);
			b.type = 'button';
			b.title = '点击查看' + label + '详情';
			add(b, [el('i', 'mf-line-mark ' + kind), el('span', '', label)]);
			b.onclick = function() {
				if (rateModal)
					rateModal.open(kind);
			};
			return b;
		}
		var trafficSpeedBtn = add(el('button', 'mf-speed-open-btn'), [icon('speed', 'mf-speed-open-ico'), el('span', '', '测速')]);
		trafficSpeedBtn.type = 'button';
		trafficSpeedBtn.title = '打开网络测速与定时测速记录';
		trafficSpeedBtn.onclick = function() {
			if (speedtestModal)
				speedtestModal.open();
		};
		var trafficTools = add(el('div', 'mf-traffic-tools'), [
			add(el('div', 'mf-rate-legends'), [
				makeRateLegendBtn('down', '下载速率'),
				makeRateLegendBtn('up', '上传速率')
			]),
			add(el('div', 'mf-seg'), [
				makeTrafficBtn('15m', '15 分钟'),
				makeTrafficBtn('today', '今日'),
				makeTrafficBtn('7d', '7 天')
			])
		]);
		var chartWrap = el('div', 'mf-chart-wrap');
		var chartCtrl = createTrafficChart(chartWrap);
		add(trafficCard, [add(el('div', 'mf-card-head'), [trafficHeadLeft, trafficTools]), chartWrap]);

		var internetCard = el('section', 'mf-card mf-equal-card mf-internet-card');
		var wanTabsEl = el('div', 'mf-seg mf-seg-xs mf-wan-tabs');
		wanTabsEl.style.display = 'none';
		var wanProtoDot = el('i', 'mf-proto-dot');
		var wanProtoText = el('span', '', '');
		var wanProtoPill = add(el('span', 'mf-inet-pill'), [wanProtoDot, wanProtoText]);
		var wanRedialBtnText = el('span', '', '重新拨号');
		var wanRedialBtn = add(el('button', 'mf-speed-open-btn mf-wan-redial-btn'), [
			icon('refresh', 'mf-speed-open-ico'),
			wanRedialBtnText
		]);
		wanRedialBtn.type = 'button';
		wanRedialBtn.title = '重新拨号 / 重连 WAN';
		wanRedialBtn.setAttribute('aria-label', '重新拨号');
		wanRedialBtn.onclick = function() {
			if (!latest)
				return;
			openRedialConfirm(core.summarizeWans(latest.wans, latest.wan));
		};
		var internetHeadExtra = add(el('div', 'mf-inet-head-extra'), [wanTabsEl, trafficSpeedBtn, wanRedialBtn, wanProtoPill]);

		function makeInfoRow(label) {
			var labelEl = el('span', 'mf-row-label', label);
			var valEl = el('strong', 'mf-row-val', '—');
			var rowEl = add(el('div', 'mf-row'), [labelEl, valEl]);
			return { row: rowEl, labelEl: labelEl, valEl: valEl };
		}
		var wanIpRow = makeInfoRow('');
		var wanIpLabelTextEl = el('span', '', 'WAN IPv4');
		var wanIpStatusEl = el('span', 'mf-badge-sm ok mf-proto-status', '正常');
		wanIpRow.labelEl.appendChild(wanIpLabelTextEl);
		wanIpRow.labelEl.appendChild(wanIpStatusEl);
		var pubIpRow = makeInfoRow('公网 IPv4');
		var gwRow = makeInfoRow('默认网关');
		var wanUptimeRow = makeInfoRow('WAN 在线时长');
		[wanIpRow.valEl, pubIpRow.valEl, gwRow.valEl].forEach(function(node) {
			node.classList.add('mf-ip-toggle');
			node.setAttribute('role', 'button');
			node.tabIndex = 0;
			node.addEventListener('click', toggleIpHidden);
			node.addEventListener('keydown', function(ev) {
				if (ev.key === 'Enter' || ev.key === ' ') {
					ev.preventDefault();
					toggleIpHidden();
				}
			});
		});
		var gwLatPill = el('span', 'mf-badge-sm muted mf-gw-lat-pill', '—');
		var gwLatRow = add(el('div', 'mf-row'), [
			el('span', 'mf-row-label', '网关延迟'),
			gwLatPill
		]);
		var extLatListEl = el('div', 'mf-ext-lat-list', '检测中…');
		var extLatEditBtn = el('button', 'mf-ext-lat-edit');
		extLatEditBtn.type = 'button';
		extLatEditBtn.title = '自定义外网延迟测试域名与告警阈值';
		extLatEditBtn.setAttribute('aria-label', '自定义外网延迟测试域名与告警阈值');
		extLatEditBtn.appendChild(icon('settings', 'mf-ext-lat-edit-ico'));
		extLatEditBtn.onclick = function() {
			if (latencyModal)
				latencyModal.open();
		};
		var extLatWrap = add(el('div', 'mf-ext-lat-wrap'), [extLatListEl, extLatEditBtn]);
		var extLatRow = add(el('div', 'mf-row mf-row-ext-lat'), [
			el('span', 'mf-row-label', '外网延迟'),
			extLatWrap
		]);
		var dnsValEl = el('div', 'mf-dns-list');
		var dnsRow = {
			row: add(el('div', 'mf-row'), [el('span', 'mf-row-label', 'DNS 服务器'), dnsValEl]),
			valEl: dnsValEl
		};
		var ipv6ValEl = el('div', 'mf-ipv6-val');
		var ipv6StatusEl = el('span', 'mf-badge-sm ok mf-proto-status', '正常');
		var ipv6LabelEl = add(el('span', 'mf-row-label'), [document.createTextNode('IPv6'), ipv6StatusEl]);
		var ipv6Row = {
			row: add(el('div', 'mf-row mf-row-ipv6'), [ipv6LabelEl, ipv6ValEl]),
			valEl: ipv6ValEl
		};
		var ponValEl = el('div', 'mf-pon-val');
		var ponRowEl = add(el('div', 'mf-row mf-row-pon'), [el('span', 'mf-row-label', '光路状态'), ponValEl]);
		ponRowEl.style.display = 'none';

		var ocPanel = el('section', 'mf-oc-panel');
		ocPanel.style.display = 'none';
		var ocStateBadge = el('span', 'mf-badge-sm muted', '检测中');
		var ocHead = add(el('div', 'mf-oc-head'), [
			add(el('span', 'mf-oc-brand'), [
				el('span', 'mf-oc-logo', 'OC'),
				el('strong', 'mf-oc-title', 'OpenClash')
			]),
			ocStateBadge
		]);
		var ocMetaEl = el('div', 'mf-oc-meta', '');
		var ocCnBadge = el('span', 'mf-badge-sm muted', '—');
		var ocCnSub = el('span', 'mf-oc-sub', '');
		var ocCnLine = add(el('div', 'mf-oc-line'), [el('span', 'mf-oc-k', '国内网络'), ocCnBadge]);
		var ocCnBlock = add(el('div', 'mf-oc-route'), [ocCnLine, ocCnSub]);
		var ocAbroadBadge = el('span', 'mf-badge-sm muted', '—');
		var ocAbroadLine = add(el('div', 'mf-oc-line'), [el('span', 'mf-oc-k', '国外网络'), ocAbroadBadge]);
		var ocNodeEl = el('div', 'mf-oc-node is-empty', '—');
		var ocExitsEl = el('div', 'mf-oc-exits', '');
		ocExitsEl.style.display = 'none';
		var ocAbroadBlock = add(el('div', 'mf-oc-route'), [ocAbroadLine, ocNodeEl, ocExitsEl]);
		add(ocPanel, [ocHead, ocMetaEl, ocCnBlock, ocAbroadBlock]);

		var internetRows = add(el('div', 'mf-internet-rows'), [
			ocPanel,
			wanIpRow.row,
			pubIpRow.row,
			gwRow.row,
			wanUptimeRow.row,
			gwLatRow,
			extLatRow,
			dnsRow.row,
			ipv6Row.row,
			ponRowEl
		]);

		add(internetCard, [
			cardHeader('globe', '上网信息', '', internetHeadExtra),
			internetRows
		]);

		var devicesCard = el('section', 'mf-card mf-devices-card');
		var tabOnlineBtn = el('button', 'mf-seg-btn is-active', '在线 0');
		tabOnlineBtn.type = 'button';
		tabOnlineBtn.onclick = function() {
			clientTabMode = 'online';
			showAllDevices = false;
			if (latest) updateView(latest);
		};
		var tabOfflineBtn = el('button', 'mf-seg-btn', '离线 0');
		tabOfflineBtn.type = 'button';
		tabOfflineBtn.onclick = function() {
			clientTabMode = 'offline';
			wifiFilter = null;
			showAllDevices = false;
			if (latest) updateView(latest);
		};
		var SORT_OPTS = [
			['rate', '按速率', '按实时速率', '活跃优先 · 待机防跳动'],
			['traffic', '按流量', '按累计流量', '按今日 / 本月总流量降序'],
			['name', '按名称', '按设备名称', '字母顺序固定不变']
		];
		var sortLabelEl = el('span', '', '按速率');
		var sortTrigger = add(el('button', 'mf-sort-trigger'), [
			icon('sort', 'mf-sort-ico'),
			sortLabelEl,
			icon('chevDown', 'mf-sort-chev')
		]);
		sortTrigger.type = 'button';
		sortTrigger.title = '切换客户端排序方式';
		var sortMenu = el('div', 'mf-sort-menu');
		var sortWrap = add(el('div', 'mf-sort-wrap'), [sortTrigger, sortMenu]);
		var sortBtns = {};
		SORT_OPTS.forEach(function(item) {
			var checkMark = el('span', 'mf-sort-check', '✓');
			var optBtn = add(el('button', 'mf-sort-opt' + (clientSortMode === item[0] ? ' is-active' : '')), [
				add(el('span', 'mf-sort-opt-main'), [
					el('strong', '', item[2]),
					el('span', 'mf-sort-opt-sub', item[3])
				]),
				checkMark
			]);
			optBtn.type = 'button';
			optBtn.onclick = function(ev) {
				ev.stopPropagation();
				clientSortMode = item[0];
				try { localStorage.setItem('maofan.clientSort', clientSortMode); } catch (e) {}
				sortWrap.classList.remove('is-open');
				if (latest) updateView(latest);
			};
			sortBtns[item[0]] = { btn: optBtn, shortLabel: item[1] };
			sortMenu.appendChild(optBtn);
		});
		sortTrigger.onclick = function(ev) {
			ev.stopPropagation();
			sortWrap.classList.toggle('is-open');
		};

		var periodBtnToday = el('button', 'mf-seg-btn is-active', '今日');
		periodBtnToday.type = 'button';
		periodBtnToday.onclick = function() {
			trafficPeriodMode = 'today';
			if (latest) updateView(latest);
		};
		var periodBtnMonth = el('button', 'mf-seg-btn', '本月');
		periodBtnMonth.type = 'button';
		periodBtnMonth.onclick = function() {
			trafficPeriodMode = 'period';
			if (latest) updateView(latest);
		};
		var offlineDeleteBtn = add(el('button', 'mf-offline-clear-btn'), [
			icon('trash', 'mf-offline-clear-ico'),
			el('span', 'mf-offline-clear-txt', '删除离线设备')
		]);
		offlineDeleteBtn.type = 'button';
		offlineDeleteBtn.title = '删除全部离线设备及其历史记录';
		offlineDeleteBtn.setAttribute('aria-label', '删除离线设备');
		offlineDeleteBtn.style.display = 'none';
		offlineDeleteBtn.onclick = function() {
			openOfflineClearConfirm();
		};
		var clientSearchToggle = add(el('button', 'mf-client-search-toggle'), [icon('search', 'mf-client-search-toggle-ico')]);
		clientSearchToggle.type = 'button';
		clientSearchToggle.title = '搜索客户端';
		clientSearchToggle.setAttribute('aria-label', '搜索客户端');
		clientSearchToggle.setAttribute('aria-expanded', 'false');
		var devHeadRight = add(el('div', 'mf-dev-head-right'), [
			clientSearchToggle,
			sortWrap,
			offlineDeleteBtn,
			add(el('div', 'mf-seg mf-seg-xs'), [periodBtnToday, periodBtnMonth])
		]);
		var clientSearchInput = el('input', 'mf-client-search-input');
		clientSearchInput.type = 'search';
		clientSearchInput.placeholder = '搜索 IP / MAC / 设备名';
		clientSearchInput.autocomplete = 'off';
		clientSearchInput.spellcheck = false;
		clientSearchInput.setAttribute('aria-label', '搜索客户端 IP、MAC 或设备名');
		var clientSearchCountEl = el('span', 'mf-client-search-count', '');
		var clientSearchClear = add(el('button', 'mf-client-search-clear'), [icon('close', 'mf-client-search-clear-ico')]);
		clientSearchClear.type = 'button';
		clientSearchClear.title = '清除搜索';
		clientSearchClear.setAttribute('aria-label', '清除搜索');
		clientSearchClear.style.display = 'none';
		var clientSearchBar = add(el('div', 'mf-client-search mf-client-searchbar is-collapsed'), [
			icon('search', 'mf-client-search-ico'),
			clientSearchInput,
			clientSearchCountEl,
			clientSearchClear
		]);
		function syncClientSearchToggle() {
			var hasValue = !!(clientSearchQuery && clientSearchQuery.trim());
			clientSearchToggle.classList.toggle('is-active', hasValue);
		}
		function setClientSearchOpen(open, focusInput) {
			if (open) {
				clientSearchBar.classList.remove('is-collapsed');
				clientSearchToggle.classList.add('is-active');
				clientSearchToggle.setAttribute('aria-expanded', 'true');
				if (focusInput) {
					setTimeout(function() {
						try { clientSearchInput.focus(); } catch (e) {}
					}, 30);
				}
			} else {
				clientSearchBar.classList.add('is-collapsed');
				clientSearchToggle.classList.remove('is-active');
				clientSearchToggle.setAttribute('aria-expanded', 'false');
			}
		}
		clientSearchToggle.onclick = function() {
			var opening = clientSearchBar.classList.contains('is-collapsed');
			if (opening) {
				setClientSearchOpen(true, true);
				return;
			}
			if (clientSearchQuery.trim()) {
				clientSearchInput.value = '';
				clientSearchQuery = '';
				clientSearchClear.style.display = 'none';
				if (latest)
					updateView(latest);
			}
			setClientSearchOpen(false, false);
		};
		clientSearchInput.oninput = function() {
			clientSearchQuery = clientSearchInput.value || '';
			clientSearchClear.style.display = clientSearchQuery.trim() ? '' : 'none';
			syncClientSearchToggle();
			if (clientSearchTimer)
				clearTimeout(clientSearchTimer);
			clientSearchTimer = setTimeout(function() {
				clientSearchTimer = null;
				if (latest)
					updateView(latest);
			}, 90);
		};
		clientSearchInput.onkeydown = function(ev) {
			if (ev.key !== 'Escape')
				return;
			if (clientSearchInput.value) {
				ev.stopPropagation();
				clientSearchInput.value = '';
				clientSearchQuery = '';
				clientSearchClear.style.display = 'none';
				syncClientSearchToggle();
				if (latest)
					updateView(latest);
			} else {
				ev.stopPropagation();
				setClientSearchOpen(false, false);
				clientSearchToggle.focus();
			}
		};
		clientSearchClear.onclick = function() {
			clientSearchInput.value = '';
			clientSearchQuery = '';
			clientSearchClear.style.display = 'none';
			syncClientSearchToggle();
			if (latest)
				updateView(latest);
			clientSearchInput.focus();
		};
		setClientSearchOpen(false, false);
		var wifiFilterText = el('span', '', '');
		var wifiFilterClear = el('button', 'mf-wf-filter-clear', '清除筛选 ×');
		wifiFilterClear.type = 'button';
		wifiFilterClear.onclick = function() {
			wifiFilter = null;
			if (latest) updateView(latest);
		};
		var wifiFilterBar = add(el('div', 'mf-wf-filter-bar'), [
			icon('wifi', 'mf-wf-filter-ico'),
			wifiFilterText,
			wifiFilterClear
		]);
		wifiFilterBar.style.display = 'none';
		var devHeaderLeft = add(el('div', 'mf-card-title-left'), [
			icon('devices', 'mf-card-ico'),
			el('h3', '', '客户端'),
			add(el('div', 'mf-seg mf-seg-xs mf-client-tabs'), [tabOnlineBtn, tabOfflineBtn])
		]);
		var devHead = add(el('div', 'mf-card-head'), [devHeaderLeft, devHeadRight]);

		var tableWrap = el('div', 'mf-table-wrap');
		var table = el('table', 'mf-table');
		var headRow = el('tr');
		var colAccessTh = el('th', '', '接入方式');
		var colDownTh = el('th', '', '下载');
		var colUpTh = el('th', '', '上传');
		var colLastSeenTh = el('th', '', '最后在线');
		colLastSeenTh.style.display = 'none';
		var totalColTh = el('th', 'is-right', '今日流量');
		add(headRow, [el('th', '', '设备'), colAccessTh, colDownTh, colUpTh, colLastSeenTh, totalColTh]);
		table.appendChild(add(el('thead'), [headRow]));
		var tableBody = el('tbody');
		table.appendChild(tableBody);
		tableWrap.appendChild(table);

		var emptyClientsEl = el('p', 'mf-note mf-empty', '暂无已发现设备');
		emptyClientsEl.style.display = 'none';
		var toggleMoreBtn = el('button', 'mf-more-btn', '');
		toggleMoreBtn.type = 'button';
		toggleMoreBtn.style.display = 'none';
		toggleMoreBtn.setAttribute('aria-expanded', 'false');
		var tableExpandTimer = 0;
		toggleMoreBtn.onclick = function() {
			var fromH = tableWrap.getBoundingClientRect().height;
			if (tableExpandTimer) {
				clearTimeout(tableExpandTimer);
				tableExpandTimer = 0;
			}
			tableWrap.style.transition = 'none';
			tableWrap.style.height = '';
			tableWrap.style.overflow = '';
			showAllDevices = !showAllDevices;
			toggleMoreBtn.setAttribute('aria-expanded', showAllDevices ? 'true' : 'false');
			if (latest)
				updateView(latest);
			if (prefersReducedMotion())
				return;
			var toH = tableWrap.getBoundingClientRect().height;
			if (!fromH || !toH || Math.abs(toH - fromH) < 2)
				return;
			tableWrap.style.height = fromH + 'px';
			tableWrap.style.overflow = 'hidden';
			void tableWrap.offsetWidth;
			tableWrap.style.transition = 'height 0.30s cubic-bezier(0.22, 0.8, 0.32, 1)';
			tableWrap.style.height = toH + 'px';
			tableExpandTimer = setTimeout(function() {
				tableWrap.style.transition = '';
				tableWrap.style.height = '';
				tableWrap.style.overflow = '';
				tableExpandTimer = 0;
			}, 340);
		};
		var nlbwNoticeEl = add(el('div', 'mf-notice warn'), [
			icon('alert', 'mf-notice-svg'),
			el('span', '', '暂未检测到 nlbwmon 或内核 conntrack 流量计数，单设备流量暂不可用。')
		]);
		nlbwNoticeEl.style.display = 'none';

		var offloadDismissed = false;
		try { offloadDismissed = sessionStorage.getItem('maofan-offload-notice-dismissed') === '1'; } catch (e) {}
		var offloadCloseBtn = el('button', 'mf-notice-close', '×');
		offloadCloseBtn.type = 'button';
		offloadCloseBtn.title = '本次会话不再提示';
		offloadCloseBtn.setAttribute('aria-label', '关闭提示');
		var offloadNoticeText = el('span', '', '');
		var offloadNoticeEl = add(el('div', 'mf-notice info mf-notice-dismissible'), [
			icon('info', 'mf-notice-svg'),
			offloadNoticeText,
			offloadCloseBtn
		]);
		offloadNoticeEl.style.display = 'none';
		offloadCloseBtn.onclick = function() {
			offloadDismissed = true;
			offloadNoticeEl.style.display = 'none';
			try { sessionStorage.setItem('maofan-offload-notice-dismissed', '1'); } catch (e) {}
		};

		add(devicesCard, [devHead, clientSearchBar, wifiFilterBar, tableWrap, emptyClientsEl, toggleMoreBtn, nlbwNoticeEl, offloadNoticeEl]);

		var hwCard = el('section', 'mf-card mf-hw-card');

		var cpuPctEl = el('strong', 'mf-hw-pct', '—');
		var cpuSegs = [];
		var cpuSegBox = el('div', 'mf-cpu-segs');
		for (var ci = 0; ci < 6; ci++) {
			var seg = el('span', 'mf-cpu-seg');
			cpuSegs.push(seg);
			cpuSegBox.appendChild(seg);
		}
		var cpuSpecEl = el('span', 'mf-note mf-hw-right', '');
		var hwCpuRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', 'CPU'),
			cpuPctEl,
			cpuSegBox,
			cpuSpecEl
		]);

		var memPctEl = el('strong', 'mf-hw-pct', '—');
		var memBarFill = el('div', 'mf-bar-fill mf-bar-down');
		var memDetailEl = el('span', 'mf-note mf-hw-right', '');
		var hwMemRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', '内存'),
			memPctEl,
			add(el('div', 'mf-bar-track mf-hw-bar'), [memBarFill]),
			memDetailEl
		]);

		var storagePctEl = el('strong', 'mf-hw-pct', '—');
		var storageFill = el('div', 'mf-bar-fill mf-bar-down');
		var storageValEl = el('span', 'mf-note mf-hw-right', '—');
		var hwStorageRow = add(el('div', 'mf-hw-row mf-hw-metric-grid'), [
			el('span', 'mf-hw-label', '存储'),
			storagePctEl,
			add(el('div', 'mf-bar-track mf-hw-bar'), [storageFill]),
			storageValEl
		]);

		var tempGrid = el('div', 'mf-temp-grid');
		var hwTempBlock = add(el('div', 'mf-hw-row mf-hw-temp-grid'), [
			el('span', 'mf-hw-label', '温度'),
			tempGrid
		]);

		var featuresWrap = el('div', 'mf-features-row');

		add(hwCard, [
			cardHeader('router', '路由器状态', ''),
			hwCpuRow,
			hwMemRow,
			hwStorageRow,
			hwTempBlock,
			featuresWrap
		]);

		var urls = api.urls || {};
		var wifiCard = el('section', 'mf-card mf-wifi-card');
		var wifiManageLink = el('a', 'mf-card-link', '管理 ›');
		wifiManageLink.href = urls.wireless || '/cgi-bin/luci/admin/network/wireless';
		var wifiCardHead = cardHeader('wifi', '无线网络', 'mf-down', wifiManageLink);
		var wifiListEl = el('div', 'mf-wifi-list');
		add(wifiCard, [wifiCardHead, wifiListEl]);

		var urlCard = el('section', 'mf-card mf-equal-card mf-url-card');
		var urlBtnLive = el('button', 'mf-seg-btn is-active', '实时');
		urlBtnLive.type = 'button';
		var urlBtnToday = el('button', 'mf-seg-btn', '今日');
		urlBtnToday.type = 'button';
		var urlBtn7d = el('button', 'mf-seg-btn', '7天');
		urlBtn7d.type = 'button';
		var urlLiveEl = add(el('button', 'mf-url-live'), [
			el('i', 'mf-url-live-dot'),
			el('span', '', '刷新')
		]);
		urlLiveEl.type = 'button';
		urlLiveEl.title = '每 3 秒自动刷新 · 点击立即刷新';
		urlLiveEl.onclick = function() {
			if (!urlState)
				return;
			urlState.loadedAt = 0;
			maybeLoadUrlSummary(true);
		};
		var urlHeadExtra = add(el('div', 'mf-url-tools'), [
			urlLiveEl,
			add(el('div', 'mf-seg mf-seg-xs mf-url-seg'), [urlBtnLive, urlBtnToday, urlBtn7d])
		]);
		var urlListEl = el('div', 'mf-url-list');
		var urlNoteEl = el('div', 'mf-note mf-url-note', '');
		add(urlCard, [cardHeader('link', '实时应用', 'mf-down', urlHeadExtra), urlListEl, urlNoteEl]);
		if (typeof api.urlSummary !== 'function')
			urlCard.style.display = 'none';
		urlState = {
			card: urlCard,
			listEl: urlListEl,
			noteEl: urlNoteEl,
			liveEl: urlLiveEl,
			btns: { live: urlBtnLive, today: urlBtnToday, '7d': urlBtn7d },
			mode: 'live',
			data: null,
			signature: '',
			liveSeen: {},
			loading: false,
			loadedAt: 0,
			error: ''
		};
		urlBtnLive.onclick = function() {
			if (!urlState)
				return;
			urlState.mode = 'live';
			renderUrlCard();
		};
		urlBtnToday.onclick = function() {
			if (!urlState)
				return;
			urlState.mode = 'today';
			renderUrlCard();
		};
		urlBtn7d.onclick = function() {
			if (!urlState)
				return;
			urlState.mode = '7d';
			renderUrlCard();
		};

		var quickPopover = null;
		var quickPopoverAnchor = null;
		var quickPopoverCleanup = null;
		var quickOpenTimer = null;
		var quickCloseTimer = null;

		function cancelQuickTimers() {
			if (quickOpenTimer) {
				clearTimeout(quickOpenTimer);
				quickOpenTimer = null;
			}
			if (quickCloseTimer) {
				clearTimeout(quickCloseTimer);
				quickCloseTimer = null;
			}
		}

		function scheduleQuickHoverOpen(anchor, def, items) {
			if (!anchor || !items || !items.length)
				return;
			if (quickPopover && quickPopoverAnchor === anchor) {
				if (quickCloseTimer) {
					clearTimeout(quickCloseTimer);
					quickCloseTimer = null;
				}
				return;
			}
			cancelQuickTimers();
			quickOpenTimer = setTimeout(function() {
				quickOpenTimer = null;
				if (anchor && anchor.isConnected)
					openQuickMenu(anchor, def, items);
			}, 90);
		}

		function scheduleQuickHoverClose() {
			if (quickOpenTimer) {
				clearTimeout(quickOpenTimer);
				quickOpenTimer = null;
			}
			if (quickCloseTimer)
				clearTimeout(quickCloseTimer);
			quickCloseTimer = setTimeout(function() {
				quickCloseTimer = null;
				closeQuickMenu();
			}, 240);
		}

		function closeQuickMenu() {
			cancelQuickTimers();
			if (quickPopover) {
				var closing = quickPopover;
				quickPopover = null;
				closing.classList.remove('is-open');
				closing.classList.add('is-closing');
				closing.style.pointerEvents = 'none';
				setTimeout(function() {
					if (closing.parentNode)
						closing.remove();
				}, 320);
			}
			if (quickPopoverAnchor) {
				quickPopoverAnchor.classList.remove('is-menu-open');
				quickPopoverAnchor.setAttribute('aria-expanded', 'false');
				quickPopoverAnchor = null;
			}
			if (quickPopoverCleanup) {
				quickPopoverCleanup();
				quickPopoverCleanup = null;
			}
		}

		function openQuickMenu(anchor, def, items) {
			closeQuickMenu();
			Array.from(root.querySelectorAll('.mf-quick-menu.is-closing')).forEach(function(n) {
				n.remove();
			});
			var pop = el('div', 'mf-quick-menu');
			pop.setAttribute('role', 'menu');
			pop.setAttribute('aria-label', def.label + '二级菜单');
			var listEl = el('div', 'mf-quick-menu-list');
			items.forEach(function(entry) {
				if (!entry || !entry.title)
					return;
				var link = el('a', 'mf-quick-menu-item');
				link.href = entry.href || '#';
				link.setAttribute('role', 'menuitem');
				link.appendChild(el('span', 'mf-quick-menu-item-label', entry.title));
				link.appendChild(el('span', 'mf-quick-menu-item-arrow', '›'));
				link.onclick = function() {
					closeQuickMenu();
				};
				listEl.appendChild(link);
			});
			pop.appendChild(listEl);
			root.appendChild(pop);
			quickPopover = pop;
			quickPopoverAnchor = anchor;
			anchor.classList.add('is-menu-open');
			anchor.setAttribute('aria-expanded', 'true');
			pop.addEventListener('mouseenter', function() {
				if (quickCloseTimer) {
					clearTimeout(quickCloseTimer);
					quickCloseTimer = null;
				}
			});
			pop.addEventListener('mouseleave', function() {
				scheduleQuickHoverClose();
			});

			var rect = anchor.getBoundingClientRect();
			var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
			var vh = window.innerHeight || document.documentElement.clientHeight || 768;
			var width = Math.min(rect.width > 0 ? rect.width : 220, vw - 16);
			pop.style.width = width + 'px';
			var popRect = pop.getBoundingClientRect();
			var left = rect.left;
			if (left + width > vw - 8)
				left = vw - width - 8;
			left = Math.max(8, left);
			var top = rect.bottom + 8;
			var origin = 'top center';
			var menuY = '-8px';
			if (top + popRect.height > vh - 8) {
				var above = rect.top - popRect.height - 8;
				if (above >= 8) {
					top = above;
					origin = 'bottom center';
					menuY = '8px';
				} else {
					top = Math.max(8, vh - popRect.height - 8);
				}
			}
			pop.style.left = Math.round(left) + 'px';
			pop.style.top = Math.round(top) + 'px';
			pop.style.setProperty('--quick-menu-y', menuY);
			pop.style.transformOrigin = origin;
			void pop.offsetWidth;
			pop.classList.add('is-open');

			function onPointerDown(ev) {
				if (quickPopover && !quickPopover.contains(ev.target) && !anchor.contains(ev.target))
					closeQuickMenu();
			}
			function onKeyDown(ev) {
				if (ev.key === 'Escape') {
					closeQuickMenu();
					anchor.focus();
				}
			}
			function onViewportChange() {
				closeQuickMenu();
			}
			document.addEventListener('pointerdown', onPointerDown, true);
			document.addEventListener('keydown', onKeyDown, true);
			window.addEventListener('resize', onViewportChange, { passive: true });
			window.addEventListener('scroll', onViewportChange, true);
			quickPopoverCleanup = function() {
				document.removeEventListener('pointerdown', onPointerDown, true);
				document.removeEventListener('keydown', onKeyDown, true);
				window.removeEventListener('resize', onViewportChange);
				window.removeEventListener('scroll', onViewportChange, true);
			};
		}

		var quickCard = el('section', 'mf-card mf-quick-card');
		var quickEditBtn = add(el('button', 'mf-quick-edit-btn'), [icon('settings', 'mf-quick-edit-ico'), el('span', '', '自定义')]);
		quickEditBtn.type = 'button';
		quickEditBtn.title = '在主题设置中选择常用入口';
		quickEditBtn.setAttribute('aria-label', '自定义常用入口');
		quickEditBtn.onclick = function() {
			if (settingsModal)
				settingsModal.open('quick');
		};
		var quickGrid = el('div', 'mf-quick-grid');
		var lastQuickSig = null;

		function quickUrlForPage(path) {
			return (typeof L !== 'undefined' && L.url) ? L.url(path) : ('/cgi-bin/luci/' + path);
		}

		function renderQuickEntries(force) {
			var raw = latest && latest.settings ? latest.settings.quick_items : null;
			var sig = Array.isArray(raw) ? JSON.stringify(raw) : 'default';
			if (!force && sig === lastQuickSig)
				return;
			lastQuickSig = sig;
			closeQuickMenu();
			var items = [];
			var seen = {};
			if (!Array.isArray(raw)) {
				QUICK_CATEGORIES.forEach(function(cat) {
					items.push({ type: 'cat', key: cat.key, title: cat.title });
				});
			} else {
				raw.forEach(function(it) {
					if (items.length >= QUICK_MAX || !it || typeof it !== 'object')
						return;
					if (it.type === 'cat') {
						var cat = quickCategoryByKey(it.key);
						if (!cat || seen['cat:' + cat.key])
							return;
						seen['cat:' + cat.key] = true;
						items.push({ type: 'cat', key: cat.key, title: cat.title });
					} else if (it.type === 'page' && typeof it.path === 'string' && it.path) {
						var path = it.path.replace(/^\/+/, '');
						if (!path || seen['page:' + path])
							return;
						seen['page:' + path] = true;
						items.push({ type: 'page', path: path, title: String(it.title || '').trim() || path });
					}
				});
			}
			var catalog = {};
			var catalogByLegacy = {};
			(Array.isArray(api.quickCatalog) ? api.quickCatalog : []).forEach(function(it) {
				if (!it || !it.path)
					return;
				if (!catalog[it.path])
					catalog[it.path] = it;
				if (it.legacy_path && !catalogByLegacy[it.legacy_path])
					catalogByLegacy[it.legacy_path] = it;
			});
			quickGrid.replaceChildren();
			quickGrid.classList.toggle('is-many', items.length > 4);
			quickCard.style.display = items.length ? '' : 'none';
			items.forEach(function(entry) {
				var item = el('a', 'mf-quick-item');
				if (entry.type === 'cat') {
					var cat = quickCategoryByKey(entry.key);
					if (!cat)
						return;
					var href = (urls && urls[cat.key]) || cat.href;
					if (href && href.charAt(0) !== '/' && !/^https?:/i.test(href))
						href = '/cgi-bin/luci/' + href;
					item.href = href;
					item.appendChild(icon(cat.iconName, 'mf-ico'));
					item.appendChild(el('span', '', cat.title));
					item.title = cat.title;
					item.setAttribute('aria-haspopup', 'menu');
					item.setAttribute('aria-expanded', 'false');
					var menu = api.quickMenus && api.quickMenus[cat.key];
					var menuItems = menu && Array.isArray(menu.items) ? menu.items.filter(function(entry) { return entry && entry.title; }) : [];
					if (menuItems.length) {
						var menuDef = { key: cat.key, label: cat.title, iconName: cat.iconName, href: href };
						item.onmouseenter = function() {
							scheduleQuickHoverOpen(item, menuDef, menuItems);
						};
						item.onmouseleave = function() {
							scheduleQuickHoverClose();
						};
						item.onclick = function(ev) {
							ev.preventDefault();
							if (quickPopover && quickPopoverAnchor === item)
								return;
							cancelQuickTimers();
							openQuickMenu(item, menuDef, menuItems);
						};
					}
				} else {
					var ci = catalog[entry.path] || catalogByLegacy[entry.path] || null;
					var title = (ci && ci.title) || entry.title || entry.path;
					item.href = (ci && ci.href) || quickUrlForPage(entry.path);
					item.appendChild(icon(quickIconFor(entry), 'mf-ico'));
					item.appendChild(el('span', '', title));
					item.title = title + ' · ' + entry.path;
				}
				quickGrid.appendChild(item);
			});
		}

		add(quickCard, [cardHeader('devices', '常用入口', '', quickEditBtn), quickGrid]);

		var behaviorCard = el('section', 'mf-card mf-behavior-card');
		var behaviorBadgeEl = el('span', 'mf-badge-sm muted', '未开启');
		var behaviorEnginesEl = el('span', 'mf-note mf-behavior-engines', 'dnsmasq + nftables 联合拦截');
		var behaviorOpenBtn = add(el('button', 'mf-behavior-open-btn'), [icon('shield', 'mf-behavior-open-ico'), el('span', '', '打开行为管理')]);
		behaviorOpenBtn.type = 'button';
		behaviorOpenBtn.onclick = function() {
			if (behaviorModal)
				behaviorModal.open();
		};
		var behaviorStatRecordsEl = el('strong', '', '0');
		var behaviorStatRulesEl = el('strong', '', '0');
		var behaviorStatBlockedEl = el('strong', '', '0');
		var behaviorStatsEl = add(el('div', 'mf-behavior-stats'), [
			add(el('div', 'mf-behavior-stat'), [behaviorStatRecordsEl, el('span', '', '今日访问')]),
			add(el('div', 'mf-behavior-stat'), [behaviorStatRulesEl, el('span', '', '启用规则')]),
			add(el('div', 'mf-behavior-stat'), [behaviorStatBlockedEl, el('span', '', '拦截次数')])
		]);
		add(behaviorCard, [
			add(el('div', 'mf-card-head'), [
				add(el('div', 'mf-card-title-left'), [icon('shield', 'mf-card-ico'), el('h3', '', '行为管理'), behaviorBadgeEl]),
				behaviorOpenBtn
			]),
			add(el('div', 'mf-behavior-body'), [
				behaviorEnginesEl,
				behaviorStatsEl
			])
		]);
		behaviorCard.style.display = typeof api.behaviorGet === 'function' ? '' : 'none';

		var rightBottomCol = add(el('div', 'mf-col-right-bottom'), [
			hwCard,
			wifiCard,
			quickCard,
			behaviorCard,
			alertsCard
		]);

		var appTimeBtnToday = el('button', 'mf-seg-btn is-active', '今日');
		appTimeBtnToday.type = 'button';
		var appTimeBtn7d = el('button', 'mf-seg-btn', '7天');
		appTimeBtn7d.type = 'button';
		var appTimeTabs = add(el('div', 'mf-seg mf-seg-xs mf-apptime-tabs'), [appTimeBtnToday, appTimeBtn7d]);
		var appTimeChartEl = el('div', 'mf-apptime-chart');
		var appTimeLegendEl = el('div', 'mf-apptime-legend');
		var appTimeNoteEl = el('div', 'mf-note mf-apptime-note', '按抓包活跃区间估算');
		var appTimeCard = add(el('section', 'mf-card mf-equal-card mf-apptime-card'), [
			cardHeader('chart', 'App 时长统计', 'mf-down', appTimeTabs),
			appTimeChartEl,
			appTimeLegendEl,
			appTimeNoteEl
		]);
		if (typeof api.urlSummary !== 'function')
			appTimeCard.style.display = 'none';
		appTimeState = {
			card: appTimeCard,
			chartEl: appTimeChartEl,
			legendEl: appTimeLegendEl,
			noteEl: appTimeNoteEl,
			btns: { today: appTimeBtnToday, '7d': appTimeBtn7d },
			range: 'today',
			selected: '',
			sig: '',
			lastRange: ''
		};
		appTimeBtnToday.onclick = function() { setAppTimeRange('today'); };
		appTimeBtn7d.onclick = function() { setAppTimeRange('7d'); };

		var rowMid = add(el('div', 'mf-row-mid'), [
			appTimeCard,
			urlCard,
			internetCard
		]);
		if (typeof api.urlSummary !== 'function')
			rowMid.classList.add('is-no-url');
		var rowBottom = add(el('div', 'mf-row-bottom is-aligned'), [
			devicesCard,
			rightBottomCol
		]);

		add(root, [top, statusEl, errorEl, metrics, rowMid, rowBottom, portsCard]);

		var overlayHelpers = {
			icon: icon,
			guessIcon: guessDeviceIcon,
			iconGroup: deviceIconGroup,
			resolveIdentity: resolveClientIdentity,
			brandIconMarkup: function(brandKey) { return clientInsight.iconMarkup(brandKey); }
		};
		updateModal = createUpdateModal();
		settingsModal = createSettingsModal();
		rateModal = createRateModal();
		latencyModal = createLatencyModal();
		speedtestModal = createSpeedtestModal();
		behaviorModal = createBehaviorModal();
		connModal = overlays.createConnectionsModal(root, api, overlayHelpers);
		deviceDrawer = overlays.createDeviceDrawer(root, api, overlayHelpers, {
			onViewConnections: function(target) {
				if (connModal)
					connModal.open(target);
			},
			onSaved: function(saved) {
				if (saved && saved.mac && latest) {
					var applySaved = function(c) {
						if (!c || c.mac !== saved.mac)
							return;
						c.custom_name = saved.name || null;
						c.custom_access = saved.access || null;
						c.icon = saved.icon || null;
						c.name = saved.name || c.hostname || c.mac;
					};
					(latest.clients || []).forEach(applySaved);
					(latest.offline_clients || []).forEach(applySaved);
					updateView(latest);
				}
				schedule(80);
			},
			onChange: function(mac) {
				selectedMac = mac;
				rowMap.forEach(function(entry, key) {
					entry.tr.classList.toggle('is-selected', key === selectedMac);
				});
			}
		});

		ui = {
			renderQuickEntries: renderQuickEntries,
			modelEl: modelEl,
			updatePill: updatePill,
			statusEl: statusEl,
			statusDot: statusDot,
			statusWanText: statusWanText,
			statusDevText: statusDevText,
			statusUptimeText: statusUptimeText,
			errorEl: errorEl,
			downNum: downCard.numEl,
			downUnit: downCard.unitEl,
			downNote: downCard.noteEl,
			upNum: upCard.numEl,
			upUnit: upCard.unitEl,
			upNote: upCard.noteEl,
			connNum: connNumEl,
			connMax: connMaxEl,
			connFill: connFill,
			connPct: connPctEl,
			natBadge: natBadge,
			natNote: natNote,
			natBtn: natBtn,
			natCard: natCard,
			natTitleEl: natTitleEl,
			portsCard: portsCard,
			portsActivePill: portsActivePill,
			usbStatusMobileEl: usbStatusMobileEl,
			hwPortsRow: hwPortsRow,
			ethStripEl: ethStripEl,
			portsDivider: portsDivider,
			usbStripEl: usbStripEl,
			trafficSubEl: trafficSubEl,
			trafficViewBtns: trafficViewBtns,
			chart: chartCtrl,
			wanTabsEl: wanTabsEl,
			wanProtoPill: wanProtoPill,
			wanProtoDot: wanProtoDot,
			wanProtoText: wanProtoText,
			wanRedialBtn: wanRedialBtn,
			wanRedialBtnText: wanRedialBtnText,
			wanIpLabel: wanIpLabelTextEl,
			wanIpStatusEl: wanIpStatusEl,
			wanIpEl: wanIpRow.valEl,
			pubIpEl: pubIpRow.valEl,
			gwEl: gwRow.valEl,
			wanUptimeEl: wanUptimeRow.valEl,
			gwLatPill: gwLatPill,
			extLatRow: extLatRow,
			extLatListEl: extLatListEl,
			extLatEditBtn: extLatEditBtn,
			dnsEl: dnsRow.valEl,
			ipv6El: ipv6Row.valEl,
			ipv6StatusEl: ipv6StatusEl,
			ponRowEl: ponRowEl,
			ponValEl: ponValEl,
			ocPanel: ocPanel,
			ocStateBadge: ocStateBadge,
			ocMetaEl: ocMetaEl,
			ocCnBadge: ocCnBadge,
			ocCnSub: ocCnSub,
			ocAbroadBadge: ocAbroadBadge,
			ocNodeEl: ocNodeEl,
			ocExitsEl: ocExitsEl,
			devicesCard: devicesCard,
			tabOnlineBtn: tabOnlineBtn,
			tabOfflineBtn: tabOfflineBtn,
			offlineDeleteBtn: offlineDeleteBtn,
			sortWrap: sortWrap,
			sortLabelEl: sortLabelEl,
			sortBtns: sortBtns,
			wifiFilterBar: wifiFilterBar,
			wifiFilterText: wifiFilterText,
			clientSearchInput: clientSearchInput,
			clientSearchClear: clientSearchClear,
			clientSearchCountEl: clientSearchCountEl,
			clientSearchBar: clientSearchBar,
			periodBtnMonth: periodBtnMonth,
			periodBtnToday: periodBtnToday,
			colAccessTh: colAccessTh,
			colDownTh: colDownTh,
			colUpTh: colUpTh,
			colLastSeenTh: colLastSeenTh,
			totalColTh: totalColTh,
			tableBody: tableBody,
			emptyClientsEl: emptyClientsEl,
			toggleMoreBtn: toggleMoreBtn,
			nlbwNoticeEl: nlbwNoticeEl,
			offloadNoticeEl: offloadNoticeEl,
			offloadNoticeText: offloadNoticeText,
			isOffloadDismissed: function() { return offloadDismissed; },
			rowBottom: rowBottom,
			hwCard: hwCard,
			cpuPctEl: cpuPctEl,
			cpuSegs: cpuSegs,
			cpuSpecEl: cpuSpecEl,
			memPctEl: memPctEl,
			memBarFill: memBarFill,
			memDetailEl: memDetailEl,
			storagePctEl: storagePctEl,
			storageValEl: storageValEl,
			storageFill: storageFill,
			tempGrid: tempGrid,
			featuresWrap: featuresWrap,
			wifiCard: wifiCard,
			wifiListEl: wifiListEl,
			quickCard: quickCard,
			behaviorCard: behaviorCard,
			behaviorBadgeEl: behaviorBadgeEl,
			behaviorEnginesEl: behaviorEnginesEl,
			behaviorStatRecordsEl: behaviorStatRecordsEl,
			behaviorStatRulesEl: behaviorStatRulesEl,
			behaviorStatBlockedEl: behaviorStatBlockedEl
		};

		fx = setupThemeReveal();
		qg = setupStarmoonBackdrop();
		setupSegmentedGlide();
		if (root) {
			Array.prototype.slice.call(root.querySelectorAll('.mf-card')).forEach(function(card, idx) {
				card.style.setProperty('--mf-card-i', String(Math.min(idx, 16)));
			});
		}
		return ui;
	}

		function createToolsModal(className, titleText, onClose) {
		var openState = false;
		var backdrop = el('div', 'mf-overlay-backdrop mf-modal-backdrop');
		backdrop.style.display = 'none';
		var modal = el('div', 'mf-modal mf-tools-modal ' + className);
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', titleText);
		var closeBtn = el('button', 'mf-icon-btn');
		closeBtn.type = 'button';
		closeBtn.setAttribute('aria-label', '关闭');
		closeBtn.appendChild(icon('close'));
		var titleEl = el('h3', '', titleText);
		var head = add(el('div', 'mf-modal-head'), [
			add(el('div', 'mf-modal-title-wrap'), [titleEl]),
			closeBtn
		]);
		var body = el('div', 'mf-tools-body');
		add(modal, [head, body]);
		backdrop.appendChild(modal);
		root.appendChild(backdrop);
		function close() {
			if (!openState)
				return;
			openState = false;
			backdrop.classList.remove('is-open');
			setTimeout(function() {
				if (!openState)
					backdrop.style.display = 'none';
			}, 180);
			if (typeof onClose === 'function')
				onClose();
		}
		closeBtn.onclick = close;
		backdrop.onclick = function(ev) {
			if (ev.target === backdrop)
				close();
		};
		return {
			backdrop: backdrop,
			modal: modal,
			body: body,
			titleEl: titleEl,
			open: function() {
				if (openState)
					return;
				openState = true;
				backdrop.style.display = 'flex';
				requestAnimationFrame(function() { backdrop.classList.add('is-open'); });
			},
			close: close,
			isOpen: function() { return openState; }
		};
	}

	function showToast(text, tone) {
		if (!root || !text)
			return;
		var node = root.querySelector('.mf-toast');
		if (!node) {
			node = el('div', 'mf-toast');
			root.appendChild(node);
		}
		node.className = 'mf-toast is-visible' + (tone ? ' is-' + tone : '');
		node.textContent = text;
		if (showToast.timer)
			clearTimeout(showToast.timer);
		showToast.timer = setTimeout(function() {
			node.classList.remove('is-visible');
		}, 3200);
	}

	function toggleIpHidden() {
		ipHidden = !ipHidden;
		try { localStorage.setItem('maofan.ipHidden', ipHidden ? '1' : '0'); } catch (e) {}
		if (latest)
			updateView(latest);
	}

	function setIpDisplay(node, value, label) {
		if (!node)
			return;
		var text = value == null ? '' : String(value);
		if (!text) {
			node.classList.remove('mf-ip-toggle');
			node.removeAttribute('role');
			node.removeAttribute('tabindex');
			node.title = '';
			setText(node, '—');
			return;
		}
		node.classList.add('mf-ip-toggle');
		node.setAttribute('role', 'button');
		node.tabIndex = 0;
		setText(node, ipHidden ? maskIpValue(text) : text);
		node.title = label + (ipHidden ? ' · 点击显示 IP' : ' · 点击隐藏 IP');
	}

	function redialTargets(summary) {
		var list = summary && Array.isArray(summary.list) ? summary.list : [];
		return list.filter(function(w) {
			return w && w.role !== 'lan' && !w.bypass;
		});
	}

	function updateRedialButton(summary) {
		if (!ui || !ui.wanRedialBtn)
			return;
		var supported = !!(api && typeof api.wanRedial === 'function');
		var targets = redialTargets(summary);
		ui.wanRedialBtn.style.display = supported ? '' : 'none';
		ui.wanRedialBtn.disabled = wanRedialing || !supported || !targets.length;
		ui.wanRedialBtn.classList.toggle('is-spinning', wanRedialing);
		setText(ui.wanRedialBtnText, wanRedialing ? '拨号中…' : '重新拨号');
		if (!targets.length) {
			ui.wanRedialBtn.title = '当前为旁路由/桥接模式，无 WAN 拨号接口';
			return;
		}
		ui.wanRedialBtn.title = '重新拨号 / 重连：' + targets.map(function(w) {
			return (w.label || w.name) + ' · ' + formatWanProto(w.proto);
		}).join('、');
	}

	function runWanRedial(targets) {
		if (wanRedialing || !api || typeof api.wanRedial !== 'function' || !targets.length)
			return;
		wanRedialing = true;
		if (latest)
			updateView(latest);
		var names = targets.map(function(w) { return w.name; });
		api.wanRedial(names).then(function(res) {
			wanRedialing = false;
			if (latest)
				updateView(latest);
			if (res && res.ok !== false) {
				var done = Array.isArray(res.redialed) && res.redialed.length
					? res.redialed.map(function(w) { return w.label || w.name || 'WAN'; })
					: targets.map(function(w) { return w.label || w.name; });
				showToast('已重新拨号：' + done.join('、') + '，请稍候查看连接状态', 'ok');
				schedule(1500);
			} else {
				showToast((res && (res.error || res.message)) || '重新拨号失败', 'bad');
			}
		}).catch(function() {
			wanRedialing = false;
			if (latest)
				updateView(latest);
			showToast('重新拨号请求失败，请检查路由器连接', 'bad');
		});
	}

	function openRedialConfirm(summary) {
		if (wanRedialing || !api || typeof api.wanRedial !== 'function')
			return;
		var targets = redialTargets(summary);
		if (!targets.length) {
			showToast('当前为旁路由/桥接模式，无 WAN 拨号接口', 'warn');
			return;
		}
		var base = createToolsModal('mf-redial-modal', '重新拨号');
		var desc = el('p', 'mf-redial-desc', '将重新连接以下 WAN 接口，网络会短暂中断：');
		var list = el('div', 'mf-redial-list');
		targets.forEach(function(w) {
			var row = add(el('div', 'mf-redial-item'), [
				el('i', 'mf-wan-tab-dot ' + (w.up ? 'is-up' : 'is-down')),
				add(el('div', 'mf-redial-main'), [
					el('strong', '', w.label || w.name || 'WAN'),
					el('span', '', formatWanProto(w.proto) + ' · ' + wanModeLabel(w.proto) + (w.up ? ' · 在线' : ' · 离线'))
				])
			]);
			list.appendChild(row);
		});
		var cancelBtn = el('button', 'mf-btn mf-btn-ghost', '取消');
		cancelBtn.type = 'button';
		cancelBtn.onclick = function() { base.close(); };
		var okBtn = add(el('button', 'mf-btn mf-btn-primary'), [icon('refresh', 'mf-btn-ico'), el('span', '', '确认重新拨号')]);
		okBtn.type = 'button';
		okBtn.onclick = function() {
			base.close();
			runWanRedial(targets);
		};
		add(base.body, [desc, list, add(el('div', 'mf-modal-actions mf-tools-actions'), [cancelBtn, okBtn])]);
		base.open();
	}

	function formatAlertTime(ts) {
		if (!ts)
			return '';
		var now = Math.floor(Date.now() / 1000);
		var diff = Math.max(0, now - ts);
		var d = new Date(ts * 1000);
		var hh = String(d.getHours()).padStart(2, '0');
		var mm = String(d.getMinutes()).padStart(2, '0');
		if (diff < 60)
			return '刚刚';
		if (diff < 3600)
			return Math.floor(diff / 60) + ' 分钟前 · ' + hh + ':' + mm;
		if (diff < 86400)
			return Math.floor(diff / 3600) + ' 小时前 · ' + hh + ':' + mm;
		return (d.getMonth() + 1) + '-' + d.getDate() + ' ' + hh + ':' + mm;
	}

	function alertCategoryLabel(category) {
		var map = { thermal: '发热', reboot: '重启', network: '网络', latency: '外网延迟', login: '登录安全', wan: 'WAN', system: '系统' };
		return map[category] || '系统';
	}

	function alertIconName(category) {
		var map = { thermal: 'thermometer', reboot: 'reboot', network: 'speed', latency: 'globe', login: 'shield', wan: 'globe', system: 'alert' };
		return map[category] || 'alert';
	}

	function alertLevelText(level) {
		return level === 'danger' ? '紧急' : (level === 'warn' ? '注意' : '提示');
	}

	function ensureAlertPreviewModal() {
		if (alertModal)
			return alertModal;
		var base = createToolsModal('mf-alert-modal', '提醒详情', function() {
			maybeAutoCloseAlerts();
		});
		base.body.classList.add('mf-alert-preview-body');
		alertModal = base;
		return base;
	}

	function showAlertPreview(items) {
		var m = ensureAlertPreviewModal();
		m.titleEl.textContent = items.length > 1 ? '重要提醒 · 全部预览' : '提醒详情';
		m.body.replaceChildren();
		if (items.length > 1)
			m.body.appendChild(el('p', 'mf-alert-preview-hint', '当前共 ' + items.length + ' 条重要提醒，关闭预览后将自动收起卡片。'));
		items.forEach(function(item) {
			var cardEl = el('div', 'mf-alert-preview-item level-' + (item.level || 'info'));
			var head = add(el('div', 'mf-alert-preview-head'), [
				icon(alertIconName(item.category), 'mf-alert-preview-ico'),
				el('strong', 'mf-alert-preview-title', item.title || '重要提醒'),
				el('span', 'mf-alert-tag', alertLevelText(item.level))
			]);
			add(cardEl, [
				head,
				el('div', 'mf-alert-preview-meta', alertCategoryLabel(item.category) + ' · ' + formatAlertTime(item.time)),
				item.detail ? el('p', 'mf-alert-preview-detail', item.detail) : null,
				item.log ? el('pre', 'mf-alert-preview-log', item.log) : null
			]);
			m.body.appendChild(cardEl);
		});
		var closeFooter = button('关闭', function() { m.close(); }, 'mf-btn mf-btn-ghost');
		m.body.appendChild(add(el('div', 'mf-modal-actions mf-tools-actions'), [closeFooter]));
		m.open();
	}

	function openAlertPreview(item) {
		if (!item || !item.id)
			return;
		alertsSeen[item.id] = true;
		showAlertPreview([item]);
	}

	function openAlertPreviewAll() {
		var items = alertsCurrent.slice();
		if (!items.length)
			return;
		items.forEach(function(item) { alertsSeen[item.id] = true; });
		showAlertPreview(items);
	}

	function showAlertsError(msg) {
		if (!alertsErrorEl)
			return;
		setText(alertsErrorEl, msg || '');
		alertsErrorEl.style.display = msg ? '' : 'none';
	}

	function maybeAutoCloseAlerts() {
		if (alertsDismissing)
			return;
		var items = alertsCurrent.slice();
		if (!items.length)
			return;
		for (var i = 0; i < items.length; i++) {
			if (!alertsSeen[items[i].id])
				return;
		}
		dismissAlerts(items.map(function(item) { return item.id; }), false);
	}

	function dismissAlerts(ids, all) {
		if (alertsDismissing)
			return;
		var items = alertsCurrent.slice();
		if (!items.length)
			return;
		var targetIds = all ? items.map(function(item) { return item.id; }) : (Array.isArray(ids) ? ids : []);
		if (!targetIds.length)
			return;
		var drop = {};
		targetIds.forEach(function(id) { drop[id] = true; });
		var remaining = items.filter(function(item) { return !drop[item.id]; });
		alertsDismissing = true;
		showAlertsError('');
		if (latest)
			latest.alerts = remaining;
		renderAlerts(remaining, true);
		if (typeof api.alertsDismiss !== 'function') {
			alertsDismissing = false;
			return;
		}
		Promise.resolve(api.alertsDismiss(targetIds, !!all)).then(function(res) {
			alertsDismissing = false;
			if (res && res.ok === false) {
				alertsSeen = {};
				if (latest)
					latest.alerts = items;
				renderAlerts(items, true);
				showAlertsError(res.error || '删除提醒失败');
			}
		}, function() {
			alertsDismissing = false;
			alertsSeen = {};
			if (latest)
				latest.alerts = items;
			renderAlerts(items, true);
			showAlertsError('删除提醒失败');
		});
	}

	function buildAlertRow(item) {
		var level = item.level === 'danger' || item.level === 'warn' ? item.level : 'info';
		var row = el('div', 'mf-alert-item level-' + level);
		row.setAttribute('role', 'button');
		row.setAttribute('tabindex', '0');
		row.title = '点击预览完整提醒';
		var ico = add(el('span', 'mf-alert-ico'), [icon(alertIconName(item.category), 'mf-ico')]);
		var main = el('div', 'mf-alert-main');
		var titleRow = add(el('div', 'mf-alert-top'), [
			el('strong', 'mf-alert-title', item.title || '重要提醒'),
			el('span', 'mf-alert-tag', alertLevelText(level))
		]);
		var meta = el('div', 'mf-alert-meta', alertCategoryLabel(item.category) + ' · ' + formatAlertTime(item.time));
		var detail = el('div', 'mf-alert-detail', item.detail || '');
		add(main, [titleRow, meta, detail]);
		var del = el('button', 'mf-alert-del');
		del.type = 'button';
		del.title = '删除这条提醒';
		del.setAttribute('aria-label', '删除提醒');
		del.appendChild(icon('trash', 'mf-ico'));
		del.onclick = function(ev) {
			ev.stopPropagation();
			dismissAlerts([item.id], false);
		};
		add(row, [ico, main, del]);
		row.onclick = function() { openAlertPreview(item); };
		row.onkeydown = function(ev) {
			if (ev.key === 'Enter' || ev.key === ' ') {
				ev.preventDefault();
				openAlertPreview(item);
			}
		};
		return row;
	}

	function renderAlerts(list, force) {
		list = (Array.isArray(list) ? list : []).filter(function(item) { return item && item.id; });
		var sig = list.map(function(item) { return item.id + ':' + (item.level || '') + ':' + (item.count || 0); }).join('|');
		if (!force && sig === alertsRenderSig)
			return;
		alertsRenderSig = sig;
		alertsCurrent = list;
		if (!alertsCard || !alertsListEl)
			return;
		if (!list.length) {
			alertsExpanded = false;
			alertsCard.style.display = 'none';
			alertsCard.classList.remove('is-closing');
			alertsListEl.replaceChildren();
			if (alertsToggleEl) {
				alertsToggleEl.style.display = 'none';
				alertsToggleEl.setAttribute('aria-expanded', 'false');
			}
			return;
		}
		alertsCard.style.display = '';
		alertsCard.classList.remove('is-closing');
		setText(alertsCountEl, list.length + ' 条');
		alertsListEl.replaceChildren();
		var showAll = alertsExpanded || list.length <= ALERT_VISIBLE_LIMIT;
		var visible = showAll ? list : list.slice(0, ALERT_VISIBLE_LIMIT);
		visible.forEach(function(item) { alertsListEl.appendChild(buildAlertRow(item)); });
		if (alertsToggleEl) {
			alertsToggleEl.style.display = list.length > ALERT_VISIBLE_LIMIT ? '' : 'none';
			alertsToggleEl.setAttribute('aria-expanded', alertsExpanded ? 'true' : 'false');
			setText(alertsToggleEl, alertsExpanded ? '收起列表' : ('展开全部提醒（共 ' + list.length + ' 条）'));
		}
	}

	function updateAlerts(s) {
		if (alertsDismissing)
			return;
		renderAlerts((s && Array.isArray(s.alerts)) ? s.alerts : [], false);
	}

	function offlineItemSub(c) {
		var ip = c && c.ip ? String(c.ip) : (c && c.mac ? String(c.mac) : '');
		var last = c && c.last_seen ? formatLastSeen(c.last_seen, Math.floor(Date.now() / 1000)) : '';
		return last ? (ip + ' · ' + last) : ip;
	}

	function ensureOfflineClearModal() {
		if (offlineClearModal)
			return offlineClearModal;
		var base = createToolsModal('mf-offline-modal', '删除离线设备');
		var hint = el('p', 'mf-offline-hint', '可单独删除某台离线设备的记录，也可以一次清理全部离线设备。删除后会清除发现记录、缓存名称和已保存的限速规则；不影响在线设备、DHCP 静态绑定与自定义配置，设备重新接入网络后会重新显示。');
		var listEl = el('div', 'mf-offline-list');
		var confirmEl = el('div', 'mf-offline-confirm');
		confirmEl.hidden = true;
		var confirmText = el('span', 'mf-offline-confirm-text', '');
		var confirmNoBtn = el('button', 'mf-btn mf-btn-ghost mf-btn-xs', '取消');
		var confirmYesBtn = add(el('button', 'mf-btn mf-offline-danger-btn mf-btn-xs'), [icon('trash', 'mf-btn-ico'), el('span', '', '确认全部删除')]);
		confirmNoBtn.type = 'button';
		confirmYesBtn.type = 'button';
		confirmNoBtn.onclick = function() {
			if (!offlineClearing)
				confirmEl.hidden = true;
		};
		confirmYesBtn.onclick = function() {
			deleteOfflineMacs(base._offlineBulkMacs || [], { bulk: true });
		};
		add(confirmEl, [
			icon('alert', 'mf-offline-warn-ico'),
			confirmText,
			add(el('div', 'mf-offline-confirm-actions'), [confirmNoBtn, confirmYesBtn])
		]);
		var msg = el('div', 'mf-tools-msg mf-offline-msg', '');
		var closeBtn = el('button', 'mf-btn mf-btn-ghost', '关闭');
		var bulkLabel = el('span', '', '全部删除');
		var bulkBtn = add(el('button', 'mf-btn mf-offline-danger-btn mf-offline-bulk-btn'), [icon('trash', 'mf-btn-ico'), bulkLabel]);
		closeBtn.type = 'button';
		bulkBtn.type = 'button';
		closeBtn.onclick = function() {
			if (!offlineClearing)
				base.close();
		};
		bulkBtn.onclick = function() {
			armOfflineBulkConfirm();
		};
		add(base.body, [
			hint,
			listEl,
			confirmEl,
			msg,
			add(el('div', 'mf-modal-actions mf-tools-actions'), [closeBtn, bulkBtn])
		]);
		base._offlineList = listEl;
		base._offlineMsg = msg;
		base._offlineConfirm = confirmEl;
		base._offlineConfirmText = confirmText;
		base._offlineConfirmNo = confirmNoBtn;
		base._offlineConfirmYes = confirmYesBtn;
		base._offlineCloseBtn = closeBtn;
		base._offlineBulkBtn = bulkBtn;
		base._offlineBulkLabel = bulkLabel;
		base._offlineMacs = [];
		base._offlineBulkMacs = [];
		var baseOpen = base.open;
		base.open = function() {
			renderOfflineModal();
			baseOpen();
		};
		offlineClearModal = base;
		return base;
	}

	function renderOfflineModal() {
		var m = offlineClearModal;
		if (!m)
			return;
		var list = (latest && Array.isArray(latest.offline_clients)) ? latest.offline_clients : [];
		var macs = [];
		list.forEach(function(c) {
			if (c && c.mac)
				macs.push(String(c.mac));
		});
		m._offlineMacs = macs;
		m._offlineBulkMacs = macs.slice();
		m._offlineConfirm.hidden = true;
		m._offlineList.replaceChildren();
		if (!list.length) {
			m._offlineList.appendChild(el('div', 'mf-offline-empty', '暂无离线设备记录'));
		} else {
			list.forEach(function(c) {
				var mac = String(c.mac || '');
				var icoKey = guessDeviceIcon(c.name, [c.hostname, c.vendor, c.os, c.access, c.vpn].filter(Boolean).join(' '));
				var delBtn = add(el('button', 'mf-btn mf-btn-xs mf-offline-item-del'), [icon('trash', 'mf-btn-ico'), el('span', '', '删除')]);
				delBtn.type = 'button';
				delBtn.title = '删除「' + (c.name || mac) + '」的离线记录';
				delBtn.setAttribute('aria-label', delBtn.title);
				delBtn.disabled = offlineClearing;
				delBtn.onclick = function(ev) {
					if (ev && ev.stopPropagation)
						ev.stopPropagation();
					deleteOfflineMacs([mac], { name: c.name || mac, single: true });
				};
				m._offlineList.appendChild(add(el('div', 'mf-offline-item'), [
					add(el('span', 'mf-offline-item-ico'), [icon(icoKey, 'mf-offline-item-svg')]),
					add(el('div', 'mf-offline-item-main'), [
						el('strong', 'mf-offline-item-name', c.name || mac),
						el('span', 'mf-offline-item-sub', offlineItemSub(c))
					]),
					delBtn
				]));
			});
		}
		setText(m._offlineBulkLabel, '全部删除' + (macs.length ? '（' + macs.length + ' 台）' : ''));
		m._offlineBulkBtn.disabled = offlineClearing || !macs.length;
		m._offlineCloseBtn.disabled = offlineClearing;
		m._offlineConfirmNo.disabled = offlineClearing;
		m._offlineConfirmYes.disabled = offlineClearing;
	}

	function armOfflineBulkConfirm() {
		var m = offlineClearModal;
		if (!m || offlineClearing)
			return;
		var macs = (m._offlineMacs || []).slice();
		if (!macs.length)
			return;
		m._offlineBulkMacs = macs;
		m._offlineConfirmText.textContent = '确定删除全部 ' + macs.length + ' 台离线设备吗？';
		m._offlineConfirm.hidden = false;
	}

	function setOfflineModalBusy(busy) {
		offlineClearing = busy;
		var m = offlineClearModal;
		if (ui && ui.offlineDeleteBtn)
			ui.offlineDeleteBtn.disabled = busy;
		if (!m)
			return;
		if (m._offlineCloseBtn) m._offlineCloseBtn.disabled = busy;
		if (m._offlineBulkBtn) m._offlineBulkBtn.disabled = busy || !(m._offlineMacs || []).length;
		if (m._offlineConfirmNo) m._offlineConfirmNo.disabled = busy;
		if (m._offlineConfirmYes) m._offlineConfirmYes.disabled = busy;
		Array.prototype.forEach.call(m._offlineList.querySelectorAll('button'), function(b) { b.disabled = busy; });
	}

	function openOfflineClearConfirm() {
		if (!latest || offlineClearing)
			return;
		var list = Array.isArray(latest.offline_clients) ? latest.offline_clients : [];
		if (!list.length)
			return;
		var m = ensureOfflineClearModal();
		m._offlineMsg.textContent = '';
		m._offlineMsg.classList.remove('is-error');
		m.open();
	}

	function deleteOfflineMacs(macs, opts) {
		opts = opts || {};
		if (offlineClearing)
			return;
		var m = offlineClearModal;
		if (!m)
			return;
		macs = (macs || []).map(function(x) { return String(x || ''); }).filter(Boolean);
		if (!macs.length)
			return;
		if (!api || typeof api.offlineClear !== 'function') {
			m._offlineMsg.textContent = '当前环境不支持删除离线设备';
			m._offlineMsg.classList.add('is-error');
			return;
		}
		setOfflineModalBusy(true);
		m._offlineMsg.classList.remove('is-error');
		m._offlineMsg.textContent = opts.bulk ? '正在删除全部离线设备…' : '正在删除…';
		var finish = function(ok, errText) {
			offlineClearing = false;
			if (!ok) {
				renderOfflineModal();
				m._offlineMsg.textContent = errText || '删除失败，请稍后重试';
				m._offlineMsg.classList.add('is-error');
				return;
			}
			if (latest && Array.isArray(latest.offline_clients)) {
				var gone = {};
				macs.forEach(function(x) { gone[x.toLowerCase()] = true; });
				latest.offline_clients = latest.offline_clients.filter(function(c) {
					return !gone[String((c && c.mac) || '').toLowerCase()];
				});
				updateView(latest);
			}
			renderOfflineModal();
			var remaining = (latest && Array.isArray(latest.offline_clients)) ? latest.offline_clients.length : 0;
			if (opts.bulk) {
				m._offlineMsg.textContent = '';
				m.close();
				schedule(80);
				return;
			}
			m._offlineMsg.textContent = '已删除「' + (opts.name || '设备') + '」的离线记录';
			schedule(80);
			if (!remaining)
				setTimeout(function() {
					if (offlineClearModal && offlineClearModal.isOpen() && !offlineClearing)
						offlineClearModal.close();
				}, 260);
		};
		try {
			api.offlineClear(macs).then(function(res) {
				if (res && res.ok === false) {
					finish(false, res.error || '删除失败，请稍后重试');
					return;
				}
				finish(true);
			}, function() {
				finish(false, '删除失败，请检查路由器连接');
			});
		} catch (e) {
			finish(false, '删除失败，请稍后重试');
		}
	}

	function shortLatencyHost(host) {
		var s = String(host || '').replace(/^www\./i, '');
		return s.length > 14 ? s.slice(0, 13) + '…' : s;
	}

	function renderLatencyRow() {
		if (!ui || !ui.extLatListEl)
			return;
		var data = latencyState.data;
		var results = data && Array.isArray(data.results) ? data.results : null;
		if (!results) {
			setText(ui.extLatListEl, latencyState.loading ? '探测中…' : ((data && data.error) || '暂无数据'));
			return;
		}
		if (!results.length) {
			setText(ui.extLatListEl, '点击右侧设置添加域名');
			return;
		}
		ui.extLatListEl.replaceChildren.apply(ui.extLatListEl, results.map(function(r) {
			var ok = r && r.ok;
			var ms = ok && r.ms != null ? Number(r.ms) : null;
			var domestic = !!(r && (r.domestic === true || r.method === 'ping'));
			var greenMs = r && r.green_ms != null ? Number(r.green_ms) : (domestic ? 200 : 500);
			if (!isFinite(greenMs) || greenMs <= 0)
				greenMs = domestic ? 200 : 500;
			var tone = !ok ? 'bad' : (ms == null ? 'warn' : (ms <= greenMs ? 'ok' : (ms <= greenMs * 2 ? 'warn' : 'bad')));
			var probeLabel = domestic ? 'PING' : 'HTTPS';
			var b = el('button', 'mf-ext-lat-pill is-' + tone);
			b.type = 'button';
			b.title = (r && r.host ? r.host : '') + (ok ? (' · ' + probeLabel + ' ' + (ms != null ? ms.toFixed(1) + ' ms' : '—') + ' · 绿色正常 ≤ ' + Math.round(greenMs) + ' ms') : (' · ' + ((r && r.error) || '探测失败'))) + '\n点击立即重新探测';
			b.appendChild(el('span', 'mf-ext-lat-host', shortLatencyHost(r && r.host)));
			b.appendChild(el('strong', 'mf-ext-lat-ms', ok ? (ms != null ? Math.round(ms) + 'ms' : '—') : '超时'));
			b.onclick = function() { refreshLatency(true); };
			return b;
		}));
	}

	function refreshLatency(force) {
		if (!api || typeof api.latencyProbe !== 'function' || latencyState.loading)
			return;
		latencyState.loading = true;
		latencyState.last = Date.now();
		if (!latencyState.data && ui && ui.extLatListEl)
			setText(ui.extLatListEl, '探测中…');
		api.latencyProbe(!!force).then(function(res) {
			latencyState.loading = false;
			if (res && res.ok !== false && Array.isArray(res.results)) {
				latencyState.data = res;
			} else if (res && res.error) {
				latencyState.data = { domains: [], results: [], error: res.error };
			}
			renderLatencyRow();
		}).catch(function(err) {
			latencyState.loading = false;
			if (!latencyState.data)
				latencyState.data = { domains: [], results: [], error: '探测失败：' + ((err && err.message) || err || '接口不可用') };
			renderLatencyRow();
		});
	}

	var behaviorModalHooks = null;

	function updateBehaviorCard() {
		if (!ui || !ui.behaviorCard)
			return;
		var d = behaviorState.data;
		if (!d)
			return;
		var enabled = !!d.enabled;
		ui.behaviorBadgeEl.className = 'mf-badge-sm ' + (enabled ? 'ok' : 'muted');
		setText(ui.behaviorBadgeEl, enabled ? '已开启' : '未开启');
		var eng = d.engines || {};
		if (!enabled)
			setText(ui.behaviorEnginesEl, '按需开启 · dnsmasq + nftables 联合拦截');
		else if (eng.mode === 'dns+nft')
			setText(ui.behaviorEnginesEl, 'dnsmasq + nftables 正在防护（覆盖 TLS / QUIC / MMTLS）');
		else if (eng.mode === 'dns')
			setText(ui.behaviorEnginesEl, 'dnsmasq 已生效 · nftables 防护未启用');
		else
			setText(ui.behaviorEnginesEl, '已开启 · 等待规则生效');
		var rules = Array.isArray(d.rules) ? d.rules : [];
		var enabledRules = rules.filter(function(r) { return r && r.enabled; });
		setText(ui.behaviorStatRecordsEl, String(Number(d.today_queries) || 0));
		setText(ui.behaviorStatRulesEl, String(enabledRules.length));
		setText(ui.behaviorStatBlockedEl, String(Number(d.blocked_queries) || 0));
	}

	function queryBehavior(force) {
		if (!api || typeof api.behaviorGet !== 'function' || behaviorState.loading)
			return;
		if (!force && Date.now() - behaviorState.last < 20000)
			return;
		behaviorState.loading = true;
		behaviorState.last = Date.now();
		api.behaviorGet().then(function(res) {
			behaviorState.loading = false;
			if (res && res.ok !== false) {
				behaviorState.data = res;
				updateBehaviorCard();
				if (behaviorModalHooks && behaviorModalHooks.isOpen())
					behaviorModalHooks.render();
			}
		}).catch(function() {
			behaviorState.loading = false;
			if (behaviorModalHooks && behaviorModalHooks.isOpen())
				behaviorModalHooks.setMsg('读取行为管理数据失败，请检查路由器连接', true);
		});
	}

	function createLatencyModal() {
		if (!api || typeof api.latencySave !== 'function')
			return null;
		var base = createToolsModal('mf-latency-modal', '外网延迟与告警阈值');
		var hint = el('div', 'mf-tools-hint', '每行填写一个域名（例如 github.com、www.youtube.com、www.google.com），最多 6 个。保存后会立即通过路由器 HTTPS / ICMP 探测，并显示在上网信息栏中。');
		var ta = el('textarea', 'mf-tools-textarea');
		ta.rows = 5;
		ta.placeholder = 'baidu.com\ngithub.com\nwww.google.com';
		ta.spellcheck = false;
		var thresholdField = el('label', 'mf-tools-field');
		thresholdField.appendChild(el('span', 'mf-tools-label', '延迟过高告警阈值（毫秒）'));
		var thresholdInput = el('input', 'mf-tools-input');
		thresholdInput.type = 'number';
		thresholdInput.min = '20';
		thresholdInput.max = '60000';
		thresholdInput.step = '10';
		thresholdInput.inputMode = 'numeric';
		thresholdInput.placeholder = '300';
		thresholdField.appendChild(thresholdInput);
		var thresholdHint = el('div', 'mf-tools-hint', '默认 300 ms，可填写 20–60000。单个域名连续 3 次延迟达到阈值时，在重要提醒卡片中提示“外网延迟过高”。');
		var msg = el('div', 'mf-tools-msg', '');
		var cancelBtn = el('button', 'mf-btn mf-btn-ghost', '取消');
		cancelBtn.type = 'button';
		cancelBtn.onclick = function() { base.close(); };
		var saveBtn = add(el('button', 'mf-btn mf-btn-primary'), [icon('check', 'mf-btn-ico'), el('span', '', '保存并探测')]);
		saveBtn.type = 'button';
		function setMsg(text, isErr) {
			setText(msg, text || '');
			msg.className = 'mf-tools-msg' + (text ? (isErr ? ' is-error' : ' is-ok') : '');
		}
		saveBtn.onclick = function() {
			if (latencyState.saving)
				return;
			var th = Math.round(Number(thresholdInput.value));
			if (!isFinite(th) || th < 20 || th > 60000) {
				setMsg('延迟阈值请填写 20–60000 之间的整数（毫秒）', true);
				return;
			}
			latencyState.saving = true;
			saveBtn.disabled = true;
			setMsg('正在保存…', false);
			api.latencySave(ta.value, th).then(function(res) {
				latencyState.saving = false;
				saveBtn.disabled = false;
				if (!res || res.ok === false) {
					setMsg((res && res.error) || '保存失败', true);
					return;
				}
				latencyState.data = {
					ok: true,
					domains: res.domains || [],
					results: (res.domains || []).map(function(h) { return { host: h, ok: false, ms: null, error: '探测中' }; }),
					updated: 0,
					threshold_ms: res.threshold_ms || th
				};
				renderLatencyRow();
				setMsg('已保存，正在重新探测…', false);
				latencyState.last = 0;
				refreshLatency(true);
				setTimeout(function() { if (base.isOpen()) base.close(); }, 280);
			}).catch(function() {
				latencyState.saving = false;
				saveBtn.disabled = false;
				setMsg('保存失败，请检查路由器连接', true);
			});
		};
		add(base.body, [
			hint,
			ta,
			thresholdField,
			thresholdHint,
			msg,
			add(el('div', 'mf-modal-actions mf-tools-actions'), [cancelBtn, saveBtn])
		]);
		var baseOpen = base.open;
		base.open = function() {
			var domains = (latencyState.data && Array.isArray(latencyState.data.domains)) ? latencyState.data.domains : [];
			ta.value = domains.join('\n');
			var threshold = (latencyState.data && latencyState.data.threshold_ms) ? latencyState.data.threshold_ms : 300;
			thresholdInput.value = String(threshold);
			setMsg('', false);
			baseOpen();
			setTimeout(function() { try { ta.focus(); } catch (e) {} }, 120);
		};
		return base;
	}

	function createSpeedtestModal() {
		if (!api || typeof api.speedtestGet !== 'function')
			return null;
		var base = createToolsModal('mf-speedtest-modal', '网络测速');
		var data = null;
		var pollTimer = null;
		var loading = false;
		var starting = false;
		var statusBadge = el('span', 'mf-badge-sm muted mf-speed-badge', '就绪');
		base.titleEl.parentNode.appendChild(statusBadge);

		var gaugeArc = svgNode('path', {
			d: 'M 28 116 A 82 82 0 0 1 192 116',
			fill: 'none',
			class: 'mf-gauge-fill'
		});
		gaugeArc.style.strokeDasharray = '257.6';
		gaugeArc.style.strokeDashoffset = '257.6';
		var gaugeSvg = svgNode('svg', { viewBox: '0 0 220 132', class: 'mf-speed-gauge-svg' });
		gaugeSvg.appendChild(svgNode('path', {
			d: 'M 28 116 A 82 82 0 0 1 192 116',
			fill: 'none',
			class: 'mf-gauge-track'
		}));
		gaugeSvg.appendChild(gaugeArc);
		var gaugeNumEl = el('strong', 'mf-speed-gauge-num', '—');
		var gaugeUnitEl = el('span', 'mf-speed-gauge-unit', 'Mbps');
		var gaugeSubEl = el('span', 'mf-speed-gauge-sub', '下载速率');
		var gaugeCenter = add(el('div', 'mf-speed-gauge-center'), [
			add(el('div', 'mf-speed-gauge-val'), [gaugeNumEl, gaugeUnitEl]),
			gaugeSubEl
		]);
		var gaugeMaxEl = el('span', 'mf-speed-gauge-max', '1000 Mbps');
		var gaugeWrap = add(el('div', 'mf-speed-gauge'), [gaugeSvg, gaugeCenter, gaugeMaxEl]);

		var mDownEl = el('strong', '', '—');
		var mUpEl = el('strong', '', '—');
		var mPingEl = el('strong', '', '—');
		var metricsEl = add(el('div', 'mf-speed-metrics'), [
			add(el('div', 'mf-speed-metric is-down'), [el('span', 'mf-speed-metric-k', '下载'), mDownEl, el('span', 'mf-speed-metric-u', 'Mbps')]),
			add(el('div', 'mf-speed-metric is-up'), [el('span', 'mf-speed-metric-k', '上传'), mUpEl, el('span', 'mf-speed-metric-u', 'Mbps')]),
			add(el('div', 'mf-speed-metric is-ping'), [el('span', 'mf-speed-metric-k', '延迟'), mPingEl, el('span', 'mf-speed-metric-u', 'ms')])
		]);

		var progressTextEl = el('span', 'mf-speed-progress-text', '');
		var progressPctEl = el('span', 'mf-speed-progress-pct', '');
		var progressFillEl = el('div', 'mf-speed-progress-fill');
		var progressEl = add(el('div', 'mf-speed-progress'), [
			add(el('div', 'mf-speed-progress-head'), [progressTextEl, progressPctEl]),
			add(el('div', 'mf-speed-progress-track'), [progressFillEl])
		]);
		progressEl.style.display = 'none';

		var chartSvg = svgNode('svg', { viewBox: '0 0 360 112', class: 'mf-speed-chart-svg', preserveAspectRatio: 'none' });
		var chartHost = add(el('div', 'mf-speed-chart'), [chartSvg]);
		var chartHead = add(el('div', 'mf-tools-section-head'), [
			el('strong', '', '测速记录曲线'),
			add(el('span', 'mf-speed-legend'), [
				add(el('span', 'is-down'), [el('i', ''), el('span', '', '下载')]),
				add(el('span', 'is-up'), [el('i', ''), el('span', '', '上传')])
			])
		]);

		var historyEl = el('div', 'mf-speed-history');
		var scheduleSelect = el('select', 'mf-tools-select');
		[
			['0', '关闭定时测速'],
			['60', '每 1 小时'],
			['360', '每 6 小时'],
			['720', '每 12 小时'],
			['1440', '每天 04:00']
		].forEach(function(opt) {
			var o = el('option', '', opt[1]);
			o.value = opt[0];
			scheduleSelect.appendChild(o);
		});
		var scheduleMsg = el('span', 'mf-tools-msg', '');
		var scheduleSaveBtn = add(el('button', 'mf-btn mf-btn-ghost mf-btn-sm'), [icon('check', 'mf-btn-ico'), el('span', '', '保存计划')]);
		scheduleSaveBtn.type = 'button';
		var scheduleRow = add(el('div', 'mf-speed-schedule'), [
			el('span', 'mf-speed-schedule-label', '定时测速'),
			scheduleSelect,
			scheduleSaveBtn,
			scheduleMsg
		]);

		var startBtn = add(el('button', 'mf-btn mf-btn-primary'), [icon('play', 'mf-btn-ico'), el('span', '', '立即测速')]);
		startBtn.type = 'button';
		var clearBtn = add(el('button', 'mf-btn mf-btn-ghost'), [icon('trash', 'mf-btn-ico'), el('span', '', '清空记录')]);
		clearBtn.type = 'button';
		var actionMsg = el('span', 'mf-tools-msg', '');
		add(base.body, [
			add(el('div', 'mf-speed-top'), [
				add(el('div', 'mf-speed-hero'), [gaugeWrap, progressEl]),
				metricsEl
			]),
			add(el('div', 'mf-speed-actions'), [startBtn, clearBtn, actionMsg]),
			scheduleRow,
			add(el('div', 'mf-tools-section'), [chartHead, chartHost]),
			add(el('div', 'mf-tools-section'), [
				add(el('div', 'mf-tools-section-head'), [el('strong', '', '历史测速记录')]),
				historyEl
			])
		]);

		function fmtTs(ts) {
			var d = new Date((Number(ts) || 0) * 1000);
			if (!isFinite(d.getTime()) || !ts)
				return '—';
			return urlPad2(d.getMonth() + 1) + '-' + urlPad2(d.getDate()) + ' ' + urlPad2(d.getHours()) + ':' + urlPad2(d.getMinutes());
		}
		function fmtMbps(v) {
			if (v == null || !isFinite(Number(v)))
				return '—';
			var n = Number(v);
			return n >= 100 ? n.toFixed(0) : (n >= 10 ? n.toFixed(1) : n.toFixed(2));
		}
		function updateGauge(mbps) {
			var val = Math.max(0, Number(mbps) || 0);
			var max = val > 1000 ? Math.ceil(val / 500) * 500 : 1000;
			var ratio = Math.max(0, Math.min(1, val / max));
			gaugeArc.style.strokeDashoffset = String(257.6 * (1 - ratio));
			setText(gaugeMaxEl, max + ' Mbps');
			setText(gaugeNumEl, val > 0 ? fmtMbps(val) : '—');
		}
		function drawSpeedChart(history) {
			chartSvg.replaceChildren();
			var items = (history || []).slice(0, 12).reverse();
			if (!items.length) {
				var t = svgNode('text', { x: '180', y: '60', 'text-anchor': 'middle', class: 'mf-speed-chart-empty' });
				t.textContent = '暂无测速记录';
				chartSvg.appendChild(t);
				return;
			}
			var maxVal = 1;
			items.forEach(function(it) {
				maxVal = Math.max(maxVal, Number(it.down_mbps) || 0, Number(it.up_mbps) || 0);
			});
			maxVal = Math.ceil(maxVal / 10) * 10 || 10;
			var x0 = 12, x1 = 348, yTop = 10, yBot = 96;
			function ptsFor(key, cls) {
				var coords = [];
				items.forEach(function(it, idx) {
					var x = items.length > 1 ? x0 + (x1 - x0) * idx / (items.length - 1) : (x0 + x1) / 2;
					var v = Math.max(0, Number(it[key]) || 0);
					var y = yBot - (v / maxVal) * (yBot - yTop);
					coords.push([x, y]);
				});
				var poly = svgNode('polyline', {
					points: coords.map(function(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '),
					fill: 'none',
					class: 'mf-speed-line ' + cls
				});
				chartSvg.appendChild(poly);
				coords.forEach(function(p, idx) {
					var dot = svgNode('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: idx === coords.length - 1 ? '3.2' : '2', class: 'mf-speed-dot ' + cls });
					chartSvg.appendChild(dot);
				});
			}
			[0, 0.5, 1].forEach(function(r) {
				var gy = yBot - r * (yBot - yTop);
				chartSvg.appendChild(svgNode('line', { x1: x0, y1: gy, x2: x1, y2: gy, class: 'mf-speed-grid' }));
				var lab = svgNode('text', { x: x1 + 2, y: gy + 3, class: 'mf-speed-axis' });
				lab.textContent = Math.round(maxVal * r) + '';
				chartSvg.appendChild(lab);
			});
			ptsFor('down_mbps', 'is-down');
			ptsFor('up_mbps', 'is-up');
		}
		function renderHistory(history) {
			var list = history || [];
			if (!list.length) {
				setText(historyEl, '暂无测速记录，点击“立即测速”开始第一次测试。');
				historyEl.className = 'mf-speed-history is-empty';
				return;
			}
			historyEl.className = 'mf-speed-history';
			historyEl.replaceChildren.apply(historyEl, list.map(function(it, idx) {
				var partial = it.partial ? ' <em>仅下载</em>' : '';
				var row = add(el('div', 'mf-speed-row' + (idx === 0 ? ' is-latest' : '')), [
					add(el('div', 'mf-speed-row-main'), [
						add(el('div', 'mf-speed-row-title'), [
							el('strong', '', '↓ ' + fmtMbps(it.down_mbps) + ''),
							el('span', 'mf-speed-row-sep', '/'),
							el('strong', 'is-up', '↑ ' + fmtMbps(it.up_mbps)),
							el('span', 'mf-speed-row-unit', 'Mbps')
						]),
						el('div', 'mf-speed-row-sub', '延迟 ' + (it.ping_ms != null ? fmtMbps(it.ping_ms) + ' ms' : '—') + ' · ' + (it.server || '国内测速节点') + (partial ? ' · 上传失败' : ''))
					]),
					add(el('div', 'mf-speed-row-side'), [
						el('span', 'mf-badge-sm ' + (it.trigger === 'schedule' ? 'info' : 'muted'), it.trigger === 'schedule' ? '定时' : '手动'),
						el('span', 'mf-speed-row-time', fmtTs(it.ts || it.time))
					])
				]);
				return row;
			}));
		}
		function renderSpeed() {
			if (!data)
				return;
			var running = !!data.running;
			var latestRes = data.latest || (Array.isArray(data.history) && data.history[0]) || null;
			var prog = data.progress || {};
			var shownDown = latestRes ? latestRes.down_mbps : null;
			if (running && prog.down_mbps != null)
				shownDown = prog.down_mbps;
			updateGauge(shownDown);
			setText(gaugeSubEl, running ? '正在测速 · 下载' : '下载速率');
			setText(mDownEl, latestRes ? fmtMbps(latestRes.down_mbps) : '—');
			setText(mUpEl, latestRes ? fmtMbps(latestRes.up_mbps) : '—');
			setText(mPingEl, latestRes && latestRes.ping_ms != null ? fmtMbps(latestRes.ping_ms) : '—');
			statusBadge.className = 'mf-badge-sm mf-speed-badge ' + (running ? 'warn' : 'muted');
			setText(statusBadge, running ? '测速中' : '就绪');
			if (running) {
				progressEl.style.display = '';
				var pct = Math.max(2, Math.min(100, Number(prog.pct) || 5));
				setText(progressTextEl, prog.message || '正在测速…');
				setText(progressPctEl, Math.round(pct) + '%');
				progressFillEl.style.width = pct + '%';
			} else {
				progressEl.style.display = 'none';
			}
			startBtn.disabled = running || starting;
			startBtn.classList.toggle('is-busy', running || starting);
			setText(startBtn.querySelector('span'), running ? '测速中…' : '立即测速');
			clearBtn.disabled = running || !(data.history && data.history.length);
			scheduleSelect.disabled = !!data.savingConfig;
			if (document.activeElement !== scheduleSelect)
				scheduleSelect.value = String((data.config && data.config.interval) || 0);
			drawSpeedChart(data.history || []);
			renderHistory(data.history || []);
		}
		function stopPoll() {
			if (pollTimer) {
				clearTimeout(pollTimer);
				pollTimer = null;
			}
		}
		function poll() {
			stopPoll();
			if (!base.isOpen())
				return;
			api.speedtestGet().then(function(res) {
				if (res && res.ok !== false) {
					data = res;
					renderSpeed();
					if (res.running)
						pollTimer = setTimeout(poll, 1000);
				}
			}).catch(function() {
				pollTimer = setTimeout(poll, 2000);
			});
		}
		function loadSpeed(showMsg) {
			if (loading)
				return;
			loading = true;
			if (showMsg)
				setText(actionMsg, '正在读取测速记录…');
			api.speedtestGet().then(function(res) {
				loading = false;
				if (res && res.ok !== false) {
					data = res;
					var eng = res.engines || {};
					if (!eng.curl && !eng.fetch)
						setText(actionMsg, '未检测到 curl / wget，无法测速');
					else if (!eng.curl)
						setText(actionMsg, '未检测到 curl，将使用 wget 仅测试下载速率');
					else
						setText(actionMsg, '');
					renderSpeed();
					if (res.running)
						poll();
				} else {
					setText(actionMsg, (res && res.error) || '读取测速记录失败');
				}
			}).catch(function() {
				loading = false;
				setText(actionMsg, '读取测速记录失败，请检查路由器连接');
			});
		}
		startBtn.onclick = function() {
			if (starting || (data && data.running))
				return;
			starting = true;
			setText(actionMsg, '正在启动测速…');
			renderSpeed();
			api.speedtestStart('manual').then(function(res) {
				starting = false;
				if (!res || res.ok === false) {
					setText(actionMsg, (res && res.error) || '启动测速失败');
					renderSpeed();
					return;
				}
				if (res.busy) {
					setText(actionMsg, res.message || '已有测速任务正在运行');
				} else {
					setText(actionMsg, '测速任务已启动…');
				}
				if (data) {
					data.running = true;
					data.progress = res.progress || { stage: 'starting', pct: 3, message: '正在准备测速…' };
					renderSpeed();
				}
				poll();
			}).catch(function() {
				starting = false;
				setText(actionMsg, '启动测速失败，请检查路由器连接');
				renderSpeed();
			});
		};
		scheduleSaveBtn.onclick = function() {
			if (!api.speedtestConfig)
				return;
			var interval = Number(scheduleSelect.value) || 0;
			scheduleSaveBtn.disabled = true;
			setText(scheduleMsg, '保存中…');
			scheduleMsg.className = 'mf-tools-msg';
			api.speedtestConfig(interval).then(function(res) {
				scheduleSaveBtn.disabled = false;
				if (!res || res.ok === false) {
					setText(scheduleMsg, (res && res.error) || '保存失败');
					scheduleMsg.className = 'mf-tools-msg is-error';
					return;
				}
				if (res.warning) {
					setText(scheduleMsg, res.warning);
					scheduleMsg.className = 'mf-tools-msg is-error';
				} else {
					setText(scheduleMsg, interval ? '定时任务已生效' : '已关闭定时测速');
					scheduleMsg.className = 'mf-tools-msg is-ok';
				}
				data = res;
				renderSpeed();
			}).catch(function() {
				scheduleSaveBtn.disabled = false;
				setText(scheduleMsg, '保存失败，请检查路由器连接');
				scheduleMsg.className = 'mf-tools-msg is-error';
			});
		};
		clearBtn.onclick = function() {
			if (!api.speedtestClear || (data && data.running))
				return;
			clearBtn.disabled = true;
			api.speedtestClear().then(function(res) {
				if (res && res.ok !== false) {
					data = res;
					setText(actionMsg, '测速记录已清空');
					renderSpeed();
				}
				clearBtn.disabled = false;
			}).catch(function() {
				clearBtn.disabled = false;
				setText(actionMsg, '清空记录失败');
			});
		};
		var baseOpen = base.open;
		base.open = function() {
			baseOpen();
			setText(actionMsg, '');
			stopPoll();
			loadSpeed(true);
		};
		return {
			open: base.open,
			close: function() {
				stopPoll();
				base.close();
			},
			isOpen: base.isOpen
		};
	}

	function createBehaviorModal() {
		if (!api || typeof api.behaviorGet !== 'function')
			return null;
		var base = createToolsModal('mf-behavior-modal', '行为管理');
		var stateBadge = el('span', 'mf-badge-sm muted mf-behavior-state-badge', '未开启');
		base.titleEl.parentNode.appendChild(stateBadge);

		var switchBtn = add(el('button', 'mf-switch'), [el('span', 'mf-switch-knob')]);
		switchBtn.type = 'button';
		switchBtn.setAttribute('role', 'switch');
		switchBtn.setAttribute('aria-label', '开启或关闭行为管理');
		var toggleTitleEl = el('strong', '', '行为管理未开启');
		var toggleSubEl = el('div', 'mf-behavior-toggle-sub', '按需开启；启用后自动开启 dnsmasq 查询日志用于访问记录，拦截规则通过 dnsmasq + nftables 生效。');
		var toggleRow = add(el('div', 'mf-behavior-toggle-row'), [
			add(el('div', 'mf-behavior-toggle-text'), [toggleTitleEl, toggleSubEl]),
			switchBtn
		]);

		var engineRowEl = el('div', 'mf-behavior-engines-row', '');
		var tabsWrap = el('div', 'mf-seg mf-seg-xs mf-behavior-tabs');
		var tabRecordsBtn = el('button', 'mf-seg-btn is-active', '访问记录');
		var tabRulesBtn = el('button', 'mf-seg-btn', '管控规则');
		tabRecordsBtn.type = 'button';
		tabRulesBtn.type = 'button';
		tabRecordsBtn.onclick = function() {
			behaviorState.tab = 'records';
			renderBehavior();
		};
		tabRulesBtn.onclick = function() {
			behaviorState.tab = 'rules';
			renderBehavior();
			setTimeout(function() { try { rulesInput.focus(); } catch (e) {} }, 60);
		};
		add(tabsWrap, [tabRecordsBtn, tabRulesBtn]);

		var msgEl = el('div', 'mf-tools-msg mf-behavior-msg', '');
		var bodyWrap = el('div', 'mf-behavior-tab-body');
		add(base.body, [toggleRow, engineRowEl, msgEl, tabsWrap, bodyWrap]);

		var recordsPanel = el('div', 'mf-behavior-panel');
		var filterInput = el('input', 'mf-client-search-input mf-behavior-filter');
		filterInput.type = 'search';
		filterInput.placeholder = '筛选域名 / 设备 / MAC';
		filterInput.spellcheck = false;
		var filterCountEl = el('span', 'mf-client-search-count', '');
		var filterBar = add(el('div', 'mf-client-search mf-behavior-search'), [
			icon('search', 'mf-client-search-ico'),
			filterInput,
			filterCountEl
		]);
		filterInput.oninput = function() {
			behaviorState.filter = filterInput.value || '';
			renderBehaviorRecords();
		};
		var recordsListEl = el('div', 'mf-behavior-records');
		add(recordsPanel, [filterBar, recordsListEl]);

		var rulesPanel = el('div', 'mf-behavior-panel');
		var rulesHint = el('div', 'mf-tools-hint', '输入要拦截的网站域名（支持 example.com 及全部子域名）。联网时由 dnsmasq 将解析结果写入 nftables 阻断集合，在 IP 层覆盖 TLS / QUIC / MMTLS 等加密连接；若固件不支持 nftset，则自动回退为 DNS 返回空地址。');
		var rulesInput = el('input', 'mf-client-search-input mf-behavior-rule-input');
		rulesInput.type = 'text';
		rulesInput.placeholder = '例如 example.com 或 ads.example.com';
		rulesInput.spellcheck = false;
		var rulesAddBtn = add(el('button', 'mf-btn mf-btn-primary mf-btn-sm'), [icon('plus', 'mf-btn-ico'), el('span', '', '添加拦截')]);
		rulesAddBtn.type = 'button';
		var rulesAddBar = add(el('div', 'mf-behavior-rule-add'), [
			add(el('div', 'mf-client-search mf-behavior-search'), [icon('shield', 'mf-client-search-ico'), rulesInput]),
			rulesAddBtn
		]);
		var rulesListEl = el('div', 'mf-behavior-rules');
		add(rulesPanel, [rulesHint, rulesAddBar, rulesListEl]);
		add(bodyWrap, [recordsPanel, rulesPanel]);

		function setBehaviorMsg(text, isErr) {
			setText(msgEl, text || '');
			msgEl.className = 'mf-tools-msg mf-behavior-msg' + (text ? (isErr ? ' is-error' : ' is-ok') : '');
		}
		behaviorModalHooks = { isOpen: base.isOpen, render: renderBehavior, setMsg: setBehaviorMsg };

		function saveBehavior(enabled, rules, okMsg) {
			if (behaviorState.saving)
				return;
			behaviorState.saving = true;
			setBehaviorMsg('正在应用规则并重载 dnsmasq…', false);
			api.behaviorSave({ enabled: !!enabled, rules: rules || [] }).then(function(res) {
				behaviorState.saving = false;
				if (!res || res.ok === false) {
					setBehaviorMsg((res && res.error) || '应用行为管理规则失败', true);
					queryBehavior(true);
					return;
				}
				behaviorState.data = res;
				behaviorState.last = Date.now();
				setBehaviorMsg(okMsg || (res.enabled ? '规则已生效' : '行为管理已关闭'), false);
				updateBehaviorCard();
				renderBehavior();
			}).catch(function() {
				behaviorState.saving = false;
				setBehaviorMsg('保存失败，请检查路由器连接', true);
				queryBehavior(true);
			});
		}
		function currentDraft() {
			var d = behaviorState.data || {};
			return {
				enabled: !!d.enabled,
				rules: (Array.isArray(d.rules) ? d.rules : []).map(function(r) { return { domain: r.domain, enabled: r.enabled !== false }; })
			};
		}
		function behaviorDeviceName(mac, fallback) {
			if (fallback)
				return fallback;
			var names = urlClientNames();
			return names[String(mac || '').toLowerCase()] || (mac ? String(mac).toUpperCase() : '未知设备');
		}
		function renderBehaviorRecords() {
			if (!base.isOpen())
				return;
			var d = behaviorState.data;
			var all = (d && Array.isArray(d.records)) ? d.records : [];
			var q = String(behaviorState.filter || '').trim().toLowerCase();
			var list = !q ? all : all.filter(function(r) {
				var hay = [r.host, r.mac, r.name, behaviorDeviceName(r.mac, r.name)].join(' ').toLowerCase();
				return hay.indexOf(q) !== -1;
			});
			setText(filterCountEl, q ? (list.length + ' 条匹配') : ('今日 ' + (Number(d && d.today_queries) || 0) + ' 次查询'));
			filterCountEl.style.display = '';
			recordsListEl.className = 'mf-behavior-records' + (list.length ? '' : ' is-empty');
			if (!list.length) {
				setText(recordsListEl, q ? '未找到匹配的访问记录' : '暂无访问记录。行为管理开启并产生 DNS 查询后，这里会显示最近 7 天的访问域名。');
				return;
			}
			recordsListEl.replaceChildren.apply(recordsListEl, list.slice(0, 150).map(function(r) {
				var ts = new Date((Number(r.last) || 0) * 1000);
				var timeStr = isFinite(ts.getTime()) && r.last
					? (urlPad2(ts.getMonth() + 1) + '-' + urlPad2(ts.getDate()) + ' ' + urlPad2(ts.getHours()) + ':' + urlPad2(ts.getMinutes()))
					: '';
				var row = add(el('div', 'mf-behavior-record' + (r.blocked ? ' is-blocked' : '')), [
					add(el('div', 'mf-behavior-record-main'), [
						add(el('div', 'mf-behavior-record-host'), [
							el('strong', '', r.host || '—'),
							r.blocked ? el('span', 'mf-badge-sm danger', '命中拦截') : null
						]),
						el('div', 'mf-behavior-record-meta', behaviorDeviceName(r.mac, r.name) + ' · ' + (r.mac || '') + ' · ' + (Number(r.count) || 1) + ' 次' + (timeStr ? ' · ' + timeStr : ''))
					])
				]);
				return row;
			}));
		}
		function renderBehaviorRules() {
			if (!base.isOpen())
				return;
			var d = behaviorState.data;
			var rules = (d && Array.isArray(d.rules)) ? d.rules : [];
			if (!rules.length) {
				rulesListEl.className = 'mf-behavior-rules is-empty';
				setText(rulesListEl, '还没有拦截规则。在上方输入域名并点击“添加拦截”，例如 ads.example.com。');
				return;
			}
			rulesListEl.className = 'mf-behavior-rules';
			rulesListEl.replaceChildren.apply(rulesListEl, rules.map(function(rule) {
				var sw = add(el('button', 'mf-switch mf-switch-sm' + (rule.enabled !== false ? ' is-on' : '')), [el('span', 'mf-switch-knob')]);
				sw.type = 'button';
				sw.setAttribute('role', 'switch');
				sw.setAttribute('aria-checked', rule.enabled !== false ? 'true' : 'false');
				sw.title = rule.enabled !== false ? '点击停用该规则' : '点击启用该规则';
				sw.onclick = function() {
					var draft = currentDraft();
					draft.rules = draft.rules.map(function(r) {
						return r.domain === rule.domain ? { domain: r.domain, enabled: !(r.enabled !== false) } : r;
					});
					saveBehavior(draft.enabled, draft.rules, '规则已更新');
				};
				var del = add(el('button', 'mf-behavior-rule-del'), [icon('trash', 'mf-behavior-rule-del-ico')]);
				del.type = 'button';
				del.title = '删除规则';
				del.setAttribute('aria-label', '删除 ' + rule.domain);
				del.onclick = function() {
					var draft = currentDraft();
					draft.rules = draft.rules.filter(function(r) { return r.domain !== rule.domain; });
					saveBehavior(draft.enabled, draft.rules, '已删除规则 ' + rule.domain);
				};
				return add(el('div', 'mf-behavior-rule' + (rule.enabled !== false ? '' : ' is-off')), [
					icon('shield', 'mf-behavior-rule-ico'),
					el('span', 'mf-behavior-rule-domain', rule.domain),
					sw,
					del
				]);
			}));
		}
		function renderBehavior() {
			if (!base.isOpen())
				return;
			var d = behaviorState.data;
			var enabled = !!(d && d.enabled);
			var saving = behaviorState.saving;
			switchBtn.classList.toggle('is-on', enabled);
			switchBtn.setAttribute('aria-checked', enabled ? 'true' : 'false');
			switchBtn.disabled = saving;
			setText(toggleTitleEl, enabled ? '行为管理已开启' : '行为管理未开启');
			setText(toggleSubEl, enabled
				? '访问记录持续采集中（dnsmasq 查询日志已开启）；拦截规则通过 dnsmasq + nftables 对所有客户端生效。'
				: '按需开启；启用后拦截规则通过 dnsmasq + nftables 共同生效，不开启不影响网络。');
			stateBadge.className = 'mf-badge-sm mf-behavior-state-badge ' + (enabled ? 'ok' : 'muted');
			setText(stateBadge, enabled ? '已开启' : '未开启');
			var eng = (d && d.engines) || {};
			var engText = '';
			if (!d)
				engText = '正在读取行为管理状态…';
			else if (!enabled)
				engText = '当前未启用 · 打开开关后才会写入 dnsmasq / nftables';
			else if (eng.mode === 'dns+nft')
				engText = '生效引擎：dnsmasq 解析结果写入 nftables 阻断集合（覆盖 TLS / QUIC / MMTLS）';
			else if (eng.mode === 'dns')
				engText = '生效引擎：dnsmasq DNS 拦截（当前固件 nftables/nftset 不可用，已回退为返回空地址）';
			else
				engText = '已开启，但尚未检测到生效引擎，请检查 dnsmasq / nftables 状态';
			setText(engineRowEl, engText);
			engineRowEl.className = 'mf-behavior-engines-row' + (enabled && eng.mode === 'dns+nft' ? ' is-good' : (enabled && eng.mode !== 'dns' ? ' is-warn' : ''));
			var rules = (d && Array.isArray(d.rules)) ? d.rules : [];
			var enabledRules = rules.filter(function(r) { return r.enabled !== false; }).length;
			setText(tabRecordsBtn, '访问记录 ' + Number((d && d.today_queries) || 0));
			setText(tabRulesBtn, '管控规则 ' + enabledRules + '/' + rules.length);
			tabRecordsBtn.classList.toggle('is-active', behaviorState.tab !== 'rules');
			tabRulesBtn.classList.toggle('is-active', behaviorState.tab === 'rules');
			recordsPanel.style.display = behaviorState.tab === 'rules' ? 'none' : '';
			rulesPanel.style.display = behaviorState.tab === 'rules' ? '' : 'none';
			if (!d) {
				recordsListEl.className = 'mf-behavior-records is-empty';
				setText(recordsListEl, '正在读取行为管理数据…');
				rulesListEl.className = 'mf-behavior-rules is-empty';
				setText(rulesListEl, '正在读取行为管理数据…');
				return;
			}
			renderBehaviorRecords();
			renderBehaviorRules();
		}
		switchBtn.onclick = function() {
			if (behaviorState.saving)
				return;
			var draft = currentDraft();
			var next = !draft.enabled;
			draft.enabled = next;
			saveBehavior(draft.enabled, draft.rules, next ? '行为管理已开启，拦截规则已生效' : '行为管理已关闭，已移除拦截规则');
		};
		function addRulesFromInput() {
			var raw = rulesInput.value || '';
			var parts = raw.split(/[\s,;，；]+/);
			var draft = currentDraft();
			var existing = {};
			draft.rules.forEach(function(r) { existing[r.domain] = true; });
			var added = 0;
			var invalid = 0;
			parts.forEach(function(p) {
				var s = String(p || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/:].*$/, '').replace(/^\*\./, '').replace(/^\.+/, '');
				if (!s)
					return;
				if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(s)) {
					invalid++;
					return;
				}
				if (existing[s])
					return;
				existing[s] = true;
				draft.rules.push({ domain: s, enabled: true });
				added++;
			});
			if (!added) {
				setBehaviorMsg(invalid ? '域名格式不正确，请输入例如 example.com 的有效域名' : '域名已在规则列表中', true);
				return;
			}
			rulesInput.value = '';
			saveBehavior(draft.enabled, draft.rules, '已添加 ' + added + ' 条拦截规则' + (!draft.enabled ? '（开启行为管理后生效）' : ''));
		}
		rulesAddBtn.onclick = addRulesFromInput;
		rulesInput.onkeydown = function(ev) {
			if (ev.key === 'Enter') {
				ev.preventDefault();
				addRulesFromInput();
			}
		};
		var baseOpen = base.open;
		base.open = function() {
			baseOpen();
			setBehaviorMsg('', false);
			renderBehavior();
			queryBehavior(true);
		};
		return base;
	}


	function renderTrafficChart() {
		if (!ui)
			return;
		Object.keys(ui.trafficViewBtns).forEach(function(k) {
			ui.trafficViewBtns[k].classList.toggle('is-active', trafficView === k);
		});
		var stats = latest && latest.traffic_stats;
		if (trafficView === 'today' || trafficView === '7d') {
			var arr = trafficView === 'today'
				? ((stats && stats.hourly) || [])
				: ((stats && stats.daily) || []);
			var sumAll = 0;
			arr.forEach(function(p) { sumAll += (p[0] || 0) + (p[1] || 0); });
			setText(ui.trafficSubEl, (trafficView === 'today' ? '今日共 ' : '7 天共 ') + core.bytes(sumAll));
			ui.trafficSubEl.style.display = '';
			ui.chart.updateBars(trafficView, stats);
		} else {
			ui.trafficSubEl.style.display = 'none';
			ui.chart.update(samples, 900);
		}
	}

	function setClientFingerprints(list) {
		list = Array.isArray(list) ? list : [];
		var map = {};
		var parts = [];
		list.forEach(function(f) {
			if (!f || !f.mac)
				return;
			var mac = String(f.mac).toLowerCase();
			map[mac] = f;
			parts.push([mac, f.hostname || '', f.vendor || '', f.model || '', f.os || '', f.ua || '', f.sources || 0].join('|'));
		});
		parts.sort();
		var sig = parts.join('~');
		if (sig === clientFingerprintSig)
			return false;
		clientFingerprintSig = sig;
		clientFingerprintMap = map;
		return true;
	}

	function resolveClientIdentity(c) {
		var mac = String((c && c.mac) || '').toLowerCase();
		var fp = clientFingerprintMap[mac] || null;
		try {
			return clientInsight.resolveIdentity(c || {}, fp);
		} catch (e) {
			return null;
		}
	}

	function clientIdentityTitle(c, id) {
		if (!id)
			return [c.name, c.ip].filter(Boolean).join(' · ');
		return [
			'设备：' + id.displayName,
			'主机名：' + id.hostname,
			'品牌：' + id.brand.name,
			'型号：' + (id.modelKnown ? id.model : id.type + '（未识别具体型号）'),
			id.modelCode ? ('设备代码：' + id.modelCode) : '',
			'系统：' + id.os,
			'类型：' + id.type,
			id.userLabel ? ('用户标签：' + id.userLabel) : '',
			id.ip ? ('IP：' + id.ip) : '',
			id.mac ? ('MAC：' + id.mac) : '',
			'识别来源：' + id.sources.join('、') + '（置信度 ' + id.confidence + '）'
		].filter(Boolean).join('\n');
	}

	function applyRowIdentity(entry, d, id) {
		var c = d.client;
		var manualIcon = normalizeDeviceIconKey(c.icon);
		var iconHint = [c.hostname, c.os, c.vendor, c.custom_name, c.access, c.vpn].filter(function(v) { return v != null && String(v).trim() !== ''; }).join(' ');
		var newIconKey = manualIcon || guessDeviceIcon(c.name, iconHint);
		var newIconGroup = deviceIconGroup(newIconKey);
		var useBrand = !manualIcon && id && id.brandKey && id.brandKey !== 'generic' && id.brand;
		var iconSig = useBrand ? ('brand:' + id.brandKey) : ('icon:' + newIconKey + ':' + newIconGroup);
		if (entry.iconSig !== iconSig) {
			entry.iconSig = iconSig;
			entry.iconKey = newIconKey;
			entry.iconGroup = newIconGroup;
			if (useBrand) {
				entry.devIcoBox.className = 'mf-dev-ico-box is-brand';
				entry.devIcoBox.removeAttribute('data-ic-group');
				entry.devIcoBox.setAttribute('data-brand', id.brandKey);
				entry.devIcoBox.style.setProperty('--brand', id.brand.color);
				entry.devIcoBox.innerHTML = clientInsight.iconMarkup(id.brandKey);
			} else {
				entry.devIcoBox.className = 'mf-dev-ico-box';
				entry.devIcoBox.removeAttribute('data-brand');
				entry.devIcoBox.style.removeProperty('--brand');
				entry.devIcoBox.setAttribute('data-ic-group', newIconGroup);
				entry.devIcoBox.replaceChildren(icon(newIconKey, 'mf-dev-ico'));
			}
		}
		if (entry.brandTag) {
			if (id && id.brandKey && id.brandKey !== 'generic' && id.brand && id.brand.name) {
				entry.brandTag.style.display = '';
				entry.brandTag.style.setProperty('--brand', id.brand.color);
				setText(entry.brandTag, id.brand.name);
			} else {
				entry.brandTag.style.display = 'none';
				setText(entry.brandTag, '');
			}
		}
		entry.tr.title = clientIdentityTitle(c, id);
	}

	function refreshClientIdentityView() {
		allDeviceList.forEach(function(d) {
			var entry = rowMap.get(d.client.mac);
			if (!entry)
				return;
			applyRowIdentity(entry, d, resolveClientIdentity(d.client));
		});
		if (deviceDrawer)
			deviceDrawer.sync(allDeviceList);
	}

	function createDeviceRow(mac, initialIconKey) {
		var tr = el('tr');

		var devIcoBox = el('span', 'mf-dev-ico-box');
		devIcoBox.setAttribute('data-ic-group', deviceIconGroup(initialIconKey));
		devIcoBox.appendChild(icon(initialIconKey, 'mf-dev-ico'));
		var nameStrong = el('strong', 'mf-dev-name', '');
		var brandTag = el('span', 'mf-dev-brand-tag');
		brandTag.style.display = 'none';
		var ipSmall = el('small', 'mf-note', '');
		var nameTd = el('td');
		nameTd.appendChild(add(el('div', 'mf-dev-cell'), [
			devIcoBox,
			add(el('div', 'mf-dev-meta'), [
				add(el('div', 'mf-dev-name-row'), [nameStrong, brandTag]),
				ipSmall
			])
		]));

		var accessIcoWrap = el('span', 'mf-access-ico');
		var accessLabel = el('span', 'mf-access-label', '');
		var accessRateEl = el('span', 'mf-access-rate', '');
		var accessLimitEl = el('span', 'mf-access-limit', '');
		accessLimitEl.style.display = 'none';
		var accessTd = el('td');
		var accessStack = el('div', 'mf-access-stack');
		accessStack.appendChild(add(el('div', 'mf-access-cell'), [accessIcoWrap, accessLabel, accessRateEl]));
		accessStack.appendChild(accessLimitEl);
		accessTd.appendChild(accessStack);

		var downSpark = el('span', 'mf-spark-wrap');
		var downText = el('span', 'mf-rate-num mf-down', '—');
		var downTd = el('td');
		downTd.appendChild(add(el('div', 'mf-rate-cell'), [downSpark, downText]));

		var upSpark = el('span', 'mf-spark-wrap');
		var upText = el('span', 'mf-rate-num mf-up', '—');
		var upTd = el('td');
		upTd.appendChild(add(el('div', 'mf-rate-cell'), [upSpark, upText]));

		var lastSeenTd = el('td', 'mf-lastseen-cell', '—');
		lastSeenTd.style.display = 'none';

		var totalTd = el('td', 'is-right mf-total-cell', '—');

		add(tr, [nameTd, accessTd, downTd, upTd, lastSeenTd, totalTd]);

		tr.onclick = function() {
			var found = allDeviceList.find(function(item) { return item.client.mac === mac; });
			if (found && deviceDrawer)
				deviceDrawer.open(found);
		};

		return {
			tr: tr,
			iconKey: initialIconKey,
			iconGroup: deviceIconGroup(initialIconKey),
			iconSig: '',
			devIcoBox: devIcoBox,
			nameStrong: nameStrong,
			brandTag: brandTag,
			ipSmall: ipSmall,
			accessIcoKey: null,
			accessIcoWrap: accessIcoWrap,
			accessLabel: accessLabel,
			accessRateEl: accessRateEl,
			accessLimitEl: accessLimitEl,
			accessTd: accessTd,
			downTd: downTd,
			downSpark: downSpark,
			downText: downText,
			upTd: upTd,
			upSpark: upSpark,
			upText: upText,
			lastSeenTd: lastSeenTd,
			totalTd: totalTd
		};
	}

	function clientMatchesSearch(d, query) {
		var q = String(query || '').trim().toLowerCase();
		if (!q)
			return true;
		var c = (d && d.client) || d || {};
		var fields = [
			c.name, c.custom_name, c.hostname, c.host, c.ip, c.mac, c.ipv6, c.access,
			c.device, c.device_name, c.vendor, c.dhcp_name, c.os,
			c.wireless && c.wireless.ssid, c.wireless && c.wireless.device
		];
		var cid = resolveClientIdentity(c);
		if (cid) {
			fields.push(cid.brand && cid.brand.name, cid.model, cid.os, cid.type, cid.hostname);
		}
		var hay = fields.filter(function(v) { return v != null && String(v).trim() !== ''; }).join(' ').toLowerCase();
		if (hay.indexOf(q) !== -1)
			return true;
		var qNoSep = q.replace(/[^0-9a-f]/g, '');
		if (q.indexOf(':') === -1 && q.indexOf('-') === -1 && qNoSep.length >= 4 && c.mac) {
			var macNoSep = String(c.mac).toLowerCase().replace(/[^0-9a-f]/g, '');
			if (macNoSep.indexOf(qNoSep) !== -1)
				return true;
		}
		return false;
	}

	function estimateAlignedDeviceLimit(listLength) {
		if (!ui || !ui.rowBottom || !ui.devicesCard || !ui.tableBody || window.innerWidth <= 1180)
			return 0;
		var right = ui.rowBottom.querySelector('.mf-col-right-bottom');
		if (!right)
			return 0;
		var rows = ui.tableBody.children;
		if (!rows.length)
			return 0;
		var rowH = rows[0].getBoundingClientRect().height;
		if (!rowH || !isFinite(rowH))
			return 0;
		var hadAligned = ui.rowBottom.classList.contains('is-aligned');
		if (hadAligned)
			ui.rowBottom.classList.remove('is-aligned');
		var rightH = right.getBoundingClientRect().height;
		var devH = ui.devicesCard.getBoundingClientRect().height;
		if (hadAligned)
			ui.rowBottom.classList.add('is-aligned');
		if (!rightH || !isFinite(rightH) || rightH < 80)
			return 0;
		var count = rows.length;
		var chromeH = Math.max(0, devH - count * rowH);
		var fit = Math.round((rightH - chromeH) / rowH);
		if (!isFinite(fit) || fit < 1)
			return 0;
		fit = Math.max(DEFAULT_VISIBLE_DEVICES, fit);
		return Math.min(listLength, fit);
	}

	function updateDevicesTable(list, isOfflineTab, nowSec, accountingAvailable, relimitPass) {
		latestDeviceList = list;
		var tbody = ui.tableBody;
		var searchActive = !!clientSearchQuery.trim();
		var limit;
		if (showAllDevices || searchActive) {
			limit = list.length;
		} else if (window.innerWidth > 1180) {
			if (!relimitPass) {
				var fitLimit = estimateAlignedDeviceLimit(list.length);
				if (fitLimit > 0)
					alignedDeviceLimit = fitLimit;
			}
			limit = alignedDeviceLimit > 0 ? alignedDeviceLimit : DEFAULT_VISIBLE_DEVICES;
		} else {
			alignedDeviceLimit = 0;
			limit = DEFAULT_VISIBLE_DEVICES;
		}
		limit = Math.min(limit, list.length);
		var visible = list.slice(0, limit);
		var activeMacs = new Set();
		var desiredNodes = [];

		setText(ui.colAccessTh, isOfflineTab ? '上次接入' : '接入方式');
		ui.colDownTh.style.display = isOfflineTab ? 'none' : '';
		ui.colUpTh.style.display = isOfflineTab ? 'none' : '';
		ui.colLastSeenTh.style.display = isOfflineTab ? '' : 'none';

		visible.forEach(function(d) {
			var mac = d.client.mac;
			activeMacs.add(mac);
			var iconHint = [d.client.hostname, d.client.os, d.client.vendor, d.client.custom_name, d.client.access, d.client.vpn].filter(function(v) { return v != null && String(v).trim() !== ''; }).join(' ');
			var newIconKey = normalizeDeviceIconKey(d.client.icon) || guessDeviceIcon(d.client.name, iconHint);
			var entry = rowMap.get(mac);
			if (!entry) {
				entry = createDeviceRow(mac, newIconKey);
				rowMap.set(mac, entry);
			}
			applyRowIdentity(entry, d, resolveClientIdentity(d.client));

			entry.tr.classList.toggle('is-selected', mac === selectedMac);
			entry.tr.classList.toggle('mf-row-offline', isOfflineTab);
			setText(entry.nameStrong, d.client.name);
			setText(entry.ipSmall, d.client.ip || d.client.mac);

			var rawAccess = d.client.access || d.client.device || '';
			var isWifi = rawAccess.indexOf('Wi-Fi') !== -1;
			var isHist = rawAccess === '历史记录';
			var isVpn = /^VPN\b/i.test(rawAccess) || !!d.client.vpn;
			var isVlan = /VLAN/i.test(rawAccess);
			var accessKind = isWifi ? 'wifi' : (isHist ? 'clock' : (isVpn ? 'vpn' : 'wired'));
			var rate = deviceAccessRate(d, isOfflineTab);
			var wiredTone = rate ? linkRateTone(rate.speed) : 'muted';
			var bandLabel = rawAccess.replace(/^Wi-Fi\s*·?\s*/i, '') || 'Wi-Fi';
			var bandShort = bandLabel.replace(/\s*GHz$/i, 'G').replace(/\s+/g, ' ').trim();
			var wifiFallback = '无线' + (bandShort && bandShort !== 'Wi-Fi' ? ' ' + bandShort : '');
			var rawSignal = d.client.signal != null ? d.client.signal : (d.client.wireless && d.client.wireless.signal != null ? d.client.wireless.signal : null);
			var signalNum = rawSignal != null ? Number(rawSignal) : NaN;
			var signalDbm = (isFinite(signalNum) && signalNum < 0) ? signalNum : null;
			var wifiHasSignal = isWifi && signalDbm != null;
			var sq = isWifi ? accessSignalQuality(signalDbm) : null;
			var wifiGen = isWifi && d.client.wireless && d.client.wireless.wifi_gen ? String(d.client.wireless.wifi_gen) : '';
			var wifiGenMatch = wifiGen.match(/Wi-?Fi\s*([67])\s*$/i) || wifiGen.match(/^([67])$/);
			var wifiGenBadge = wifiGenMatch ? wifiGenMatch[1] : '';
			var iconKey = isWifi ? ((wifiHasSignal ? ('sig:' + sq.bars + ':' + sq.cls) : 'wifi:fallback') + ':' + wifiGenBadge) : (accessKind + ':' + wiredTone);
			if (entry.accessIcoKey !== iconKey) {
				entry.accessIcoKey = iconKey;
				entry.accessIcoWrap.className = 'mf-access-ico' + (wifiGenBadge ? ' has-gen' : '') + (isWifi ? '' : ' tone-' + wiredTone);
				var icoNode = isWifi ? (wifiHasSignal ? createAccessSignalBars(sq.bars, sq.cls) : icon('wifi', 'mf-acc-svg')) : icon(accessKind, 'mf-acc-svg');
				if (wifiGenBadge)
					entry.accessIcoWrap.replaceChildren(icoNode, el('span', 'mf-access-gen-badge', wifiGenBadge));
				else
					entry.accessIcoWrap.replaceChildren(icoNode);
			}
			var accessLabel = '';
			var accessRateText = '';
			var accessRateTone = '';
			if (isHist) {
				accessLabel = '历史记录';
			} else if (isVpn) {
				accessLabel = rawAccess;
			} else if (isWifi) {
				if (wifiHasSignal) {
					if (rate) {
						accessRateText = rate.label;
						accessRateTone = sq.cls;
					} else {
						accessLabel = wifiFallback;
					}
				} else {
					// 设备无法匹配信号强度时，回退到之前样式，例如“无线 5G”
					accessLabel = wifiFallback;
				}
			} else {
				// 有线不再显示“有线”文字，仅保留物理网口图标 + 速率
				accessLabel = (isVlan && !rate) ? rawAccess.replace(/^有线\s*·?\s*/i, '') : '';
				if (rate) {
					accessRateText = rate.label;
					accessRateTone = wiredTone;
				}
			}
			var linkLimit = deviceLimitInfo(d, latest && latest.device_limits);
			setText(entry.accessLimitEl, linkLimit ? linkLimit.text : '');
			entry.accessLimitEl.style.display = linkLimit ? '' : 'none';
			entry.accessLimitEl.title = linkLimit ? linkLimit.title : '';
			setText(entry.accessLabel, accessLabel);
			entry.accessLabel.style.display = accessLabel ? '' : 'none';
			setText(entry.accessRateEl, accessRateText);
			entry.accessRateEl.style.display = accessRateText ? '' : 'none';
			entry.accessRateEl.className = 'mf-access-rate' + (accessRateText && accessRateTone ? ' tone-' + accessRateTone : '');
			var accessTipParts = [rawAccess];
			if (rate)
				accessTipParts.push(rate.title);
			if (isWifi) {
				if (wifiGen)
					accessTipParts.push(wifiGen);
				if (signalDbm != null)
					accessTipParts.push('信号 ' + signalDbm + ' dBm（' + sq.text + '）');
				else
					accessTipParts.push('未获取到信号强度');
			}
			if (linkLimit)
				accessTipParts.push(linkLimit.title);
			entry.accessTd.title = accessTipParts.join(' · ');

			entry.downTd.style.display = isOfflineTab ? 'none' : '';
			entry.upTd.style.display = isOfflineTab ? 'none' : '';
			entry.lastSeenTd.style.display = isOfflineTab ? '' : 'none';

			if (isOfflineTab) {
				setText(entry.lastSeenTd, formatLastSeen(d.client.last_seen, nowSec));
			} else {
				var hist = d.history || [];
				var rxHist = hist.map(function(pt) { return pt[0]; });
				var txHist = hist.map(function(pt) { return pt[1]; });
				entry.downSpark.replaceChildren(createSparkline(rxHist, 'var(--mf-down)'));
				entry.upSpark.replaceChildren(createSparkline(txHist, 'var(--mf-up)'));
				setText(entry.downText, core.rate(d.rx));
				setText(entry.upText, core.rate(d.tx));
			}

			var showT = trafficPeriodMode === 'today' ? d.todayT : d.t;
			var hasTraffic = showT && (accountingAvailable || (showT.rx + showT.tx) > 0);
			setText(entry.totalTd, hasTraffic ? core.bytes(showT.rx + showT.tx) : '—');

			desiredNodes.push(entry.tr);
		});

		Array.from(rowMap.keys()).forEach(function(mac) {
			if (!activeMacs.has(mac)) {
				var old = rowMap.get(mac);
				if (old.tr.parentNode)
					old.tr.remove();
				rowMap.delete(mac);
			}
		});

		var cursor = tbody.firstChild;
		desiredNodes.forEach(function(node) {
			if (cursor === node) {
				cursor = cursor.nextSibling;
			} else {
				tbody.insertBefore(node, cursor);
			}
		});
		while (cursor) {
			var next = cursor.nextSibling;
			tbody.removeChild(cursor);
			cursor = next;
		}

		if (list.length > limit && !searchActive) {
			ui.toggleMoreBtn.style.display = '';
			ui.toggleMoreBtn.setAttribute('aria-expanded', showAllDevices ? 'true' : 'false');
			setText(
				ui.toggleMoreBtn,
				showAllDevices ? '收起列表' : ('展开全部' + (isOfflineTab ? '离线' : '在线') + '客户端（共 ' + list.length + ' 台）')
			);
		} else {
			ui.toggleMoreBtn.style.display = 'none';
		}

		if (ui.rowBottom)
			ui.rowBottom.classList.toggle('is-aligned', !showAllDevices && !searchActive);

		if (!showAllDevices && !searchActive && window.innerWidth > 1180 && !relimitPass && list.length > DEFAULT_VISIBLE_DEVICES) {
			var refinedLimit = estimateAlignedDeviceLimit(list.length);
			if (refinedLimit > 0 && refinedLimit !== limit) {
				alignedDeviceLimit = refinedLimit;
				updateDevicesTable(list, isOfflineTab, nowSec, accountingAvailable, true);
				return;
			}
		}

		if (deviceDrawer)
			deviceDrawer.sync(allDeviceList);
	}

	function formatPortPackets(n) {
		if (n == null || !Number.isFinite(+n))
			return '—';
		n = +n;
		if (n >= 1000000000)
			return (n / 1000000000).toFixed(2) + 'B';
		if (n >= 1000000)
			return (n / 1000000).toFixed(1) + 'M';
		if (n >= 1000)
			return (n / 1000).toFixed(1) + 'K';
		return String(Math.round(n));
	}

	function makePortNode(p) {
		var up = !!p.up;
		var isUsb = p.media === 'usb';
		var slow = !isUsb && up && p.speed > 0 && p.speed <= 100;
		var item = el('div', 'mf-port-item ' + (up ? 'is-up' : 'is-down') + (slow ? ' is-slow' : ''));
		var iconBox = el('div', 'mf-port-icon');
		iconBox.appendChild(createPortSvg(p.media));
		if (p.role === 'wan')
			iconBox.appendChild(el('span', 'mf-port-wan-badge', 'W'));
		else if (p.role === 'iptv')
			iconBox.appendChild(el('span', 'mf-port-wan-badge is-iptv', 'TV'));
		var label = p.label || p.name;
		var duplexText = p.duplex === 'full' ? '全双工' : (p.duplex === 'half' ? '半双工' : '');
		var speedText = isUsb
			? (up ? (p.usb_gen || '已连接') : '未连接')
			: (!(p.speed > 0) && p.speed_text ? (up ? p.speed_text : '未连接') : formatPortSpeed(p.speed, up));
		var hasStats = !isUsb && (p.rx_packets != null || p.tx_packets != null || p.rx_bytes != null || p.tx_bytes != null);
		if (isUsb) {
			item.title = label + ' · ' + (up ? ('已连接 · ' + (p.product || 'USB 设备')) : '未插入设备');
		} else {
			item.title = label + ' (' + p.name + ') · ' + (up ? '已连接' : '未连接') +
				(p.speed > 0 ? (' · ' + p.speed + ' Mbps') : (p.speed_text ? (' · ' + p.speed_text) : '')) +
				(duplexText ? (' · ' + duplexText) : '') +
				(hasStats ? ('\n累计收: ' + (p.rx_bytes != null ? core.bytes(p.rx_bytes) : '—') +
					'\n累计发: ' + (p.tx_bytes != null ? core.bytes(p.tx_bytes) : '—')) : '') +
				(p.pon_rx != null ? (' · 收光 ' + p.pon_rx.toFixed(1) + ' dBm') : '');
		}
		add(item, [
			iconBox,
			el('span', 'mf-port-name', label),
			el('span', 'mf-port-speed', speedText)
		]);
		if (hasStats) {
			add(item, [add(el('div', 'mf-port-stats'), [
				el('span', 'mf-port-stat down', '↓ ' + (p.rx_bytes != null ? core.bytes(p.rx_bytes) : '—')),
				el('span', 'mf-port-stat up', '↑ ' + (p.tx_bytes != null ? core.bytes(p.tx_bytes) : '—'))
			])]);
		}
		return item;
	}

	function updatePorts(ports, usbPorts) {
		var ethList = ports || [];
		var usbList = usbPorts || [];
		var total = ethList.length + usbList.length;
		if (!total) {
			ui.portsCard.style.display = 'none';
			return;
		}
		ui.portsCard.style.display = '';
		var upCnt = ethList.filter(function(p) { return p.up; }).length +
			usbList.filter(function(p) { return p.up; }).length;
		setText(ui.portsActivePill, '已连接 ' + upCnt + ' / ' + total);

		ui.ethStripEl.replaceChildren.apply(ui.ethStripEl, ethList.map(makePortNode));
		ui.ethStripEl.style.setProperty('--mf-port-cnt', String(Math.max(1, ethList.length)));
		ui.ethStripEl.style.display = ethList.length ? '' : 'none';
		if (usbList.length) {
			ui.portsDivider.style.display = ethList.length ? '' : 'none';
			ui.usbStripEl.style.display = '';
			ui.usbStripEl.style.setProperty('--mf-port-cnt', String(usbList.length));
			ui.usbStripEl.replaceChildren.apply(ui.usbStripEl, usbList.map(makePortNode));
			var usbUpList = usbList.filter(function(p) { return p.up; });
			var usbProducts = usbUpList.map(function(p) { return p.product || ''; }).filter(Boolean);
			setText(ui.usbStatusMobileEl, usbUpList.length
				? ('USB 已连接' + (usbUpList.length > 1 ? ' · ' + usbUpList.length : ''))
				: 'USB 未连接');
			ui.usbStatusMobileEl.classList.toggle('is-up', usbUpList.length > 0);
			ui.usbStatusMobileEl.title = usbUpList.length
				? (usbProducts.length ? usbProducts.join(' / ') : 'USB 设备已连接')
				: '未检测到已连接的 USB 设备';
			ui.usbStatusMobileEl.style.display = '';
		} else {
			ui.portsDivider.style.display = 'none';
			ui.usbStripEl.style.display = 'none';
			ui.usbStripEl.style.removeProperty('--mf-port-cnt');
			ui.usbStatusMobileEl.style.display = 'none';
		}
	}

	function urlPad2(n) {
		return n < 10 ? ('0' + n) : String(n);
	}

	function urlDateKey(tsSec) {
		var d = tsSec ? new Date(tsSec * 1000) : new Date();
		return d.getFullYear() + '-' + urlPad2(d.getMonth() + 1) + '-' + urlPad2(d.getDate());
	}

	function urlClientNames() {
		var names = {};
		if (!latest)
			return names;
		var lists = [latest.clients || [], latest.offline_clients || []];
		lists.forEach(function(list) {
			list.forEach(function(c) {
				if (!c || !c.mac)
					return;
				var m = String(c.mac).toLowerCase();
				names[m] = c.custom_name || c.name || c.hostname || m.toUpperCase();
			});
		});
		return names;
	}

	function formatUrlBytes(b) {
		b = +b || 0;
		if (b < 1024)
			return b + ' B';
		if (b < 1048576)
			return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB';
		if (b < 1073741824)
			return (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';
		return (b / 1073741824).toFixed(2) + ' GB';
	}

	function formatUrlDuration(sec) {
		sec = Math.max(0, Math.floor(+sec || 0));
		if (sec < 60)
			return sec + ' 秒';
		if (sec < 3600)
			return Math.floor(sec / 60) + ' 分钟';
		if (sec < 86400)
			return Math.floor(sec / 3600) + ' 小时';
		return Math.floor(sec / 86400) + ' 天';
	}

	function formatUrlAgo(ts, nowSec) {
		if (!ts)
			return '';
		var diff = Math.max(0, (nowSec || Math.floor(Date.now() / 1000)) - ts);
		if (diff <= 2)
			return '刚刚';
		if (diff < 60)
			return diff + ' 秒前';
		if (diff < 3600)
			return Math.floor(diff / 60) + ' 分钟前';
		return formatClock(ts, false);
	}

	function urlEmptyNote(st) {
		if (st.mode === 'live') {
			var live = st.data && st.data.live;
			if (!live)
				return '当前数据未包含实时连接，请稍后刷新';
			if (live.source === 'tap') {
				if (!live.running)
					return '实时抓包服务未运行，请检查 maofan-url-tap';
				return '最近 3 分钟暂无应用访问记录';
			}
			if (live.source === 'dnsmasq')
				return '近 45 秒 dnsmasq 日志暂无 DNS 查询记录';
			if (live.source === 'clash')
				return '当前没有活跃连接';
			if (live.source === 'merged')
				return '当前没有活跃连接或近期 DNS 查询';
			return '未发现 OpenClash/Mihomo 连接接口，且 dnsmasq 日志暂无近期查询';
		}
		return st.mode === 'today' ? '今日暂无应用访问记录' : '近 7 天暂无应用访问记录';
	}

	function urlNoteText(hosts) {
		if (!urlState || !urlState.data)
			return '';
		var st = urlState;
		var sec = Math.round(URL_REFRESH_MS / 1000);
		var stamp = st.loadedAt ? (formatClock(Math.floor(st.loadedAt / 1000), true) + ' 更新') : '';
		if (st.mode === 'live') {
			var live = st.data.live || {};
			var parts = [];
			if (live.source === 'tap') {
				parts.push('来源 ' + (live.engine || '用户态抓包'));
				if (!live.running)
					parts.push('抓包服务未运行');
				parts.push('近 3 分钟 ' + groupLiveTapHosts(hosts).length + ' 个应用');
				if (+live.total_connections > 0)
					parts.push('共 ' + (+live.total_connections) + ' 次访问');
			} else if (live.source === 'merged') {
				parts.push('来源 ' + (live.engine || 'Clash API + dnsmasq'));
				parts.push('活跃连接 ' + (+live.total_connections || 0) + ' 条');
				parts.push('DNS ' + (+live.dns_hosts || 0) + ' 个');
				parts.push('共 ' + hosts.length + ' 个域名');
			} else if (live.source === 'clash') {
				parts.push('来源 ' + (live.engine || 'Clash API'));
				parts.push('活跃连接 ' + (+live.total_connections || 0) + ' 条');
				parts.push('共 ' + hosts.length + ' 个域名');
			} else if (live.source === 'dnsmasq') {
				parts.push('来源 dnsmasq 日志兜底' + (live.engine ? ('（' + live.engine + '）') : ''));
				parts.push('近 45 秒 ' + hosts.length + ' 个域名');
			} else {
				parts.push('实时采集未启用');
			}
			if (stamp)
				parts.push(stamp);
			parts.push('每 ' + sec + ' 秒刷新');
			return parts.join(' · ');
		}
		var capped = st.data.cap && hosts.length >= st.data.cap;
		return '每 ' + sec + ' 秒刷新 · ' + (stamp ? (stamp + ' · ') : '') +
			'共 ' + groupAppRows(hosts).length + (capped ? '+' : '') + ' 个应用';
	}

	function urlHostsOf(mode) {
		if (mode === 'live') {
			var live = urlState && urlState.data && urlState.data.live;
			var lhosts = (live && Array.isArray(live.hosts)) ? live.hosts : [];
			var fallbackSrc = (live && live.source === 'dnsmasq') ? 'dns' : 'clash';
			var out = [];
			if (live && live.source === 'tap') {
				lhosts.forEach(function(h) {
					if (!h || !h.host)
						return;
					var macs = {};
					(Array.isArray(h.macs) ? h.macs : []).forEach(function(m) {
						if (!m)
							return;
						var mac = m.mac ? String(m.mac).toLowerCase() : '';
						var ip = m.ip ? String(m.ip) : '';
						if (!mac && !ip)
							return;
						var k = mac || ('ip:' + ip);
						var pm = macs[k] || { mac: mac, ip: ip, count: 0, last: 0, first: 0, source: 'tap' };
						pm.count += (+m.count || 0);
						if ((+m.last || 0) > pm.last)
							pm.last = +m.last || 0;
						if ((+m.first || 0) && (!pm.first || +m.first < pm.first))
							pm.first = +m.first || 0;
						if (!pm.ip && ip)
							pm.ip = ip;
						macs[k] = pm;
					});
					out.push({
						host: h.host,
						app: h.app || '',
						cat: h.cat || '',
						login: h.login || 0,
						source: 'tap',
						proto: h.proto || '',
						count: +h.count || 1,
						first: +h.first || 0,
						last: +h.last || 0,
						last_activity: +h.last_activity || +h.last || 0,
						macs: macs
					});
				});
				out.sort(function(a, b) {
					return (b.last - a.last) || (b.count - a.count) ||
						(a.host < b.host ? -1 : (a.host > b.host ? 1 : 0));
				});
				return out;
			}
			lhosts.forEach(function(h) {
				if (!h || !h.host)
					return;
				var src = h.source || fallbackSrc;
				var dnsCount = (h.dns_count != null) ? (+h.dns_count || 0) : (src === 'dns' ? (+h.count || 0) : 0);
				var connCount = (h.conn_count != null) ? (+h.conn_count || 0) : (src === 'clash' ? (+h.count || 0) : 0);
				if (!h.source && dnsCount && connCount)
					src = 'both';
				var macs = {};
				(Array.isArray(h.macs) ? h.macs : []).forEach(function(m) {
					if (!m)
						return;
					var mac = m.mac ? String(m.mac).toLowerCase() : '';
					var ip = m.ip ? String(m.ip) : '';
					if (!mac && !ip)
						return;
					var k = mac || ('ip:' + ip);
					var msrc = m.source || src;
					var mdns = (m.dns_count != null) ? (+m.dns_count || 0) : (msrc === 'dns' ? (+m.count || 0) : 0);
					var mconn = (m.conn_count != null) ? (+m.conn_count || 0) : (msrc === 'clash' ? (+m.count || 0) : 0);
					var pm = macs[k] || { mac: mac, ip: ip, source: msrc, dns_count: 0, conn_count: 0, count: 0, last: 0 };
					pm.dns_count += mdns;
					pm.conn_count += mconn;
					if ((+m.last || 0) > pm.last)
						pm.last = +m.last || 0;
					if (!pm.ip && ip)
						pm.ip = ip;
					if (!pm.mac && mac)
						pm.mac = mac;
					if (pm.dns_count > 0 && pm.conn_count > 0)
						pm.source = 'both';
					else if (pm.dns_count > 0)
						pm.source = 'dns';
					else if (pm.conn_count > 0)
						pm.source = 'clash';
					pm.count = pm.conn_count > 0 ? pm.conn_count : pm.dns_count;
					macs[k] = pm;
				});
				out.push({
					host: h.host,
					app: h.app || '',
					cat: h.cat || '',
					login: h.login || 0,
					source: src,
					dns_count: dnsCount,
					conn_count: connCount,
					count: connCount > 0 ? connCount : dnsCount,
					first: +h.first || 0,
					conn_first: +h.conn_first || 0,
					last: +h.last || 0,
					last_activity: +h.last_activity || +h.last || 0,
					latest_start: +h.latest_start || 0,
					up: +h.up || 0,
					down: +h.down || 0,
					macs: macs
				});
			});
			// 优先 dnsmasq：有 DNS 查询记录的域名排在纯 Clash 连接之前；同组按最近时间
			out.sort(function(a, b) {
				var ad = a.dns_count > 0 ? 1 : 0;
				var bd = b.dns_count > 0 ? 1 : 0;
				return (bd - ad) || (b.last - a.last) || (b.conn_count - a.conn_count) ||
					(b.dns_count - a.dns_count) || (a.host < b.host ? -1 : (a.host > b.host ? 1 : 0));
			});
			return out;
		}
		var merged = {};
		var days = (urlState && urlState.data && Array.isArray(urlState.data.days)) ? urlState.data.days : [];
		var todayKey = urlDateKey(urlState && urlState.data && urlState.data.time ? urlState.data.time : 0);
		days.forEach(function(day) {
			if (!day || !Array.isArray(day.hosts))
				return;
			if (mode === 'today' && day.date !== todayKey)
				return;
			day.hosts.forEach(function(h) {
				if (!h || !h.host)
					return;
				var cur = merged[h.host];
				if (!cur) {
					cur = merged[h.host] = {
						host: h.host,
						app: h.app || '',
						cat: h.cat || '',
						login: h.login || 0,
						count: 0,
						last: 0,
						macs: {}
					};
				}
				cur.count += (+h.count || 1);
				if ((+h.last || 0) > cur.last)
					cur.last = +h.last || 0;
				if (!cur.app && h.app)
					cur.app = h.app;
				if (!cur.cat && h.cat)
					cur.cat = h.cat;
				if (!cur.login && h.login)
					cur.login = h.login;
				(Array.isArray(h.macs) ? h.macs : []).forEach(function(m) {
					if (!m || !m.mac)
						return;
					var k = String(m.mac).toLowerCase();
					var pm = cur.macs[k] || { mac: k, count: 0, last: 0 };
					pm.count += (+m.count || 0);
					if ((+m.last || 0) > pm.last)
						pm.last = +m.last || 0;
					cur.macs[k] = pm;
				});
			});
		});
		var list = Object.keys(merged).map(function(k) { return merged[k]; });
		list.sort(function(a, b) {
			return (b.last - a.last) || (b.count - a.count) || (a.host < b.host ? -1 : (a.host > b.host ? 1 : 0));
		});
		return list;
	}

	function urlRootDomain(host) {
		var s = String(host || '').toLowerCase().replace(/\.$/, '');
		var parts = s.split('.');
		if (parts.length <= 2)
			return s;
		var last2 = parts.slice(-2).join('.');
		if (/^(com|net|org|gov|edu|co|ac)\.(cn|hk|tw|jp|uk|au)$/.test(last2))
			return parts.slice(-3).join('.');
		return last2;
	}

	function urlTapPrimaryDevice(h) {
		var best = '';
		var bestCount = -1;
		Object.keys(h.macs || {}).forEach(function(k) {
			var m = h.macs[k];
			if (!m)
				return;
			var dev = m.mac ? String(m.mac).toLowerCase() : ('ip:' + (m.ip || k));
			var cnt = +m.count || 0;
			if (!best || cnt > bestCount) {
				best = dev;
				bestCount = cnt;
			}
		});
		return best || '-';
	}

	/* 同设备 + 同应用/分类（未分类时按主域名）合并为一个展示项，避免重复连接刷屏 */
	function urlTapHostKey(h) {
		return h.app || h.cat || ('d:' + urlRootDomain(h.host));
	}

	function urlTapRowSig(h) {
		return (+h.count || 0) + '|' + (h.last_activity || h.last || 0) + '|' + h.host + '|' +
			(h.groupHosts ? h.groupHosts.length : 1) + '|' + Object.keys(h.macs || {}).length;
	}

	function groupAppRows(hosts) {
		var map = {};
		var groups = [];
		(hosts || []).forEach(function(h) {
			if (!h || !h.host)
				return;
			var key = h.app || h.cat || ('d:' + urlRootDomain(h.host));
			var g = map[key];
			if (!g) {
				g = map[key] = {
					groupKey: key,
					host: h.host,
					groupHosts: [],
					app: h.app || '',
					cat: h.cat || '',
					login: h.login || 0,
					source: h.source || '',
					proto: h.proto || '',
					count: 0,
					first: 0,
					last: 0,
					last_activity: 0,
					macs: {}
				};
				groups.push(g);
			}
			if (g.groupHosts.indexOf(h.host) < 0)
				g.groupHosts.push(h.host);
			if (!g.app && h.app)
				g.app = h.app;
			if (!g.cat && h.cat)
				g.cat = h.cat;
			if (!g.login && h.login)
				g.login = h.login;
			if (h.proto === 'https')
				g.proto = 'https';
			g.count += (+h.count || 1);
			if ((+h.first || 0) && (!g.first || +h.first < g.first))
				g.first = +h.first || 0;
			if ((+h.last || 0) > g.last)
				g.last = +h.last || 0;
			if ((+h.last_activity || h.last || 0) > g.last_activity)
				g.last_activity = +h.last_activity || +h.last || 0;
			Object.keys(h.macs || {}).forEach(function(mk) {
				var m = h.macs[mk];
				if (!m)
					return;
				var k = m.mac ? String(m.mac).toLowerCase() : (mk || ('ip:' + (m.ip || '')));
				var pm = g.macs[k];
				if (!pm) {
					pm = g.macs[k] = { mac: m.mac || '', ip: m.ip || '', count: 0, last: 0 };
				}
				pm.count += (+m.count || 0);
				if ((+m.last || 0) > pm.last)
					pm.last = +m.last || 0;
				if (!pm.ip && m.ip)
					pm.ip = m.ip;
			});
		});
		groups.sort(function(a, b) {
			return (b.last - a.last) || (b.count - a.count) || (a.host < b.host ? -1 : (a.host > b.host ? 1 : 0));
		});
		return groups;
	}

	function groupLiveTapHosts(hosts) {
		var map = {};
		var groups = [];
		(hosts || []).forEach(function(h) {
			if (!h || !h.host)
				return;
			var key = urlTapHostKey(h);
			var g = map[key];
			if (!g) {
				g = map[key] = {
					groupKey: key,
					host: h.host,
					groupHosts: [],
					members: [],
					app: h.app || '',
					cat: h.cat || '',
					login: h.login || 0,
					source: 'tap',
					proto: h.proto || '',
					count: 0,
					first: 0,
					last: 0,
					last_activity: 0,
					macs: {}
				};
				groups.push(g);
			}
			g.members.push(h);
			if (g.groupHosts.indexOf(h.host) < 0)
				g.groupHosts.push(h.host);
			if (!g.app && h.app)
				g.app = h.app;
			if (!g.cat && h.cat)
				g.cat = h.cat;
			if (!g.login && h.login)
				g.login = h.login;
			if (h.proto === 'https')
				g.proto = 'https';
			g.count += (+h.count || 1);
			if ((+h.first || 0) && (!g.first || +h.first < g.first))
				g.first = +h.first || 0;
			if ((+h.last || 0) > g.last)
				g.last = +h.last || 0;
			if ((+h.last_activity || h.last || 0) > g.last_activity)
				g.last_activity = +h.last_activity || +h.last || 0;
			Object.keys(h.macs || {}).forEach(function(mk) {
				var m = h.macs[mk];
				if (!m)
					return;
				var pm = g.macs[mk] || { mac: m.mac || '', ip: m.ip || '', count: 0, first: 0, last: 0, source: 'tap' };
				pm.count += (+m.count || 0);
				if ((+m.last || 0) > pm.last)
					pm.last = +m.last || 0;
				if ((+m.first || 0) && (!pm.first || +m.first < pm.first))
					pm.first = +m.first || 0;
				if (!pm.ip && m.ip)
					pm.ip = m.ip;
				if (!pm.mac && m.mac)
					pm.mac = m.mac;
				g.macs[mk] = pm;
			});
		});
		groups.forEach(function(g) {
			var rep = g.members[0];
			g.members.forEach(function(m) {
				var mc = +m.count || 0;
				var rc = +rep.count || 0;
				var ml = +m.last_activity || +m.last || 0;
				var rl = +rep.last_activity || +rep.last || 0;
				if (mc > rc || (mc === rc && (ml > rl || (ml === rl && m.host < rep.host))))
					rep = m;
			});
			g.host = rep.host;
			g.proto = rep.proto || g.proto || '';
			delete g.members;
		});
		groups.sort(function(a, b) {
			return ((b.last_activity || b.last || 0) - (a.last_activity || a.last || 0)) ||
				(b.count - a.count) || (a.host < b.host ? -1 : (a.host > b.host ? 1 : 0));
		});
		return groups;
	}

	var APP_TIME_DEFS = [
		{ key: 'game', name: '游戏', color: '#4f97ff', cats: ['游戏'] },
		{ key: 'video', name: '视频', color: '#8b5cf6', cats: ['视频', '短视频', '直播', '音乐'] },
		{ key: 'download', name: '下载', color: '#7dd3a8', cats: ['下载', '云盘'] },
		{ key: 'shop', name: '购物', color: '#38bdf8', cats: ['购物', '金融'] },
		{ key: 'chat', name: '聊天', color: '#f7b267', cats: ['社交'] },
		{ key: 'life', name: '生活', color: '#2bb6a3', cats: ['生活', '出行', '工具', '办公', '搜索', '门户', '互联网', 'AI', '开发', '账号登录'] }
	];
	var APP_TIME_CAT_MAP = {};
	APP_TIME_DEFS.forEach(function(def) {
		def.cats.forEach(function(cat) {
			APP_TIME_CAT_MAP[cat] = def.key;
		});
	});

	function appTimeDefByCat(cat) {
		var key = APP_TIME_CAT_MAP[cat];
		if (!key)
			return null;
		for (var i = 0; i < APP_TIME_DEFS.length; i++) {
			if (APP_TIME_DEFS[i].key === key)
				return APP_TIME_DEFS[i];
		}
		return null;
	}

	function formatAppDuration(sec) {
		sec = Math.max(0, Math.round(+sec || 0));
		var h = Math.floor(sec / 3600);
		var m = Math.floor((sec % 3600) / 60);
		if (h > 0)
			return h + '小时' + (m > 0 ? m + '分' : '');
		if (m > 0)
			return m + '分';
		return sec > 0 ? '<1分' : '0分';
	}

	function appTimeItems(data, range) {
		var items = [];
		var total = 0;
		var appKey = range === '7d' ? 'app_time_7d' : 'app_time';
		var appTime = (data && data[appKey] && typeof data[appKey] === 'object') ? data[appKey] : null;
		var hasAppTime = false;
		if (appTime) {
			Object.keys(appTime).forEach(function(cat) {
				if ((+appTime[cat] || 0) > 0 && APP_TIME_CAT_MAP[cat])
					hasAppTime = true;
			});
		}
		if (hasAppTime) {
			APP_TIME_DEFS.forEach(function(def) {
				var secs = 0;
				def.cats.forEach(function(cat) {
					secs += +appTime[cat] || 0;
				});
				if (secs > 0) {
					items.push({ key: def.key, name: def.name, color: def.color, seconds: secs });
					total += secs;
				}
			});
		} else if (range !== '7d') {
			var intervals = {};
			APP_TIME_DEFS.forEach(function(def) {
				intervals[def.key] = [];
			});
			var hosts = (data && data.live && Array.isArray(data.live.hosts)) ? data.live.hosts : [];
			hosts.forEach(function(h) {
				if (!h || !h.cat)
					return;
				var bucket = APP_TIME_CAT_MAP[h.cat];
				if (!bucket)
					return;
				var first = +h.first || 0;
				var last = +h.last_activity || +h.last || 0;
				if (first > 0 && last > first)
					intervals[bucket].push([first, last]);
			});
			APP_TIME_DEFS.forEach(function(def) {
				var list = intervals[def.key].slice().sort(function(a, b) {
					return a[0] - b[0];
				});
				var span = 0;
				var curStart = 0;
				var curEnd = 0;
				list.forEach(function(iv) {
					if (!curEnd) {
						curStart = iv[0];
						curEnd = iv[1];
						return;
					}
					if (iv[0] <= curEnd) {
						if (iv[1] > curEnd)
							curEnd = iv[1];
						return;
					}
					span += curEnd - curStart;
					curStart = iv[0];
					curEnd = iv[1];
				});
				if (curEnd)
					span += curEnd - curStart;
				if (span > 0) {
					items.push({ key: def.key, name: def.name, color: def.color, seconds: span });
					total += span;
				}
			});
		}
		items.sort(function(a, b) {
			return b.seconds - a.seconds;
		});
		items.forEach(function(it) {
			it.pct = total > 0 ? it.seconds / total * 100 : 0;
		});
		return { items: items, total: total };
	}

	function setAppTimeRange(range) {
		if (!appTimeState || appTimeState.range === range)
			return;
		appTimeState.range = range;
		appTimeState.selected = '';
		if (appTimeState.btns) {
			Object.keys(appTimeState.btns).forEach(function(k) {
				appTimeState.btns[k].classList.toggle('is-active', k === range);
			});
		}
		renderAppTimeCard(true);
	}

	function renderAppTimeCenter(st, item, hasData, total) {
		var center = st && st.centerEl;
		if (!center)
			return;
		center.replaceChildren();
		center.classList.remove('is-empty', 'is-total');
		if (item) {
			center.appendChild(el('strong', 'mf-apptime-center-name', item.name));
			var val = el('span', 'mf-apptime-center-val');
			val.appendChild(document.createTextNode(formatAppDuration(item.seconds)));
			val.appendChild(el('em', '', ' (' + item.pct.toFixed(1) + '%)'));
			center.appendChild(val);
		} else if (hasData && total > 0) {
			center.classList.add('is-total');
			center.appendChild(el('span', 'mf-apptime-center-cap', '总时长'));
			center.appendChild(el('strong', 'mf-apptime-center-total', formatAppDuration(total)));
		} else {
			center.classList.add('is-empty');
			center.appendChild(el('span', 'mf-apptime-empty', hasData ? '暂无活跃数据' : '正在读取…'));
		}
	}

	function setAppTimeSelected(key) {
		var st = appTimeState;
		if (!st || st.selected === key)
			return;
		var item = st.itemsByKey && st.itemsByKey[key];
		if (!item)
			return;
		st.selected = key;
		if (st.chartEl) {
			Array.prototype.forEach.call(st.chartEl.querySelectorAll('.mf-apptime-seg-g'), function(g) {
				var on = g.getAttribute('data-key') === key;
				g.classList.toggle('is-active', on);
				g.style.transform = on
					? 'translate(' + g.getAttribute('data-pop-x') + ', ' + g.getAttribute('data-pop-y') + ')'
					: 'translate(0px, 0px)';
			});
			Array.prototype.forEach.call(st.chartEl.querySelectorAll('.mf-apptime-label'), function(lg) {
				var on = lg.getAttribute('data-key') === key;
				lg.classList.toggle('is-active', on);
				lg.style.transform = on
					? 'translate(' + lg.getAttribute('data-pop-x') + ', ' + lg.getAttribute('data-pop-y') + ')'
					: 'translate(0px, 0px)';
			});
		}
		if (st.legendEl) {
			Array.prototype.forEach.call(st.legendEl.querySelectorAll('.mf-apptime-leg'), function(btn) {
				if (!btn.disabled)
					btn.classList.toggle('is-active', btn.getAttribute('data-key') === key);
			});
		}
		renderAppTimeCenter(st, item, !!st.hasData, st.total || 0);
	}

	function renderAppTimeCard(force) {
		var st = appTimeState;
		if (!st)
			return;
		if (typeof api.urlSummary !== 'function') {
			st.card.style.display = 'none';
			return;
		}
		st.card.style.display = '';
		var data = urlState && urlState.data;
		var result = appTimeItems(data, st.range);
		var items = result.items;
		var total = result.total;
		var active = null;
		items.forEach(function(it) {
			if (it.key === st.selected)
				active = it;
		});
		if (!active)
			st.selected = '';
		var sig = items.map(function(it) {
			return it.key + ':' + Math.round(it.seconds) + ':' + it.pct.toFixed(1);
		}).join('|') + '#' + st.range + '#' + (data ? '1' : '0');
		if (!force && sig === st.sig)
			return;
		st.sig = sig;
		var rangeChanged = !!(st.lastRange && st.lastRange !== st.range);
		st.lastRange = st.range;

		var CX = 90;
		var CY = 90;
		var RADIUS = 69;
		var STROKE = 22;
		var OUTER = RADIUS + STROKE / 2;
		var POP = 4.2;
		var circ = 2 * Math.PI * RADIUS;
		var wrap = el('div', 'mf-apptime-chart-wrap');
		var svg = svgNode('svg', {
			viewBox: '0 0 180 180',
			'aria-hidden': 'true',
			class: 'mf-apptime-svg' + (rangeChanged ? ' is-range-switch' : '')
		});
		if (!items.length) {
			svg.appendChild(svgNode('circle', {
				cx: String(CX), cy: String(CY), r: String(RADIUS),
				fill: 'none', stroke: 'rgba(148,163,184,0.18)',
				'stroke-width': String(STROKE), transform: 'rotate(-90 90 90)'
			}));
		}
		var drawn = [];
		if (items.length) {
			var offset = 0;
			items.forEach(function(it) {
				var len = total > 0 ? circ * (it.seconds / total) : 0;
				var gap = items.length > 1 ? Math.min(2.2, len * 0.16) : 0;
				var segLen = Math.max(0.5, len - gap);
				var theta = -Math.PI / 2 + ((offset + len / 2) / circ) * Math.PI * 2;
				var isActive = !!(active && active.key === it.key);
				var popDx = Math.cos(theta) * POP;
				var popDy = Math.sin(theta) * POP;
				var popX = isActive ? popDx : 0;
				var popY = isActive ? popDy : 0;
				var popXStr = popDx.toFixed(2) + 'px';
				var popYStr = popDy.toFixed(2) + 'px';
				var g = svgNode('g', {
					class: 'mf-apptime-seg-g' + (isActive ? ' is-active' : ''),
					'data-key': it.key,
					'data-pop-x': popXStr,
					'data-pop-y': popYStr
				});
				g.style.transform = 'translate(' + (isActive ? popXStr : '0px') + ', ' + (isActive ? popYStr : '0px') + ')';
				var seg = svgNode('circle', {
					cx: String(CX), cy: String(CY), r: String(RADIUS),
					fill: 'none', stroke: it.color,
					'stroke-width': String(STROKE),
					'stroke-dasharray': segLen.toFixed(2) + ' ' + circ.toFixed(2),
					'stroke-dashoffset': (-offset).toFixed(2),
					transform: 'rotate(-90 90 90)',
					class: 'mf-apptime-seg'
				});
				var label = it.name + ' · ' + formatAppDuration(it.seconds) + ' (' + it.pct.toFixed(1) + '%)';
				var titleEl = svgNode('title');
				titleEl.textContent = label;
				g.appendChild(titleEl);
				g.appendChild(seg);
				var selectSegment = function() {
					setAppTimeSelected(it.key);
				};
				g.addEventListener('pointerenter', selectSegment);
				g.addEventListener('mouseenter', selectSegment);
				g.addEventListener('click', selectSegment);
				svg.appendChild(g);
				drawn.push({ it: it, theta: theta, popX: popDx, popY: popDy, active: isActive });
				offset += len;
			});
		}
		if (drawn.length) {
			var labels = drawn.map(function(d) {
				var c = Math.cos(d.theta);
				var s = Math.sin(d.theta);
				var side = c >= 0 ? 1 : -1;
				return {
					d: d,
					side: side,
					startX: CX + c * (OUTER + 1.5),
					startY: CY + s * (OUTER + 1.5),
					midX: CX + c * (OUTER + 9),
					midY: CY + s * (OUTER + 9),
					bendX: CX + side * (OUTER + 12),
					textX: CX + side * (OUTER + 18),
					rawY: CY + s * (OUTER + 22)
				};
			});
			[-1, 1].forEach(function(side) {
				var arr = labels.filter(function(l) {
					return l.side === side;
				}).sort(function(a, b) {
					return a.rawY - b.rawY;
				});
				var spacing = 13.5;
				for (var i = 0; i < arr.length; i++) {
					var minY = i > 0 ? (arr[i - 1].y + spacing) : 11;
					arr[i].y = Math.max(arr[i].rawY, minY);
				}
				if (arr.length && arr[arr.length - 1].y > 169) {
					arr[arr.length - 1].y = 169;
					for (var j = arr.length - 2; j >= 0; j--) {
						if (arr[j].y > arr[j + 1].y - spacing)
							arr[j].y = arr[j + 1].y - spacing;
					}
				}
			});
			labels.forEach(function(l) {
				var d = l.d;
				var it = d.it;
				var popXStr = d.popX.toFixed(2) + 'px';
				var popYStr = d.popY.toFixed(2) + 'px';
				var lg = svgNode('g', {
					class: 'mf-apptime-label' + (d.active ? ' is-active' : ''),
					'data-key': it.key,
					'data-pop-x': popXStr,
					'data-pop-y': popYStr
				});
				lg.style.transform = 'translate(' + (d.active ? popXStr : '0px') + ', ' + (d.active ? popYStr : '0px') + ')';
				var pathD = 'M' + l.startX.toFixed(1) + ' ' + l.startY.toFixed(1) +
					' L' + l.midX.toFixed(1) + ' ' + l.midY.toFixed(1) +
					' L' + l.bendX.toFixed(1) + ' ' + l.y.toFixed(1) +
					' L' + (l.textX - l.side * 2).toFixed(1) + ' ' + l.y.toFixed(1);
				var hit = svgNode('path', {
					d: pathD,
					class: 'mf-apptime-label-hit'
				});
				var line = svgNode('path', {
					d: pathD,
					class: 'mf-apptime-label-line',
					stroke: it.color
				});
				var txt = svgNode('text', {
					x: l.textX.toFixed(1),
					y: l.y.toFixed(1),
					dy: '0.35em',
					'text-anchor': l.side > 0 ? 'start' : 'end',
					class: 'mf-apptime-label-text'
				});
				txt.textContent = it.name;
				var titleEl = svgNode('title');
				titleEl.textContent = it.name + ' · ' + formatAppDuration(it.seconds) + ' (' + it.pct.toFixed(1) + '%)';
				lg.appendChild(titleEl);
				lg.appendChild(hit);
				lg.appendChild(line);
				lg.appendChild(txt);
				var selectLabel = function() {
					setAppTimeSelected(it.key);
				};
				lg.addEventListener('pointerenter', selectLabel);
				lg.addEventListener('mouseenter', selectLabel);
				lg.addEventListener('click', selectLabel);
				svg.appendChild(lg);
			});
		}
		wrap.appendChild(svg);
		var center = el('div', 'mf-apptime-center');
		wrap.appendChild(center);
		st.centerEl = center;
		st.hasData = !!data;
		st.total = total;
		st.itemsByKey = {};
		items.forEach(function(it) {
			st.itemsByKey[it.key] = it;
		});
		renderAppTimeCenter(st, active, !!data, total);
		st.chartEl.replaceChildren(wrap);

		var legend = APP_TIME_DEFS.map(function(def) {
			var item = null;
			items.forEach(function(it) {
				if (it.key === def.key)
					item = it;
			});
			var btn = el('button', 'mf-apptime-leg' + (item && active && item.key === active.key ? ' is-active' : '') + (!item ? ' is-zero' : ''));
			btn.type = 'button';
			btn.setAttribute('data-key', def.key);
			var dot = el('i', 'mf-apptime-dot');
			dot.style.background = def.color;
			btn.appendChild(dot);
			btn.appendChild(el('span', '', def.name));
			if (item) {
				btn.title = def.name + ' · ' + formatAppDuration(item.seconds) + ' (' + item.pct.toFixed(1) + '%)';
				var selectLegend = function() {
					setAppTimeSelected(def.key);
				};
				btn.addEventListener('pointerenter', selectLegend);
				btn.addEventListener('mouseenter', selectLegend);
				btn.addEventListener('focus', selectLegend);
				btn.onclick = selectLegend;
			} else {
				btn.title = def.name + ' · 暂无活跃';
				btn.disabled = true;
			}
			return btn;
		});
		st.legendEl.replaceChildren.apply(st.legendEl, legend);
	}

	function buildUrlRow(h, isLive, isTapLive, nowTs, names, mode) {
		var liveRow = (isLive && ((h.conn_count || 0) > 0 || (h.last_activity && nowTs && (nowTs - h.last_activity) <= 10))) ||
			(mode === 'today' && h.last && nowTs && (nowTs - h.last) <= 10);
		var row = el('div', 'mf-url-row' + (liveRow ? ' is-live' : ''));
		var main = el('div', 'mf-url-main');
		var top = el('div', 'mf-url-top');
		var macList = Object.keys(h.macs).map(function(k) { return h.macs[k]; });
		macList.sort(function(a, b) {
			var ad = a.dns_count > 0 ? 1 : 0;
			var bd = b.dns_count > 0 ? 1 : 0;
			return (bd - ad) || (b.last - a.last) || (b.conn_count - a.conn_count);
		});
		var devNames = [];
		macList.forEach(function(m) {
			var nm = (m.mac && names[m.mac]) || m.ip || (m.mac ? m.mac.toUpperCase() : '') || '未知设备';
			if (devNames.indexOf(nm) < 0)
				devNames.push(nm);
		});
		var devLabel = devNames.length ? (devNames[0] + (devNames.length > 1 ? (' +' + (devNames.length - 1)) : '')) : '';
		var devFull = devNames.join('、') + (macList.length > devNames.length ? ('（共 ' + macList.length + ' 个来源）') : '');
		var appLabel = h.app || '';
		var protoLabel = (isLive && h.source === 'tap' && h.proto) ? (h.proto === 'https' ? 'HTTPS' : 'HTTP') : '';
		var subLabel = appLabel || h.cat || protoLabel;
		if (devLabel)
			top.appendChild(el('span', 'mf-badge-sm info mf-url-device', devLabel));
		var titleText = appLabel || h.host;
		var hostDef = appTimeDefByCat(h.cat);
		var hostEl = el('strong', 'mf-url-host' + (hostDef ? ' col-' + hostDef.key : ''), titleText);
		top.appendChild(hostEl);
		main.appendChild(top);
		var subParts = [];
		if (appLabel) {
			if (h.cat)
				subParts.push(h.cat);
			if (h.groupHosts && h.groupHosts.length > 1)
				subParts.push(h.groupHosts.length + ' 个域名');
			else
				subParts.push(h.host);
		} else if (subLabel) {
			subParts.push(subLabel);
		}
		if (isLive) {
			var dnsCount = +h.dns_count || 0;
			var connCount = +h.conn_count || 0;
			if (h.source === 'tap') {
				subParts.push((+h.count || 1) + ' 次访问');
				if (h.groupHosts && h.groupHosts.length > 1)
					subParts.push('共 ' + h.groupHosts.length + ' 个域名');
			}
			else if (h.source === 'clash' && !dnsCount && !connCount)
				connCount = +h.count || 1;
			if (h.source === 'dns' && !dnsCount && !connCount)
				dnsCount = +h.count || 1;
			if (dnsCount > 0)
				subParts.push(dnsCount + ' 次查询');
			if (connCount > 0) {
				subParts.push(connCount + ' 条连接');
				var durStart = h.conn_first || h.latest_start || 0;
				if (durStart && nowTs > durStart)
					subParts.push('持续 ' + formatUrlDuration(nowTs - durStart));
				if (h.down > 0)
					subParts.push('↓ ' + formatUrlBytes(h.down));
				else if (h.up > 0)
					subParts.push('↑ ' + formatUrlBytes(h.up));
			}
		} else {
			subParts.push(h.count + ' 次');
		}
		var subEl = el('div', 'mf-url-sub');
		subEl.textContent = subParts.join(' · ');
		main.appendChild(subEl);
		var timeTs = h.last_activity || h.last || 0;
		var timeEl = el('span', 'mf-url-time', isLive ? (timeTs ? formatClock(timeTs, true) : '') : (h.last ? formatClock(h.last, mode === 'today') : ''));
		row.title = titleText + (h.app ? (' · ' + h.host) : '') + (h.app && h.cat ? (' / ' + h.cat) : '') + (h.login ? ' · 登录相关' : '') + (devFull ? (' · 设备 ' + devFull) : '') +
			((h.groupHosts && h.groupHosts.length > 1) ? (' · 合并 ' + h.groupHosts.length + ' 个域名：' + h.groupHosts.join('、')) : '');
		if (isLive) {
			var tbits = [];
			if (h.source === 'tap') {
				row.title += ' · 用户态抓包解析' + (h.proto ? (' · ' + (h.proto === 'https' ? 'HTTPS SNI' : 'HTTP Host')) : '');
				tbits.push('访问 ' + (+h.count || 1) + ' 次');
			}
			if (h.dns_count > 0)
				tbits.push('DNS 查询 ' + h.dns_count + ' 次');
			if (h.conn_count > 0)
				tbits.push('活跃连接 ' + h.conn_count + ' 条' + (h.down > 0 ? (' · 下行 ' + formatUrlBytes(h.down)) : ''));
			if (tbits.length)
				row.title += ' · ' + tbits.join(' · ');
			else if (h.source === 'clash')
				row.title += ' · 活跃连接 ' + (+h.count || 1) + ' 条';
		}
		row.appendChild(main);
		row.appendChild(timeEl);
		return row;
	}

	function stopTapStream(st) {
		if (st.tapTimer) {
			clearInterval(st.tapTimer);
			st.tapTimer = null;
		}
		st.tapQueue = [];
		st.tapDomMode = '';
	}

	function appendTapRow(st, h) {
		var row = buildUrlRow(h, true, true, st.tapNowTs || 0, urlClientNames(), 'live');
		var key = h.groupKey || urlTapHostKey(h);
		row.dataset.mfKey = key;
		row.dataset.mfSig = urlTapRowSig(h);
		row.classList.add('is-new');
		st.listEl.appendChild(row);
		while (st.listEl.children.length > 8) {
			var oldest = st.listEl.firstElementChild;
			if (oldest && oldest.dataset && oldest.dataset.mfKey && st.liveSeen)
				delete st.liveSeen[oldest.dataset.mfKey];
			if (oldest)
				oldest.remove();
		}
		st.listEl.scrollTop = st.listEl.scrollHeight;
		setTimeout(function() { row.classList.remove('is-new'); }, 460);
	}

	function drainTapQueue(st) {
		if (st.tapTimer)
			return;
		var step = function() {
			if (!urlState || urlState !== st) {
				if (st.tapTimer) {
					clearInterval(st.tapTimer);
					st.tapTimer = null;
				}
				return;
			}
			if (!st.tapQueue || !st.tapQueue.length) {
				if (st.tapTimer) {
					clearInterval(st.tapTimer);
					st.tapTimer = null;
				}
				return;
			}
			appendTapRow(st, st.tapQueue.shift());
		};
		step();
		if (st.tapQueue && st.tapQueue.length)
			st.tapTimer = setInterval(step, 500);
	}

	function renderUrlCard() {
		if (!urlState)
			return;
		var st = urlState;
		renderAppTimeCard();
		if (typeof api.urlSummary !== 'function') {
			st.card.style.display = 'none';
			return;
		}
		st.card.style.display = '';
		Object.keys(st.btns).forEach(function(k) {
			st.btns[k].classList.toggle('is-active', k === st.mode);
		});
		st.liveEl.classList.toggle('is-loading', !!st.loading);
		st.liveEl.title = '每 ' + Math.round(URL_REFRESH_MS / 1000) + ' 秒自动刷新 · 点击立即刷新' +
			(st.loadedAt ? (' · 最后更新 ' + formatClock(Math.floor(st.loadedAt / 1000), true)) : '');
		if (!st.data) {
			stopTapStream(st);
			st.listEl.replaceChildren();
			st.noteEl.style.display = '';
			setText(st.noteEl, st.error ? st.error : (st.loading ? '正在读取实时应用…' : '暂无实时应用记录'));
			return;
		}
		var hosts = urlHostsOf(st.mode);
		if (!hosts.length) {
			stopTapStream(st);
			st.listEl.replaceChildren();
			st.noteEl.style.display = '';
			setText(st.noteEl, urlEmptyNote(st));
			return;
		}
		var isLive = st.mode === 'live';
		var isTapLive = isLive && hosts.length && hosts[0].source === 'tap';
		var names = urlClientNames();
		var nowTs = isLive ? ((st.data.live && +st.data.live.time) || +st.data.time || 0) : (+st.data.time || 0);
		if (isTapLive) {
			var liveGroups = groupLiveTapHosts(hosts);
			var seen = st.liveSeen || (st.liveSeen = {});
			if (st.tapDomMode !== 'live') {
				stopTapStream(st);
				st.listEl.replaceChildren();
				seen = st.liveSeen = {};
				liveGroups.slice(0, 8).slice().reverse().forEach(function(h) {
					var row = buildUrlRow(h, true, true, nowTs, names, 'live');
					var key = h.groupKey || urlTapHostKey(h);
					row.dataset.mfKey = key;
					row.dataset.mfSig = urlTapRowSig(h);
					st.listEl.appendChild(row);
				});
				liveGroups.forEach(function(h) { seen[h.groupKey || urlTapHostKey(h)] = 1; });
				st.listEl.scrollTop = st.listEl.scrollHeight;
				st.tapDomMode = 'live';
			} else {
				var liveRows = {};
				Array.prototype.forEach.call(st.listEl.children, function(row) {
					if (row.dataset && row.dataset.mfKey)
						liveRows[row.dataset.mfKey] = row;
				});
				var newGroups = [];
				liveGroups.forEach(function(h) {
					var k = h.groupKey || urlTapHostKey(h);
					var sig = urlTapRowSig(h);
					if (!seen[k]) {
						seen[k] = 1;
						newGroups.push(h);
					} else if (liveRows[k] && liveRows[k].dataset.mfSig !== sig) {
						var nr = buildUrlRow(h, true, true, st.tapNowTs || nowTs, names, 'live');
						nr.dataset.mfKey = k;
						nr.dataset.mfSig = sig;
						liveRows[k].replaceWith(nr);
					}
				});
				if (newGroups.length) {
					newGroups.reverse();
					st.tapNowTs = nowTs;
					st.tapQueue = (st.tapQueue || []).concat(newGroups);
					drainTapQueue(st);
				}
				if (Object.keys(seen).length > 400) {
					st.liveSeen = {};
					liveGroups.slice(0, 60).forEach(function(h) { st.liveSeen[h.groupKey || urlTapHostKey(h)] = 1; });
				}
			}
			st.noteEl.style.display = '';
			setText(st.noteEl, urlNoteText(hosts));
			return;
		}
		stopTapStream(st);
		var rows = groupAppRows(hosts).slice(0, 8).map(function(h) {
			return buildUrlRow(h, isLive, false, nowTs, names, st.mode);
		});
		st.listEl.replaceChildren.apply(st.listEl, rows);
		st.noteEl.style.display = '';
		setText(st.noteEl, urlNoteText(hosts));
	}

	function urlDataSignature(data) {
		var sig = '';
		if (data && data.live) {
			var lv = data.live;
			var lh = Array.isArray(lv.hosts) ? lv.hosts : [];
			var lhead = lh.slice(0, 16).map(function(h) {
				return (h.host || '') + ':' + (h.source || '') + ':' + (h.last || 0) + ':' + (h.last_activity || 0) + ':' +
					(h.dns_count || 0) + ':' + (h.conn_count || 0) + ':' + (h.down || 0) + ':' + (h.up || 0) + ':' + (h.latest_start || 0);
			}).join(',');
			sig = 'L:' + (lv.source || '') + '|' + (lv.engine || '') + '|' + (lv.mode || '') + '|' + (lv.total_connections || 0) + '|' + (lv.dns_hosts || 0) + '|' + (lv.clash_hosts || 0) + '|' + lh.length + '|' + lhead;
			var lc = Array.isArray(lv.clients) ? lv.clients : [];
			sig += '~~C:' + lc.map(function(c) {
				return (c.mac || '') + ':' + (c.hostname || '') + ':' + (c.vendor || '') + ':' + (c.model || '') + ':' + (c.os || '') + ':' + (c.ua || '') + ':' + (c.sources || 0);
			}).join(',');
		}
		if (!data || !Array.isArray(data.days))
			return sig;
		return sig + '~~' + data.days.map(function(day) {
			var hs = (day && Array.isArray(day.hosts)) ? day.hosts : [];
			var head = hs.slice(0, 10).map(function(h) {
				return (h.host || '') + ':' + (h.last || 0) + ':' + (h.count || 0);
			}).join(',');
			return (day.date || '') + '|' + (day.total || hs.length) + '|' + hs.length + '|' + head;
		}).join('~');
	}

	function maybeLoadUrlSummary(force) {
		if (stopped || document.hidden || !urlState || typeof api.urlSummary !== 'function' || urlState.loading)
			return;
		if (!force && Date.now() - urlState.loadedAt < URL_REFRESH_MS)
			return;
		urlState.loading = true;
		if (!urlState.data)
			renderUrlCard();
		api.urlSummary().then(function(res) {
			if (stopped || !urlState)
				return;
			var next = (res && Array.isArray(res.days)) ? res : { days: [] };
			var sig = urlDataSignature(next);
			var changed = !urlState.data || sig !== urlState.signature;
			urlState.data = next;
			urlState.signature = sig;
			urlState.error = '';
			urlState.loadedAt = Date.now();
			urlState.loading = false;
			setClientFingerprints((next.live && next.live.clients) || []);
			refreshClientIdentityView();
			renderAppTimeCard();
			if (changed) {
				renderUrlCard();
			} else {
				urlState.liveEl.classList.remove('is-loading');
				urlState.liveEl.title = '每 ' + Math.round(URL_REFRESH_MS / 1000) + ' 秒自动刷新 · 最后更新 ' + formatClock(Math.floor(urlState.loadedAt / 1000), true) + ' · 点击立即刷新';
				var lives = urlHostsOf(urlState.mode);
				if (!lives.length)
					setText(urlState.noteEl, urlEmptyNote(urlState));
				else
					setText(urlState.noteEl, urlNoteText(lives));
			}
		}, function() {
			if (stopped || !urlState)
				return;
			urlState.loadedAt = Date.now() - URL_REFRESH_MS + 1500;
			urlState.loading = false;
			urlState.error = '实时应用读取失败，稍后重试';
			if (!urlState.data)
				renderUrlCard();
		});
	}


	function updateRadios(radios) {
		var list = (radios || []).filter(function(r) {
			return !(r.is_backhaul && !(r.clients > 0));
		});
		ui.quickCard.style.display = '';
		if (!list.length) {
			ui.wifiCard.style.display = 'none';
			return;
		}
		ui.wifiCard.style.display = '';
		var rows = list.map(function(r) {
			var is6g = r.band === '6 GHz';
			var is5g = r.band === '5 GHz';
			var bandLabel = is6g ? '6G' : (is5g ? '5G' : '2.4G');
			var badgeCls = is6g ? 'warn' : (is5g ? 'info' : 'ok');
			var badge = el('span', 'mf-badge-sm ' + badgeCls, bandLabel);
			var subParts = [];
			if (r.channel != null) subParts.push('信道 ' + r.channel);
			if (r.htmode) subParts.push(formatHtmode(r.htmode));
			var ssidLine = add(el('div', 'mf-wifi-ssid-row'), [
				el('strong', 'mf-wifi-ssid', r.ssid),
				r.encryption ? el('span', 'mf-wifi-enc' + (r.encryption === '无加密' ? ' is-open' : ''), r.encryption) : null
			]);
			var mid = add(el('div', 'mf-wifi-mid'), [
				ssidLine,
				el('span', 'mf-note', subParts.join(' · ') || r.band)
			]);
			var cntVal = r.clients || 0;
			var isFiltered = wifiFilter && (
				(r.device && wifiFilter.device === r.device) ||
				(!r.device && wifiFilter.ssid === r.ssid && wifiFilter.band === r.band)
			);
			var cnt;
			if (cntVal > 0) {
				cnt = el('button', 'mf-wifi-cnt is-clickable' + (isFiltered ? ' is-active' : ''), cntVal + ' 台 ›');
				cnt.type = 'button';
				cnt.title = isFiltered ? '点击取消筛选，显示全部在线设备' : ('点击查看连接在 ' + r.ssid + ' (' + bandLabel + ') 下的设备');
				cnt.onclick = function() {
					if (isFiltered) {
						wifiFilter = null;
					} else {
						clientTabMode = 'online';
						showAllDevices = true;
						wifiFilter = { device: r.device || '', ssid: r.ssid || '', band: r.band || '' };
						if (ui.devicesCard && ui.devicesCard.scrollIntoView)
							ui.devicesCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
					}
					if (latest) updateView(latest);
				};
			} else {
				cnt = el('span', 'mf-wifi-cnt', '0 台');
			}
			return add(el('div', 'mf-wifi-row'), [badge, mid, cnt]);
		});
		ui.wifiListEl.replaceChildren.apply(ui.wifiListEl, rows);
	}

	function ingestSamples(s) {
		var prev = s._previous || null;
		var curKey = core.wanRateKey(s);
		var prevKey = prev ? core.wanRateKey(prev) : null;
		if (prev && curKey != null && prevKey != null && curKey !== prevKey) {
			samples = [];
			needHistory = true;
			prev = null;
		}

		if (s.history && Array.isArray(s.history.wan)) {
			samples = core.mergeHistory(samples, s.history.wan, s.time, 900);
			needHistory = false;
		}

		var rx = null, tx = null, pointTime = s.time;
		var lr = s.latest_rate;
		var coll = s.collector || null;
		var lrFresh = false;
		if (lr && lr.rx != null && lr.tx != null && isFinite(Number(lr.rx)) && isFinite(Number(lr.tx))) {
			var lrTime = Number(lr.time) || 0;
			var interval = Number(coll && coll.interval) || 3;
			var maxAge = Math.max(interval * 2, 6);
			var updated = coll && coll.updated != null ? Number(coll.updated) : null;
			if (lrTime > 0 && coll && coll.running !== false && (updated == null || lrTime >= updated) &&
				s.time >= lrTime && s.time - lrTime <= maxAge)
				lrFresh = true;
		}
		if (lrFresh) {
			rx = Number(lr.rx);
			tx = Number(lr.tx);
			pointTime = Number(lr.time) || s.time;
		} else {
			var dt = prev ? s.uptime - prev.uptime : 0;
			rx = core.delta(s.counters && s.counters.rx, prev && prev.counters && prev.counters.rx, dt);
			tx = core.delta(s.counters && s.counters.tx, prev && prev.counters && prev.counters.tx, dt);
		}

		if (rx != null || !samples.length)
			samples = core.mergeHistory(samples, [{ time: pointTime, rx: rx, tx: tx }], s.time, 900);

		return { rx: rx, tx: tx };
	}

	function resolveDeviceRates(s) {
		var totals = (s.accounting && s.accounting.totals) || {};
		var cachedRates = s.accounting && s.accounting.rates;

		if (cachedRates && typeof cachedRates === 'object' && Object.keys(cachedRates).length > 0)
			return cachedRates;

		if (!deviceBase || s.uptime < deviceBase.uptime) {
			deviceBase = s;
			fallbackDeviceRates = {};
		} else if (s.uptime - deviceBase.uptime >= 30) {
			var sec = s.uptime - deviceBase.uptime;
			var prevTotals = (deviceBase.accounting && deviceBase.accounting.totals) || {};
			(s.clients || []).forEach(function(client) {
				var t = totals[client.mac];
				var p = prevTotals[client.mac];
				fallbackDeviceRates[client.mac] = {
					rx: core.delta(t && t.rx, p && p.rx, sec, 120),
					tx: core.delta(t && t.tx, p && p.tx, sec, 120),
					h: []
				};
			});
			deviceBase = s;
		}
		return fallbackDeviceRates;
	}

	function ocShortNode(name) {
		var parts = String(name || '').split('|');
		return (parts[0] || '').trim() || String(name || '');
	}

	function updateOpenClash(oc) {
		if (!ui || !ui.ocPanel)
			return;
		if (!oc || !oc.installed) {
			ui.ocPanel.style.display = 'none';
			return;
		}
		ui.ocPanel.style.display = '';
		var running = !!oc.running;
		ui.ocPanel.classList.toggle('is-stopped', !running);
		ui.ocStateBadge.className = 'mf-badge-sm ' + (running ? 'ok' : 'danger');
		setText(ui.ocStateBadge, running ? '运行中' : (oc.enabled ? '已停止' : '未启用'));
		var metaParts = [];
		if (oc.core)
			metaParts.push(oc.core);
		if (oc.mode_label)
			metaParts.push(oc.mode_label);
		if (oc.mixed_port)
			metaParts.push('混合端口 ' + oc.mixed_port);
		setText(ui.ocMetaEl, metaParts.join(' · ') || 'OpenClash 已安装');
		var metaTips = [];
		if (oc.version)
			metaTips.push('内核版本: ' + oc.version);
		if (oc.config)
			metaTips.push('运行配置: ' + oc.config);
		if (oc.main_group)
			metaTips.push('主策略组: ' + oc.main_group);
		ui.ocMetaEl.title = metaTips.join(' · ');

		var cn = oc.domestic || {};
		var cnOk = running && (cn.status === 'ok' || cn.now === 'DIRECT');
		ui.ocCnBadge.className = 'mf-badge-sm ' + (cnOk ? 'ok' : (running ? 'warn' : 'muted'));
		setText(ui.ocCnBadge, !running ? '未运行' : (cn.status === 'ok' ? (cn.label || '直连正常') : (cn.label || '未检测')));
		if (running && (cn.group || cn.now)) {
			setText(ui.ocCnSub, (cn.group ? cn.group + ' → ' : '') + (cn.now || '—'));
			ui.ocCnSub.style.display = '';
		} else {
			ui.ocCnSub.style.display = 'none';
		}

		var fg = oc.foreign || {};
		var node = oc.node || fg.node || '';
		var fgOk = running && !!node && fg.status !== 'down' && fg.status !== 'error';
		ui.ocAbroadBadge.className = 'mf-badge-sm ' + (fgOk ? 'ok' : (running ? 'warn' : 'muted'));
		setText(ui.ocAbroadBadge, !running ? '未运行' : (fgOk ? (fg.label || '代理正常') : (fg.label || '未选节点')));
		setText(ui.ocNodeEl, node || (running ? '未选择国外节点' : '—'));
		ui.ocNodeEl.classList.toggle('is-empty', !node);
		ui.ocNodeEl.title = node ? ((oc.main_group || '节点选择') + ' → ' + node) : '';

		var exits = (Array.isArray(oc.active_nodes) ? oc.active_nodes : []).filter(function(x) { return x && x.name; });
		if (running && exits.length) {
			var nodes = [el('span', 'mf-oc-exits-label', '活跃出口')];
			exits.slice(0, 3).forEach(function(x) {
				var chip = el('span', 'mf-oc-exit', ocShortNode(x.name) + (x.count ? ' ×' + x.count : ''));
				chip.title = x.name + (x.count ? ' · ' + x.count + ' 个活跃连接' : '');
				nodes.push(chip);
			});
			if (exits.length > 3)
				nodes.push(el('span', 'mf-oc-exit', '+' + (exits.length - 3)));
			ui.ocExitsEl.replaceChildren.apply(ui.ocExitsEl, nodes);
			ui.ocExitsEl.style.display = '';
		} else {
			ui.ocExitsEl.replaceChildren();
			ui.ocExitsEl.style.display = 'none';
		}
	}

	function updateView(s) {
		ensureSkeleton();
		var rates = (s === latest)
			? (samples.length ? samples[samples.length - 1] : { rx: null, tx: null })
			: ingestSamples(s);

		latest = s;
		setClientFingerprints((urlState && urlState.data && urlState.data.live && urlState.data.live.clients) || []);
		if (ui.renderQuickEntries)
			ui.renderQuickEntries();
		updateAlerts(s);
		updateOpenClash(s.openclash);
		if (qg && qg.applyBackground)
			qg.applyBackground(s.settings || {});

		var modelName = (s.board && s.board.model) || 'OpenWrt';
		setText(ui.modelEl, modelName);
		if (s.update)
			maybeCheckUpdate(s.update);

		var wanSummary = core.summarizeWans(s.wans, s.wan);
		var isMultiWan = wanSummary.total > 1;
		var activeWan = core.pickActiveWan(wanSummary.list, selectedWanName, s.wan) || s.wan;
		selectedWanName = activeWan ? activeWan.name : null;
		var activeNat = isMultiWan
			? (activeWan && activeWan.nat)
			: ((activeWan && activeWan.nat !== undefined) ? activeWan.nat : s.nat);
		var rateDevice = s.wan && s.wan.rate_device;
		var uplink = core.uplink(activeWan || s.wan, rateDevice);

		ui.statusEl.classList.toggle('is-down', wanSummary.state === 'down');
		ui.statusEl.classList.toggle('is-warn', wanSummary.state === 'partial');
		ui.statusDot.classList.toggle('is-down', wanSummary.state === 'down');
		ui.statusDot.classList.toggle('is-warn', wanSummary.state === 'partial');
		var statusWanText;
		if (isMultiWan) {
			if (wanSummary.state === 'ok')
				statusWanText = wanSummary.total === 2 ? '双 WAN 正常' : ('多 WAN 正常（' + wanSummary.online + '/' + wanSummary.total + '）');
			else if (wanSummary.state === 'partial')
				statusWanText = 'WAN 部分在线（' + wanSummary.online + '/' + wanSummary.total + ' · ' + wanSummary.offlineNames.join(', ') + ' 离线）';
			else
				statusWanText = 'WAN 均未连接';
		} else {
			statusWanText = uplink.status;
		}
		setText(ui.statusWanText, statusWanText);
		setText(ui.wanIpLabel, uplink.ipLabel);
		setText(ui.natTitleEl, isMultiWan ? 'NAT 类型' : uplink.natTitle);
		setText(ui.statusDevText, (s.clients || []).length + ' 台在线客户端');
		setText(ui.statusUptimeText, '已运行 ' + formatUptime(s.uptime));

		if (errorText) {
			setText(ui.errorEl, errorText);
			ui.errorEl.style.display = '';
		} else {
			ui.errorEl.style.display = 'none';
		}

		var downP = core.rateParts(rates.rx);
		var downUnitChanged = ui.downUnit.textContent !== downP.unit;
		setText(ui.downUnit, downP.unit);
		if (downUnitChanged)
			setText(ui.downNum, downP.num);
		else
			setNumText(ui.downNum, downP.num);

		var upP = core.rateParts(rates.tx);
		var upUnitChanged = ui.upUnit.textContent !== upP.unit;
		setText(ui.upUnit, upP.unit);
		if (upUnitChanged)
			setText(ui.upNum, upP.num);
		else
			setNumText(ui.upNum, upP.num);

		if (!isMultiWan) {
			ui.downNote.className = 'mf-note';
			ui.upNote.className = 'mf-note';
			setText(ui.downNote, uplink.rxNote);
			setText(ui.upNote, uplink.txNote);
			ui.downNote.removeAttribute('title');
			ui.upNote.removeAttribute('title');
		} else {
			var downParts = [];
			var upParts = [];
			var hasPerWanRate = false;
			wanSummary.list.forEach(function(w) {
				var lbl = w.label || w.name;
				if (!w.up) {
					downParts.push(lbl + ' 离线');
					upParts.push(lbl + ' 离线');
				} else if (w.rate && w.rate.rx != null) {
					hasPerWanRate = true;
					downParts.push(lbl + ' ' + core.rate(w.rate.rx));
					upParts.push(lbl + ' ' + core.rate(w.rate.tx));
				}
			});
			ui.downNote.className = 'mf-note mf-kpi-note-multi';
			ui.upNote.className = 'mf-note mf-kpi-note-multi';
			var downNoteText = hasPerWanRate ? downParts.join(' · ') : '多 WAN 聚合接收速率';
			var upNoteText = hasPerWanRate ? upParts.join(' · ') : '多 WAN 聚合发送速率';
			setText(ui.downNote, rateDevice ? uplink.rxNote : downNoteText);
			setText(ui.upNote, rateDevice ? uplink.txNote : upNoteText);
			ui.downNote.title = hasPerWanRate ? downNoteText : '';
			ui.upNote.title = hasPerWanRate ? upNoteText : '';
		}

		var cCount = s.connections && s.connections.count;
		var cMax = s.connections && s.connections.max;
		setNumText(ui.connNum, cCount == null ? '—' : cCount.toLocaleString());
		setText(ui.connMax, cMax ? (' / ' + cMax.toLocaleString()) : '');
		var cPct = (cCount != null && cMax > 0) ? Math.min(100, (cCount / cMax) * 100) : 0;
		ui.connFill.style.width = Math.max(cPct > 0 ? 2 : 0, cPct).toFixed(1) + '%';
		ui.connFill.className = 'mf-bar-fill ' + (cPct >= 85 ? 'mf-bar-danger' : (cPct >= 65 ? 'mf-bar-warn' : 'mf-bar-down'));
		setText(ui.connPct, cPct < 1 && cPct > 0 ? cPct.toFixed(1) + '%' : Math.round(cPct) + '%');

		var natMap = {
			// open 表示未检测到地址/端口转换（公网直连，无 NAT），归入最优 NAT1 档展示
			open: { text: 'NAT1 · 公网直连', cls: 'ok' },
			'full-cone': { text: 'NAT1 · 全锥形', cls: 'ok' },
			restricted: { text: 'NAT2 · 受限锥形', cls: 'info' },
			'port-restricted': { text: 'NAT3 · 端口受限', cls: 'warn' },
			symmetric: { text: 'NAT4 · 对称形', cls: 'danger' },
			unknown: { text: '无法完整判定', cls: 'muted' }
		};
		var natInfo;
		if (s.nat_running)
			natInfo = { text: '检测中…', cls: 'info' };
		else if (activeNat && s.time - activeNat.time > 86400)
			natInfo = { text: '检测已过期', cls: 'muted' };
		else if (activeNat && activeNat.type === 'unknown' && activeNat.error && activeNat.error.indexOf('maofan-stun') >= 0)
			natInfo = { text: '需在线检测', cls: 'muted' };
		else
			natInfo = natMap[(activeNat || {}).type] || { text: '尚未检测', cls: 'muted' };

		var longNatBadge = natInfo.text.length >= 16;
		ui.natBadge.className = 'mf-badge ' + natInfo.cls + (longNatBadge ? ' is-compact' : '');
		setText(ui.natBadge, natInfo.text);
		var natScope = isMultiWan ? (activeWan.label || activeWan.name) : uplink.natNote;
		var natNote = natScope + ' · ' + (s.nat_running ? '检测中' : ((!activeWan || !activeWan.up) ? '未联网' : '待检测'));
		if (activeNat && activeNat.time) {
			var ageMin = Math.max(0, Math.floor((s.time - activeNat.time) / 60));
			var ageText = ageMin < 1 ? '刚刚' : (ageMin < 60 ? (ageMin + ' 分钟前') : (Math.floor(ageMin / 60) + ' 小时前'));
			natNote = natScope + ' · ' + ageText;
		}
		setText(ui.natNote, natNote);
		ui.natBtn.disabled = !!s.nat_running;
		ui.natBtn.classList.toggle('is-spinning', !!s.nat_running);
		ui.natCard.removeAttribute('title');

		renderTrafficChart();

		updatePorts(s.ports, s.usb_ports);

		if (isMultiWan) {
			var tabsSig = wanSummary.list.map(function(w) {
				return w.name + ':' + (w.up ? 1 : 0) + ':' + (w.name === selectedWanName ? 1 : 0);
			}).join('|');
			if (ui.wanTabsEl.dataset.sig !== tabsSig) {
				ui.wanTabsEl.dataset.sig = tabsSig;
				ui.wanTabsEl.replaceChildren.apply(ui.wanTabsEl, wanSummary.list.map(function(w) {
					var active = w.name === selectedWanName;
					var btn = el('button', 'mf-seg-btn mf-wan-tab-btn' + (active ? ' is-active' : ''));
					btn.type = 'button';
					btn.title = w.name + (w.up ? '（在线）' : '（离线）');
					add(btn, [
						el('i', 'mf-wan-tab-dot ' + (w.up ? 'is-up' : 'is-down')),
						el('span', '', w.label || w.name)
					]);
					btn.onclick = function() {
						selectedWanName = w.name;
						if (latest)
							updateView(latest);
					};
					return btn;
				}));
			}
			ui.wanTabsEl.style.display = '';
		} else {
			ui.wanTabsEl.style.display = 'none';
		}

		var wanUp = !!(activeWan && activeWan.up);
		var isPppoe = String((activeWan && activeWan.proto) || '').toLowerCase() === 'pppoe';
		ui.wanProtoPill.classList.toggle('is-down', !wanUp);
		ui.wanProtoPill.classList.toggle('is-warn', wanUp && !isPppoe && !uplink.bypass);
		ui.wanProtoDot.classList.toggle('is-up', wanUp);
		setText(ui.wanProtoText, !wanUp ? '未联网' : (uplink.proto || formatWanProto(activeWan && activeWan.proto)));
		ui.wanProtoPill.title = uplink.role === 'lan'
			? ('旁路由：经 LAN 口接入上游网络 · ' + formatWanProto(activeWan && activeWan.proto))
			: ('上网方式：' + formatWanProto(activeWan && activeWan.proto));
		var v4Ok = !!(wanUp && activeWan && activeWan.ip);
		ui.wanIpStatusEl.className = 'mf-badge-sm mf-proto-status ' + (v4Ok ? 'ok' : 'danger');
		setText(ui.wanIpStatusEl, v4Ok ? '正常' : '异常');
		ui.wanIpStatusEl.title = v4Ok ? 'IPv4 连接正常' : 'IPv4 未连接或未获取地址';
		setIpDisplay(ui.wanIpEl, activeWan && activeWan.ip, uplink.ipLabel);
		setIpDisplay(ui.pubIpEl, activeNat && activeNat.public_ip, '公网 IPv4');
		setIpDisplay(ui.gwEl, activeWan && activeWan.gateway, '默认网关');
		setText(ui.wanUptimeEl, (wanUp && activeWan && activeWan.uptime != null) ? formatWanUptime(activeWan.uptime) : '—');
		ui.wanUptimeEl.title = wanUp ? '当前 WAN 接口连续在线时长' : (activeWan ? 'WAN 未连接' : '');
		updateRedialButton(wanSummary);
		var lat = activeWan && activeWan.gateway_latency_ms;
		if (lat != null && Number.isFinite(lat)) {
			var latText = lat < 1 ? '<1 ms' : (Math.round(lat) + ' ms');
			var latCls = lat <= 15 ? 'ok' : (lat <= 50 ? 'warn' : 'danger');
			ui.gwLatPill.className = 'mf-badge-sm mf-gw-lat-pill ' + latCls;
			setText(ui.gwLatPill, latText);
			ui.gwLatPill.title = '路由器到默认网关 ' + activeWan.gateway + ' 的 ICMP 往返延迟';
		} else {
			var gwMiss = activeWan && activeWan.gateway_latency_miss;
			ui.gwLatPill.className = 'mf-badge-sm muted mf-gw-lat-pill';
			if (!wanUp)
				setText(ui.gwLatPill, '—');
			else if (gwMiss != null && gwMiss >= 3)
				setText(ui.gwLatPill, '不可用');
			else
				setText(ui.gwLatPill, '检测中');
			ui.gwLatPill.title = (gwMiss != null && gwMiss >= 3)
				? '网关未响应 ICMP（可能被上游禁用）'
				: '等待首次网关延迟探测';
		}
		var dnsList = ((activeWan && activeWan.dns) || []).slice(0, 2);
		var dnsKey = dnsList.join(',') + '|' + (ipHidden ? '1' : '0');
		if (ui.dnsEl.dataset.dnsKey !== dnsKey) {
			ui.dnsEl.dataset.dnsKey = dnsKey;
			if (dnsList.length) {
				ui.dnsEl.replaceChildren.apply(ui.dnsEl, dnsList.map(function(ip) {
					var chip = el('button', 'mf-dns-chip mf-ip-toggle', ipHidden ? maskIpValue(ip) : ip);
					chip.type = 'button';
					chip.title = ipHidden ? '点击显示 IP' : '点击隐藏 IP';
					chip.onclick = toggleIpHidden;
					return chip;
				}));
			} else {
				ui.dnsEl.replaceChildren(el('span', 'mf-row-val is-muted', '—'));
			}
		}
		var v6Addr = (activeWan && activeWan.ipv6_addr) || null;
		var v6Prefix = (activeWan && activeWan.ipv6_prefix) || null;
		var v6Primary = v6Addr || v6Prefix || (activeWan && activeWan.ipv6) || null;
		var v6Ok = !!(wanUp && v6Primary);
		ui.ipv6StatusEl.className = 'mf-badge-sm mf-proto-status ' + (v6Ok ? 'ok' : 'danger');
		setText(ui.ipv6StatusEl, v6Ok ? '正常' : '异常');
		ui.ipv6StatusEl.title = v6Ok ? 'IPv6 连接正常' : 'IPv6 未连接或未获取地址';
		var v6Key = (v6Primary || '') + '|' + (v6Prefix || '');
		if (ui.ipv6El.dataset.v6Key !== v6Key) {
			ui.ipv6El.dataset.v6Key = v6Key;
			if (v6Primary) {
				var addrBtn = el('button', 'mf-ipv6-addr', v6Primary);
				addrBtn.type = 'button';
				addrBtn.title = '点击复制 IPv6 地址';
				addrBtn.onclick = function() {
					copyText(v6Primary).then(function(ok) {
						if (!ok) return;
						var orig = v6Primary;
						addrBtn.classList.add('is-copied');
						setText(addrBtn, '已复制 ✓');
						setTimeout(function() {
							addrBtn.classList.remove('is-copied');
							setText(addrBtn, orig);
						}, 1400);
					});
				};
				var nodes = [addrBtn];
				if (v6Prefix && v6Prefix !== v6Primary) {
					var prefBtn = el('button', 'mf-ipv6-prefix', 'PD ' + v6Prefix);
					prefBtn.type = 'button';
					prefBtn.title = '点击复制 IPv6 PD 前缀';
					prefBtn.onclick = function() {
						copyText(v6Prefix).then(function(ok) {
							if (!ok) return;
							var origP = 'PD ' + v6Prefix;
							prefBtn.classList.add('is-copied');
							setText(prefBtn, '已复制前缀 ✓');
							setTimeout(function() {
								prefBtn.classList.remove('is-copied');
								setText(prefBtn, origP);
							}, 1400);
						});
					};
					nodes.push(prefBtn);
				}
				ui.ipv6El.replaceChildren.apply(ui.ipv6El, nodes);
			} else {
				ui.ipv6El.replaceChildren(el('span', 'mf-row-val is-muted', '未获取地址'));
			}
		}

		if (s.pon && s.pon.device) {
			var pon = s.pon;
			var ponStateCls = pon.registered ? 'ok' : (pon.optical_signal ? 'warn' : 'danger');
			var ponNodes = [el('span', 'mf-badge-sm ' + ponStateCls, pon.state_label || (pon.registered ? '已注册' : '未注册'))];
			var rxOk = typeof pon.rx_power === 'number';
			var txOk = typeof pon.tx_power === 'number';
			if (rxOk || txOk) {
				var pParts = [];
				if (rxOk) pParts.push('收 ' + (pon.rx_power > 0 ? '+' : '') + pon.rx_power.toFixed(1));
				if (txOk) pParts.push('发 ' + (pon.tx_power > 0 ? '+' : '') + pon.tx_power.toFixed(1));
				var pCls = 'mf-pon-power';
				if (rxOk && (pon.rx_power < -27 || pon.rx_power > -6)) pCls += ' is-danger';
				else if (rxOk && (pon.rx_power < -24 || pon.rx_power > -8)) pCls += ' is-warn';
				ponNodes.push(el('span', pCls, pParts.join(' / ') + ' dBm'));
			}
			ui.ponValEl.replaceChildren.apply(ui.ponValEl, ponNodes);
			var ponTips = [];
			if (pon.mode_label) ponTips.push('制式: ' + pon.mode_label);
			if (rxOk) ponTips.push('收光功率: ' + pon.rx_power.toFixed(2) + ' dBm');
			if (txOk) ponTips.push('发光功率: ' + pon.tx_power.toFixed(2) + ' dBm');
			if (typeof pon.temperature === 'number') ponTips.push('模块温度: ' + pon.temperature.toFixed(1) + '℃');
			if (typeof pon.voltage === 'number') ponTips.push('供电电压: ' + pon.voltage.toFixed(2) + ' V');
			if (typeof pon.tx_bias === 'number') ponTips.push('偏置电流: ' + pon.tx_bias.toFixed(1) + ' mA');
			if (pon.llid != null) ponTips.push('LLID: ' + pon.llid);
			if (pon.bridge) ponTips.push('桥接: ' + pon.bridge);
			ui.ponRowEl.title = ponTips.join(' · ');
			ui.ponRowEl.style.display = '';
		} else {
			ui.ponRowEl.style.display = 'none';
		}

		var status = core.ipStatus(activeWan, activeNat, s.time);
		ui.pubIpEl.title = status.text + ((activeNat && activeNat.public_ip) ? (' · ' + (ipHidden ? '点击显示 IP' : '点击隐藏 IP')) : '');

		var acc = s.accounting || {};
		var periodLabel = acc.period || '本月';
		setText(ui.periodBtnMonth, periodLabel);
		ui.periodBtnMonth.classList.toggle('is-active', trafficPeriodMode === 'period');
		ui.periodBtnToday.classList.toggle('is-active', trafficPeriodMode === 'today');
		setText(ui.totalColTh, (trafficPeriodMode === 'today' ? '今日' : periodLabel) + '流量');

		var totals = acc.totals || {};
		var todayTotals = acc.today || {};
		var dailyDates = (acc.daily && acc.daily.dates) || [];
		var dailyByMac = (acc.daily && acc.daily.by_mac) || {};
		var deviceRates = resolveDeviceRates(s);

		function wrapClientItem(client, isOff) {
			var t = totals[client.mac];
			var todayT = todayTotals[client.mac] || { rx: 0, tx: 0 };
			var r = isOff ? {} : (deviceRates[client.mac] || {});
			return {
				client: client,
				t: t,
				todayT: todayT,
				nowSec: s.time,
				periodLabel: periodLabel,
				dailyDates: dailyDates,
				dailySeries: dailyByMac[client.mac] || [],
				rx: r.rx,
				tx: r.tx,
				history: r.h || []
			};
		}

		function itemTrafficBytes(item) {
			return trafficPeriodMode === 'today'
				? (item.todayT.rx + item.todayT.tx)
				: (item.t ? (item.t.rx + item.t.tx) : 0);
		}
		function compareClientName(a, b) {
			var na = String((a.client && a.client.name) || '').toLowerCase();
			var nb = String((b.client && b.client.name) || '').toLowerCase();
			if (na !== nb) return na < nb ? -1 : 1;
			var ia = String((a.client && a.client.ip) || '');
			var ib = String((b.client && b.client.ip) || '');
			return ia < ib ? -1 : (ia > ib ? 1 : 0);
		}

		var IDLE_RATE_FLOOR = 10240;
		var onlineList = (s.clients || []).map(function(c) { return wrapClientItem(c, false); }).sort(function(a, b) {
			if (clientSortMode === 'name')
				return compareClientName(a, b);
			if (clientSortMode === 'traffic') {
				var td = itemTrafficBytes(b) - itemTrafficBytes(a);
				return td !== 0 ? td : compareClientName(a, b);
			}
			var ra = (a.rx || 0) + (a.tx || 0);
			var rb = (b.rx || 0) + (b.tx || 0);
			var effA = ra >= IDLE_RATE_FLOOR ? ra : 0;
			var effB = rb >= IDLE_RATE_FLOOR ? rb : 0;
			if (effB !== effA)
				return effB - effA;
			var diffT = itemTrafficBytes(b) - itemTrafficBytes(a);
			return diffT !== 0 ? diffT : compareClientName(a, b);
		});

		var offlineList = (s.offline_clients || []).map(function(c) { return wrapClientItem(c, true); });
		allDeviceList = onlineList.concat(offlineList);

		setText(ui.tabOnlineBtn, '在线 ' + onlineList.length);
		setText(ui.tabOfflineBtn, '离线 ' + offlineList.length);
		ui.tabOnlineBtn.classList.toggle('is-active', clientTabMode === 'online');
		ui.tabOfflineBtn.classList.toggle('is-active', clientTabMode === 'offline');
		Object.keys(ui.sortBtns).forEach(function(k) {
			ui.sortBtns[k].btn.classList.toggle('is-active', clientSortMode === k);
		});
		if (ui.sortBtns[clientSortMode])
			setText(ui.sortLabelEl, ui.sortBtns[clientSortMode].shortLabel);

		var isOfflineTab = clientTabMode === 'offline';
		ui.sortWrap.style.display = isOfflineTab ? 'none' : '';
		if (ui.offlineDeleteBtn) {
			var canClearOffline = isOfflineTab && offlineList.length > 0 && typeof api.offlineClear === 'function';
			ui.offlineDeleteBtn.style.display = canClearOffline ? '' : 'none';
			ui.offlineDeleteBtn.disabled = offlineClearing;
		}
		var activeList = isOfflineTab ? offlineList : onlineList;
		if (!isOfflineTab && wifiFilter) {
			activeList = onlineList.filter(function(item) {
				var w = item.client && item.client.wireless;
				if (!w) return false;
				if (wifiFilter.device && w.device)
					return w.device === wifiFilter.device;
				if (wifiFilter.ssid && w.ssid)
					return w.ssid === wifiFilter.ssid && (!wifiFilter.band || w.band === wifiFilter.band);
				return !wifiFilter.band || w.band === wifiFilter.band;
			});
			var wfBand = wifiFilter.band === '6 GHz' ? '6G' : (wifiFilter.band === '5 GHz' ? '5G' : '2.4G');
			setText(ui.wifiFilterText, '当前仅显示连入 ' + (wifiFilter.ssid || wifiFilter.device) + ' (' + wfBand + ') 的 ' + activeList.length + ' 台设备');
			ui.wifiFilterBar.style.display = '';
		} else {
			ui.wifiFilterBar.style.display = 'none';
		}
		var clientSearchRaw = clientSearchQuery.trim();
		if (clientSearchRaw) {
			activeList = activeList.filter(function(item) { return clientMatchesSearch(item, clientSearchRaw); });
		}
		setText(ui.clientSearchCountEl, clientSearchRaw ? (activeList.length + ' 台匹配') : '');
		ui.clientSearchCountEl.style.display = clientSearchRaw ? '' : 'none';
		ui.clientSearchClear.style.display = clientSearchRaw ? '' : 'none';
		var acctAvail = !!(s.accounting && s.accounting.available);
		updateDevicesTable(activeList, isOfflineTab, s.time, acctAvail);
		setText(ui.emptyClientsEl, clientSearchRaw
			? ('未找到匹配“' + clientSearchRaw + '”的' + (isOfflineTab ? '离线' : '在线') + '客户端')
			: (isOfflineTab ? '暂无离线客户端记录' : (wifiFilter ? '该无线网络下暂无在线设备' : '暂无在线客户端')));
		ui.emptyClientsEl.style.display = activeList.length ? 'none' : '';
		ui.nlbwNoticeEl.style.display = (s.accounting && s.accounting.available) ? 'none' : '';
		var offFeat = (s.features && s.features.offload) || {};
		var hasBypassAccel = offFeat.mode === 'hw' || offFeat.mode === 'sfe' || !!offFeat.hw_flows;
		if (hasBypassAccel && !ui.isOffloadDismissed()) {
			var accelName = offFeat.mode === 'sfe' ? 'SFE 快速转发' : '硬件流卸载';
			setText(ui.offloadNoticeText, '已开启' + accelName + '，部分加速流量可能绕过内核统计，导致实时速率或单设备流量偏低/偏高。');
			ui.offloadNoticeEl.style.display = '';
		} else {
			ui.offloadNoticeEl.style.display = 'none';
		}

		var prev = s._previous || null;
		var cpuVal = core.cpu(s.cpu, prev && prev.cpu);
		if (cpuVal == null && s.cpu_percent != null)
			cpuVal = s.cpu_percent;
		setNumText(ui.cpuPctEl, cpuVal == null ? '—' : cpuVal.toFixed(0) + '%');
		var activeSegs = cpuVal == null ? 0 : Math.max(cpuVal > 0 ? 1 : 0, Math.round((cpuVal / 100) * ui.cpuSegs.length));
		var cpuTone = cpuVal >= 80 ? 'danger' : (cpuVal >= 60 ? 'warn' : 'down');
		ui.cpuSegs.forEach(function(seg, idx) {
			seg.className = 'mf-cpu-seg' + (idx < activeSegs ? (' is-on tone-' + cpuTone) : '');
		});
		var cpuSpecParts = [];
		if (s.cpu_cores) cpuSpecParts.push(s.cpu_cores + ' 核');
		if (s.cpu_freq_mhz) {
			cpuSpecParts.push(s.cpu_freq_mhz >= 1000
				? (s.cpu_freq_mhz / 1000).toFixed(1) + ' GHz'
				: s.cpu_freq_mhz + ' MHz');
		}
		setText(ui.cpuSpecEl, cpuSpecParts.join(' · ') || '—');

		function formatUsedTotal(used, total) {
			if (used == null || total == null)
				return '—';
			var uStr = core.bytes(used);
			var tStr = core.bytes(total);
			var um = /^([0-9.]+)\s*(\S+)$/.exec(uStr);
			var tm = /^([0-9.]+)\s*(\S+)$/.exec(tStr);
			if (um && tm && um[2] === tm[2])
				return um[1] + ' / ' + tm[1] + ' ' + tm[2];
			return uStr + ' / ' + tStr;
		}

		var memory = s.memory || {};
		var memAvail = memory.available == null ? memory.free : memory.available;
		var memUsedBytes = memory.total && memAvail != null ? Math.max(0, memory.total - memAvail) : null;
		var memPct = (memory.total && memUsedBytes != null) ? (memUsedBytes / memory.total) * 100 : null;
		setNumText(ui.memPctEl, memPct == null ? '—' : memPct.toFixed(0) + '%');
		ui.memBarFill.style.width = memPct == null ? '0%' : Math.min(100, memPct).toFixed(1) + '%';
		ui.memBarFill.className = 'mf-bar-fill ' + (memPct >= 85 ? 'mf-bar-danger' : (memPct >= 70 ? 'mf-bar-warn' : 'mf-bar-down'));
		setText(ui.memDetailEl, formatUsedTotal(memUsedBytes, memory.total));
		if (memUsedBytes != null && memory.total)
			ui.memDetailEl.title = '已用 ' + core.bytes(memUsedBytes) + ' · 可用 ' + core.bytes(memAvail) + ' · 总计 ' + core.bytes(memory.total);

		var storage = s.storage;
		var availBytes = storage ? storage.bavail * storage.frsize : null;
		var totalBytes = (storage && storage.btotal) ? storage.btotal * storage.frsize : null;
		var usedStorageBytes = (totalBytes != null && availBytes != null) ? Math.max(0, totalBytes - availBytes) : null;
		var storageLow = availBytes != null && availBytes < 2 * 1048576;
		var usedStoragePct = (totalBytes && usedStorageBytes != null)
			? Math.min(100, Math.max(2, (usedStorageBytes / totalBytes) * 100))
			: null;
		setNumText(ui.storagePctEl, usedStoragePct != null ? usedStoragePct.toFixed(0) + '%' : '—');
		ui.storageFill.style.width = usedStoragePct != null ? usedStoragePct.toFixed(1) + '%' : '0%';
		ui.storageFill.className = 'mf-bar-fill ' + (storageLow ? 'mf-bar-danger' : (usedStoragePct >= 80 ? 'mf-bar-warn' : 'mf-bar-down'));
		var storageText = (usedStorageBytes != null && totalBytes)
			? (formatUsedTotal(usedStorageBytes, totalBytes) + (storageLow ? ' (空间不足)' : ''))
			: (availBytes != null ? ('剩余 ' + core.bytes(availBytes)) : '—');
		setText(ui.storageValEl, storageText);
		ui.storageValEl.className = 'mf-note mf-hw-right' + (storageLow ? ' is-warn' : '');
		if (usedStorageBytes != null && totalBytes)
			ui.storageValEl.title = '已用 ' + core.bytes(usedStorageBytes) + ' · 剩余 ' + core.bytes(availBytes) + ' · 总计 ' + core.bytes(totalBytes);

		var tempLayout = (s.settings && s.settings.temp_layout === 'stack') ? 'stack' : 'grid';
		var temps = s.temperatures || { cpu: s.temperature, wifi: null, wifi_details: [] };
		var tempNodes = [];
		function makeTempGauge(gridLabel, stackLabel, val, tip) {
			var lvl = val >= 75 ? 'danger' : (val >= 62 ? 'warn' : 'ok');
			var pct = Math.max(8, Math.min(100, ((val - 20) / 70) * 100));
			var fill = el('div', 'mf-temp-fill');
			fill.style.clipPath = 'inset(0 ' + (100 - pct).toFixed(1) + '% 0 0 round 999px)';
			var gauge;
			if (tempLayout === 'stack') {
				gauge = add(el('div', 'mf-temp-gauge tone-' + lvl), [
					el('strong', 'mf-temp-v', val.toFixed(1) + '℃'),
					add(el('div', 'mf-temp-track'), [fill]),
					el('span', 'mf-temp-k', stackLabel)
				]);
			} else {
				gauge = add(el('div', 'mf-temp-gauge tone-' + lvl), [
					add(el('div', 'mf-temp-g-head'), [
						el('span', 'mf-temp-k', gridLabel),
						el('strong', 'mf-temp-v', val.toFixed(1) + '℃')
					]),
					add(el('div', 'mf-temp-track'), [fill])
				]);
			}
			if (tip) gauge.title = tip;
			return gauge;
		}
		if (temps.cpu != null)
			tempNodes.push(makeTempGauge('CPU', 'CPU 核心', temps.cpu, 'CPU 传感器温度（健康区间 < 62℃）'));
		if (temps.wifi != null) {
			var wTip = (temps.wifi_details || []).map(function(d) {
				return d.band + ': ' + d.temp + '℃';
			}).join(' · ');
			tempNodes.push(makeTempGauge('Wi-Fi', 'Wi-Fi 射频', temps.wifi, (wTip ? (wTip + ' · ') : '') + '无线射频芯片温度'));
		} else if (temps.pon != null) {
			tempNodes.push(makeTempGauge('光模块', '光模块温度', temps.pon, 'PON 光模块传感器温度（健康区间 < 65℃）'));
		}
		if (!tempNodes.length)
			tempNodes.push(el('span', 'mf-note', '此设备未提供温度'));
		ui.hwCard.classList.toggle('is-temp-stack', tempLayout === 'stack');
		ui.tempGrid.className = 'mf-temp-grid' + (tempLayout === 'stack' ? ' is-stack' : (tempNodes.length <= 1 ? ' is-single' : ''));
		ui.tempGrid.replaceChildren.apply(ui.tempGrid, tempNodes);

		var feat = s.features || {};
		function makeFeatTile(title, valueText, stateCls, tip) {
			var tile = add(el('div', 'mf-feat-tile ' + stateCls), [
				el('span', 'mf-feat-k', title),
				add(el('div', 'mf-feat-v-row'), [
					el('i', 'mf-feat-dot'),
					el('span', 'mf-feat-v', valueText)
				])
			]);
			if (tip) tile.title = tip;
			return tile;
		}
		var off = feat.offload || {};
		var offLabelMap = { hw: '硬件加速', sfe: 'SFE 加速', sw: '软件卸载' };
		var offText = off.enabled ? (off.label || offLabelMap[off.mode] || '已开启') : '已关闭';
		var offCls = !off.enabled ? 'is-off' : (off.mode === 'hw' ? 'is-on' : 'is-warn');
		var cca = feat.congestion || {};
		var ccaAlgoRaw = cca.algo ? String(cca.algo).toLowerCase() : '';
		var ccaAlgo = ccaAlgoRaw ? ccaAlgoRaw.toUpperCase() : '未检测';
		var ccaText = cca.enabled ? (ccaAlgo + ' 加速') : (ccaAlgoRaw ? (ccaAlgo + ' 默认') : '未检测');
		var ccaCls = cca.enabled ? 'is-on' : (ccaAlgoRaw === 'cubic' ? 'is-info' : 'is-off');
		var fc = feat.fullcone || {};
		var fcOn = !!fc.enabled;
		var fcText = fcOn ? (
			fc.provider === 'flowcone' ? 'FlowCone' :
			fc.provider === 'einat' ? 'Einat' :
			'已开启') : '已关闭';
		var fcTip = fcOn ? (
			fc.provider === 'flowcone' ? 'FlowCone eBPF 全锥形 NAT 已开启' :
			fc.provider === 'einat' ? 'Einat eBPF 全锥形 NAT 已开启' :
			'全锥形 NAT 已开启') : '全锥形 NAT 当前已关闭';

		ui.featuresWrap.replaceChildren(
			makeFeatTile('流量加速', offText, offCls, off.mode === 'hw' ? ('已开启' + offText + '（最佳性能）') : (off.enabled ? ('当前为' + (off.label || offText) + '（软件加速，未开启硬件加速）') : '未开启硬件加速、SFE 或软件流量卸载')),
			makeFeatTile('拥塞控制', ccaText, ccaCls, cca.enabled ? ('已启用 ' + ccaAlgo + ' TCP 拥塞控制算法') : (ccaAlgoRaw ? ('当前使用内核默认算法 ' + ccaAlgo + '，未开启 BBR') : '未检测到 TCP 拥塞控制算法')),
			makeFeatTile('FullCone NAT', fcText, fcOn ? 'is-on' : 'is-off', fcTip)
		);
		ui.featuresWrap.style.display = '';

		updateRadios(s.radios);
		maybeLoadUrlSummary();
		if (ui.extLatRow)
			ui.extLatRow.style.display = typeof api.latencyProbe === 'function' ? '' : 'none';
		if (typeof api.latencyProbe === 'function' && !latencyState.loading && Date.now() - latencyState.last > 30000)
			refreshLatency(false);
		if (typeof api.behaviorGet === 'function' && !behaviorState.loading && Date.now() - behaviorState.last > 30000)
			queryBehavior(false);
		if (rateModal && rateModal.isOpen())
			rateModal.refresh();
	}

	function schedule(ms) {
		clearTimeout(timer);
		if (!stopped)
			timer = setTimeout(tick, ms);
	}

	async function tick() {
		if (stopped)
			return;
		if (busy) {
			refreshQueued = true;
			return;
		}
		if (document.hidden) {
			schedule(5000);
			return;
		}
		busy = true;
		var myEpoch = settingsEpoch;
		var t0 = Date.now();
		try {
			var askHistory = needHistory;
			var s = await api.snapshot(askHistory);
			if (myEpoch !== settingsEpoch)
				return;
			if (!s || !s.board || !s.wan)
				throw Error('数据接口不可用');
			errorText = '';
			s._previous = last;
			updateView(s);
			last = Object.assign({}, s, { _previous: null, history: null });
			lastTickTime = s.time || Math.floor(Date.now() / 1000);
			if (first && window.location && window.location.hash === '#settings') {
				if (window.history && window.history.replaceState)
					window.history.replaceState(null, '', window.location.pathname + window.location.search);
				if (settingsModal)
					settingsModal.open();
			}
			first = false;
		} catch (e) {
			if (myEpoch !== settingsEpoch)
				return;
			errorText = '数据更新失败：' + (e.message || e);
			if (latest) {
				updateView(latest);
			} else {
				root.replaceChildren(el('div', 'mf-notice warn', errorText));
			}
		} finally {
			busy = false;
			if (refreshQueued) {
				refreshQueued = false;
				schedule(80);
				return;
			}
			var elapsed = Math.max(0, Date.now() - t0);
			var nextMs = Math.max(4000, Math.min(12000, Math.round(elapsed * 2.5)));
			schedule(myEpoch !== settingsEpoch ? 80 : nextMs);
		}
	}

	root.appendChild(el('p', 'mf-note', '正在读取路由器数据…'));
	if (!urlPollTimer) {
		urlPollTimer = setInterval(function() {
			if (!stopped && !document.hidden)
				maybeLoadUrlSummary();
		}, 1000);
	}
	tick();
	return cleanup;
}

return baseclass.extend({ mount: mount });
