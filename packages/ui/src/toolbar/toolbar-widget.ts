export interface ToolbarWidget {
	readonly id: string;
	readonly title: string;

	render(): HTMLElement;
	renderPopover?(): HTMLElement;
	onClick?(): void;
	destroy?(): void;
}
