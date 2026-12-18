import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toolbar } from "./toolbar";

class TestElement extends EventTarget {
	classList = { add: vi.fn() };
	dataset: Record<string, string> = {};
	title = '';
	appendChild = vi.fn();
	remove = vi.fn();
}

class TestButton extends TestElement {
	type = '';
	setAttribute = vi.fn();
}

describe('Toolbar', () => {
	let toolbar: Toolbar;

	beforeEach(() => {
		vi.stubGlobal('HTMLButtonElement', TestButton);
		vi.stubGlobal('document', {
			createElement: (tag: string) => tag === 'button' ? new TestButton() : new TestElement()
		});
		toolbar = new Toolbar();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	function createWidget(id = 'errors') {
		return { id, title: 'Errors', render: vi.fn(() => document.createElement('span')), destroy: vi.fn() };
	}

	function getWrapper(): TestElement {
		return vi.mocked(toolbar.element.appendChild).mock.calls[0]![0] as unknown as TestElement;
	}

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
		expect(toolbar.element.appendChild).not.toHaveBeenCalled();
		toolbar.addWidget(widget);
		expect(toolbar.hasWidget(widget.id)).toBe(true);
		expect(() => toolbar.addWidget(widget)).toThrow(/already added/);
		expect(widget.render).toHaveBeenCalledTimes(2);
	});

	it('unregisters before cleanup and removes the wrapper exactly once', () => {
		const widget = createWidget();
		const destroy = vi.fn(() => toolbar.removeWidget(widget.id));
		toolbar.addWidget({ ...widget, destroy });
		expect(toolbar.removeWidget(widget.id)).toBe(true);
		expect(destroy).toHaveReturnedWith(false);
		expect(toolbar.removeWidget(widget.id)).toBe(false);
		expect(getWrapper().remove).toHaveBeenCalledTimes(1);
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
