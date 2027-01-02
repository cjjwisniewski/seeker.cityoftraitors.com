import { CATALOG_LANGUAGE_ORDER } from '$lib/utils/catalogApi';
import type {
	CatalogHistoricalPricing,
	CatalogItem,
	CatalogLanguageResponse,
	CatalogLanguageSummary,
	CatalogManifest
} from '$lib/utils/catalogFilters';

const DEMO_GENERATED_AT = '2026-12-21T06:45:00.000Z';
const DEMO_SOURCES = ['cardkingdom', 'himarket', 'tcgplayer', 'cardtrader', 'hareruya', 'manapool'];

function scryfallSmall(uuid: string): string {
	return `https://cards.scryfall.io/small/front/${uuid[0]}/${uuid[1]}/${uuid}.jpg`;
}

const DEMO_ITEMS_BY_LANG: Record<string, CatalogItem[]> = {
	ja: [
		{
			set_code: 'sta',
			collector_number: '90',
			language: 'ja',
			finish: 'etched',
			name: 'Demonic Tutor',
			edition: 'Strixhaven Mystical Archive',
			scryfall_id: '99b6e466-784b-48a6-8e72-beff72f39231',
			oracle_id: null,
			image_uri: scryfallSmall('99b6e466-784b-48a6-8e72-beff72f39231'),
			lowest_price_cents: 13800,
			best_condition: 'NM',
			is_new: true,
			hist: {
				c: true,
				nm: 14500,
				nm_v: 'cardkingdom',
				nm_c: 'NM',
				pl: 12900,
				pl_v: 'manapool',
				pl_c: 'MP'
			},
			offers: {
				hareruya: {
					price_cents: 13800,
					price_jpy: 21500,
					condition: 'NM',
					qty: 2,
					url: 'https://www.hareruyamtg.com/en/'
				},
				cardkingdom: {
					price_cents: 15999,
					condition: 'NM',
					qty: 1,
					url: 'https://www.cardkingdom.com/'
				},
				manapool: {
					price_cents: 14950,
					condition: 'SP',
					qty: 1,
					url: 'https://manapool.com/'
				}
			}
		},
		{
			set_code: 'neo',
			collector_number: '266',
			language: 'ja',
			finish: 'foil',
			name: 'Boseiju, Who Endures',
			edition: 'Kamigawa: Neon Dynasty',
			scryfall_id: '85df5a18-f21f-442f-aa22-88215cea6643',
			oracle_id: null,
			image_uri: scryfallSmall('85df5a18-f21f-442f-aa22-88215cea6643'),
			lowest_price_cents: 4250,
			best_condition: 'NM',
			is_new: true,
			hist: {
				c: true,
				nm: 4200,
				nm_v: 'hareruya',
				nm_c: 'NM'
			},
			offers: {
				himarket: {
					price_cents: 4250,
					price_hkd: 330,
					condition: 'NM',
					url: 'https://www.himarket.hk/'
				},
				tcgplayer: {
					price_cents: 4699,
					condition: 'NM',
					qty: 3,
					url: 'https://www.tcgplayer.com/'
				},
				hareruya: {
					price_cents: 4480,
					price_jpy: 6980,
					condition: 'NM',
					qty: 5,
					url: 'https://www.hareruyamtg.com/en/'
				}
			}
		},
		{
			set_code: 'tmp',
			collector_number: '294',
			language: 'ja',
			finish: 'nonfoil',
			name: 'Lotus Petal',
			edition: 'Tempest',
			scryfall_id: '6c877da3-68fa-41d0-8a24-8c79fcd8ecc1',
			oracle_id: null,
			image_uri: scryfallSmall('6c877da3-68fa-41d0-8a24-8c79fcd8ecc1'),
			lowest_price_cents: 2150,
			best_condition: 'SP',
			is_new: false,
			hist: {
				c: true,
				nm: 1850,
				nm_v: 'cardtrader',
				nm_c: 'SP',
				pl: 1400,
				pl_v: 'cardtrader',
				pl_c: 'MP'
			},
			offers: {
				cardtrader: {
					price_cents: 2150,
					price_eur: 19.8,
					condition: 'SP',
					qty: 4,
					url: 'https://www.cardtrader.com/'
				},
				hareruya: {
					price_cents: 2390,
					price_jpy: 3720,
					condition: 'NM',
					qty: 8,
					url: 'https://www.hareruyamtg.com/en/'
				}
			}
		},
		{
			set_code: 'mrd',
			collector_number: '150',
			language: 'ja',
			finish: 'foil',
			name: 'Chalice of the Void',
			edition: 'Mirrodin',
			scryfall_id: '1a02ca71-5e39-4a5f-aaba-a1e3e10a6a3e',
			oracle_id: null,
			image_uri: scryfallSmall('1a02ca71-5e39-4a5f-aaba-a1e3e10a6a3e'),
			lowest_price_cents: 16500,
			best_condition: 'SP',
			is_new: false,
			offers: {
				cardkingdom: {
					price_cents: 16500,
					condition: 'SP',
					qty: 1,
					url: 'https://www.cardkingdom.com/'
				},
				cardtrader: {
					price_cents: 17400,
					price_eur: 160.1,
					condition: 'NM',
					qty: 1,
					url: 'https://www.cardtrader.com/'
				}
			}
		},
		{
			set_code: '4bb',
			collector_number: '200',
			language: 'ja',
			finish: 'nonfoil',
			name: 'Gray Ogre',
			edition: 'Fourth Edition Foreign Black Border',
			scryfall_id: 'f165ed5e-ccaf-43d4-9a07-1e6bb609fe59',
			oracle_id: null,
			image_uri: scryfallSmall('f165ed5e-ccaf-43d4-9a07-1e6bb609fe59'),
			lowest_price_cents: 45,
			best_condition: 'MP',
			is_new: true,
			offers: {
				cardtrader: {
					price_cents: 45,
					price_eur: 0.41,
					condition: 'MP',
					qty: 2,
					url: 'https://www.cardtrader.com/'
				}
			}
		}
	],
	zht: [
		{
			set_code: 'exo',
			collector_number: '143',
			language: 'zht',
			finish: 'nonfoil',
			name: 'City of Traitors',
			edition: 'Exodus',
			scryfall_id: 'ac650f46-003a-4d8c-8aeb-2daddba318f6',
			oracle_id: null,
			image_uri: scryfallSmall('ac650f46-003a-4d8c-8aeb-2daddba318f6'),
			lowest_price_cents: 34500,
			best_condition: 'SP',
			is_new: true,
			hist: {
				c: true,
				nm: 35000,
				nm_v: 'himarket',
				nm_c: 'SP',
				pl: 29000,
				pl_v: 'tcgplayer',
				pl_c: 'MP'
			},
			offers: {
				himarket: {
					price_cents: 34500,
					price_hkd: 2680,
					condition: 'SP',
					url: 'https://www.himarket.hk/'
				},
				tcgplayer: {
					price_cents: 37999,
					condition: 'MP',
					qty: 1,
					url: 'https://www.tcgplayer.com/'
				}
			}
		},
		{
			set_code: 'ktk',
			collector_number: '233',
			language: 'zht',
			finish: 'foil',
			name: 'Flooded Strand',
			edition: 'Khans of Tarkir',
			scryfall_id: 'a2528377-7918-4f32-b23d-4214b69807b2',
			oracle_id: null,
			image_uri: scryfallSmall('a2528377-7918-4f32-b23d-4214b69807b2'),
			lowest_price_cents: 8400,
			best_condition: 'NM',
			is_new: false,
			offers: {
				himarket: {
					price_cents: 8400,
					price_hkd: 655,
					condition: 'NM',
					url: 'https://www.himarket.hk/'
				},
				manapool: {
					price_cents: 8999,
					condition: 'NM',
					qty: 1,
					url: 'https://manapool.com/'
				}
			}
		}
	],
	zhs: [
		{
			set_code: '10e',
			collector_number: '196',
			language: 'zhs',
			finish: 'nonfoil',
			name: 'Demolish',
			edition: 'Tenth Edition',
			scryfall_id: 'f3558503-5124-44cb-8343-6dec0130f8f7',
			oracle_id: null,
			image_uri: scryfallSmall('f3558503-5124-44cb-8343-6dec0130f8f7'),
			lowest_price_cents: 14,
			best_condition: 'MP',
			is_new: true,
			offers: {
				cardtrader: {
					price_cents: 14,
					price_eur: 0.13,
					condition: 'MP',
					qty: 3,
					url: 'https://www.cardtrader.com/'
				}
			}
		},
		{
			set_code: '10e',
			collector_number: '22',
			language: 'zhs',
			finish: 'nonfoil',
			name: 'Holy Strength',
			edition: 'Tenth Edition',
			scryfall_id: 'e21264cb-d915-4431-92fd-b0aa32a715fc',
			oracle_id: null,
			image_uri: scryfallSmall('e21264cb-d915-4431-92fd-b0aa32a715fc'),
			lowest_price_cents: 18,
			best_condition: 'SP',
			is_new: false,
			offers: {
				cardtrader: {
					price_cents: 18,
					condition: 'SP',
					qty: 2,
					url: 'https://www.cardtrader.com/'
				},
				tcgplayer: {
					price_cents: 35,
					condition: 'NM',
					qty: 1,
					url: 'https://www.tcgplayer.com/'
				}
			}
		},
		{
			set_code: '10e',
			collector_number: '273',
			language: 'zhs',
			finish: 'nonfoil',
			name: 'Kavu Climber',
			edition: 'Tenth Edition',
			scryfall_id: 'b343c2ba-e646-4614-aace-9f8772974069',
			oracle_id: null,
			image_uri: scryfallSmall('b343c2ba-e646-4614-aace-9f8772974069'),
			lowest_price_cents: 22,
			best_condition: 'NM',
			is_new: false,
			offers: {
				cardtrader: {
					price_cents: 22,
					condition: 'NM',
					qty: 4,
					url: 'https://www.cardtrader.com/'
				}
			}
		}
	],
	de: [
		{
			set_code: '3ed',
			collector_number: '303',
			language: 'de',
			finish: 'nonfoil',
			name: 'Mountain',
			edition: 'Revised Edition',
			scryfall_id: 'f7035deb-befa-4ffc-8803-289cc1d1a0b3',
			oracle_id: null,
			image_uri: scryfallSmall('f7035deb-befa-4ffc-8803-289cc1d1a0b3'),
			lowest_price_cents: 139,
			best_condition: 'HP',
			is_new: true,
			offers: {
				cardtrader: {
					price_cents: 139,
					price_eur: 1.28,
					condition: 'HP',
					qty: 2,
					url: 'https://www.cardtrader.com/'
				}
			}
		},
		{
			set_code: 'all',
			collector_number: '28',
			language: 'de',
			finish: 'nonfoil',
			name: 'Force of Will',
			edition: 'Alliances',
			scryfall_id: '9a879b60-4381-447d-8a5a-8e0b6a1d49ca',
			oracle_id: null,
			image_uri: scryfallSmall('9a879b60-4381-447d-8a5a-8e0b6a1d49ca'),
			lowest_price_cents: 7600,
			best_condition: 'SP',
			is_new: false,
			offers: {
				cardtrader: {
					price_cents: 7600,
					price_eur: 69.9,
					condition: 'SP',
					qty: 1,
					url: 'https://www.cardtrader.com/'
				},
				cardkingdom: {
					price_cents: 8499,
					condition: 'MP',
					qty: 1,
					url: 'https://www.cardkingdom.com/'
				}
			}
		}
	],
	fr: [
		{
			set_code: 'mh2',
			collector_number: '138',
			language: 'fr',
			finish: 'nonfoil',
			name: 'Ragavan, Nimble Pilferer',
			edition: 'Modern Horizons 2',
			scryfall_id: 'a9738cda-adb1-47fb-9f4c-ecd930228c4d',
			oracle_id: null,
			image_uri: scryfallSmall('a9738cda-adb1-47fb-9f4c-ecd930228c4d'),
			lowest_price_cents: 3850,
			best_condition: 'NM',
			is_new: true,
			offers: {
				manapool: {
					price_cents: 3850,
					condition: 'NM',
					qty: 2,
					url: 'https://manapool.com/'
				},
				cardtrader: {
					price_cents: 4120,
					price_eur: 37.9,
					condition: 'NM',
					qty: 1,
					url: 'https://www.cardtrader.com/'
				}
			}
		}
	],
	it: [
		{
			set_code: 'pcy',
			collector_number: '45',
			language: 'it',
			finish: 'foil',
			name: 'Rhystic Study',
			edition: 'Prophecy',
			scryfall_id: '3394cefd-a3c6-4917-8f46-234e441ecfb6',
			oracle_id: null,
			image_uri: scryfallSmall('3394cefd-a3c6-4917-8f46-234e441ecfb6'),
			lowest_price_cents: 29500,
			best_condition: 'MP',
			is_new: false,
			offers: {
				cardtrader: {
					price_cents: 29500,
					price_eur: 271.4,
					condition: 'MP',
					qty: 1,
					url: 'https://www.cardtrader.com/'
				}
			}
		}
	],
	ru: [
		{
			set_code: 'mh2',
			collector_number: '439',
			language: 'ru',
			finish: 'etched',
			name: 'Scalding Tarn',
			edition: 'Modern Horizons 2',
			scryfall_id: '17c6ba55-2470-4dde-a7fa-137a60716c96',
			oracle_id: null,
			image_uri: scryfallSmall('17c6ba55-2470-4dde-a7fa-137a60716c96'),
			lowest_price_cents: 6200,
			best_condition: 'NM',
			is_new: true,
			offers: {
				tcgplayer: {
					price_cents: 6200,
					condition: 'NM',
					qty: 1,
					url: 'https://www.tcgplayer.com/'
				},
				manapool: {
					price_cents: 6495,
					condition: 'NM',
					qty: 1,
					url: 'https://manapool.com/'
				}
			}
		}
	]
};

function computeByMarketplace(items: CatalogItem[]): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const src of DEMO_SOURCES) counts[src] = 0;
	for (const item of items) {
		for (const [mp, offer] of Object.entries(item.offers || {})) {
			if (offer) counts[mp] = (counts[mp] || 0) + 1;
		}
	}
	return counts;
}

const DEMO_SUMMARIES: CatalogLanguageSummary[] = CATALOG_LANGUAGE_ORDER.map((code) => {
	const items = DEMO_ITEMS_BY_LANG[code] || [];
	const prices = items.map((i) => i.lowest_price_cents);
	return {
		code,
		total_items: items.length,
		new_items: items.filter((i) => i.is_new).length,
		by_marketplace: computeByMarketplace(items),
		min_price_cents: prices.length ? Math.min(...prices) : null,
		max_price_cents: prices.length ? Math.max(...prices) : null,
		bytes_gz: 0
	};
});

export const DEMO_CATALOG_MANIFEST: CatalogManifest = {
	version: 1,
	generated_at: DEMO_GENERATED_AT,
	sources: DEMO_SOURCES,
	total_items: DEMO_SUMMARIES.reduce((sum, s) => sum + s.total_items, 0),
	total_new_items: DEMO_SUMMARIES.reduce((sum, s) => sum + s.new_items, 0),
	languages: DEMO_SUMMARIES
};

export function getDemoCatalogLanguage(lang: string): CatalogLanguageResponse {
	const norm = String(lang || '')
		.trim()
		.toLowerCase();
	const items = DEMO_ITEMS_BY_LANG[norm] || [];
	return {
		version: 1,
		language: norm,
		generated_at: DEMO_GENERATED_AT,
		total_items: items.length,
		new_items: items.filter((i) => i.is_new).length,
		history_items: items.filter((i) => Boolean(i.hist)).length,
		by_marketplace: computeByMarketplace(items),
		items
	};
}

export function getDemoCatalogItemHistory(item: CatalogItem): CatalogHistoricalPricing | null {
	const h = item.hist;
	if (!h) return null;
	const nmLow = h.nm ?? null;
	const plLow = h.pl ?? null;
	const vendorLows: CatalogHistoricalPricing['vendor_lows'] = {};
	for (const [mp, offer] of Object.entries(item.offers || {})) {
		if (!offer || mp === 'cardmarket') continue;
		const floor =
			nmLow && mp === h.nm_v
				? nmLow
				: plLow && mp === h.pl_v
					? plLow
					: Math.max(offer.price_cents, 1);
		vendorLows[mp] = {
			low_cents: floor,
			low_cond: offer.condition,
			low_at: '2026-12-18T06:45:00.000Z',
			last_cents: offer.price_cents,
			last_at: DEMO_GENERATED_AT
		};
	}
	const history = [];
	const dates = [
		'2026-12-09',
		'2026-12-11',
		'2026-12-13',
		'2026-12-15',
		'2026-12-17',
		'2026-12-19',
		'2026-12-21'
	];
	for (let i = 0; i < dates.length; i++) {
		const mult = [1.14, 1.11, 1.09, 1.06, 1.04, 1.02, 1.0][i];
		history.push({
			date: dates[i],
			nm_cents: nmLow ? Math.round(nmLow * mult) : null,
			played_cents: plLow ? Math.round(plLow * mult) : null
		});
	}
	return {
		is_calibrated: Boolean(h.c),
		observation_count: 14,
		distinct_days_count: 7,
		first_observed_at: '2026-11-28T06:45:00.000Z',
		last_observed_at: DEMO_GENERATED_AT,
		nm_low_cents: nmLow,
		nm_low_vendor: h.nm_v ?? null,
		nm_low_condition: h.nm_c ?? null,
		nm_low_at: nmLow ? '2026-12-18T06:45:00.000Z' : null,
		nm_all_time_low_cents: nmLow,
		nm_all_time_low_vendor: h.nm_v ?? null,
		nm_all_time_low_condition: h.nm_c ?? null,
		nm_all_time_low_at: nmLow ? '2026-12-18T06:45:00.000Z' : null,
		nm_last_seen_cents: nmLow ? Math.round(nmLow * 1.03) : null,
		nm_last_seen_vendor: h.nm_v ?? null,
		nm_last_seen_condition: h.nm_c ?? null,
		nm_last_seen_at: nmLow ? DEMO_GENERATED_AT : null,
		played_low_cents: plLow,
		played_low_vendor: h.pl_v ?? null,
		played_low_condition: h.pl_c ?? null,
		played_low_at: plLow ? '2026-12-14T06:45:00.000Z' : null,
		played_all_time_low_cents: plLow,
		played_all_time_low_vendor: h.pl_v ?? null,
		played_all_time_low_condition: h.pl_c ?? null,
		played_all_time_low_at: plLow ? '2026-12-14T06:45:00.000Z' : null,
		played_last_seen_cents: plLow ? Math.round(plLow * 1.02) : null,
		played_last_seen_vendor: h.pl_v ?? null,
		played_last_seen_condition: h.pl_c ?? null,
		played_last_seen_at: plLow ? DEMO_GENERATED_AT : null,
		last_seen_cents: item.lowest_price_cents,
		last_seen_vendor: h.nm_v ?? h.pl_v ?? null,
		last_seen_condition: item.best_condition,
		last_seen_at: DEMO_GENERATED_AT,
		vendor_lows: vendorLows,
		history
	};
}
