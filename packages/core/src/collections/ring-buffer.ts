export class RingBuffer<T> {
    private readonly buffer: T[];
    private start = 0;
    private count = 0;

    constructor(public readonly capacity: number) {
        if (!Number.isSafeInteger(capacity) || capacity <= 0) {
            throw new RangeError('Capacity must be a positive integer.');
        }

        this.buffer = new Array<T>(capacity);
    }

    get size(): number {
        return this.count;
    }

    get isEmpty(): boolean {
        return this.count === 0;
    }

    get isFull(): boolean {
        return this.count === this.capacity;
    }

    push(value: T): void {
        const index = (this.start + this.count) % this.capacity;

        this.buffer[index] = value;

        if (this.isFull) {
            this.start = (this.start + 1) % this.capacity;
        } else {
            this.count++;
        }
    }

    toArray(): T[] {
        return Array.from(
            { length: this.count },
            (_, index) =>
                this.buffer[(this.start + index) % this.capacity]!
        );
    }

    clear(): void {
        this.buffer.length = 0;
        this.buffer.length = this.capacity;

        this.start = 0;
        this.count = 0;
    }
}