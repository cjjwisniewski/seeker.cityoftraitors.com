import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeAdminTierCounts, filterAndSortAdminUsers } from '$lib/utils/adminListController';
import type { CatalogItem } from '$lib/utils/catalogFilters';
import { buildCatalogSeekPayload } from '$lib/utils/catalogSeek';
import { buildCollectionLookupMeta, matchCollectionCard } from '$lib/utils/decklistImport';
import { DEFAULT_ENABLED_MARKETPLACES, getEnabledMarketplaces } from '$lib/utils/marketplaces';
import {
	computeSeekingInStockSummary,
	computeSelectedCostSummary,
	filterSeekingCards,
	sortSeekingCards
} from '$lib/utils/seekingListController';

describe('controllers', () => {
	it('getEnabledMarketplaces enforces tier gating on premium marketplaces', () => {
		const settings = {
			marketplaceCardtraderEnabled: true,
			marketplaceTcgplayerEnabled: false,
			marketplaceManapoolEnabled: true,
			marketplaceCardkingdomEnabled: true,
			marketplaceEbayEnabled: true,
			marketplaceHimarketEnabled: true,
			marketplaceHareruyaEnabled: true,
			marketplaceRutenEnabled: true,
			marketplaceCardmarketEnabled: true
		};

		const basic = getEnabledMarketplaces(settings, false);
		assert.equal(basic.cardtrader, true);
		assert.equal(basic.tcgplayer, false);
		assert.equal(basic.manapool, true);
		assert.equal(basic.cardkingdom, false);
		assert.equal(basic.ebay, false);
		assert.equal(basic.cardmarket, false);

		const premium = getEnabledMarketplaces(settings, true);
		assert.equal(premium.cardkingdom, true);
		assert.equal(premium.ebay, true);
		assert.equal(premium.cardmarket, true);
	});

	it('seekingListController filters, sorts, and computes summaries', () => {
		const cards = [
			{
				name: 'City of Traitors',
				set_code: 'exo',
				collector_number: '143',
				language: 'ja',
				finish: 'nonfoil',
				cardtrader_stock: true,
				cardtrader_low_price: 30000,
				max_price_cap: 32000
			},
			{
				name: 'Mox Diamond',
				set_code: 'sth',
				collector_number: '138',
				language: 'en',
				finish: 'foil',
				tcgplayer_stock: true,
				tcgplayer_low_price: 60000,
				max_price_cap: 50000
			},
			{
				name: 'Wasteland',
				set_code: 'tmp',
				collector_number: '330',
				language: 'en',
				finish: 'nonfoil',
				cardtrader_stock: false,
				cardtrader_low_price: 0
			}
		];

		const inStock = filterSeekingCards(
			cards,
			{ searchQuery: '', filterSetCode: '', filterInStockOnly: true, filterFoilOnly: false },
			DEFAULT_ENABLED_MARKETPLACES
		);
		assert.equal(inStock.length, 2);

		const foilOnly = filterSeekingCards(
			cards,
			{ searchQuery: 'mox', filterSetCode: 'STH', filterInStockOnly: false, filterFoilOnly: true },
			DEFAULT_ENABLED_MARKETPLACES
		);
		assert.deepEqual(
			foilOnly.map((c) => c.name),
			['Mox Diamond']
		);

		const sortedDesc = sortSeekingCards(
			inStock,
			'best_price',
			'desc',
			DEFAULT_ENABLED_MARKETPLACES
		);
		assert.deepEqual(
			sortedDesc.map((c) => c.name),
			['Mox Diamond', 'City of Traitors']
		);

		const summary = computeSeekingInStockSummary(cards, DEFAULT_ENABLED_MARKETPLACES);
		assert.deepEqual(summary, {
			inStockCount: 2,
			totalLowestCents: 90000,
			underCapCount: 1
		});

		const selected = computeSelectedCostSummary(
			cards,
			new Set(['exo-143-ja-nonfoil', 'tmp-330-en-nonfoil']),
			DEFAULT_ENABLED_MARKETPLACES
		);
		assert.deepEqual(selected, {
			inStockCount: 1,
			totalLowestCents: 30000
		});
	});

	it('catalogSeek builds etched payload with card_faces oracle fallback and validates image URL', () => {
		const item: CatalogItem = {
			set_code: 'mh2',
			collector_number: '382',
			language: 'ja',
			finish: 'etched',
			name: 'Misty Rainforest',
			edition: 'Modern Horizons 2',
			scryfall_id: 'scry-1',
			oracle_id: null,
			image_uri: null,
			lowest_price_cents: 2500,
			best_condition: 'NM',
			is_new: false,
			offers: {}
		};

		const payload = buildCatalogSeekPayload(
			item,
			{
				id: 'SCRY-1',
				set: 'MH2',
				set_name: 'Modern Horizons 2',
				collector_number: '382',
				tcgplayer_id: 240440,
				tcgplayer_etched_id: 240441,
				cardmarket_id: 999,
				card_faces: [{ oracle_id: 'FACE-ORACLE-1' }],
				image_uris: { normal: 'https://cards.scryfall.io/normal/front/a/b/ab.jpg' }
			},
			'2026-12-25T00:00:00.000Z'
		);

		assert.equal(payload.tcgplayer_id, null);
		assert.equal(payload.tcgplayer_etched_id, 240441);
		assert.equal(payload.oracle_id, 'face-oracle-1');
		assert.equal(payload.set_code, 'mh2');
		assert.equal(payload.finish, 'etched');

		let threw = false;
		try {
			buildCatalogSeekPayload(item, {
				id: 'SCRY-1',
				image_uris: { normal: 'https://evil.example/card.jpg' }
			});
		} catch (err) {
			threw = err instanceof Error && /valid Scryfall card image/.test(err.message);
		}
		assert.equal(threw, true);
	});

	it('decklistImport builds identifiers and matches Scryfall collection cards including split names', () => {
		const metas = buildCollectionLookupMeta([
			{ name: 'Wear // Tear', set_code: 'dgm', collector_number: '135' },
			{ name: 'Delver of Secrets', set_code: 'isd' },
			{ name: 'Sol Ring', scryfall_id: 'sol-1' }
		]);

		assert.equal(metas[0].mode, 'set_cn');
		assert.equal(metas[1].mode, 'name_set');
		assert.equal(metas[2].mode, 'id');

		const found = [
			{ id: 'sol-1', name: 'Sol Ring', set: 'c21', collector_number: '263' },
			{
				id: 'delver-1',
				name: 'Delver of Secrets // Insectile Aberration',
				set: 'isd',
				collector_number: '51'
			}
		];

		assert.equal(matchCollectionCard(metas[2], found)?.id, 'sol-1');
		assert.equal(matchCollectionCard(metas[1], found)?.id, 'delver-1');
		assert.equal(matchCollectionCard(metas[0], found), undefined);
	});

	it('adminListController computes tier counts and filters/sorts users', () => {
		const users = [
			{
				userId: '1',
				username: 'alice',
				membershipTier: 'Premium',
				itemCount: 40,
				lastAccessed: '2026-12-24T10:00:00Z'
			},
			{
				userId: '2',
				username: 'bob',
				membershipTier: 'Basic',
				scanningPaused: true,
				itemCount: 10,
				lastAccessed: '2026-12-25T10:00:00Z'
			},
			{
				userId: '3',
				username: 'carol',
				membershipTier: 'Legacy',
				itemCount: 100,
				lastAccessed: '2026-12-20T10:00:00Z'
			}
		];

		assert.deepEqual(computeAdminTierCounts(users), {
			all: 3,
			basic: 1,
			premium: 1,
			legacy: 1,
			banned: 0,
			paused: 1
		});

		const pausedOnly = filterAndSortAdminUsers(users, 'paused', '', 'itemCount', 'asc');
		assert.deepEqual(
			pausedOnly.map((u) => u.username),
			['bob']
		);

		const byTierDesc = filterAndSortAdminUsers(users, 'all', '', 'tier', 'desc');
		assert.deepEqual(
			byTierDesc.map((u) => u.username),
			['carol', 'alice', 'bob']
		);
	});
});
