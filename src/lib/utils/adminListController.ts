export interface AdminUserTableRow {
	userId?: string;
	username?: string;
	globalName?: string;
	membershipTier?: string;
	tierOverride?: boolean;
	scanningPaused?: boolean;
	inactivityWarningSentAt?: string | null;
	itemCount?: number;
	lastAccessed?: string;
	adminNotes?: string;
	[key: string]: unknown;
}

export interface AdminTierCounts {
	all: number;
	basic: number;
	premium: number;
	legacy: number;
	banned: number;
	paused: number;
}

export interface AdminStatusCounts {
	all: number;
	active: number;
	paused: number;
	warned: number;
	overridden: number;
}

export function computeAdminTierCounts(userTables: AdminUserTableRow[]): AdminTierCounts {
	return {
		all: userTables.length,
		basic: userTables.filter((t) => (t.membershipTier || 'Basic').toLowerCase() === 'basic').length,
		premium: userTables.filter((t) => (t.membershipTier || '').toLowerCase() === 'premium').length,
		legacy: userTables.filter((t) => (t.membershipTier || '').toLowerCase() === 'legacy').length,
		banned: userTables.filter((t) => (t.membershipTier || '').toLowerCase() === 'banned').length,
		paused: userTables.filter((t) => Boolean(t.scanningPaused)).length
	};
}

export function computeAdminStatusCounts(userTables: AdminUserTableRow[]): AdminStatusCounts {
	return {
		all: userTables.length,
		active: userTables.filter((t) => !t.scanningPaused && !t.inactivityWarningSentAt).length,
		paused: userTables.filter((t) => Boolean(t.scanningPaused)).length,
		warned: userTables.filter((t) => !t.scanningPaused && Boolean(t.inactivityWarningSentAt))
			.length,
		overridden: userTables.filter((t) => Boolean(t.tierOverride)).length
	};
}

const TIER_RANK: Record<string, number> = {
	legacy: 3,
	premium: 2,
	basic: 1,
	none: 0,
	banned: -1
};

export function filterAndSortAdminUsers<T extends AdminUserTableRow>(
	userTables: T[],
	tierFilter: string,
	userSearchQuery: string,
	sortBy: string,
	sortDirection: 'asc' | 'desc',
	statusFilter = 'all'
): T[] {
	const q = userSearchQuery.trim().toLowerCase();

	return userTables
		.filter((table) => {
			if (tierFilter !== 'all') {
				if (tierFilter === 'paused') {
					if (!table.scanningPaused) return false;
				} else {
					const tier = (table.membershipTier || 'basic').toLowerCase();
					if (tierFilter === 'none') {
						if (tier !== 'none' && tier !== '') return false;
					} else if (tier !== tierFilter) {
						return false;
					}
				}
			}
			if (statusFilter === 'paused' && !table.scanningPaused) return false;
			if (statusFilter === 'warned' && (table.scanningPaused || !table.inactivityWarningSentAt)) {
				return false;
			}
			if (statusFilter === 'active' && (table.scanningPaused || table.inactivityWarningSentAt)) {
				return false;
			}
			if (statusFilter === 'overridden' && !table.tierOverride) return false;
			if (!q) return true;
			return (
				Boolean(table.username && table.username.toLowerCase().includes(q)) ||
				Boolean(table.globalName && table.globalName.toLowerCase().includes(q)) ||
				Boolean(table.userId && table.userId.toLowerCase().includes(q)) ||
				Boolean(table.membershipTier && table.membershipTier.toLowerCase().includes(q)) ||
				Boolean(table.adminNotes && table.adminNotes.toLowerCase().includes(q))
			);
		})
		.sort((a, b) => {
			let cmp = 0;
			if (sortBy === 'username') {
				const nameA = a.globalName || a.username || '';
				const nameB = b.globalName || b.username || '';
				cmp = nameA.localeCompare(nameB);
			} else if (sortBy === 'userId') {
				cmp = (a.userId || '').localeCompare(b.userId || '');
			} else if (sortBy === 'itemCount') {
				cmp = (a.itemCount || 0) - (b.itemCount || 0);
			} else if (sortBy === 'tier') {
				const rankA = TIER_RANK[(a.membershipTier || '').toLowerCase()] ?? 0;
				const rankB = TIER_RANK[(b.membershipTier || '').toLowerCase()] ?? 0;
				cmp = rankA - rankB;
			} else if (sortBy === 'lastAccessed') {
				const timeA = a.lastAccessed ? new Date(a.lastAccessed).getTime() : 0;
				const timeB = b.lastAccessed ? new Date(b.lastAccessed).getTime() : 0;
				cmp = timeA - timeB;
			}
			return sortDirection === 'asc' ? cmp : -cmp;
		});
}
