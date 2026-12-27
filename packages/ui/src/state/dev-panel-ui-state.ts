export interface DevPanelUIState {
	readonly isMinimized: boolean;
	readonly position?: Readonly<{ x: number; y: number }>;
}
