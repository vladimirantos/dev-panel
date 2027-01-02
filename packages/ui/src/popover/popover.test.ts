import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Popover } from "./popover";

class TestElement extends EventTarget {
	isConnected = true;
	style = { left: '', top: '', maxHeight: '' };
	dataset: Record<string, string> = {};
	ownerDocument = { documentElement: { clientWidth: 800, clientHeight: 600 } };
	getBoundingClientRect = vi.fn(() => ({ width: 320, height: 200 }));
	className = '';
	hidden = false;
	children: TestElement[] = [];
	shadowRoot: TestElement | null = null;

	appendChild(child: TestElement) {
		this.children.push(child);
	}

	attachShadow() {
		if (this.shadowRoot) {
			throw new Error('Shadow root already attached');
		}
		return this.shadowRoot = new TestElement();
	}

	replaceChildren(...children: TestElement[]) {
		this.children = children;
	}
}

describe('Popover', () => {
	let popover: Popover;
	let container: TestElement;
	let toolbar: HTMLElement;
	let anchor: HTMLElement;
	let resize: () => void;
	const disconnect = vi.fn();
	const observe = vi.fn();

	beforeEach(() => {
		vi.stubGlobal('document', { createElement: () => new TestElement() });
		vi.stubGlobal('ResizeObserver', class {
			constructor(callback: () => void) { resize = callback; }
			observe = observe;
			disconnect = disconnect;
		});
		toolbar = document.createElement('div');
		anchor = document.createElement('button');
		toolbar.appendChild(anchor);
		toolbar.getBoundingClientRect = () => ({ top: 548, bottom: 584 } as DOMRect);
		anchor.getBoundingClientRect = () => ({ left: 380, width: 40 } as DOMRect);
		popover = new Popover();
		container = (popover.element as unknown as TestElement).children[0]!;
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('starts hidden with an empty content shadow root', () => {
		expect(popover.element.className).toBe('popover');
		expect(popover.isOpen).toBe(false);
		expect(container.className).toBe('popover-content');
		expect(container.shadowRoot?.children).toHaveLength(0);
	});

	it('replaces the content while keeping the same shadow root', () => {
		const root = container.shadowRoot!;
		const first = document.createElement('div');
		const second = document.createElement('div');
		popover.open(first, anchor, toolbar);
		expect(popover.isOpen).toBe(true);
		expect(root.children[0]).toBe(first);
		popover.open(second, anchor, toolbar);
		expect(container.shadowRoot).toBe(root);
		expect(root.children).toHaveLength(1);
		expect(root.children[0]).toBe(second);
	});

	it('clears content on close and supports reopening after repeated closes', () => {
		const root = container.shadowRoot!;
		popover.open(document.createElement('div'), anchor, toolbar);
		popover.close();
		expect(popover.isOpen).toBe(false);
		expect(root.children).toHaveLength(0);
		popover.close();
		const content = document.createElement('div');
		popover.open(content, anchor, toolbar);
		expect(root.children[0]).toBe(content);
		expect(popover.isOpen).toBe(true);
	});

	it('centers above the active widget and follows horizontal toolbar scrolling', () => {
		popover.open(document.createElement('div'), anchor, toolbar);
		expect(popover.element.style).toMatchObject({ left: '240px', top: '344px', maxHeight: '528px' });
		expect(popover.element.dataset.placement).toBe('top');
		anchor.getBoundingClientRect = () => ({ left: 0, width: 40 } as DOMRect);
		toolbar.dispatchEvent(new Event('scroll'));
		expect(popover.element.style.left).toBe('16px');
	});

	it('remeasures unclipped content and switches sides as space changes', () => {
		toolbar.getBoundingClientRect = () => ({ top: 100, bottom: 136 } as DOMRect);
		popover.open(document.createElement('div'), anchor, toolbar);
		expect(observe).toHaveBeenCalledWith(container);
		expect(observe).toHaveBeenCalledWith(anchor);
		expect(popover.element.dataset.placement).toBe('bottom');
		expect(popover.element.style.top).toBe('140px');
		popover.element.getBoundingClientRect = () => {
			expect(popover.element.style.maxHeight).toBe('none');
			return { width: 400, height: 500 } as DOMRect;
		};
		resize();
		expect(popover.element.style.maxHeight).toBe('444px');
		expect(popover.element.style.left).toBe('200px');
		toolbar.getBoundingClientRect = () => ({ top: 548, bottom: 584 } as DOMRect);
		resize();
		expect(popover.element.dataset.placement).toBe('top');
		expect(popover.element.style.top).toBe('44px');
	});

	it('stops tracking size and scroll when closed', () => {
		const remove = vi.spyOn(toolbar, 'removeEventListener');
		popover.open(document.createElement('div'), anchor, toolbar);
		popover.close();
		expect(disconnect).toHaveBeenCalledOnce();
		expect(remove).toHaveBeenCalledWith('scroll', popover.updatePosition);
		resize();
		expect(popover.element.getBoundingClientRect).toHaveBeenCalledOnce();
	});
});
