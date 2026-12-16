import type { DevEvent } from './dev-event';

export type DevEventInput<T = unknown> = Omit<DevEvent<T>, 'id' | 'applicationId' | 'timestamp'>;