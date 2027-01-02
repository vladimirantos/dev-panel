import type { DevPanelApplication } from "../applications/dev-application";
import type { DevEvent } from "../events/dev-event";
import type { EventStoreListener } from "../events/event-store-change";
import { getDevPanelHub } from "../hub/dev-panel-hub";

export interface DevPanelDiagnostics {
	getApplications(): readonly DevPanelApplication[];
	getEvents(): readonly DevEvent[];
	subscribe(listener: EventStoreListener): () => void;
}

export function getDevPanelDiagnostics(): DevPanelDiagnostics {
	const hub = getDevPanelHub();

	return {
		getApplications: () => hub.getApplications(),
		getEvents: () => hub.getEvents(),
		subscribe: listener => hub.subscribe(listener)
	};
}
