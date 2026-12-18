import { afterEach, describe, expect, it, vi } from "vitest";
import { Toolbar } from "./toolbar";

describe('Toolbar', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('allows retrying a failed render and rejects duplicates after success', () => {
		const appendChild = vi.fn();
		const add = vi.fn();
		vi.stubGlobal('document', { createElement: () => ({ classList: { add }, appendChild }) });

		const toolbar = new Toolbar();
		expect(add).toHaveBeenCalledWith('toolbar');

		const element = document.createElement('span');
		const render = vi.fn(() => element).mockImplementationOnce(() => {
			throw new Error('Render failed');
		});
		const widget = { id: 'errors', title: 'Errors', render };

		expect(() => toolbar.addWidget(widget)).toThrow('Render failed');
		expect(appendChild).not.toHaveBeenCalled();

		toolbar.addWidget(widget);
		expect(appendChild).toHaveBeenCalledExactlyOnceWith(element);
		expect(() => toolbar.addWidget(widget)).toThrow(/already added/);
		expect(render).toHaveBeenCalledTimes(2);
	});
});
