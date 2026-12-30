(function() {
	var root = document.documentElement;
	var body = document.body;
	var card = document.getElementById('loginCard');
	if (!body || !body.classList.contains('mf-lamp-body') || !card)
		return;

	var params = new URLSearchParams(location.search);
	var form = document.getElementById('loginForm');
	var user = document.getElementById('luci_username');
	var pass = document.getElementById('luci_password');
	var userControl = document.getElementById('userControl');
	var passControl = document.getElementById('passControl');
	var loginError = document.getElementById('loginError');
	var eyeBtn = document.getElementById('eyeBtn');
	var eyeIcon = document.getElementById('eyeIcon');
	var loginBtn = document.getElementById('loginBtn');
	var loginBtnText = document.getElementById('loginBtnText');
	var statusText = document.getElementById('lampStatusText');
	var lampSvg = document.getElementById('lampSvg');
	var lampSwing = document.getElementById('lampSwing');
	var knob = document.getElementById('knobGroup');
	var cordPath = document.getElementById('cordPath');
	var cordHint = document.getElementById('cordHint');
	var lampFace = document.getElementById('lampFace');
	var pupilL = document.getElementById('pupilL');
	var pupilR = document.getElementById('pupilR');

	if (!form || !user || !pass || !lampSvg || !lampSwing || !knob || !cordPath || !lampFace)
		return;

	var loginBtnLabel = loginBtnText ? loginBtnText.textContent : '';
	var lampOn = false;
	var busy = false;
	var hue = parseInt(params.get('hue') || '', 10);
	if (isNaN(hue) || hue < 0 || hue > 360) hue = 196;
	var lastHue = hue;
	root.style.setProperty('--hue', hue);

	var faceTimer = null;
	var eyeOn = '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.8"/>';
	var eyeOff = '<path d="M3 3l18 18"/><path d="M10.6 6.1c.5-.1.9-.1 1.4-.1 6 0 9.5 6 9.5 6a17 17 0 0 1-2.7 3.4"/><path d="M6.4 6.7C3.9 8.4 2.5 12 2.5 12s3.5 6 9.5 6c1.7 0 3.2-.5 4.5-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.1 4.2"/>';

	var starsHost = document.getElementById('stars');
	if (starsHost) {
		for (var i = 0; i < 74; i++) {
			var s = document.createElement('span');
			s.className = 'star';
			s.style.left = (Math.random() * 100) + '%';
			s.style.top = (Math.random() * 100) + '%';
			s.style.opacity = (0.2 + Math.random() * 0.55).toFixed(2);
			s.style.animationDelay = (-Math.random() * 5).toFixed(2) + 's';
			s.style.animationDuration = (3.6 + Math.random() * 3.4).toFixed(2) + 's';
			if (Math.random() > 0.74) {
				s.style.width = '3px';
				s.style.height = '3px';
			}
			starsHost.appendChild(s);
		}
	}

	function setFace(mood) {
		clearTimeout(faceTimer);
		lampFace.classList.remove('is-sad', 'is-happy');
		if (mood)
			lampFace.classList.add(mood === 'sad' ? 'is-sad' : 'is-happy');
	}

	function enableForm(on) {
		user.disabled = !on;
		pass.disabled = !on;
		if (eyeBtn) eyeBtn.disabled = !on;
		if (loginBtn) loginBtn.disabled = !on || busy;
	}

	function resetEye() {
		if (!eyeBtn || !eyeIcon || pass.type === 'password')
			return;
		pass.type = 'password';
		eyeBtn.setAttribute('aria-pressed', 'false');
		eyeBtn.setAttribute('aria-label', '显示密码');
		eyeIcon.innerHTML = eyeOn;
	}

	function setLamp(on, silent, forcedHue) {
		lampOn = on;
		if (root.getAttribute('data-on') === String(on) && silent)
			return;
		if (on) {
			if (typeof forcedHue === 'number') {
				hue = forcedHue;
			} else if (!silent) {
				var next = Math.floor(Math.random() * 360);
				if (Math.abs(next - lastHue) < 55) next = (next + 128) % 360;
				hue = next;
			}
			lastHue = hue;
			root.style.setProperty('--hue', hue);
			root.setAttribute('data-on', 'true');
			if (statusText) statusText.textContent = '灯亮着';
			knob.setAttribute('aria-label', '往下拉灯绳关灯');
			setFace('');
		} else {
			root.setAttribute('data-on', 'false');
			if (statusText) statusText.textContent = '灯已熄灭';
			knob.setAttribute('aria-label', '往下拉灯绳开灯');
			setFace('');
			resetEye();
			if (document.activeElement && document.activeElement.blur)
				document.activeElement.blur();
		}
		enableForm(on);
		if (!silent) {
			lampSwing.classList.remove('is-swinging');
			void lampSwing.offsetWidth;
			lampSwing.classList.add('is-swinging');
		}
		if (on && !silent) {
			setTimeout(function() {
				if (lampOn && !busy && document.activeElement !== user)
					pass.focus({ preventScroll: true });
			}, 360);
		}
	}

	function toggleLamp() {
		setLamp(!lampOn);
	}

	function renderCord(dyPx) {
		var scale = lampSvg.getBoundingClientRect().width / 360 || 1;
		var dy = dyPx / scale;
		knob.style.transform = 'translateY(' + dyPx + 'px)';
		var endY = 320 + dy;
		var ctrlY1 = 204 + (endY - 204) * 0.42;
		var ctrlY2 = endY - 34;
		cordPath.setAttribute('d', 'M250 204 C 244 ' + ctrlY1.toFixed(1) + ', 230 ' + ctrlY2.toFixed(1) + ', 230 ' + endY.toFixed(1));
		if (cordHint) {
			cordHint.style.transform = 'translateY(' + (dyPx * 0.5) + 'px)';
			cordHint.style.opacity = lampOn ? '0.18' : String(Math.max(0.12, 0.46 - dyPx / 340));
		}
	}

	var drag = { active: false, startY: 0, dy: 0, moved: false, pid: null };
	knob.addEventListener('pointerdown', function(ev) {
		if (ev.button !== undefined && ev.button !== 0)
			return;
		ev.preventDefault();
		drag.active = true;
		drag.startY = ev.clientY;
		drag.dy = 0;
		drag.moved = false;
		drag.pid = ev.pointerId;
		knob.style.transition = 'none';
		cordPath.style.transition = 'none';
		try { knob.setPointerCapture(ev.pointerId); } catch (e) {}
	});
	window.addEventListener('pointermove', function(ev) {
		if (!drag.active)
			return;
		var dy = Math.max(0, Math.min(112, ev.clientY - drag.startY));
		if (dy > 6)
			drag.moved = true;
		drag.dy = dy;
		renderCord(dy);
	});
	function endDrag(ev) {
		if (!drag.active)
			return;
		drag.active = false;
		try { knob.releasePointerCapture(drag.pid); } catch (e) {}
		var pulled = drag.dy;
		knob.style.transition = 'transform 0.5s cubic-bezier(0.2, 1.4, 0.32, 1)';
		cordPath.style.transition = 'd 0.5s cubic-bezier(0.2, 1, 0.3, 1)';
		if (cordHint)
			cordHint.style.transition = 'transform 0.4s ease, opacity 0.4s ease';
		renderCord(0);
		if (cordHint) {
			cordHint.style.transform = '';
			cordHint.style.opacity = '';
		}
		setTimeout(function() { if (cordHint) cordHint.style.transition = ''; }, 450);
		if (pulled >= 24 || (pulled < 8 && !drag.moved && ev.type === 'pointerup'))
			toggleLamp();
	}
	window.addEventListener('pointerup', endDrag);
	window.addEventListener('pointercancel', function() {
		if (!drag.active)
			return;
		drag.active = false;
		drag.dy = 0;
		knob.style.transition = 'transform 0.45s cubic-bezier(0.2, 1.3, 0.32, 1)';
		cordPath.style.transition = 'd 0.45s ease';
		renderCord(0);
		if (cordHint) {
			cordHint.style.transform = '';
			cordHint.style.opacity = '';
		}
	});
	knob.addEventListener('keydown', function(ev) {
		if (ev.key === 'Enter' || ev.key === ' ') {
			ev.preventDefault();
			toggleLamp();
		}
	});
	window.addEventListener('keydown', function(ev) {
		if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey)
			return;
		var tag = (ev.target && ev.target.tagName) || '';
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT')
			return;
		if (ev.key === 'l' || ev.key === 'L')
			toggleLamp();
	});

	var gazeX = 0, gazeY = 0, gazeTX = 0, gazeTY = 0;
	function updateGaze() {
		gazeX += (gazeTX - gazeX) * 0.16;
		gazeY += (gazeTY - gazeY) * 0.16;
		if (pupilL) {
			pupilL.setAttribute('cx', (154 + gazeX * 3.4).toFixed(2));
			pupilL.setAttribute('cy', (142 + gazeY * 2.8).toFixed(2));
		}
		if (pupilR) {
			pupilR.setAttribute('cx', (206 + gazeX * 3.4).toFixed(2));
			pupilR.setAttribute('cy', (142 + gazeY * 2.8).toFixed(2));
		}
		requestAnimationFrame(updateGaze);
	}
	updateGaze();
	window.addEventListener('pointermove', function(ev) {
		var r = card.getBoundingClientRect();
		card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
		card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
		if (pass === document.activeElement) {
			gazeTX = 0.9; gazeTY = 0.3;
			return;
		}
		var lr = lampSvg.getBoundingClientRect();
		var cx = lr.left + lr.width * 0.5;
		var cy = lr.top + lr.height * 0.32;
		gazeTX = Math.max(-1, Math.min(1, (ev.clientX - cx) / (window.innerWidth * 0.4)));
		gazeTY = Math.max(-1, Math.min(1, (ev.clientY - cy) / (window.innerHeight * 0.4)));
	}, { passive: true });
	pass.addEventListener('focus', function() { gazeTX = 0.9; gazeTY = 0.3; });
	pass.addEventListener('blur', function() { gazeTX = 0; gazeTY = 0; });

	function blink() {
		if (!lampOn)
			return;
		lampFace.classList.add('is-blinking');
		setTimeout(function() { lampFace.classList.remove('is-blinking'); }, 130);
	}
	setInterval(function() {
		if (Math.random() > 0.35)
			blink();
	}, 3600);

	function clearError() {
		if (loginError) loginError.classList.remove('is-show');
		if (userControl) userControl.classList.remove('is-invalid');
		if (passControl) passControl.classList.remove('is-invalid');
		setFace('');
	}

	function showLoginError(focusPass) {
		if (loginError) loginError.classList.add('is-show');
		if (userControl) userControl.classList.add('is-invalid');
		if (passControl) passControl.classList.add('is-invalid');
		card.classList.remove('shake');
		void card.offsetWidth;
		card.classList.add('shake');
		setFace('sad');
		faceTimer = setTimeout(function() { setFace(''); }, 1600);
		if (focusPass) {
			pass.value = '';
			pass.focus({ preventScroll: true });
		}
	}

	if (eyeBtn) {
		eyeBtn.addEventListener('click', function() {
			var show = pass.type === 'password';
			pass.type = show ? 'text' : 'password';
			eyeBtn.setAttribute('aria-pressed', show ? 'true' : 'false');
			eyeBtn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
			if (eyeIcon) eyeIcon.innerHTML = show ? eyeOff : eyeOn;
			pass.focus();
		});
	}
	user.addEventListener('input', clearError);
	pass.addEventListener('input', clearError);

	form.addEventListener('submit', function(ev) {
		if (busy || !lampOn) {
			ev.preventDefault();
			return;
		}
		clearError();
		busy = true;
		if (loginBtn) {
			loginBtn.classList.add('is-loading');
			loginBtn.disabled = true;
		}
		if (loginBtnText) loginBtnText.textContent = '正在登录…';
	});
	window.addEventListener('pageshow', function(ev) {
		if (!ev.persisted)
			return;
		busy = false;
		if (loginBtn) {
			loginBtn.classList.remove('is-loading');
			loginBtn.disabled = !lampOn;
		}
		if (loginBtnText) loginBtnText.textContent = loginBtnLabel;
	});

	var hasError = body.getAttribute('data-fuser') === '1';
	if (hasError) {
		setLamp(true, true, 196);
		if (loginError) loginError.classList.add('is-show');
		if (userControl) userControl.classList.add('is-invalid');
		if (passControl) passControl.classList.add('is-invalid');
		setFace('sad');
		faceTimer = setTimeout(function() { setFace(''); }, 1800);
		setTimeout(function() { pass.focus({ preventScroll: true }); }, 380);
	} else if (/[?&]on=1(?:&|$)/.test(location.search)) {
		setLamp(true, true, 196);
	} else {
		setLamp(false, true, 196);
	}
})();