import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Minus, Terminal } from "lucide";
import { createIcon } from "../components/icon";
import { Toolbar } from "./toolbar";

vi.mock("../components/icon", () => ({
	createIcon: vi.fn(() => document.createElement('svg'))
}));

class TestElement extends EventTarget {
	private classes = new Set<string>();
	classList = {
		add: vi.fn((...names: string[]) => names.forEach(name => this.classes.add(name))),
		contains: (name: string) => this.classes.has(name),
		toggle: (name: string, force = !this.classes.has(name)) => {
			if (force) {
				this.classes.add(name);
			} else {
				this.classes.delete(name);
			}
			return force;
		}
	};
	hidden = false;
	shadowRoot?: TestElement;
	attachShadow() {
		return this.shadowRoot = new TestElement();
	}
	dataset: Record<string, string> = {};
	title = '';
	children: TestElement[] = [];
	appendChild = vi.fn((child: TestElement) => this.insertBefore(child, null));
	insertBefore(child: TestElement, anchor: TestElement | null) {
		const index = anchor ? this.children.indexOf(anchor) : this.children.length;
		if (index < 0) {
			throw new Error('Missing anchor');
		}
		this.children.splice(index, 0, child);
		child.remove.mockImplementation(() => {
			this.children = this.children.filter(item => item !== child);
		});
		return child;
	}
	replaceChildren = vi.fn((...children: TestElement[]) => {
		this.children = children;
	});
	remove = vi.fn();
}

class TestButton extends TestElement {
	type = '';
	attributes = new Map<string, string>();
	setAttribute = vi.fn((name: string, value: string) => this.attributes.set(name, value));
}

describe('Toolbar', () => {
	let toolbar: Toolbar;

	beforeEach(() => {
		vi.stubGlobal('ResizeObserver', class {
			observe = vi.fn();
			disconnect = vi.fn();
		});
		vi.stubGlobal('HTMLButtonElement', TestButton);
		vi.stubGlobal('document', {
			createElement: (tag: string) => tag === 'button' ? new TestButton() : new TestElement()
		});
		toolbar = new Toolbar();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	function createWidget(id = 'errors') {
		return { id, title: 'Errors', render: vi.fn(() => document.createElement('span')), destroy: vi.fn() };
	}

	function addPopover(id: string) {
		const renderPopover = vi.fn(() => document.createElement('section'));
		toolbar.addWidget({ ...createWidget(id), renderPopover });
		const button = root().children.find(child => child.dataset.widgetId === id) as TestButton;
		return {
			renderPopover,
			click: () => button.dispatchEvent(new Event('click')),
			expanded: () => button.attributes.get('aria-expanded')
		};
	}

	it('renders on demand, switches the shared content and toggles closed', () => {
		const first = addPopover('first');
		const second = addPopover('second');
		const container = toolbar.popover.element as unknown as TestElement;
		const content = container.children[0]!.shadowRoot!;
		expect(first.expanded()).toBe('false');
		first.click();
		expect(first.expanded()).toBe('true');
		expect(toolbar.popover.isOpen).toBe(true);
		expect(second.renderPopover).not.toHaveBeenCalled();
		second.click();
		expect(first.expanded()).toBe('false');
		expect(second.expanded()).toBe('true');
		expect(content.children[0]).toBe(second.renderPopover.mock.results[0]!.value);
		second.click();
		expect(second.expanded()).toBe('false');
		expect(toolbar.popover.isOpen).toBe(false);
		expect(content.children).toHaveLength(0);
		second.click();
		expect(second.renderPopover).toHaveBeenCalledTimes(2);
	});

	it.each(['remove', 'clear', 'minimize'])('closes the active widget on %s', action => {
		const active = addPopover('active');
		addPopover('other');
		active.click();
		toolbar.removeWidget('other');
		expect(toolbar.popover.isOpen).toBe(true);
		if (action === 'remove') {
			toolbar.removeWidget('active');
		} else if (action === 'clear') {
			toolbar.clear();
		} else {
			toolbar.minimize();
		}
		expect(toolbar.popover.isOpen).toBe(false);
		expect(active.expanded()).toBe('false');
	});

	it('recovers after a plugin fails to render', () => {
		const first = addPopover('first');
		const second = addPopover('second');
		first.click();
		second.renderPopover.mockImplementationOnce(() => { throw new Error('Failed'); });
		second.click();
		expect(toolbar.popover.isOpen).toBe(false);
		expect(first.expanded()).toBe('false');
		expect(second.expanded()).toBe('false');
		second.click();
		expect(toolbar.popover.isOpen).toBe(true);
	});

	function getWrapper(): TestElement {
		return root().children.find(child => child.dataset.widgetId === 'errors')!;
	}

	function root(): TestElement {
		return toolbar.element as unknown as TestElement;
	}

	it('reports only actual changes after updating the toolbar', () => {
		const changed = vi.fn((value: boolean) => [value, toolbar.isMinimized]);
		toolbar = new Toolbar(changed);
		toolbar.expand();
		toolbar.minimize();
		toolbar.minimize();
		toolbar.toggle();
		expect(changed.mock.results.map(result => result.value)).toEqual([[true, true], [false, false]]);
	});

	it('keeps the same toggle last across registration and clearing', () => {
		const button = root().children.at(-1);
		expect(button).toBeInstanceOf(TestButton);
		toolbar.addWidget(createWidget());
		toolbar.addWidget(createWidget('apps'));
		expect(root().children.map(child => child.dataset.widgetId)).toEqual([undefined, 'errors', 'apps', undefined]);
		expect(root().children.at(-1)).toBe(button);
		toolbar.clear();
		toolbar.addWidget(createWidget());
		expect(root().children).toHaveLength(3);
		expect(root().children[0]).toBe(toolbar.dragHandle);
		expect(root().children.at(-1)).toBe(button);
	});

	it('keeps the icon and accessible state in sync without redundant renders', () => {
		const button = root().children.at(-1) as TestButton;
		function check(minimized: boolean) {
			const title = minimized ? 'Expand DevPanel' : 'Minimize DevPanel';
			expect(toolbar.isMinimized).toBe(minimized);
			expect(button.title).toBe(title);
			expect(button.attributes.get('aria-label')).toBe(title);
			expect(button.attributes.get('aria-expanded')).toBe(String(!minimized));
			expect(createIcon).toHaveBeenLastCalledWith(minimized ? Terminal : Minus, 18);
			expect(button.children).toHaveLength(1);
		}

		check(false);
		toolbar.minimize();
		toolbar.minimize();
		check(true);
		toolbar.expand();
		toolbar.expand();
		check(false);
		expect(button.replaceChildren).toHaveBeenCalledTimes(3);
		toolbar.toggle();
		check(true);
		button.dispatchEvent(new Event('click'));
		check(false);
	});

	it('toggles without destroying widgets and remains usable after clear', () => {
		const widget = createWidget();
		toolbar.addWidget(widget);
		const button = root().children.find(child => child.classList.contains('toolbar-minimize-button'))!;
		button.dispatchEvent(new Event('click'));
		expect(root().classList.contains('minimized')).toBe(true);
		expect(toolbar.hasWidget(widget.id)).toBe(true);
		expect(widget.destroy).not.toHaveBeenCalled();

		toolbar.clear();
		expect(root().children).toEqual([toolbar.dragHandle, button]);
		button.dispatchEvent(new Event('click'));
		expect(root().classList.contains('minimized')).toBe(false);
		expect(widget.destroy).toHaveBeenCalledTimes(1);
	});

	it('wraps informational content without a button', () => {
		const widget = createWidget();
		toolbar.addWidget(widget);
		const wrapper = getWrapper();
		expect(toolbar.element.classList.add).toHaveBeenCalledWith('toolbar');
		expect(wrapper).not.toBeInstanceOf(TestButton);
		expect(wrapper.classList.add).toHaveBeenCalledWith('toolbar-widget');
		expect(wrapper.dataset.widgetId).toBe(widget.id);
		expect(wrapper.title).toBe(widget.title);
		expect(wrapper.appendChild).toHaveBeenCalledExactlyOnceWith(widget.render.mock.results[0]!.value);
	});

	it('invokes an action through a labelled button', () => {
		const onClick = vi.fn();
		toolbar.addWidget({ ...createWidget(), onClick });
		const button = getWrapper() as TestButton;
		expect(button.type).toBe('button');
		expect(button.setAttribute).toHaveBeenCalledWith('aria-label', 'Errors');
		button.dispatchEvent(new Event('click'));
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it('creates a button without eagerly rendering the popover', () => {
		const renderPopover = vi.fn(() => document.createElement('div'));
		toolbar.addWidget({ ...createWidget(), renderPopover });
		expect(getWrapper()).toBeInstanceOf(TestButton);
		expect(renderPopover).not.toHaveBeenCalled();
	});

	it('rejects ambiguous interactions before rendering', () => {
		const widget = createWidget();
		expect(() => toolbar.addWidget({ ...widget, onClick: vi.fn(), renderPopover: widget.render })).toThrow(/both/);
		expect(widget.render).not.toHaveBeenCalled();
		expect(toolbar.hasWidget(widget.id)).toBe(false);
	});

	it('allows retrying a failed render and rejects duplicates after success', () => {
		const widget = createWidget();
		widget.render.mockImplementationOnce(() => { throw new Error('Render failed'); });
		expect(() => toolbar.addWidget(widget)).toThrow('Render failed');
		expect(root().children.some(child => child.dataset.widgetId === widget.id)).toBe(false);
		toolbar.addWidget(widget);
		expect(toolbar.hasWidget(widget.id)).toBe(true);
		expect(() => toolbar.addWidget(widget)).toThrow(/already added/);
		expect(widget.render).toHaveBeenCalledTimes(2);
	});

	it('unregisters before cleanup and removes the wrapper exactly once', () => {
		const widget = createWidget();
		const destroy = vi.fn(() => toolbar.removeWidget(widget.id));
		toolbar.addWidget({ ...widget, destroy });
		const wrapper = getWrapper();
		expect(toolbar.removeWidget(widget.id)).toBe(true);
		expect(destroy).toHaveReturnedWith(false);
		expect(toolbar.removeWidget(widget.id)).toBe(false);
		expect(wrapper.remove).toHaveBeenCalledTimes(1);
		expect(destroy).toHaveBeenCalledTimes(1);
	});

	it('continues clearing when a widget throws during cleanup', () => {
		const failing = createWidget();
		const remaining = createWidget('apps');
		failing.destroy.mockImplementation(() => { throw new Error('Cleanup failed'); });
		toolbar.addWidget(failing);
		toolbar.addWidget(remaining);

		toolbar.clear();

		expect(toolbar.hasWidget(failing.id)).toBe(false);
		expect(toolbar.hasWidget(remaining.id)).toBe(false);
		expect(remaining.destroy).toHaveBeenCalledTimes(1);
	});

	it('clears all widgets exactly once', () => {
		const widgets = [createWidget(), createWidget('apps')];
		widgets.forEach(widget => toolbar.addWidget(widget));
		toolbar.clear();
		toolbar.clear();
		for (const widget of widgets) {
			expect(toolbar.hasWidget(widget.id)).toBe(false);
			expect(widget.destroy).toHaveBeenCalledTimes(1);
		}
	});
});
