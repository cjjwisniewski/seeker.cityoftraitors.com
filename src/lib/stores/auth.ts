import { writable, get } from 'svelte/store';
import { browser } from '$app/environment';
import * as publicEnv from '$env/static/public';
import { createDemoUser, DEFAULT_DEMO_SETTINGS, DEMO_STORAGE_KEYS } from '$lib/demo/demoConstants';
import type { DemoUserSettings } from '$lib/demo/demoTypes';
import { clearCatalogCache } from '$lib/utils/catalogApi';

// Define the shape of the user object
interface User {
	id: string;
	discordId?: string;
	username: string;
	globalName?: string;
	global_name?: string;
	discriminator?: string;
	avatar?: string | null;
	roles?: string[]; // Add roles if your user info endpoint returns them
	isAdmin?: boolean;
	membershipTier?: string;
	scanningPaused?: boolean;
	settings?: {
		stockAlertEnabled?: boolean;
		stockDigestEnabled?: boolean;
		stockDigestHourUtc?: number;
		priceDropAlertEnabled?: boolean;
		priceDropThreshold?: number;
		preferredLanguage?: string;
		preferredFinish?: string;
		minCondition?: string;
		membershipTier?: string;
		marketplaceCardtraderEnabled?: boolean;
		marketplaceTcgplayerEnabled?: boolean;
		marketplaceEbayEnabled?: boolean;
		marketplaceManapoolEnabled?: boolean;
		marketplaceCardkingdomEnabled?: boolean;
		marketplaceHimarketEnabled?: boolean;
		marketplaceHareruyaEnabled?: boolean;
		marketplaceRutenEnabled?: boolean;
		marketplaceCardmarketEnabled?: boolean;
	};
}

interface AuthState {
	isAuthenticated: boolean;
	token: string | null;
	user: User | null;
	isLoading: boolean;
	intendedPath: string | null;
	isDemo: boolean;
}

// Use environment variables for Azure Function URLs
const LOGIN_URL = import.meta.env.VITE_LOGIN_URL;
const LOGOUT_URL =
	import.meta.env.VITE_LOGOUT_URL ||
	(publicEnv as Record<string, string | undefined>).PUBLIC_LOGOUT_ENDPOINT ||
	'https://seeker.azure-api.net/auth/logout';
const USER_INFO_URL = import.meta.env.VITE_USER_INFO_URL;
const ADMIN_ROLE_ID = '1352632325640294411';

function normalizeUser(user: User | null, isDemo = false): User | null {
	if (!user) return null;
	const isBanned = String(user.membershipTier || '').toLowerCase() === 'banned';
	return {
		...user,
		isAdmin:
			!isDemo &&
			!isBanned &&
			(Boolean(user.isAdmin) || (Array.isArray(user.roles) && user.roles.includes(ADMIN_ROLE_ID)))
	};
}

function safeStorageGet(key: string): string | null {
	if (!browser) return null;
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function safeStorageSet(key: string, value: string): void {
	if (!browser) return;
	try {
		localStorage.setItem(key, value);
	} catch {
		/* ignore storage quota / privacy mode errors */
	}
}

function safeStorageRemove(key: string): void {
	if (!browser) return;
	try {
		localStorage.removeItem(key);
	} catch {
		/* ignore storage access errors */
	}
}

const createAuthStore = () => {
	const initialToken = safeStorageGet('authToken');

	const { subscribe, set, update } = writable<AuthState>({
		isAuthenticated: !!initialToken,
		token: initialToken,
		user: null,
		isLoading: true,
		intendedPath: null,
		isDemo: false
	});

	let isInitializing = false; // Prevent concurrent initializations
	let initPromise: Promise<void> | null = null;
	let profileRefreshPromise: Promise<void> | null = null;
	let profileVerified = false;
	let storageListenerRegistered = false;

	// Function to parse user info from JWT payload
	function parseJwt(token: string): User | null {
		try {
			const base64Url = token.split('.')[1];
			const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
			const jsonPayload = decodeURIComponent(
				window
					.atob(base64)
					.split('')
					.map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
					.join('')
			);

			const payload = JSON.parse(jsonPayload);

			// Check expiration
			if (payload.exp && Date.now() >= payload.exp * 1000) {
				console.warn('JWT has expired.');
				return null;
			}

			const safeRoles = Array.isArray(payload.roles)
				? payload.roles.filter((r: string) => r !== ADMIN_ROLE_ID)
				: [];
			return {
				id: payload.id,
				username: payload.username,
				avatar: payload.avatar,
				roles: safeRoles,
				isAdmin: false
			};
		} catch (e) {
			console.error('Invalid token format:', e);
			return null;
		}
	}

	function getCachedUser(expectedUserId?: string): User | null {
		if (!browser) return null;
		try {
			const raw = safeStorageGet('cachedUserInfo');
			if (!raw) return null;
			const parsed = normalizeUser(JSON.parse(raw));
			if (expectedUserId && parsed && parsed.id !== expectedUserId) {
				return null;
			}
			// Never trust cached admin status or cached ADMIN_ROLE_ID before /userinfo verifies it
			return parsed
				? {
						...parsed,
						isAdmin: false,
						roles: Array.isArray(parsed.roles)
							? parsed.roles.filter((r) => r !== ADMIN_ROLE_ID)
							: undefined
					}
				: null;
		} catch {
			return null;
		}
	}

	// Function to fetch the full user profile including settings from the API
	async function fetchUserInfo(token: string): Promise<User | null> {
		if (!USER_INFO_URL) {
			console.warn('AuthStore: VITE_USER_INFO_URL not set, falling back to JWT payload.');
			return parseJwt(token);
		}

		try {
			const response = await fetch(USER_INFO_URL, {
				headers: { Authorization: `Bearer ${token}` }
			});

			if (response.ok) {
				const data = await response.json();
				return normalizeUser(data);
			} else if (response.status === 401 || response.status === 403) {
				console.warn(`AuthStore: Session rejected by API (Status: ${response.status}).`);
				return null;
			} else {
				console.error(
					`AuthStore: API error fetching user info (Status: ${response.status}). Preserving cached profile if available.`
				);
				const jwtUser = parseJwt(token);
				const cached = getCachedUser(jwtUser?.id);
				return cached || jwtUser;
			}
		} catch (error) {
			console.error(
				'AuthStore: Network error fetching user info. Preserving cached profile if available:',
				error
			);
			const jwtUser = parseJwt(token);
			const cached = getCachedUser(jwtUser?.id);
			return cached || jwtUser;
		}
	}

	// Function to clear auth state and localStorage
	function clearAuthData() {
		profileVerified = false;
		profileRefreshPromise = null;
		safeStorageRemove('authToken');
		safeStorageRemove('cachedUserInfo');
		safeStorageRemove(DEMO_STORAGE_KEYS.ACTIVE);
		clearCatalogCache();
		set({
			isAuthenticated: false,
			token: null,
			user: null,
			isLoading: false,
			intendedPath: null,
			isDemo: false
		});
	}

	function setAuthData(token: string, user: User | null) {
		const normalizedUser = normalizeUser(user, false);
		safeStorageRemove(DEMO_STORAGE_KEYS.ACTIVE);
		if (normalizedUser) {
			safeStorageSet('cachedUserInfo', JSON.stringify(normalizedUser));
		}
		safeStorageSet('authToken', token);
		// Keep existing intendedPath when setting auth data
		update((state) => ({
			...state,
			isAuthenticated: true,
			token: token,
			user: normalizedUser,
			isLoading: false,
			isDemo: false
		}));
	}

	function readDemoSettingsSync(): DemoUserSettings {
		const raw = safeStorageGet(DEMO_STORAGE_KEYS.SETTINGS);
		if (!raw) return { ...DEFAULT_DEMO_SETTINGS };
		try {
			const parsed = JSON.parse(raw);
			if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
				return {
					...DEFAULT_DEMO_SETTINGS,
					...(parsed as Partial<DemoUserSettings>),
					marketplaceCardmarketEnabled: false
				};
			}
		} catch {
			/* fall back to defaults */
		}
		return { ...DEFAULT_DEMO_SETTINGS };
	}

	function enterDemoMode(force = false) {
		if (!browser) return;
		const currentState = get(auth);
		if (!force && currentState.isAuthenticated && !currentState.isDemo) {
			return;
		}
		if (force) {
			safeStorageRemove('authToken');
			safeStorageRemove('cachedUserInfo');
		}
		safeStorageSet(DEMO_STORAGE_KEYS.ACTIVE, '1');
		const initialDemoSettings = readDemoSettingsSync();
		set({
			isAuthenticated: true,
			token: null,
			user: createDemoUser(initialDemoSettings),
			isLoading: false,
			intendedPath: null,
			isDemo: true
		});
		void import('$lib/demo/demoStore').then(({ initializeDemoStorage }) => {
			const settings = initializeDemoStorage();
			update((state) =>
				state.isDemo
					? {
							...state,
							user: createDemoUser(settings)
						}
					: state
			);
		});
	}

	function exitDemoMode() {
		safeStorageRemove(DEMO_STORAGE_KEYS.ACTIVE);
		set({
			isAuthenticated: false,
			token: null,
			user: null,
			isLoading: false,
			intendedPath: null,
			isDemo: false
		});
	}

	// Function to handle background refresh of user info
	async function refreshUserInfo(token: string, allowTokenAdopt = false) {
		try {
			const user = await fetchUserInfo(token);
			const current = get(auth);
			if (current.isDemo) {
				return;
			}
			if (allowTokenAdopt) {
				if (safeStorageGet('authToken') !== token) {
					return;
				}
			} else if (current.token !== token) {
				return;
			}
			if (user) {
				profileVerified = true;
				setAuthData(token, user);
			} else {
				console.warn('AuthStore: Background refresh failed to get user. Token likely expired.');
				clearAuthData(); // Token is invalid, clear state
			}
		} catch (error) {
			console.error('AuthStore: Background refresh error:', error);
		}
	}

	async function initialize() {
		if (!browser) return;
		if (initPromise) return initPromise;
		const currentState = get(auth);
		// Skip if already initializing or initialized
		if (isInitializing || (currentState.isAuthenticated && currentState.user)) {
			if (currentState.isLoading) {
				update((state) => ({ ...state, isLoading: false }));
			}
			return;
		}

		isInitializing = true;
		initPromise = (async () => {
			update((state) => ({ ...state, isLoading: true }));

			if (!storageListenerRegistered) {
				storageListenerRegistered = true;
				window.addEventListener('storage', (event) => {
					if (event.key === null || (event.key === 'authToken' && !event.newValue)) {
						if (!get(auth).isDemo) {
							set({
								isAuthenticated: false,
								token: null,
								user: null,
								isLoading: false,
								intendedPath: null,
								isDemo: false
							});
						}
					} else if (event.key === 'authToken' && event.newValue) {
						const incomingToken = event.newValue;
						void refreshUserInfo(incomingToken, true);
					}
				});
			}

			const token = safeStorageGet('authToken');
			const demoActive = safeStorageGet(DEMO_STORAGE_KEYS.ACTIVE) === '1';

			if (!LOGIN_URL && !demoActive) {
				console.error(
					'AuthStore FATAL: VITE_LOGIN_URL environment variable is not set. Authentication cannot proceed.'
				);
				update((state) => ({
					...state,
					isAuthenticated: false,
					token: null,
					user: null,
					isLoading: false,
					isDemo: false
				}));
				isInitializing = false;
				return; // Stop initialization
			}

			if (token && LOGIN_URL) {
				const jwtUser = parseJwt(token);
				if (!jwtUser) {
					// Token is expired or malformed; clear stale cache immediately
					clearAuthData();
					if (demoActive) {
						enterDemoMode(false);
					}
				} else {
					// Try to get cached user info for instant load (only if user ID matches JWT)
					const initialUser = getCachedUser(jwtUser.id) || jwtUser;
					profileVerified = false;

					setAuthData(token, initialUser);

					// Trigger a background refresh to get the latest settings/profile (and verify admin role)
					profileRefreshPromise = refreshUserInfo(token).finally(() => {
						profileRefreshPromise = null;
					});
				}
			} else if (demoActive) {
				enterDemoMode(false);
			} else {
				update((state) => ({
					...state,
					isAuthenticated: false,
					token: null,
					user: null,
					isLoading: false,
					isDemo: false
				}));
			}

			isInitializing = false;
		})();
		try {
			await initPromise;
		} finally {
			initPromise = null;
		}
	}

	async function waitForInit() {
		if (!browser) return;
		if (initPromise) {
			await initPromise;
			return;
		}
		if (get(auth).isLoading) {
			await initialize();
		}
	}

	async function waitForProfileVerification() {
		if (!browser) return;
		await waitForInit();
		if (profileVerified) return;
		if (profileRefreshPromise) {
			await profileRefreshPromise;
			return;
		}
		const current = get(auth);
		if (current.isAuthenticated && !current.isDemo && current.token) {
			profileRefreshPromise = refreshUserInfo(current.token).finally(() => {
				profileRefreshPromise = null;
			});
			await profileRefreshPromise;
		}
	}

	return {
		subscribe,
		initialize,
		waitForInit,
		waitForProfileVerification,
		clearAuthData,
		setAuthData,
		enterDemoMode,
		exitDemoMode,
		setIntendedPath: (path: string) => {
			update((state) => ({ ...state, intendedPath: path }));
		},
		login: () => {
			safeStorageRemove(DEMO_STORAGE_KEYS.ACTIVE);
			if (!LOGIN_URL) {
				console.error('AuthStore: VITE_LOGIN_URL is not configured.');
				return;
			}
			// Use the stored intendedPath as state for the OAuth flow, default to '/'
			const rawIntended = get(auth).intendedPath || '/';
			const stateToUse = rawIntended.startsWith('/demo') ? '/seeking' : rawIntended;
			window.location.href = `${LOGIN_URL}?state=${encodeURIComponent(stateToUse)}`;
		},
		logout: async () => {
			const currentState = get(auth);
			if (currentState.isDemo) {
				exitDemoMode();
				window.location.href = '/login';
				return;
			}

			const currentToken = safeStorageGet('authToken');
			clearAuthData(); // Clear client-side state immediately

			// Optional: Call backend logout endpoint
			if (currentToken && LOGOUT_URL) {
				try {
					await fetch(LOGOUT_URL, {
						method: 'POST',
						headers: { Authorization: `Bearer ${currentToken}` }
					});
				} catch (error) {
					console.error('Error calling logout endpoint:', error);
				}
			}
			window.location.href = '/login'; // Redirect after logout
		},
		handleCallback: async (token: string) => {
			if (!token) {
				console.error('AuthStore: handleCallback called with no token.');
				return { success: false, error: 'no_token' };
			}

			const user = await fetchUserInfo(token);
			if (user) {
				setAuthData(token, user);
				// The URL hash is cleared gracefully by SvelteKit layout logic (or parent)
				return { success: true };
			} else {
				console.error('AuthStore: Failed to fetch user info after callback.');
				clearAuthData();
				return { success: false, error: 'invalid_token' };
			}
		},
		updateSettings: (newSettings: Partial<NonNullable<User['settings']>>) => {
			update((state) => {
				if (!state.user) return state;
				const merged = {
					...state.user.settings,
					...newSettings
				};
				if (state.isDemo) {
					const sanitized: DemoUserSettings = {
						...DEFAULT_DEMO_SETTINGS,
						...(merged as Partial<DemoUserSettings>),
						marketplaceCardmarketEnabled: false
					};
					void import('$lib/demo/demoStore').then(({ saveDemoSettings }) => {
						saveDemoSettings(sanitized);
					});
					return {
						...state,
						user: {
							...state.user,
							settings: sanitized
						}
					};
				}
				const nextUser = {
					...state.user,
					settings: merged
				};
				safeStorageSet('cachedUserInfo', JSON.stringify(nextUser));
				return {
					...state,
					user: nextUser
				};
			});
		}
	};
};

export const auth = createAuthStore();
