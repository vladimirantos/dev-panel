import { describe, expect, it } from "vitest";
import { DevPanel } from "./dev-panel";
import { DevPanelHub } from "./hub/dev-panel-hub";

describe('DevPanel', () => {
	const app = { id: 'shell', name: 'Shell' };
	const input = { type: 'log', level: 'info', message: 'Ready', data: { count: 2 } } as const;

	it('registers the application on construction', () => {
		const hub = new DevPanelHub(10);
		const panel = new DevPanel(hub, app);
		expect(panel.isDestroyed).toBe(false);
		expect(hub.getApplication(app.id)).toEqual(app);
	});

	it('rejects duplicate registrations without affecting the active panel', () => {
		const hub = new DevPanelHub(10);
		const panel = new DevPanel(hub, app);
		expect(() => new DevPanel(hub, app)).toThrow(/already registered/i);
		expect(panel.publish(input)?.applicationId).toBe(app.id);
	});

	it('publishes under the original ID even if the caller changes it', () => {
		const hub = new DevPanelHub(10);
		const options = { ...app };
		const panel = new DevPanel(hub, options);
		options.id = 'changed';
		const event = panel.publish(input);
		expect(event).toMatchObject({ ...input, applicationId: app.id });
		expect(hub.getEvents()).toEqual([event]);
	});

	it('keeps history and ignores late events after destruction', () => {
		const hub = new DevPanelHub(10);
		const panel = new DevPanel(hub, app);
		const event = panel.publish(input);
		panel.destroy();
		expect(panel.isDestroyed).toBe(true);
		expect(hub.hasApplication(app.id)).toBe(false);
		expect(panel.publish(input)).toBeUndefined();
		expect(hub.getEvents()).toEqual([event]);
	});

	it('leaves other applications active', () => {
		const hub = new DevPanelHub(10);
		const first = new DevPanel(hub, app);
		const second = new DevPanel(hub, { id: 'payments', name: 'Payments' });
		first.destroy();
		expect(second.publish(input)?.applicationId).toBe('payments');
	});

	it('prevents a destroyed panel from affecting its replacement', () => {
		const hub = new DevPanelHub(10);
		const first = new DevPanel(hub, app);
		first.destroy();
		const replacement = new DevPanel(hub, app);
		first.destroy();
		expect(first.publish(input)).toBeUndefined();
		expect(replacement.publish(input)?.applicationId).toBe(app.id);
		expect(hub.getEvents()).toHaveLength(1);
	});
});

describe('DevPanel logging', () => {
	const levels = ['debug', 'info', 'warning', 'error'] as const;

	it.each(levels)('records %s with its level and typed data', level => {
		const hub = new DevPanelHub(10);
		const panel = new DevPanel(hub, { id: 'shell', name: 'Shell' });
		const event = panel[level]('Ready', { count: 2 });

		expect(event).toMatchObject({ applicationId: 'shell', type: 'log', level, message: 'Ready' });
		expect(event?.data?.count).toBe(2);
		expect(hub.getEvents()).toEqual([event]);
	});

	it('omits absent data and preserves explicit values', () => {
		const panel = new DevPanel(new DevPanelHub(10), { id: 'shell', name: 'Shell' });
		expect(panel.info('Ready')).not.toHaveProperty('data');
		expect(panel.debug('Ready', undefined)).not.toHaveProperty('data');

		for (const value of [false, 0, '', null, [1, 2]]) {
			expect(panel.log('info', 'Value', value)).toHaveProperty('data', value);
		}
	});

	it('ignores all logging calls after destruction', () => {
		const hub = new DevPanelHub(10);
		const panel = new DevPanel(hub, { id: 'shell', name: 'Shell' });
		panel.destroy();

		for (const level of levels) {
			expect(panel[level]('Late')).toBeUndefined();
		}
		expect(hub.getEvents()).toEqual([]);
	});
});
