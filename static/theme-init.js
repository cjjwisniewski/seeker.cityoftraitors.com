(function () {
	const themeKey = 'color-theme';
	const cookieName = 'cot_theme';
	let storedTheme = null;
	try {
		const match = document.cookie.match(new RegExp('(?:^|; )' + cookieName + '=([^;]*)'));
		if (match) {
			const val = decodeURIComponent(match[1]);
			if (val === 'light' || val === 'dark' || val === 'system') {
				storedTheme = val;
			}
		}
	} catch {
		/* ignore cookie access errors */
	}
	if (!storedTheme) {
		try {
			storedTheme = localStorage.getItem(themeKey);
		} catch {
			/* ignore storage access errors */
		}
	}
	let themeToApply;

	if (storedTheme && ['light', 'dark'].includes(storedTheme)) {
		themeToApply = storedTheme;
	} else {
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		themeToApply = prefersDark ? 'dark' : 'light';
	}

	document.documentElement.setAttribute('data-theme', themeToApply);
})();
