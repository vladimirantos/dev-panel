import { afterEach, expect, it, vi } from "vitest";
import { DevPanelUI } from "./dev-panel-ui";
import { Toolbar } from "./toolbar/toolbar";
import { Draggable } from "./behaviors/draggable";

vi.mock("./toolbar/toolbar", () => ({
	Toolbar: vi.fn(class {
		popover = { element: {}, isOpen: false, updatePosition: vi.fn() };
		closePopover = vi.fn(() => { this.popover.isOpen = false; });
		dragHandle = new EventTarget();
		isMinimized = false;
		addWidget = vi.fn();
		constructor(private changed: () => void) {}
		minimize() { this.isMinimized = true; this.changed(); }
		expand() { this.isMinimized = false; this.changed(); }
	})
}));

vi.mock("./behaviors/draggable", () => ({ Draggable: vi.fn(class { destroy = vi.fn(); isDragging = vi.fn(() => false); }) }));

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

function setup(state: unknown) {
	const viewport = new EventTarget();
	vi.stubGlobal('window', viewport);
	const addListener = vi.spyOn(viewport, 'addEventListener');
	const observe = vi.fn();
	const disconnect = vi.fn();
	let resizeHost!: () => void;
	vi.stubGlobal('ResizeObserver', class {
		constructor(callback: () => void) { resizeHost = callback; }
		observe = observe;
		disconnect = disconnect;
	});
	const frames = new Map<number, FrameRequestCallback>();
	let id = 0;
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		frames.set(id, callback);
		return id++;
	});
	vi.stubGlobal('cancelAnimationFrame', (key: number) => frames.delete(key));
	function flush() {
		const callbacks = [...frames.values()];
		frames.clear();
		callbacks.forEach(callback => callback(0));
	}
	const host = {
		isConnected: false,
		remove() { this.isConnected = false; },
		style: { inset: '', removeProperty: vi.fn() },
		ownerDocument: { documentElement: { clientWidth: 800, clientHeight: 600 } },
		getBoundingClientRect: vi.fn(() => ({ width: 100, height: 36 })),
		attachShadow: () => ({ replaceChildren: vi.fn() })
	};
	vi.stubGlobal('document', Object.assign(new EventTarget(), {
		createElement: (tag: string) => tag === 'dev-panel' ? host : {},
		body: { appendChild: () => { host.isConnected = true; } }
	}));
	const setItem = vi.fn();
	vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(state), setItem });
	const ui = new DevPanelUI();
	ui.mount();
	return {
		ui, host, setItem, observe, disconnect, addListener, resizeHost, frames, flush,
		resize: () => viewport.dispatchEvent(new Event('resize')),
		toolbar: vi.mocked(Toolbar).mock.instances[0]!,
		drag: vi.mocked(Draggable).mock.instances[0]!
	};
}

it('restores within bounds without writing and retains the preferred position', () => {
	const position = { x: 900, y: 200 };
	const { host, toolbar, setItem } = setup({ isMinimized: true, position });
	expect(host.style.inset).toBe('200px auto auto 700px');
	expect(toolbar.isMinimized).toBe(true);
	expect(setItem).not.toHaveBeenCalled();
	toolbar.expand();
	expect(JSON.parse(setItem.mock.calls[0]![1])).toEqual({ isMinimized: false, position });
});

it('keeps the default anchor until the first completed drag', () => {
	const { toolbar, setItem } = setup(null);
	toolbar.minimize();
	expect(JSON.parse(setItem.mock.calls[0]![1])).toEqual({ isMinimized: true });
	toolbar.expand();
	const position = { x: 32, y: 40 };
	vi.mocked(Draggable).mock.calls[0]![2]!(position);
	expect(JSON.parse(setItem.mock.calls[2]![1])).toEqual({ isMinimized: false, position });
});

const positioned = { isMinimized: false, position: { x: 650, y: 500 } };

it('batches host and window changes and restores the preferred position without saving', () => {
	const { host, resize, resizeHost, flush, frames, setItem, observe } = setup(positioned);
	expect(observe).toHaveBeenCalledWith(host);
	const viewport = host.ownerDocument.documentElement;
	viewport.clientWidth = 500;
	viewport.clientHeight = 400;
	resize();
	resizeHost();
	resize();
	expect(frames.size).toBe(1);
	flush();
	expect(host.style.inset).toBe('364px auto auto 400px');
	viewport.clientWidth = 800;
	viewport.clientHeight = 600;
	resize();
	flush();
	expect(host.style.inset).toBe('500px auto auto 650px');
	host.getBoundingClientRect.mockReturnValue({ width: 300, height: 36 });
	resizeHost();
	flush();
	expect(host.style.inset).toBe('500px auto auto 500px');
	expect(setItem).not.toHaveBeenCalled();
});

it('preserves the CSS anchor without a saved position', () => {
	const { resize, resizeHost, frames, setItem } = setup(null);
	resize();
	resizeHost();
	expect(frames.size).toBe(0);
	expect(setItem).not.toHaveBeenCalled();
});

it('defers repositioning during capture until the drag ends', () => {
	const { host, drag, toolbar, resize, flush } = setup(positioned);
	host.ownerDocument.documentElement.clientWidth = 500;
	resize();
	vi.mocked(drag.isDragging).mockReturnValue(true);
	flush();
	expect(host.style.inset).toBe('500px auto auto 650px');
	vi.mocked(drag.isDragging).mockReturnValue(false);
	toolbar.dragHandle.dispatchEvent(new Event('lostpointercapture'));
	flush();
	expect(host.style.inset).toBe('500px auto auto 400px');
});

it('cancels frame zero, detaches listeners and resumes after remount', () => {
	const { ui, resize, frames, disconnect, addListener, observe, resizeHost } = setup(positioned);
	resize();
	expect(frames.has(0)).toBe(true);
	ui.unmount();
	expect(disconnect).toHaveBeenCalledOnce();
	expect(addListener.mock.calls[0]![2]).toMatchObject({ signal: { aborted: true } });
	resizeHost();
	expect(frames.size).toBe(0);
	ui.mount();
	expect(observe).toHaveBeenCalledTimes(2);
	resize();
	expect(frames.size).toBe(1);
	ui.unmount();
});

it('closes the active popover on unmount', () => {
	const { ui, toolbar } = setup(null);
	ui.unmount();
	expect(toolbar.closePopover).toHaveBeenCalledOnce();
});

function openPopover(toolbar: Toolbar) {
	Object.assign(toolbar.popover, { isOpen: true });
}

it('ignores pointer events from nested shadow roots and widget buttons', () => {
	const { toolbar, host } = setup(null);
	openPopover(toolbar);
	for (const path of [[{}, {}, toolbar.popover.element, {}, host, document], [{}, toolbar.element, host, document]]) {
		const event = new Event('pointerdown');
		Object.assign(event, { composedPath: () => path });
		document.dispatchEvent(event);
	}
	expect(toolbar.closePopover).not.toHaveBeenCalled();
});

it('closes on an outside press without blocking the application', () => {
	const { toolbar } = setup(null);
	openPopover(toolbar);
	const listener = vi.fn();
	document.addEventListener('pointerdown', listener);
	const event = new Event('pointerdown', { cancelable: true });
	expect(document.dispatchEvent(event)).toBe(true);
	expect(listener).toHaveBeenCalledOnce();
	expect(toolbar.closePopover).toHaveBeenCalledOnce();
});

it('only handles unconsumed Escape while open', () => {
	const { toolbar } = setup(null);
	const escape = () => Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' });
	document.dispatchEvent(escape());
	openPopover(toolbar);
	const handled = escape();
	handled.preventDefault();
	document.dispatchEvent(handled);
	document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Enter' }));
	expect(toolbar.closePopover).not.toHaveBeenCalled();
	expect(document.dispatchEvent(escape())).toBe(true);
	expect(toolbar.closePopover).toHaveBeenCalledOnce();
});

it('closes when the grip starts a drag', () => {
	const { toolbar, drag } = setup(null);
	openPopover(toolbar);
	toolbar.dragHandle.dispatchEvent(new Event('pointerdown'));
	expect(toolbar.closePopover).not.toHaveBeenCalled();
	vi.mocked(drag.isDragging).mockReturnValue(true);
	toolbar.dragHandle.dispatchEvent(new Event('pointerdown'));
	expect(toolbar.closePopover).toHaveBeenCalledOnce();
});

it('removes document handlers on unmount and restores them on remount', () => {
	const { ui, toolbar } = setup(null);
	ui.unmount();
	vi.mocked(toolbar.closePopover).mockClear();
	openPopover(toolbar);
	document.dispatchEvent(new Event('pointerdown'));
	document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
	expect(toolbar.closePopover).not.toHaveBeenCalled();
	ui.mount();
	document.dispatchEvent(new Event('pointerdown'));
	expect(toolbar.closePopover).toHaveBeenCalledOnce();
});

it('repositions an open popover on resize even at the default CSS anchor', () => {
	const { toolbar, resize, flush } = setup(null);
	openPopover(toolbar);
	resize();
	resize();
	flush();
	expect(toolbar.popover.updatePosition).toHaveBeenCalledOnce();
});
