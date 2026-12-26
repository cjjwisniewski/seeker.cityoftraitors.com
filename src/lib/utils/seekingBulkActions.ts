import { fetchWithAuth } from '$lib/utils/api';
import { getCardKey } from '$lib/utils/seekingUtils';

export interface SeekingCardRef {
	name?: string;
	set_code: string;
	collector_number: string;
	language: string;
	finish: string;
	max_price_cap?: number | null;
	min_condition?: string | null;
	[key: string]: unknown;
}

export interface BulkProgress {
	current: number;
	total: number;
}

export interface BulkDeleteResult {
	deletedKeys: Set<string>;
	deletedCount: number;
	failedCount: number;
}

export interface BulkUpdateResult {
	updatedKeys: Set<string>;
	updatedCount: number;
	failedCount: number;
}

export async function runBulkDelete(
	cardsToDelete: SeekingCardRef[],
	deleteUrl: string,
	onProgress: (progress: BulkProgress) => void
): Promise<BulkDeleteResult> {
	const progress: BulkProgress = { current: 0, total: cardsToDelete.length };
	const deletedKeys = new Set<string>();
	let deletedCount = 0;
	let failedCount = 0;

	onProgress({ ...progress });

	for (const card of cardsToDelete) {
		try {
			const res = await fetchWithAuth(deleteUrl, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`
				})
			});
			if (!res) {
				failedCount += cardsToDelete.length - progress.current;
				break;
			}
			if (res.ok) {
				deletedKeys.add(getCardKey(card));
				deletedCount++;
			} else {
				failedCount++;
				console.error(`Failed to delete card ${card.name}: HTTP ${res.status}`);
			}
		} catch (err) {
			failedCount++;
			console.error(`Failed to delete card ${card.name}:`, err);
		}
		progress.current++;
		onProgress({ ...progress });
	}

	return { deletedKeys, deletedCount, failedCount };
}

export async function runBulkCardPatch(
	cardsToUpdate: SeekingCardRef[],
	updateUrl: string,
	patch: Record<string, unknown>,
	onProgress: (progress: BulkProgress) => void,
	errorLabel: string
): Promise<BulkUpdateResult> {
	const progress: BulkProgress = { current: 0, total: cardsToUpdate.length };
	const updatedKeys = new Set<string>();
	let updatedCount = 0;
	let failedCount = 0;

	onProgress({ ...progress });

	for (const card of cardsToUpdate) {
		try {
			const res = await fetchWithAuth(updateUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`,
					...patch
				})
			});
			if (!res) {
				failedCount += cardsToUpdate.length - progress.current;
				break;
			}
			if (res.ok) {
				updatedKeys.add(getCardKey(card));
				updatedCount++;
			} else {
				failedCount++;
				console.error(`Failed to ${errorLabel} for ${card.name}: HTTP ${res.status}`);
			}
		} catch (err) {
			failedCount++;
			console.error(`Failed to ${errorLabel} for ${card.name}:`, err);
		}
		progress.current++;
		onProgress({ ...progress });
	}

	return { updatedKeys, updatedCount, failedCount };
}
