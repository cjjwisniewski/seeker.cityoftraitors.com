import { writable } from 'svelte/store';
import type { DemoUserSettings } from './demoTypes';

export const DEMO_USER_ID = 'demo-user-0000';
export const DEMO_MAX_CARDS = 150;

export const DEMO_STORAGE_KEYS = {
	ACTIVE: 'seeker_demo_active',
	CARDS: 'seeker_demo_seeking_list_v2',
	SETTINGS: 'seeker_demo_user_settings_v1',
	ALERTS: 'seeker_demo_alerts_v2'
} as const;

export const DEFAULT_DEMO_SETTINGS: DemoUserSettings = {
	stockAlertEnabled: true,
	stockDigestEnabled: true,
	stockDigestHourUtc: 14,
	priceDropAlertEnabled: true,
	priceDropThreshold: 10,
	preferredLanguage: 'en',
	preferredFinish: 'nonfoil',
	minCondition: 'ANY',
	marketplaceCardtraderEnabled: true,
	marketplaceTcgplayerEnabled: true,
	marketplaceEbayEnabled: true,
	marketplaceManapoolEnabled: true,
	marketplaceCardkingdomEnabled: true,
	marketplaceHimarketEnabled: true,
	marketplaceHareruyaEnabled: true,
	marketplaceRutenEnabled: true,
	marketplaceCardmarketEnabled: false
};

export interface DemoSyntheticUser {
	id: string;
	discordId: string;
	username: string;
	globalName: string;
	discriminator: string;
	avatar: string | null;
	roles: string[];
	isAdmin: false;
	membershipTier: 'Premium';
	scanningPaused: false;
	settings: DemoUserSettings;
}

export function createDemoUser(settings: DemoUserSettings): DemoSyntheticUser {
	return {
		id: DEMO_USER_ID,
		discordId: '000000000000000000',
		username: 'Demo Seeker',
		globalName: 'Demo Mode',
		discriminator: '0',
		avatar: null,
		roles: [],
		isAdmin: false,
		membershipTier: 'Premium',
		scanningPaused: false,
		settings
	};
}

export const demoResetNonce = writable<number>(0);
