import { describe, expect, it, vi } from "vitest";
import { Draggable } from "./draggable";

function setup() {
	const element = {
		classList: { add: vi.fn(), remove: vi.fn() },
		style: { inset: '' },
		ownerDocument: { documentElement: { clientWidth: 800, clientHeight: 600 } },
		getBoundingClientRect: () => ({ left: 100, top: 50, width: 200, height: 36 })
	};
	const handle = Object.assign(new EventTarget(), {
		setPointerCapture: vi.fn(),
		hasPointerCapture: vi.fn(() => true),
		releasePointerCapture: vi.fn()
	});
	const onDragEnd = vi.fn();
	const drag = new Draggable(element as unknown as HTMLElement, handle as unknown as HTMLElement, onDragEnd);
	function send(type: string, options: Partial<PointerEvent> = {}) {
		handle.dispatchEvent(Object.assign(new Event(type), {
			pointerId: 1, isPrimary: true, button: 0, clientX: 110, clientY: 62, ...options
		}));
	}
	return { element, handle, drag, send, onDragEnd };
}

describe('Draggable', () => {
	it('preserves the grab offset and clamps all four edges', () => {
		const { element, handle, send } = setup();
		send('pointerdown');
		expect(handle.setPointerCapture).toHaveBeenCalledWith(1);
		send('pointermove');
		expect(element.style.inset).toBe('50px auto auto 100px');
		send('pointermove', { clientX: 220, clientY: 200 });
		expect(element.style.inset).toBe('188px auto auto 210px');
		send('pointermove', { clientX: -10, clientY: -10 });
		expect(element.style.inset).toBe('0px auto auto 0px');
		send('pointermove', { clientX: 900, clientY: 700 });
		expect(element.style.inset).toBe('564px auto auto 600px');
	});

	it('ignores secondary buttons and unrelated pointers', () => {
		const { element, drag, send } = setup();
		send('pointerdown', { button: 2 });
		send('pointerdown', { isPrimary: false });
		expect(drag.isDragging()).toBe(false);
		send('pointerdown');
		send('pointerdown', { pointerId: 2 });
		send('pointermove', { pointerId: 2 });
		send('pointerup', { pointerId: 2 });
		expect(element.style.inset).toBe('');
		expect(drag.isDragging()).toBe(true);
	});

	it.each(['pointerup', 'pointercancel', 'lostpointercapture'])('ends the drag on %s and allows another drag', type => {
		const { element, handle, drag, send } = setup();
		send('pointerdown');
		handle.hasPointerCapture.mockReturnValue(type !== 'lostpointercapture');
		send(type);
		send('pointermove');
		expect(element.style.inset).toBe('');
		expect(drag.isDragging()).toBe(false);
		expect(handle.releasePointerCapture).toHaveBeenCalledTimes(type === 'lostpointercapture' ? 0 : 1);
		send('pointerdown');
		expect(drag.isDragging()).toBe(true);
	});

	it('releases capture and ignores further input after destruction', () => {
		const { element, handle, drag, send } = setup();
		send('pointerdown');
		drag.destroy();
		drag.destroy();
		send('pointerdown');
		send('pointermove');
		expect(handle.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1);
		expect(element.style.inset).toBe('');
		expect(drag.isDragging()).toBe(false);
	});
});

describe('Drag completion', () => {
	it('reports the final clamped position only once on release', () => {
		const { send, onDragEnd } = setup();
		send('pointerdown');
		send('pointermove', { clientX: 200 });
		send('pointermove', { clientX: 900, clientY: 100 });
		expect(onDragEnd).not.toHaveBeenCalled();
		send('pointerup');
		send('lostpointercapture');
		expect(onDragEnd).toHaveBeenCalledExactlyOnceWith({ x: 600, y: 88 });
	});

	it('ignores a click and a drag back to the original position', () => {
		const { send, element, onDragEnd } = setup();
		send('pointerdown');
		send('pointerup');
		send('pointerdown');
		send('pointermove', { clientX: 300 });
		send('pointermove');
		send('pointerup');
		expect(onDragEnd).not.toHaveBeenCalled();
		expect(element.style.inset).toBe('');
	});

	it.each(['pointercancel', 'lostpointercapture', 'destroy'])('rolls back on %s', reason => {
		const { send, drag, element, onDragEnd } = setup();
		element.style.inset = '50px auto auto 100px';
		send('pointerdown');
		send('pointermove', { clientX: 300 });
		if (reason === 'destroy') {
			drag.destroy();
		} else {
			send(reason);
		}
		expect(element.style.inset).toBe('50px auto auto 100px');
		expect(onDragEnd).not.toHaveBeenCalled();
	});
});
