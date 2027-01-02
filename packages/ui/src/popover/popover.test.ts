import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Popover } from "./popover";

class TestElement {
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

	beforeEach(() => {
		vi.stubGlobal('document', { createElement: () => new TestElement() });
		popover = new Popover();
		container = (popover.element as unknown as TestElement).children[0]!;
	});

	afterEach(() => {
		vi.unstubAllGlobals();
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
		popover.open(first);
		expect(popover.isOpen).toBe(true);
		expect(root.children[0]).toBe(first);
		popover.open(second);
		expect(container.shadowRoot).toBe(root);
		expect(root.children).toHaveLength(1);
		expect(root.children[0]).toBe(second);
	});

	it('clears content on close and supports reopening after repeated closes', () => {
		const root = container.shadowRoot!;
		popover.open(document.createElement('div'));
		popover.close();
		expect(popover.isOpen).toBe(false);
		expect(root.children).toHaveLength(0);
		popover.close();
		const content = document.createElement('div');
		popover.open(content);
		expect(root.children[0]).toBe(content);
		expect(popover.isOpen).toBe(true);
	});
});
