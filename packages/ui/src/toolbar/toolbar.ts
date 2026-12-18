import type { ToolbarWidget } from "./toolbar-widget";

interface RegisteredWidget {
	readonly widget: ToolbarWidget;
	readonly element: HTMLElement;
}

export class Toolbar {
	readonly element: HTMLElement;

	private readonly widgets = new Map<string, RegisteredWidget>();

	constructor() {
		this.element = document.createElement('div');
		this.element.classList.add('toolbar');
	}

	addWidget(widget: ToolbarWidget): void {
		if (this.widgets.has(widget.id)) {
			throw new Error(`Widget with ID "${widget.id}" is already added to the toolbar.`);
		}

		if (widget.onClick && widget.renderPopover) {
			throw new Error(`Widget with ID "${widget.id}" cannot have both onClick and renderPopover defined.`);
		}

		const element = this.createWidgetElement(widget);
		this.element.appendChild(element);
		this.widgets.set(widget.id, { widget, element });
	}

	hasWidget(id: string): boolean {
		return this.widgets.has(id);
	}

	removeWidget(id: string): boolean {
		const registeredWidget = this.widgets.get(id);
		if (!registeredWidget) {
			return false;
		}

		this.widgets.delete(id);
		registeredWidget.element.remove();

		try {
			registeredWidget.widget.destroy?.();
		} catch {
			// A failing widget must not interrupt toolbar cleanup.
		}

		return true;
	}

	clear(): void {
		for (const id of [...this.widgets.keys()]) {
			this.removeWidget(id);
		}
	}

	private createWidgetElement(widget: ToolbarWidget): HTMLElement {
		const interactive = widget.onClick || widget.renderPopover;
		const element = document.createElement(interactive ? 'button' : 'div');

		element.classList.add('toolbar-widget');
		element.dataset.widgetId = widget.id;
		element.title = widget.title;

		if (element instanceof HTMLButtonElement) {
			element.type = 'button';
			element.setAttribute('aria-label', widget.title);
		}

		if (widget.onClick) {
			element.addEventListener('click', () => widget.onClick?.());
		}

		element.appendChild(widget.render());

		return element;
	}
}
