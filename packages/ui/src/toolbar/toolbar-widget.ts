export interface ToolbarWidget {
	readonly id: string;
	readonly title: string;

	render(): Element;
	renderPopover?(): HTMLElement;
	onClick?(): void;
	destroy?(): void;
}
