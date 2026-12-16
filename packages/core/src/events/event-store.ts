import { RingBuffer } from "../collections/ring-buffer";
import type { DevEvent } from "./dev-event";

export class EventStore {
	private readonly events: RingBuffer<DevEvent>;	
	constructor(capacity: number) {
		this.events = new RingBuffer<DevEvent>(capacity);
	}

	get size(): number {
		return this.events.size;
	}

	get isEmpty(): boolean {
		return this.events.isEmpty;
	}

	append(event: DevEvent): void {
		this.events.push(event);
	}

	getEvents(): readonly DevEvent[] {
		return this.events.toArray();
	}

	clear(): void {
		this.events.clear();
	}
}