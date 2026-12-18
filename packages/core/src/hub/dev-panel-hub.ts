import type { DevPanelApplication } from "../applications/dev-application";
import type { DevEvent } from "../events/dev-event";
import type { DevEventInput } from "../events/dev-event-input";
import { EventStore } from "../events/event-store";
import type { EventStoreListener } from "../events/event-store-change";

const HUB_KEY = Symbol.for('@dev-panel/core/hub/v1');
const DEFAULT_CAPACITY = 1000;

type DevPanelGlobal = typeof globalThis & {
	[HUB_KEY]?: DevPanelHub;
};

export function getDevPanelHub(): DevPanelHub {
	const globalObj = globalThis as DevPanelGlobal;
	return globalObj[HUB_KEY] ??= new DevPanelHub(DEFAULT_CAPACITY);
}

export class DevPanelHub {
	private readonly applications = new Map<string, DevPanelApplication>();
	private readonly eventStore: EventStore;
	private nextEventId = 1;

	constructor(capacity: number) {
		this.eventStore = new EventStore(capacity);
	}

	getApplications(): readonly DevPanelApplication[] {
		return [...this.applications.values()];
	}

	getApplication(id: string): DevPanelApplication | undefined {
		return this.applications.get(id);
	}

	hasApplication(id: string): boolean {
		return this.applications.has(id);
	}

	register(application: DevPanelApplication): void {
		if(!application.id.trim()) {
			throw new Error('Application ID must not be empty.');
		}
		if(this.applications.has(application.id)) {
			throw new Error(`Application with ID "${application.id}" is already registered.`);
		}
		this.applications.set(application.id, Object.freeze({...application}));
	}

	unregister(id: string): boolean {
		return this.applications.delete(id);
	}

	publish<T>(applicationId: string, input: DevEventInput<T>): DevEvent<T> {
    	if (!this.hasApplication(applicationId)) {
        	throw new Error(`Application "${applicationId}" is not registered.`);
		}

    	const event: DevEvent<T> = {
        	...input,
        	id: this.nextEventId++,
        	applicationId,
        	timestamp: Date.now()
    	};

    	this.eventStore.append(event);

    	return event;
	}

	getEvents(): readonly DevEvent[] {
    	return this.eventStore.getEvents();
	}

	clearEvents(): void {
    	this.eventStore.clear();
	}

	subscribe(listener: EventStoreListener): () => void {
		return this.eventStore.subscribe(listener);
	}
}