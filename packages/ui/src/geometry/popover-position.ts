import type { Position } from "./position";
import type { Size } from "./size";

export interface PopoverPosition extends Position {
	readonly maxHeight: number;
	readonly placement: 'top' | 'bottom';
}

export function calculatePopoverPosition(
	anchor: Pick<DOMRectReadOnly, 'left' | 'width'>,
	toolbar: Pick<DOMRectReadOnly, 'top' | 'bottom'>,
	popover: Size,
	viewport: Size,
	gap = 4,
	margin = 16
): PopoverPosition {
	const centeredX = anchor.left + (anchor.width - popover.width) / 2;
	const remainingWidth = Math.max(0, viewport.width - popover.width);
	const horizontalMargin = Math.min(margin, remainingWidth / 2);
	const x = Math.max(horizontalMargin, Math.min(centeredX, remainingWidth - horizontalMargin));

	const above = Math.max(0, toolbar.top - gap - margin);
	const below = Math.max(0, viewport.height - toolbar.bottom - gap - margin);
	const useTop = popover.height <= above || above >= below;
	const maxHeight = useTop ? above : below;
	const y = useTop ? toolbar.top - gap - Math.min(popover.height, maxHeight) : toolbar.bottom + gap;

	return {
		x,
		y: Math.max(0, Math.min(y, viewport.height)),
		maxHeight,
		placement: useTop ? 'top' : 'bottom'
	};
}
