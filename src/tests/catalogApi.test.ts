import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	clearCatalogCache,
	getCatalogBaseUrl,
	getCatalogItemHistory,
	getCatalogLanguage,
	getCatalogManifest,
	isValidCatalogLanguage
} from '$lib/utils/catalogApi';
import {
	filterAndSortCatalogItems,
	formatCatalogUsd,
	getCatalogHistoricalBadge,
	getCatalogItemKey,
	getCatalogLightboxUri,
	getCatalogThumbUri,
	getEffectiveLowestOffer,
	getFilteredOfferEntries,
	normalizeCatalogConditionFilter,
	pickOfferForMinCondition,
	type CatalogItem
} from '$lib/utils/catalogFilters';

const sampleItems: CatalogItem[] = [
	{
		set_code: 'mh3',
		collector_number: '199',
		language: 'ja',
		finish: 'nonfoil',
		name: 'Psychic Frog',
		edition: 'Modern Horizons 3',
		scryfall_id: null,
		oracle_id: null,
		image_uri: null,
		lowest_price_cents: 1220,
		best_condition: 'NM',
		is_new: false,
		offers: {
			cardkingdom: { price_cents: 1500, condition: 'MP', qty: 2, url: 'https://ck.example/1' },
			himarket: {
				price_cents: 1220,
				condition: 'NM',
				price_hkd: 95,
				url: 'https://hm.example/1',
				preorder: false
			}
		}
	},
	{
		set_code: 'mh3',
		collector_number: '199',
		language: 'ja',
		finish: 'foil',
		name: 'Psychic Frog',
		edition: 'Modern Horizons 3',
		scryfall_id: null,
		oracle_id: null,
		image_uri: null,
		lowest_price_cents: 3800,
		best_condition: 'SP',
		is_new: true,
		offers: {
			cardkingdom: { price_cents: 3800, condition: 'SP', qty: 1, url: 'https://ck.example/2' }
		}
	},
	{
		set_code: 'ltr',
		collector_number: '246',
		language: 'ja',
		finish: 'nonfoil',
		name: 'The One Ring',
		edition: 'Lord of the Rings',
		scryfall_id: null,
		oracle_id: null,
		image_uri: null,
		lowest_price_cents: 8900,
		best_condition: 'NM',
		is_new: false,
		offers: {
			himarket: {
				price_cents: 8900,
				condition: 'NM',
				price_hkd: 695,
				url: 'https://hm.example/3',
				preorder: false
			}
		}
	}
];

describe('catalogApi and catalogFilters', () => {
	it('validates languages and formats keys/prices', () => {
		assert.equal(getCatalogBaseUrl(), 'https://seeker.azure-api.net/catalog');
		assert.equal(isValidCatalogLanguage('ja'), true);
		assert.equal(isValidCatalogLanguage('zht'), true);
		assert.equal(isValidCatalogLanguage('en'), false);
		assert.equal(isValidCatalogLanguage('../bad'), false);
		assert.equal(getCatalogItemKey(sampleItems[0]), 'mh3-199-ja-nonfoil');
		assert.equal(formatCatalogUsd(1220), '$12.20');
		assert.equal(formatCatalogUsd(null), '—');
		const sampleSid = '846f5cda-3d93-4dfd-b1c3-1dff7b814d98';
		const expectedSmall = `https://cards.scryfall.io/small/front/8/4/${sampleSid}.jpg`;
		const expectedNormal = `https://cards.scryfall.io/normal/front/8/4/${sampleSid}.jpg`;
		assert.equal(getCatalogThumbUri({ image_uri: null, scryfall_id: sampleSid }), expectedSmall);
		assert.equal(
			getCatalogLightboxUri({ image_uri: expectedSmall, scryfall_id: null }),
			expectedNormal
		);
		assert.equal(getCatalogThumbUri({ image_uri: null, scryfall_id: 'not-a-uuid' }), null);
	});

	it('enforces marketplace, finish, condition, newOnly, and sort', () => {
		const newFirst = filterAndSortCatalogItems(sampleItems, { sort: 'new_first' });
		assert.equal(newFirst[0].finish, 'foil');
		assert.equal(newFirst[0].is_new, true);

		const ckNm = filterAndSortCatalogItems(sampleItems, {
			marketplace: 'cardkingdom',
			minCondition: 'NM'
		});
		assert.equal(ckNm.length, 0);

		const ckSp = filterAndSortCatalogItems(sampleItems, {
			marketplace: 'cardkingdom',
			minCondition: 'SP'
		});
		assert.equal(ckSp.length, 1);
		assert.equal(ckSp[0].finish, 'foil');

		const hmSearch = filterAndSortCatalogItems(sampleItems, {
			marketplace: 'himarket',
			search: 'ring'
		});
		assert.equal(hmSearch.length, 1);
		assert.equal(hmSearch[0].name, 'The One Ring');

		const priceDesc = filterAndSortCatalogItems(sampleItems, { sort: 'price_desc' });
		assert.equal(priceDesc[0].lowest_price_cents, 8900);

		assert.equal(normalizeCatalogConditionFilter('lp'), 'SP');
		assert.equal(normalizeCatalogConditionFilter('NM'), 'NM');
		assert.equal(normalizeCatalogConditionFilter('po'), 'ANY');
		assert.equal(normalizeCatalogConditionFilter(null), 'ANY');

		// Effective lowest price & offers honor active minCondition & marketplace
		const nmOffers = getFilteredOfferEntries(sampleItems[0], { minCondition: 'NM' });
		assert.equal(nmOffers.length, 1);
		assert.equal(nmOffers[0][0], 'himarket');
		assert.deepEqual(getEffectiveLowestOffer(sampleItems[0], { minCondition: 'NM' }), {
			price_cents: 1220,
			condition: 'NM'
		});
		assert.deepEqual(
			getEffectiveLowestOffer(sampleItems[0], { marketplace: 'cardkingdom', minCondition: 'MP' }),
			{ price_cents: 1500, condition: 'MP' }
		);

		const ckSort = filterAndSortCatalogItems(sampleItems, {
			marketplace: 'cardkingdom',
			minCondition: 'MP',
			sort: 'price_asc'
		});
		assert.equal(ckSort.length, 2);
		assert.equal(ckSort[0].finish, 'nonfoil');
		assert.equal(ckSort[1].finish, 'foil');

		const nameDesc = filterAndSortCatalogItems(sampleItems, { sort: 'name_desc' });
		assert.equal(nameDesc[0].name, 'The One Ring');

		const setDesc = filterAndSortCatalogItems(sampleItems, { sort: 'set_desc' });
		assert.equal(setDesc[0].set_code, 'mh3');

		const offersDesc = filterAndSortCatalogItems(sampleItems, { sort: 'offers_desc' });
		assert.equal(offersDesc[0].finish, 'nonfoil');
		assert.equal(offersDesc[0].name, 'Psychic Frog');
	});

	it('resolves per-condition tiers within a single marketplace', () => {
		const multiCondItem: CatalogItem = {
			...sampleItems[0],
			offers: {
				cardkingdom: {
					price_cents: 1200,
					condition: 'MP',
					url: 'https://ck.example/multi',
					by_condition: {
						MP: { price_cents: 1200, qty: 2 },
						SP: { price_cents: 1650, qty: 3 },
						NM: { price_cents: 2500, qty: 1 }
					}
				}
			}
		};

		assert.equal(
			pickOfferForMinCondition(multiCondItem.offers.cardkingdom, 'ANY')?.price_cents,
			1200
		);
		assert.equal(
			pickOfferForMinCondition(multiCondItem.offers.cardkingdom, 'SP')?.price_cents,
			1650
		);
		assert.equal(pickOfferForMinCondition(multiCondItem.offers.cardkingdom, 'SP')?.condition, 'SP');
		assert.equal(
			pickOfferForMinCondition(multiCondItem.offers.cardkingdom, 'NM')?.price_cents,
			2500
		);

		const spRes = filterAndSortCatalogItems([multiCondItem], {
			marketplace: 'cardkingdom',
			minCondition: 'SP'
		});
		assert.equal(spRes.length, 1);
		assert.deepEqual(
			getEffectiveLowestOffer(multiCondItem, { marketplace: 'cardkingdom', minCondition: 'SP' }),
			{ price_cents: 1650, condition: 'SP' }
		);
	});

	it('caches manifest and language responses', async () => {
		clearCatalogCache();
		const origFetch = globalThis.fetch;
		let calls = 0;

		globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
			calls += 1;
			const hdrs = (init?.headers || {}) as Record<string, string>;
			assert.equal(hdrs.Authorization, 'Bearer test-jwt');
			const s = String(url);
			if (s.includes('?lang=ja')) {
				return new Response(
					JSON.stringify({
						version: 1,
						language: 'ja',
						generated_at: '2026-12-21T06:45:00Z',
						total_items: 3,
						new_items: 1,
						by_marketplace: { cardkingdom: 2, himarket: 2 },
						items: sampleItems
					}),
					{ status: 200, headers: { 'Content-Type': 'application/json' } }
				);
			}
			return new Response(
				JSON.stringify({
					version: 1,
					generated_at: '2026-12-21T06:45:00Z',
					sources: ['cardkingdom', 'himarket'],
					total_items: 3,
					total_new_items: 1,
					languages: []
				}),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as typeof fetch;

		try {
			const m1 = await getCatalogManifest(false, 'test-jwt');
			const m2 = await getCatalogManifest(false, 'test-jwt');
			assert.equal(m1.total_items, 3);
			assert.equal(m2.total_items, 3);
			assert.equal(calls, 1);

			const l1 = await getCatalogLanguage('ja', false, 'test-jwt');
			const l2 = await getCatalogLanguage('ja', false, 'test-jwt');
			assert.equal(l1.items.length, 3);
			assert.equal(l2.items.length, 3);
			assert.equal(calls, 2);

			let rejected = false;
			try {
				await getCatalogLanguage('en');
			} catch (err) {
				rejected = err instanceof Error && /Unsupported catalog language/.test(err.message);
			}
			assert.equal(rejected, true);
		} finally {
			globalThis.fetch = origFetch;
			clearCatalogCache();
		}
	});

	it('computes historical badges, atLowOnly filter, and vs_floor_asc sort', () => {
		const breakthrough: CatalogItem = {
			...sampleItems[0],
			lowest_price_cents: 1200,
			hist: { c: true, nm: 1400, nm_v: 'cardkingdom', nm_c: 'NM' }
		};
		const atFloor: CatalogItem = {
			...sampleItems[1],
			lowest_price_cents: 3850,
			hist: { c: true, nm: 3800, nm_v: 'himarket', nm_c: 'SP' }
		};
		const aboveFloor: CatalogItem = {
			...sampleItems[2],
			lowest_price_cents: 8900,
			hist: {
				c: true,
				nm: 7000,
				nm_v: 'hareruya',
				nm_c: 'NM',
				pl: 5000,
				pl_v: 'cardtrader',
				pl_c: 'MP'
			}
		};
		const uncalibrated: CatalogItem = {
			...sampleItems[0],
			collector_number: '999',
			lowest_price_cents: 900,
			hist: { c: false, nm: 1000, nm_v: 'cardkingdom', nm_c: 'NM' }
		};

		const bBadge = getCatalogHistoricalBadge(
			breakthrough,
			{ price_cents: 1200, condition: 'NM' },
			'NM'
		);
		assert.equal(bBadge?.type, 'breakthrough');
		assert.equal(bBadge?.isAtLow, true);

		const aBadge = getCatalogHistoricalBadge(atFloor, { price_cents: 3850, condition: 'SP' }, 'SP');
		assert.equal(aBadge?.type, 'at-floor');
		assert.equal(aBadge?.isAtLow, true);

		// NM filter picks Clean floor (7000), ANY picks lower Played floor (5000)
		const nmFloor = getCatalogHistoricalBadge(
			aboveFloor,
			{ price_cents: 8900, condition: 'NM' },
			'NM'
		);
		assert.equal(nmFloor?.floorCents, 7000);
		assert.equal(nmFloor?.type, 'floor');

		const anyFloor = getCatalogHistoricalBadge(
			aboveFloor,
			{ price_cents: 8900, condition: 'NM' },
			'ANY'
		);
		assert.equal(anyFloor?.floorCents, 5000);

		const uncBadge = getCatalogHistoricalBadge(
			uncalibrated,
			{ price_cents: 900, condition: 'NM' },
			'NM'
		);
		assert.equal(uncBadge?.type, 'floor');
		assert.equal(uncBadge?.isAtLow, false);

		const lowOnly = filterAndSortCatalogItems([breakthrough, atFloor, aboveFloor, uncalibrated], {
			atLowOnly: true
		});
		assert.equal(lowOnly.length, 2);

		const sortedDeals = filterAndSortCatalogItems(
			[aboveFloor, atFloor, breakthrough, uncalibrated],
			{
				sort: 'vs_floor_asc'
			}
		);
		assert.equal(sortedDeals[0].lowest_price_cents, 1200);
		assert.equal(sortedDeals[1].lowest_price_cents, 3850);
	});

	it('fetches and caches per-item price history', async () => {
		clearCatalogCache();
		const origFetch = globalThis.fetch;
		let calls = 0;

		globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
			calls += 1;
			const hdrs = (init?.headers || {}) as Record<string, string>;
			assert.equal(hdrs.Authorization, 'Bearer hist-jwt');
			const u = new URL(String(url));
			assert.equal(u.searchParams.get('history'), '1');
			assert.equal(u.searchParams.get('set'), 'mh3');
			assert.equal(u.searchParams.get('cn'), '199');
			assert.equal(u.searchParams.get('lang'), 'ja');
			assert.equal(u.searchParams.get('finish'), 'nonfoil');
			return new Response(
				JSON.stringify({
					historical_pricing: {
						is_calibrated: true,
						observation_count: 3,
						distinct_days_count: 2,
						first_observed_at: '2026-12-01T00:00:00Z',
						last_observed_at: '2027-01-01T00:00:00Z',
						nm_low_cents: 1200,
						nm_low_vendor: 'himarket',
						nm_low_condition: 'NM',
						nm_low_at: '2026-12-10T00:00:00Z',
						nm_all_time_low_cents: 1200,
						nm_all_time_low_vendor: 'himarket',
						nm_all_time_low_condition: 'NM',
						nm_all_time_low_at: '2026-12-10T00:00:00Z',
						nm_last_seen_cents: 1220,
						nm_last_seen_vendor: 'himarket',
						nm_last_seen_condition: 'NM',
						nm_last_seen_at: '2027-01-01T00:00:00Z',
						played_low_cents: null,
						played_low_vendor: null,
						played_low_condition: null,
						played_low_at: null,
						played_all_time_low_cents: null,
						played_all_time_low_vendor: null,
						played_all_time_low_condition: null,
						played_all_time_low_at: null,
						played_last_seen_cents: null,
						played_last_seen_vendor: null,
						played_last_seen_condition: null,
						played_last_seen_at: null,
						last_seen_cents: 1220,
						last_seen_vendor: 'himarket',
						last_seen_condition: 'NM',
						last_seen_at: '2027-01-01T00:00:00Z',
						vendor_lows: {},
						history: []
					}
				}),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			);
		}) as typeof fetch;

		try {
			const h1 = await getCatalogItemHistory(sampleItems[0], 'hist-jwt');
			const h2 = await getCatalogItemHistory(sampleItems[0], 'hist-jwt');
			assert.equal(h1?.nm_low_cents, 1200);
			assert.equal(h2?.nm_low_cents, 1200);
			assert.equal(calls, 1);

			clearCatalogCache();
			const h3 = await getCatalogItemHistory(sampleItems[0], 'hist-jwt');
			assert.equal(h3?.nm_low_cents, 1200);
			assert.equal(calls, 2);
		} finally {
			globalThis.fetch = origFetch;
			clearCatalogCache();
		}
	});
});
