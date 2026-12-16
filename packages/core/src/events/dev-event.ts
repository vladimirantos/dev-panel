import type { EventLevel } from './event-level.js';

export interface DevEvent<T = unknown> {
    readonly id: number;
    readonly applicationId: string;
    readonly timestamp: number;
    readonly type: string;
    readonly level: EventLevel;
    readonly message: string;
    readonly correlationId?: string;
    readonly data?: T;
}