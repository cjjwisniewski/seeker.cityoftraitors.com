import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	clearCatalogCache,
	getCatalogBaseUrl,
	getCatalogLanguage,
	getCatalogManifest,
	isValidCatalogLanguage
} from '$lib/utils/catalogApi';
import {
	filterAndSortCatalogItems,
	formatCatalogUsd,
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
});
