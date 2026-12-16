import type { DevEvent } from "./dev-event";

export type EventStoreChange =
    | { readonly type: 'append'; readonly event: DevEvent }
    | { readonly type: 'clear' };

export type EventStoreListener = (change: EventStoreChange) => void;