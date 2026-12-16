import { describe, expect, it } from 'vitest';
import type { DevEvent } from './dev-event.js';
import { EventStore } from './event-store.js';

function createEvent(id: number): DevEvent {
    return {
        id,
        applicationId: 'test',
        timestamp: 1000 + id,
        type: 'log',
        level: 'info',
        message: `Event ${id}`,
    };
}

describe('EventStore', () => {
    it('starts empty', () => {
        const store = new EventStore(2);
        expect(store.size).toBe(0);
        expect(store.isEmpty).toBe(true);
        expect(store.getEvents()).toEqual([]);
    });

    it('retains the last events in insertion order', () => {
        const store = new EventStore(2);
        store.append(createEvent(1));
        store.append(createEvent(3));
        store.append(createEvent(2));

        expect(store.size).toBe(2);
        expect(store.isEmpty).toBe(false);
        expect(store.getEvents()).toEqual([createEvent(3), createEvent(2)]);
    });

    it('preserves previous snapshots across overwrites and clear', () => {
        const store = new EventStore(1);
        store.append(createEvent(1));
        const snapshot = store.getEvents();
        store.append(createEvent(2));
        store.clear();

        expect(snapshot).toEqual([createEvent(1)]);
    });

    it('accepts new events after clearing history', () => {
        const store = new EventStore(2);
        store.append(createEvent(1));
        store.clear();
        expect(store.size).toBe(0);
        expect(store.isEmpty).toBe(true);
        expect(store.getEvents()).toEqual([]);

        store.append(createEvent(2));
        expect(store.getEvents()).toEqual([createEvent(2)]);
    });
});
