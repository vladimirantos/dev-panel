import { describe, expect, it } from "vitest";
import { calculatePopoverPosition } from "./popover-position";

describe('calculatePopoverPosition', () => {
	const viewport = { width: 800, height: 600 };
	const anchor = { left: 380, width: 40 };
	const popover = { width: 320, height: 200 };

	it.each([
		{ center: 400, top: 548, height: 200, x: 240, y: 340, maxHeight: 524, placement: 'top' },
		{ center: 20, top: 16, height: 200, x: 16, y: 60, maxHeight: 524, placement: 'bottom' },
		{ center: 780, top: 282, height: 400, x: 464, y: 16, maxHeight: 258, placement: 'top' },
		{ center: 400, top: 100, height: 600, x: 240, y: 144, maxHeight: 440, placement: 'bottom' },
		{ center: 400, top: 224, height: 200, x: 240, y: 16, maxHeight: 200, placement: 'top' },
		{ center: 400, top: 225, height: 200, x: 240, y: 17, maxHeight: 201, placement: 'top' }
	])('places a $height px panel at $placement for center $center and top $top', ({ center, top, height, ...expected }) => {
		const widget = { left: center - 20, width: 40 };
		const toolbar = { top, bottom: top + 36 };
		expect(calculatePopoverPosition(widget, toolbar, { ...popover, height }, viewport, 8)).toEqual(expected);
	});

	it('supports custom spacing and fractional coordinates', () => {
		const toolbar = { top: 215.5, bottom: 251.5 };
		const result = calculatePopoverPosition({ ...anchor, left: 380.5 }, toolbar, popover, viewport, 5, 10);
		expect(result).toEqual({ x: 240.5, y: 10.5, maxHeight: 200.5, placement: 'top' });
	});

	it('reduces margins evenly when the panel barely fits', () => {
		const result = calculatePopoverPosition(anchor, { top: 10, bottom: 46 }, popover, { width: 330, height: 600 });
		expect(result.x).toBe(5);
	});

	it('keeps coordinates and available height non-negative on a tiny viewport', () => {
		const result = calculatePopoverPosition(anchor, { top: 0, bottom: 36 }, popover, { width: 100, height: 36 });
		expect(result).toEqual({ x: 0, y: 0, maxHeight: 0, placement: 'top' });
	});
});
