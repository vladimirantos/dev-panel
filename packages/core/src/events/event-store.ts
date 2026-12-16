import { RingBuffer } from '../collections/ring-buffer';
import type { DevEvent } from './dev-event';
import type { EventStoreChange, EventStoreListener } from './event-store-change';

export class EventStore {
    private readonly events: RingBuffer<DevEvent>;
    private readonly listeners = new Map<EventStoreListener, () => void>();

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
        this.notify({ type: 'append', event });
    }

    getEvents(): readonly DevEvent[] {
        return this.events.toArray();
    }

    clear(): void {
        this.events.clear();
        this.notify({ type: 'clear' });
    }

    subscribe(listener: EventStoreListener): () => void {
        const existing = this.listeners.get(listener);
        if (existing) {
            return existing;
        }

        const unsubscribe = () => {
            if (this.listeners.get(listener) === unsubscribe) {
                this.listeners.delete(listener);
            }
        };

        this.listeners.set(listener, unsubscribe);
        return unsubscribe;
    }

    private notify(change: EventStoreChange): void {
        for (const [listener, unsubscribe] of [...this.listeners]) {
            if (this.listeners.get(listener) !== unsubscribe) {
                continue;
            }

            try {
                listener(change);
            } catch {
            }
        }
    }
}
