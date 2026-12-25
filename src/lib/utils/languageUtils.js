import { fetchPrintVariants } from './scryfallUtils';

export const languageNames = {
	en: 'English',
	es: 'Spanish',
	fr: 'French',
	de: 'German',
	it: 'Italian',
	pt: 'Portuguese',
	ja: 'Japanese',
	ko: 'Korean',
	ru: 'Russian',
	zhs: 'Simplified Chinese',
	zht: 'Traditional Chinese',
	he: 'Hebrew',
	la: 'Latin',
	ar: 'Arabic',
	sa: 'Sanskrit',
	ph: 'Phyrexian'
};

export const TCGPLAYER_LANG_MAP = {
	en: 'English',
	ja: 'Japanese',
	jp: 'Japanese',
	de: 'German',
	fr: 'French',
	it: 'Italian',
	es: 'Spanish',
	pt: 'Portuguese',
	ru: 'Russian',
	ko: 'Korean',
	kr: 'Korean',
	zht: 'Chinese (T)',
	zhs: 'Chinese (S)'
};

export const CARDMARKET_LANG_MAP = {
	en: 1,
	fr: 2,
	de: 3,
	es: 4,
	it: 5,
	zhs: 6,
	ja: 7,
	jp: 7,
	pt: 8,
	ru: 9,
	ko: 10,
	kr: 10,
	zht: 11
};

export function getLanguageName(code) {
	if (!code || typeof code !== 'string') return 'Unknown';
	return languageNames[code] || code.toUpperCase();
}

// Fetches all available languages for a specific printing via a single Scryfall search.
// Uses include_multilingual=true to get all language versions without individual pings.
export async function getAvailableLanguages(setCode, collectorNumber, signal) {
	try {
		const result = await fetchPrintVariants(setCode, collectorNumber, signal);
		return result && result.languages.length > 0 ? result.languages : ['en'];
	} catch {
		return ['en'];
	}
}
