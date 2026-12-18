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
