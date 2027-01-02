import { env as publicEnv } from '$env/dynamic/public';
import type {
	CatalogHistoricalPricing,
	CatalogItem,
	CatalogLanguageResponse,
	CatalogManifest
} from './catalogFilters';

export const CATALOG_LANGUAGE_ORDER = [
	'ja',
	'zht',
	'zhs',
	'ko',
	'ru',
	'de',
	'fr',
	'it',
	'es',
	'pt',
	'ph'
] as const;

export type CatalogLanguageCode = (typeof CATALOG_LANGUAGE_ORDER)[number];

const DEFAULT_CATALOG_URL = 'https://seeker.azure-api.net/catalog';
const MAX_LANG_CACHE_ENTRIES = 3;
const MAX_HISTORY_CACHE_ENTRIES = 100;
const CACHE_TTL_MS = 15 * 60 * 1000;
const HISTORY_CACHE_TTL_MS = 5 * 60 * 1000;

let manifestCache: { data: CatalogManifest; fetchedAt: number } | null = null;
let manifestInflight: Promise<CatalogManifest> | null = null;
const langCache = new Map<string, { data: CatalogLanguageResponse; fetchedAt: number }>();
const langInflight = new Map<string, Promise<CatalogLanguageResponse>>();
const historyCache = new Map<
	string,
	{ data: CatalogHistoricalPricing | null; fetchedAt: number }
>();
const historyInflight = new Map<string, Promise<CatalogHistoricalPricing | null>>();

function setHistoryCacheEntry(key: string, data: CatalogHistoricalPricing | null) {
	if (historyCache.has(key)) {
		historyCache.delete(key);
	} else if (historyCache.size >= MAX_HISTORY_CACHE_ENTRIES) {
		const oldestKey = historyCache.keys().next().value;
		if (oldestKey !== undefined) historyCache.delete(oldestKey);
	}
	historyCache.set(key, { data, fetchedAt: Date.now() });
}

function setLangCacheEntry(key: string, data: CatalogLanguageResponse) {
	if (langCache.has(key)) {
		langCache.delete(key);
	} else if (langCache.size >= MAX_LANG_CACHE_ENTRIES) {
		const oldestKey = langCache.keys().next().value;
		if (oldestKey !== undefined) langCache.delete(oldestKey);
	}
	langCache.set(key, { data, fetchedAt: Date.now() });
}

export function getCatalogBaseUrl(): string {
	const configured = publicEnv.PUBLIC_CATALOG_FUNCTION_URL?.trim();
	if (configured) return configured.replace(/\/+$/, '');
	return DEFAULT_CATALOG_URL;
}

export function isValidCatalogLanguage(code: string | null | undefined): boolean {
	if (!code) return false;
	return (CATALOG_LANGUAGE_ORDER as readonly string[]).includes(String(code).toLowerCase());
}

export class CatalogApiError extends Error {
	status: number;
	code: string;

	constructor(message: string, status: number, code = 'CATALOG_ERROR') {
		super(message);
		this.name = 'CatalogApiError';
		this.status = status;
		this.code = code;
	}
}

async function fetchCatalogJson<T>(url: string, token?: string | null): Promise<T> {
	const headers: Record<string, string> = { Accept: 'application/json' };
	if (token) headers.Authorization = `Bearer ${token}`;
	const res = await fetch(url, { headers });
	if (!res.ok) {
		let code = 'CATALOG_ERROR';
		let message = `Failed to load catalog (HTTP ${res.status}).`;
		try {
			const payload = await res.json();
			if (payload?.error) code = String(payload.error);
			if (payload?.message) message = String(payload.message);
		} catch {
			/* ignore non-JSON error body */
		}
		throw new CatalogApiError(message, res.status, code);
	}
	return (await res.json()) as T;
}

export async function getCatalogManifest(
	forceRefresh = false,
	token?: string | null
): Promise<CatalogManifest> {
	if (!forceRefresh && manifestCache && Date.now() - manifestCache.fetchedAt < CACHE_TTL_MS) {
		return manifestCache.data;
	}
	if (!forceRefresh && manifestInflight) return manifestInflight;

	const url = getCatalogBaseUrl();
	const req = fetchCatalogJson<CatalogManifest>(url, token)
		.then((data) => {
			manifestCache = { data, fetchedAt: Date.now() };
			return data;
		})
		.finally(() => {
			manifestInflight = null;
		});

	manifestInflight = req;
	return req;
}

export async function getCatalogLanguage(
	lang: string,
	forceRefresh = false,
	token?: string | null
): Promise<CatalogLanguageResponse> {
	const norm = String(lang || '')
		.trim()
		.toLowerCase();
	if (!isValidCatalogLanguage(norm)) {
		throw new CatalogApiError(`Unsupported catalog language '${norm}'.`, 400, 'INVALID_LANGUAGE');
	}
	const cached = langCache.get(norm);
	if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
		// Refresh LRU recency
		langCache.delete(norm);
		langCache.set(norm, cached);
		return cached.data;
	}
	if (!forceRefresh && langInflight.has(norm)) {
		return langInflight.get(norm) as Promise<CatalogLanguageResponse>;
	}

	const url = `${getCatalogBaseUrl()}?lang=${encodeURIComponent(norm)}`;
	const req = fetchCatalogJson<CatalogLanguageResponse>(url, token)
		.then((data) => {
			setLangCacheEntry(norm, data);
			return data;
		})
		.finally(() => {
			langInflight.delete(norm);
		});

	langInflight.set(norm, req);
	return req;
}

export async function getCatalogItemHistory(
	item: Pick<CatalogItem, 'set_code' | 'collector_number' | 'language' | 'finish'>,
	token?: string | null,
	forceRefresh = false
): Promise<CatalogHistoricalPricing | null> {
	const setCode = String(item.set_code || '')
		.trim()
		.toLowerCase();
	const cn = String(item.collector_number || '').trim();
	const lang = String(item.language || '')
		.trim()
		.toLowerCase();
	const finish = String(item.finish || '')
		.trim()
		.toLowerCase();
	if (!setCode || !cn || !isValidCatalogLanguage(lang)) {
		throw new CatalogApiError('Invalid catalog item key for price history.', 400, 'INVALID_KEY');
	}
	const key = `${setCode}_${cn}_${lang}_${finish}`;
	const cached = historyCache.get(key);
	if (!forceRefresh && cached && Date.now() - cached.fetchedAt < HISTORY_CACHE_TTL_MS) {
		historyCache.delete(key);
		historyCache.set(key, cached);
		return cached.data;
	}
	if (!forceRefresh && historyInflight.has(key)) {
		return historyInflight.get(key) as Promise<CatalogHistoricalPricing | null>;
	}

	const params = new URLSearchParams({
		history: '1',
		set: setCode,
		cn,
		lang,
		finish
	});
	const url = `${getCatalogBaseUrl()}?${params.toString()}`;
	const req = fetchCatalogJson<{ historical_pricing?: CatalogHistoricalPricing | null }>(url, token)
		.then((payload) => {
			const data = payload?.historical_pricing ?? null;
			setHistoryCacheEntry(key, data);
			return data;
		})
		.finally(() => {
			historyInflight.delete(key);
		});

	historyInflight.set(key, req);
	return req;
}

export function clearCatalogCache(): void {
	manifestCache = null;
	manifestInflight = null;
	langCache.clear();
	langInflight.clear();
	historyCache.clear();
	historyInflight.clear();
}
