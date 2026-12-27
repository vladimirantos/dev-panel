import type { DevPanelUIState } from "./dev-panel-ui-state";

export class DevPanelUIStateStorage {
	private readonly storageKey = 'dev-panel:ui:v1';

	load(): DevPanelUIState | undefined {
		try {
			const value = localStorage.getItem(this.storageKey);
			if (value === null) {
				return undefined;
			}

			const parsed: unknown = JSON.parse(value);
			return this.isValidState(parsed) ? parsed : undefined;
		} catch {
			return undefined;
		}
	}

	save(state: DevPanelUIState): void {
		try {
			if (this.isValidState(state)) {
				localStorage.setItem(this.storageKey, JSON.stringify(state));
			}
		} catch {
		}
	}

	clear(): void {
		try {
			localStorage.removeItem(this.storageKey);
		} catch {
		}
	}

	private isValidState(value: unknown): value is DevPanelUIState {
		if (typeof value !== 'object' || value === null || Array.isArray(value)) {
			return false;
		}

		if (!('isMinimized' in value) || typeof value.isMinimized !== 'boolean') {
			return false;
		}

		if (!('position' in value)) {
			return true;
		}

		const position = value.position;
		return typeof position === 'object' && position !== null && !Array.isArray(position)
			&& 'x' in position && Number.isFinite(position.x)
			&& 'y' in position && Number.isFinite(position.y);
	}
}
