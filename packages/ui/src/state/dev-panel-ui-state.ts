import type { Position } from "../geometry/position";

export interface DevPanelUIState {
	readonly isMinimized: boolean;
	readonly position?: Position;
}
