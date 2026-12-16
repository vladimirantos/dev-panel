import { describe, expect, it, vi } from 'vitest';
import type { DevEvent } from './dev-event';
import { EventStore } from './event-store';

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

describe('EventStore subscriptions', () => {
    it('reports changes after updating history', () => {
        const store = new EventStore(2);
        const listener = vi.fn();
        store.subscribe(change => listener(change, store.getEvents()));
        const event = createEvent(1);
        store.append(event);
        store.clear();
        expect(listener.mock.calls).toEqual([
            [{ type: 'append', event }, [event]],
            [{ type: 'clear' }, []],
        ]);
    });

    it('deduplicates callbacks and allows repeated unsubscribe', () => {
        const store = new EventStore(2);
        const listener = vi.fn();
        const unsubscribe = store.subscribe(listener);
        store.subscribe(listener);
        store.append(createEvent(1));
        unsubscribe();
        unsubscribe();
        store.clear();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('isolates synchronous listener errors', () => {
        const store = new EventStore(2);
        const listener = vi.fn();
        store.subscribe(() => { throw new Error('Listener failed'); });
        store.subscribe(listener);
        store.append(createEvent(1));
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('skips listeners removed before their turn', () => {
        const store = new EventStore(2);
        const listener = vi.fn();
        store.subscribe(() => unsubscribe());
        const unsubscribe = store.subscribe(listener);
        store.append(createEvent(1));
        expect(listener).not.toHaveBeenCalled();
    });

    it('defers newly registered listeners until the next change', () => {
        const store = new EventStore(2);
        const listener = vi.fn();
        const unsubscribe = store.subscribe(() => {
            // Replace the current subscription during dispatch.
            unsubscribe();
            store.subscribe(listener);
        });
        store.append(createEvent(1));
        expect(listener).not.toHaveBeenCalled();
        store.clear();
        expect(listener).toHaveBeenCalledExactlyOnceWith({ type: 'clear' });
    });

    it('defers a replacement subscription even when the callback is identical', () => {
        const store = new EventStore(2);
        const listener = vi.fn();
        const stopReplacing = store.subscribe(() => {
            stopReplacing();
            unsubscribe();
            store.subscribe(listener);
        });
        const unsubscribe = store.subscribe(listener);

        store.append(createEvent(1));
        expect(listener).not.toHaveBeenCalled();

        unsubscribe();
        store.clear();
        expect(listener).toHaveBeenCalledExactlyOnceWith({ type: 'clear' });
    });
});
