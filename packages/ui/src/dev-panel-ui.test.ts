import { afterEach, expect, it, vi } from "vitest";
import { DevPanelUI } from "./dev-panel-ui";
import { Toolbar } from "./toolbar/toolbar";
import { Draggable } from "./behaviors/draggable";

vi.mock("./toolbar/toolbar", () => ({
	Toolbar: vi.fn(class {
		isMinimized = false;
		addWidget = vi.fn();
		constructor(private changed: () => void) {}
		minimize() { this.isMinimized = true; this.changed(); }
		expand() { this.isMinimized = false; this.changed(); }
	})
}));

vi.mock("./behaviors/draggable", () => ({ Draggable: vi.fn(class { destroy = vi.fn(); }) }));

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

function setup(state: unknown) {
	const host = {
		isConnected: false,
		style: { inset: '', removeProperty: vi.fn() },
		ownerDocument: { documentElement: { clientWidth: 800, clientHeight: 600 } },
		getBoundingClientRect: () => ({ width: 100, height: 36 }),
		attachShadow: () => ({ replaceChildren: vi.fn() })
	};
	vi.stubGlobal('document', {
		createElement: (tag: string) => tag === 'dev-panel' ? host : {},
		body: { appendChild: () => { host.isConnected = true; } }
	});
	const setItem = vi.fn();
	vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(state), setItem });
	new DevPanelUI().mount();
	return { host, setItem, toolbar: vi.mocked(Toolbar).mock.instances[0]! };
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
