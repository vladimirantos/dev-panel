import type { DevPanelApplication } from "./applications/dev-application";
import type { DevEvent } from "./events/dev-event";
import type { DevEventInput } from "./events/dev-event-input";
import type { EventLevel } from "./events/event-level";
import { getDevPanelHub, type DevPanelHub } from "./hub/dev-panel-hub";

export function createDevPanel(application: DevPanelApplication): DevPanel {
	const hub = getDevPanelHub();
	return new DevPanel(hub, application);
}

export class DevPanel {
	private destroyed = false;
	private readonly applicationId: string;

	get isDestroyed(): boolean {
		return this.destroyed;
	}

	constructor(private readonly hub: DevPanelHub, application: DevPanelApplication) {
		this.applicationId = application.id;
		this.hub.register(application);
	}

	publish<T>(input: DevEventInput<T>): DevEvent<T> | undefined {
		if (this.destroyed) {
			return;
		}

		return this.hub.publish(this.applicationId, input);
	}

	log<T>(level: EventLevel, message: string, data?: T): DevEvent<T> | undefined {
		return this.publish<T>({
			type: 'log',
			level,
			message,
			...(data !== undefined ? { data } : {})
		});
	}

	debug<T>(message: string, data?: T): DevEvent<T> | undefined {
		return this.log('debug', message, data);
	}

	info<T>(message: string, data?: T): DevEvent<T> | undefined {
		return this.log('info', message, data);
	}

	warning<T>(message: string, data?: T): DevEvent<T> | undefined {
		return this.log('warning', message, data);
	}

	error<T>(message: string, data?: T): DevEvent<T> | undefined {
		return this.log('error', message, data);
	}

	destroy(): void {
		if (this.destroyed) {
			return;
		}

		this.destroyed = true;
		this.hub.unregister(this.applicationId);
	}
}
