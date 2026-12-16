import { describe, expect, it } from 'vitest';
import { RingBuffer } from './ring-buffer.js';

describe('RingBuffer', () => {
    it.each([0, -1, 1.5, NaN, Infinity, 2 ** 32])('rejects capacity %s', capacity => {
        expect(() => new RingBuffer(capacity)).toThrow(RangeError);
    });

    it.each([1, 2, 3, 7])('keeps the newest values in order at capacity %i', capacity => {
        const buffer = new RingBuffer<number>(capacity);
        const history: number[] = [];

        for (let i = 0; i <= capacity * 4; i++) {
            const expected = history.slice(-capacity);
            expect(buffer.toArray()).toEqual(expected);
            expect(buffer.size).toBe(expected.length);
            expect(buffer.isEmpty).toBe(expected.length === 0);
            expect(buffer.isFull).toBe(expected.length === capacity);

            buffer.push(i);
            history.push(i);
        }
    });

    it('keeps undefined as a valid value', () => {
        const buffer = new RingBuffer<number | undefined>(2);
        buffer.push(undefined);
        expect(buffer.toArray()).toStrictEqual([undefined]);
    });

    it('returns an independent array', () => {
        const buffer = new RingBuffer<number>(2);
        buffer.push(1);
        buffer.toArray()[0] = 9;
        expect(buffer.toArray()).toEqual([1]);
    });

    it('can be cleared and reused after wrapping', () => {
        const buffer = new RingBuffer<number>(2);
        buffer.push(1);
        buffer.push(2);
        buffer.push(3);
        buffer.clear();

        expect(buffer.size).toBe(0);
        expect(buffer.isEmpty).toBe(true);
        expect(buffer.isFull).toBe(false);
        expect(buffer.toArray()).toEqual([]);

        buffer.push(4);
        buffer.push(5);
        expect(buffer.toArray()).toEqual([4, 5]);
    });
});
