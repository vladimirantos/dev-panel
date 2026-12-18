import type { ToolbarWidget } from "./toolbar-widget";

export class Toolbar {
	readonly element: HTMLElement;

	private readonly widgets = new Map<string, ToolbarWidget>();

	constructor() {
		this.element = document.createElement('div');
		this.element.classList.add('toolbar');
	}

	addWidget(widget: ToolbarWidget): void {
		if (this.widgets.has(widget.id)) {
			throw new Error(`Widget with ID "${widget.id}" is already added to the toolbar.`);
		}

		const element = widget.render();
		this.element.appendChild(element);
		this.widgets.set(widget.id, widget);
	}
}
