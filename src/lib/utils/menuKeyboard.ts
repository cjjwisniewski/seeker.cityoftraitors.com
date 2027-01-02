/**
 * Keyboard navigation handler for ARIA `role="menu"` popovers.
 * Cycles focus across enabled `[role="menuitem"]` descendants on ArrowDown,
 * ArrowUp, Home, and End.
 */
export function handleMenuKeydown(event: KeyboardEvent): void {
	const key = event.key;
	if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') {
		return;
	}
	const menu = event.currentTarget as HTMLElement | null;
	if (!menu) return;
	const items = Array.from(
		menu.querySelectorAll<HTMLElement>(
			'[role="menuitem"]:not(:disabled):not([aria-disabled="true"])'
		)
	);
	if (items.length === 0) return;

	event.preventDefault();
	const active = document.activeElement as HTMLElement | null;
	const currentIndex = active ? items.indexOf(active) : -1;

	let nextIndex = 0;
	if (key === 'Home') {
		nextIndex = 0;
	} else if (key === 'End') {
		nextIndex = items.length - 1;
	} else if (key === 'ArrowDown') {
		nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
	} else {
		nextIndex =
			currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
	}

	items[nextIndex]?.focus();
}
