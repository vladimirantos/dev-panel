import { describe, expect, it, vi } from "vitest";
import { DevPanelHub } from "./dev-panel-hub";

describe('DevPanelHub application registry', () => {
	const shell = { id: 'shell', name: 'Shell', version: '1.0' };
	const payments = { id: 'payments', name: 'Payments' };

	it('starts with no applications', () => {
		const hub = new DevPanelHub(10);
		expect(hub.getApplications()).toEqual([]);
		expect(hub.getApplication(shell.id)).toBeUndefined();
		expect(hub.hasApplication(shell.id)).toBe(false);
	});

	it.each(['', '  ', '\t\n'])('rejects blank ID %j', id => {
		const hub = new DevPanelHub(10);
		expect(() => hub.register({ ...shell, id })).toThrow(/empty/i);
		expect(hub.getApplications()).toEqual([]);
	});

	it('rejects duplicate IDs without replacing the original registration', () => {
		const hub = new DevPanelHub(10);
		hub.register(shell);
		expect(() => hub.register({ ...shell, name: 'Other' })).toThrow(/already registered/i);
		expect(hub.getApplication(shell.id)).toEqual(shell);
	});

	it('copies registration metadata from the caller', () => {
		const hub = new DevPanelHub(10);
		const input = { ...shell };
		hub.register(input);
		input.id = 'changed';
		input.name = 'Changed';
		expect(hub.getApplication(shell.id)).toEqual(shell);
	});

	it('keeps registry snapshots independent of later registrations', () => {
		const hub = new DevPanelHub(1);
		hub.register(shell);
		const snapshot = hub.getApplications();
		hub.register(payments);
		expect(snapshot).toEqual([shell]);
		expect(hub.getApplications()).toEqual([shell, payments]);
	});

	it('removes only the requested application and allows reuse of its ID', () => {
		const hub = new DevPanelHub(10);
		hub.register(shell);
		hub.register(payments);
		hub.unregister(shell.id);
		hub.unregister(shell.id);
		expect(hub.hasApplication(shell.id)).toBe(false);
		expect(hub.getApplications()).toEqual([payments]);

		hub.register({ ...shell, version: '2.0' });
		expect(hub.hasApplication(shell.id)).toBe(true);
		expect(hub.getApplication(shell.id)?.version).toBe('2.0');
	});
});

describe('DevPanelHub events', () => {
	const app = { id: 'shell', name: 'Shell' };
	const input = { type: 'log', level: 'info', message: 'Ready', data: { count: 2 } } as const;

	it('rejects unknown applications without recording an event', () => {
		const hub = new DevPanelHub(2);
		expect(() => hub.publish(app.id, input)).toThrow(/not registered/i);
		expect(hub.getEvents()).toEqual([]);
	});

	it('overrides caller-supplied metadata and preserves the payload', () => {
		const hub = new DevPanelHub(2);
		hub.register(app);
		const forged = { ...input, id: 99, timestamp: -1, applicationId: 'other' };
		const before = Date.now();
		const event = hub.publish(app.id, forged);

		expect(event).toMatchObject({ ...input, id: 1, applicationId: app.id });
		expect(event.timestamp).toBeGreaterThanOrEqual(before);
		expect(event.timestamp).toBeLessThanOrEqual(Date.now());
		expect(hub.getEvents()).toEqual([event]);
	});

	it('shares capacity and sequence numbers across applications', () => {
		const hub = new DevPanelHub(1);
		hub.register(app);
		hub.register({ id: 'payments', name: 'Payments' });
		const first = hub.publish(app.id, input);
		const second = hub.publish('payments', input);

		expect(second.id).toBe(first.id + 1);
		expect(hub.getEvents()).toEqual([second]);
	});

	it('clears history without resetting the sequence', () => {
		const hub = new DevPanelHub(2);
		hub.register(app);
		const first = hub.publish(app.id, input);
		hub.clearEvents();

		expect(hub.getEvents()).toEqual([]);
		expect(hub.publish(app.id, input).id).toBe(first.id + 1);
	});

	it('retains history after unregistering and rejects new events', () => {
		const hub = new DevPanelHub(2);
		hub.register(app);
		const event = hub.publish(app.id, input);

		expect(hub.unregister(app.id)).toBe(true);
		expect(hub.unregister(app.id)).toBe(false);
		expect(() => hub.publish(app.id, input)).toThrow(/not registered/i);
		expect(hub.getEvents()).toEqual([event]);
	});

	it('forwards append and clear until unsubscribed', () => {
		const hub = new DevPanelHub(2);
		hub.register(app);
		const listener = vi.fn();
		const unsubscribe = hub.subscribe(listener);
		const event = hub.publish(app.id, input);
		hub.clearEvents();
		unsubscribe();
		hub.publish(app.id, input);

		expect(listener.mock.calls).toEqual([
			[{ type: 'append', event }],
			[{ type: 'clear' }]
		]);
	});
});
