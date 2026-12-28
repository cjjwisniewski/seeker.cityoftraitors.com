import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveDecklistWithScryfall, type RawDecklistImportItem } from '$lib/utils/decklistImport';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json', ...headers }
	});
}

function makeScryCard(
	set: string,
	cn: string,
	name: string,
	overrides: Record<string, unknown> = {}
) {
	return {
		id: `${set}-${cn}-en-id`,
		oracle_id: `oracle-${set}-${cn}`,
		name,
		set,
		set_name: set.toUpperCase(),
		collector_number: cn,
		lang: 'en',
		type_line: 'Creature',
		finishes: ['nonfoil'],
		tcgplayer_id: 1000 + Number(cn.replace(/\D/g, '') || 0),
		cardmarket_id: 5000 + Number(cn.replace(/\D/g, '') || 0),
		image_uris: { normal: `https://cards.scryfall.io/normal/front/a/b/${set}-${cn}.jpg` },
		...overrides
	};
}

const noDelay = async () => {};

describe('resolveDecklistWithScryfall', () => {
	it('uses set-level targeted lang query for large single-set bulk imports and preserves cardmarket_id + localized finishes', async () => {
		const rawItems: RawDecklistImportItem[] = Array.from({ length: 18 }, (_, idx) => {
			const cn = idx === 17 ? 'S4' : String(idx + 1);
			return {
				name: idx === 17 ? 'Sea Eagle' : `Card ${idx + 1}`,
				set_code: '8ed',
				collector_number: cn,
				finish: 'foil',
				language: 'zht'
			};
		});

		const searchUrls: string[] = [];
		const mockFetch = (async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url === 'https://api.scryfall.com/cards/collection') {
				return jsonResponse({
					data: rawItems.map((it) => makeScryCard('8ed', it.collector_number || '', it.name))
				});
			}
			if (url.startsWith('https://api.scryfall.com/cards/search')) {
				searchUrls.push(url);
				return jsonResponse({
					has_more: false,
					data: rawItems
						.filter((it) => it.collector_number !== 'S4')
						.map((it) =>
							makeScryCard('8ed', it.collector_number || '', it.name, {
								id: `8ed-${it.collector_number}-zht-id`,
								lang: 'zht',
								finishes: ['nonfoil', 'foil'],
								tcgplayer_id: null,
								cardmarket_id: null
							})
						)
				});
			}
			throw new Error(`Unexpected URL: ${url}`);
		}) as typeof fetch;

		const warnings: string[] = [];
		const preview = await resolveDecklistWithScryfall(rawItems, {
			existingCards: [],
			setCodeToNameMap: { '8ed': 'Eighth Edition' },
			importMode: 'text',
			importDefaultLanguage: 'zht',
			excludeBasicLands: true,
			onWarning: (w) => warnings.push(w),
			fetchImpl: mockFetch,
			delayFn: noDelay
		});

		assert.equal(searchUrls.length, 1);
		assert.ok(/q=set:8ed\+lang:zht&include_multilingual=true&unique=prints/.test(searchUrls[0]));
		assert.equal(warnings.length, 0);
		assert.equal(preview.length, 18);

		const first = preview.find((c) => c.collector_number === '1');
		assert.ok(first);
		assert.equal(first.language, 'zht');
		assert.equal(first.languageUnverified, false);
		assert.equal(first.scryfall_id, '8ed-1-zht-id');
		assert.deepEqual(first.availableFinishes, ['nonfoil', 'foil']);
		assert.equal(first.tcgplayer_id, null);
		assert.equal(first.cardmarket_id, 5001);

		const seaEagle = preview.find((c) => c.collector_number === 'S4');
		assert.ok(seaEagle);
		assert.equal(seaEagle.language, 'en');
		assert.equal(seaEagle.languageUnverified, false);
	});

	it('treats Scryfall 404 on targeted set search as an empty result rather than an error', async () => {
		const rawItems: RawDecklistImportItem[] = Array.from({ length: 16 }, (_, idx) => ({
			name: `Alpha Card ${idx + 1}`,
			set_code: 'lea',
			collector_number: String(idx + 1),
			finish: 'nonfoil',
			language: 'zht'
		}));

		const mockFetch = (async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url === 'https://api.scryfall.com/cards/collection') {
				return jsonResponse({
					data: rawItems.map((it) => makeScryCard('lea', it.collector_number || '', it.name))
				});
			}
			if (url.startsWith('https://api.scryfall.com/cards/search')) {
				return jsonResponse({ object: 'error', code: 'not_found', status: 404 }, 404);
			}
			throw new Error(`Unexpected URL: ${url}`);
		}) as typeof fetch;

		const warnings: string[] = [];
		const preview = await resolveDecklistWithScryfall(rawItems, {
			existingCards: [],
			setCodeToNameMap: { lea: 'Limited Edition Alpha' },
			importMode: 'text',
			importDefaultLanguage: 'zht',
			excludeBasicLands: true,
			onWarning: (w) => warnings.push(w),
			fetchImpl: mockFetch,
			delayFn: noDelay
		});

		assert.equal(warnings.length, 0);
		assert.equal(preview.length, 16);
		assert.ok(preview.every((c) => c.language === 'en' && c.languageUnverified === false));
	});

	it('stops querying on Scryfall 429 and preserves requested language instead of silently falling back to en', async () => {
		const rawItems: RawDecklistImportItem[] = Array.from({ length: 35 }, (_, idx) => ({
			name: `MultiSet Card ${idx + 1}`,
			set_code: `s${String(idx + 1).padStart(2, '0')}`,
			collector_number: '1',
			finish: 'foil',
			language: 'zht'
		}));

		let searchCalls = 0;
		const mockFetch = (async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url === 'https://api.scryfall.com/cards/collection') {
				return jsonResponse({
					data: rawItems.map((it) => makeScryCard(it.set_code || '', '1', it.name))
				});
			}
			if (url.startsWith('https://api.scryfall.com/cards/search')) {
				searchCalls += 1;
				if (searchCalls === 1) {
					return jsonResponse({
						has_more: false,
						data: rawItems.slice(0, 15).flatMap((it) => [
							makeScryCard(it.set_code || '', '1', it.name, { lang: 'en' }),
							makeScryCard(it.set_code || '', '1', it.name, {
								id: `${it.set_code}-1-zht-id`,
								lang: 'zht',
								tcgplayer_id: null,
								cardmarket_id: null
							})
						])
					});
				}
				return jsonResponse({ object: 'error', code: 'rate_limited', status: 429 }, 429);
			}
			throw new Error(`Unexpected URL: ${url}`);
		}) as typeof fetch;

		const warnings: string[] = [];
		const preview = await resolveDecklistWithScryfall(rawItems, {
			existingCards: [],
			setCodeToNameMap: {},
			importMode: 'text',
			importDefaultLanguage: 'zht',
			excludeBasicLands: true,
			onWarning: (w) => warnings.push(w),
			fetchImpl: mockFetch,
			delayFn: noDelay
		});

		assert.equal(searchCalls, 2);
		assert.equal(preview.length, 35);
		assert.ok(preview.every((c) => c.language === 'zht'));
		assert.equal(preview.filter((c) => c.languageUnverified).length, 20);
		assert.equal(preview.filter((c) => !c.languageUnverified).length, 15);
		assert.equal(warnings.length, 1);
		assert.ok(/rate-limited.*20 cards/i.test(warnings[0]));
	});

	it('retries once when Scryfall 429 includes a short Retry-After header', async () => {
		const rawItems: RawDecklistImportItem[] = [
			{
				name: 'Lightning Bolt',
				set_code: 'm10',
				collector_number: '146',
				finish: 'foil',
				language: 'zht'
			}
		];

		let searchAttempts = 0;
		const mockFetch = (async (input: RequestInfo | URL) => {
			const url = String(input);
			if (url === 'https://api.scryfall.com/cards/collection') {
				return jsonResponse({
					data: [makeScryCard('m10', '146', 'Lightning Bolt')]
				});
			}
			if (url.startsWith('https://api.scryfall.com/cards/search')) {
				searchAttempts += 1;
				if (searchAttempts === 1) {
					return jsonResponse({ object: 'error', status: 429 }, 429, { 'Retry-After': '1' });
				}
				return jsonResponse({
					has_more: false,
					data: [
						makeScryCard('m10', '146', 'Lightning Bolt', { lang: 'en' }),
						makeScryCard('m10', '146', 'Lightning Bolt', { id: 'm10-146-zht-id', lang: 'zht' })
					]
				});
			}
			throw new Error(`Unexpected URL: ${url}`);
		}) as typeof fetch;

		const warnings: string[] = [];
		const preview = await resolveDecklistWithScryfall(rawItems, {
			existingCards: [],
			setCodeToNameMap: {},
			importMode: 'text',
			importDefaultLanguage: 'zht',
			excludeBasicLands: true,
			onWarning: (w) => warnings.push(w),
			fetchImpl: mockFetch,
			delayFn: noDelay
		});

		assert.equal(searchAttempts, 2);
		assert.equal(warnings.length, 0);
		assert.equal(preview[0].language, 'zht');
		assert.equal(preview[0].languageUnverified, false);
	});

	it('uses targeted lang-filtered batches of 25 for large multi-set imports (>90 prints)', async () => {
		const rawItems: RawDecklistImportItem[] = Array.from({ length: 100 }, (_, idx) => ({
			name: `Cube Card ${idx + 1}`,
			set_code: `c${String(idx + 1).padStart(2, '0')}`,
			collector_number: '1',
			finish: 'foil',
			language: 'zht'
		}));

		const searchUrls: string[] = [];
		const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
			const url = String(input);
			if (url === 'https://api.scryfall.com/cards/collection') {
				const parsed = JSON.parse(String(init?.body || '{}')) as {
					identifiers: Array<{ set: string; collector_number: string }>;
				};
				return jsonResponse({
					data: parsed.identifiers.map((id) =>
						makeScryCard(id.set, id.collector_number, `Cube Card ${id.set}`)
					)
				});
			}
			if (url.startsWith('https://api.scryfall.com/cards/search')) {
				searchUrls.push(url);
				return jsonResponse({
					has_more: false,
					data: rawItems.map((it) => {
						const setCode = it.set_code || '';
						return makeScryCard(setCode, '1', it.name, { id: `${setCode}-1-zht-id`, lang: 'zht' });
					})
				});
			}
			throw new Error(`Unexpected URL: ${url}`);
		}) as typeof fetch;

		const preview = await resolveDecklistWithScryfall(rawItems, {
			existingCards: [],
			setCodeToNameMap: {},
			importMode: 'text',
			importDefaultLanguage: 'zht',
			excludeBasicLands: true,
			fetchImpl: mockFetch,
			delayFn: noDelay
		});

		assert.equal(searchUrls.length, 4);
		assert.ok(searchUrls.every((u) => u.includes(')+lang:zht&include_multilingual=true')));
		assert.equal(preview.length, 100);
		assert.ok(preview.every((c) => c.language === 'zht' && c.languageUnverified === false));
	});
});
