export interface ToolbarWidget {
	readonly id: string;
	readonly title: string;
	render(): HTMLElement;
	destroy?(): void;
}
