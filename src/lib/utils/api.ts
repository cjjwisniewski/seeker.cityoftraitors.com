import { auth } from '$lib/stores/auth';
import { handleDemoApiRequest } from '$lib/demo/demoStore';
import { get } from 'svelte/store';
import { browser } from '$app/environment';

/**
 * Wrapper around fetch that automatically adds the Authorization header
 * and handles 401 errors by triggering the login flow.
 * When running in Demo Sandbox mode ($auth.isDemo), all requests are intercepted
 * cleanly on the client and never hit backend APIs.
 *
 * @param url The URL to fetch.
 * @param options Fetch options.
 * @returns The fetch Response object, or undefined if redirecting to login.
 */
export async function fetchWithAuth(
	url: string,
	options: RequestInit = {}
): Promise<Response | undefined> {
	if (!browser) {
		// Should not be called server-side in static mode, but good practice
		console.error('fetchWithAuth called server-side');
		return undefined;
	}

	let authState = get(auth);

	// If the store indicates loading, wait briefly for initialization
	// This is a simple mechanism; more robust solutions might use a promise in the store
	let retries = 0;
	while (authState.isLoading && retries < 5) {
		await new Promise((resolve) => setTimeout(resolve, 100));
		authState = get(auth);
		retries++;
	}

	// Hard security boundary: Demo sessions have token: null and must never hit Azure/APIM
	if (authState.isDemo) {
		return handleDemoApiRequest(url, options);
	}

	// If still loading or not authenticated after waiting, trigger login
	if (authState.isLoading || !authState.isAuthenticated || !authState.token) {
		console.warn('fetchWithAuth: Not authenticated or token missing. Redirecting to login.');
		auth.setIntendedPath(window.location.pathname + window.location.search);
		auth.login();
		return undefined;
	}

	const headers = new Headers(options.headers);
	headers.set('Authorization', `Bearer ${authState.token}`);

	try {
		const response = await fetch(url, {
			...options,
			headers: headers
		});

		// If unauthorized, clear stale tokens, preserve intendedPath, and trigger login
		if (response.status === 401) {
			console.warn(
				'fetchWithAuth: Received 401 Unauthorized. Clearing stale auth and redirecting to login.'
			);
			auth.clearAuthData();
			auth.setIntendedPath(window.location.pathname + window.location.search);
			auth.login();
			return undefined;
		}

		return response;
	} catch (error) {
		console.error('fetchWithAuth: Network or other error during fetch:', error);
		// You might want to handle network errors differently, e.g., show a message
		throw error;
	}
}

export interface JsonFetchOptions extends Omit<RequestInit, 'body'> {
	body?: unknown;
}

export interface JsonFetchResult<T = any> {
	ok: boolean;
	status: number;
	data: T | null;
	response: Response;
}

/**
 * Convenience wrapper around fetchWithAuth that attaches `Content-Type: application/json`
 * when a body is provided, JSON-serializes object bodies, and parses the JSON response.
 * Returns undefined if fetchWithAuth redirected to login.
 */
export async function fetchJsonWithAuth<T = any>(
	url: string,
	options: JsonFetchOptions = {}
): Promise<JsonFetchResult<T> | undefined> {
	const { body, headers: rawHeaders, ...rest } = options;
	const headers = new Headers(rawHeaders);
	let serializedBody: string | undefined;

	if (body !== undefined) {
		if (!headers.has('Content-Type')) {
			headers.set('Content-Type', 'application/json');
		}
		serializedBody = typeof body === 'string' ? body : JSON.stringify(body);
	}

	const response = await fetchWithAuth(url, {
		...rest,
		headers,
		body: serializedBody
	});
	if (!response) return undefined;

	let data: T | null = null;
	try {
		data = (await response.json()) as T;
	} catch {
		data = null;
	}

	return { ok: response.ok, status: response.status, data, response };
}
