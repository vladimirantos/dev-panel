import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const key = Symbol.for('@dev-panel/core/hub/v1');
const original = Object.getOwnPropertyDescriptor(globalThis, key);

async function loadCopy() {
	vi.resetModules();
	const panel = await import("./dev-panel");
	const hub = await import("./hub/dev-panel-hub");
	return { ...panel, ...hub };
}

describe('Shared DevPanel hub', () => {
	beforeEach(() => {
		Reflect.deleteProperty(globalThis, key);
	});

	afterEach(() => {
		Reflect.deleteProperty(globalThis, key);
		if (original) {
			Object.defineProperty(globalThis, key, original);
		}
		vi.resetModules();
	});

	it('exposes only diagnostic operations through the public entry point', async () => {
		const { getDevPanelDiagnostics } = await import("./index");
		const diagnostics = getDevPanelDiagnostics();
		expect(Object.keys(diagnostics).sort()).toEqual(['getApplications', 'getEvents', 'subscribe']);
		expect(diagnostics).not.toHaveProperty('publish');
		expect(diagnostics).not.toHaveProperty('clearEvents');
		expect(diagnostics).not.toHaveProperty('unregister');
	});

	it('reads applications and history from a separately loaded copy', async () => {
		const { getDevPanelDiagnostics } = await import("./index");
		const { getApplications, getEvents } = getDevPanelDiagnostics();
		const { createDevPanel } = await loadCopy();
		const app = { id: 'shell', name: 'Shell' };
		const panel = createDevPanel(app);
		const event = panel.info('Ready');
		expect(getApplications()).toEqual([app]);
		expect(getEvents()).toEqual([event]);
		panel.destroy();
		expect(getApplications()).toEqual([]);
		expect(getEvents()).toEqual([event]);
	});

	it('forwards append and clear until the consumer unsubscribes', async () => {
		const { createDevPanel, getDevPanelDiagnostics } = await import("./index");
		const { getDevPanelHub } = await import("./hub/dev-panel-hub");
		const panel = createDevPanel({ id: 'shell', name: 'Shell' });
		const { subscribe } = getDevPanelDiagnostics();
		const listener = vi.fn();
		const unsubscribe = subscribe(listener);
		const event = panel.info('Ready');
		getDevPanelHub().clearEvents();
		unsubscribe();
		panel.info('Ignored');
		expect(listener.mock.calls).toEqual([[{ type: 'append', event }], [{ type: 'clear' }]]);
	});

	it('creates one hub lazily across independent module loads', async () => {
		const first = await loadCopy();
		const second = await loadCopy();
		expect(first.DevPanelHub).not.toBe(second.DevPanelHub);
		expect(Reflect.has(globalThis, key)).toBe(false);

		const hub = first.getDevPanelHub();
		expect(second.getDevPanelHub()).toBe(hub);
		expect(first.getDevPanelHub()).toBe(hub);
	});

	it('shares the registry and ordered history across copies', async () => {
		const first = await loadCopy();
		const shell = first.createDevPanel({ id: 'shell', name: 'Shell' });
		shell.info('Ready');
		const second = await loadCopy();
		const payments = second.createDevPanel({ id: 'payments', name: 'Payments' });
		payments.info('Loaded');

		const hub = first.getDevPanelHub();
		expect(hub.getApplications().map(app => app.id)).toEqual(['shell', 'payments']);
		expect(second.getDevPanelHub().getEvents()).toMatchObject([
			{ id: 1, applicationId: 'shell', message: 'Ready' },
			{ id: 2, applicationId: 'payments', message: 'Loaded' }
		]);
	});

	it('rejects duplicate IDs across copies and permits reuse after destroy', async () => {
		const app = { id: 'shell', name: 'Shell' };
		const first = await loadCopy();
		const panel = first.createDevPanel(app);
		const second = await loadCopy();
		expect(() => second.createDevPanel(app)).toThrow(/already registered/i);

		panel.destroy();
		const replacement = second.createDevPanel(app);
		expect(replacement.info('Restarted')?.applicationId).toBe(app.id);
	});
});
