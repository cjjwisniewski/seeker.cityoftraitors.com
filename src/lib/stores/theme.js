import { get, writable } from 'svelte/store';
import { browser } from '$app/environment';

const THEME_KEY = 'color-theme';
const COOKIE_NAME = 'cot_theme';

const readThemeCookie = () => {
	if (!browser) return null;
	try {
		const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
		if (match) {
			const val = decodeURIComponent(match[1]);
			if (val === 'light' || val === 'dark' || val === 'system') {
				return val;
			}
		}
	} catch {
		/* ignore cookie access errors */
	}
	return null;
};

const writeThemeCookie = (value) => {
	if (!browser) return;
	try {
		const host = window.location.hostname;
		const domainAttr =
			host === 'cityoftraitors.com' || host.endsWith('.cityoftraitors.com')
				? '; Domain=.cityoftraitors.com'
				: '';
		const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
		document.cookie = `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${domainAttr}${secureAttr}`;
	} catch {
		/* ignore cookie access errors */
	}
};

// Helper function to apply the theme attribute
const applyTheme = (theme) => {
	if (!browser) return; // Guard against server-side execution

	const root = document.documentElement;
	if (theme === 'system') {
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
	} else {
		root.setAttribute('data-theme', theme);
	}
};

const hasPersistedThemePreference = () => {
	if (!browser) return false;
	if (readThemeCookie()) return true;
	try {
		const storedTheme = localStorage.getItem(THEME_KEY);
		return Boolean(storedTheme && ['light', 'dark', 'system'].includes(storedTheme));
	} catch {
		return false;
	}
};

// Get the initial theme value
const getInitialTheme = () => {
	if (!browser) return 'system'; // Default to system on server
	const fromCookie = readThemeCookie();
	if (fromCookie) return fromCookie;
	try {
		const storedTheme = localStorage.getItem(THEME_KEY);
		if (storedTheme && ['light', 'dark', 'system'].includes(storedTheme)) {
			return storedTheme;
		}
	} catch {
		/* ignore storage access errors */
	}
	return 'system'; // Default to system if nothing stored or invalid
};

const hadInitialPreference = hasPersistedThemePreference();
const initialTheme = getInitialTheme();

// Create the writable store
const theme = writable(initialTheme);

// Update localStorage, shared cookie, and apply theme attribute when the store changes
if (browser) {
	let isInitialSubscription = true;
	theme.subscribe((value) => {
		const shouldPersist = !isInitialSubscription || hadInitialPreference;
		isInitialSubscription = false;
		if (shouldPersist) {
			try {
				if (value === 'system') {
					localStorage.removeItem(THEME_KEY);
				} else {
					localStorage.setItem(THEME_KEY, value);
				}
			} catch {
				/* ignore storage access errors */
			}
			writeThemeCookie(value);
		}
		applyTheme(value);
	});

	// Listen for system theme changes if the current setting is 'system'
	window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
		if (get(theme) === 'system') {
			applyTheme('system');
		}
	});

	// Apply initial theme on load
	applyTheme(initialTheme);
}

export default theme;
