import { GripVertical, Minus, Terminal } from "lucide";
import { createIcon } from "../components/icon";
import { Popover } from "../popover/popover";
import type { ToolbarWidget } from "./toolbar-widget";

interface RegisteredWidget {
	readonly widget: ToolbarWidget;
	readonly element: HTMLElement;
}

export class Toolbar {
	readonly element: HTMLElement;
	readonly dragHandle: HTMLElement;
	readonly popover = new Popover();
	private activeWidget?: RegisteredWidget;

	private readonly widgets = new Map<string, RegisteredWidget>();
	private readonly minimizeButton: HTMLButtonElement;

	constructor(private readonly onMinimizedChange?: (minimized: boolean) => void) {
		this.element = document.createElement('div');
		this.element.classList.add('toolbar');

		this.dragHandle = document.createElement('div');
		this.dragHandle.classList.add('toolbar-grip');
		this.dragHandle.title = 'Move DevPanel';
		this.dragHandle.appendChild(createIcon(GripVertical));
		this.element.appendChild(this.dragHandle);

		this.minimizeButton = this.createMinimizeButton();
		this.element.appendChild(this.minimizeButton);
		this.updateMinimizeButton();
	}

	get isMinimized(): boolean {
		return this.element.classList.contains('minimized');
	}

	minimize(): void {
		this.setMinimized(true);
	}

	expand(): void {
		this.setMinimized(false);
	}

	toggle(): void {
		this.setMinimized(!this.isMinimized);
	}

	addWidget(widget: ToolbarWidget): void {
		if (this.widgets.has(widget.id)) {
			throw new Error(`Widget with ID "${widget.id}" is already added to the toolbar.`);
		}

		if (widget.onClick && widget.renderPopover) {
			throw new Error(`Widget with ID "${widget.id}" cannot have both onClick and renderPopover defined.`);
		}

		const element = this.createWidgetElement(widget);
		this.element.insertBefore(element, this.minimizeButton);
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

		if (registeredWidget === this.activeWidget) {
			this.closePopover();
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

	closePopover(): void {
		this.activeWidget?.element.setAttribute('aria-expanded', 'false');
		delete this.activeWidget;
		this.popover.close();
	}

	private togglePopover(id: string): void {
		const registered = this.widgets.get(id);
		if (!registered || this.isMinimized) {
			return;
		}

		if (registered === this.activeWidget) {
			this.closePopover();
		} else {
			this.openPopover(registered);
		}
	}

	private openPopover(registered: RegisteredWidget): void {
		const { widget, element } = registered;
		this.closePopover();

		try {
			const content = widget.renderPopover?.();
			if (!content || this.isMinimized || this.widgets.get(widget.id) !== registered) {
				return;
			}

			this.popover.open(content, element, this.element);
			this.activeWidget = registered;
			element.setAttribute('aria-expanded', 'true');
		} catch {
			this.closePopover();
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

		if (widget.renderPopover) {
			element.setAttribute('aria-expanded', 'false');
			element.addEventListener('click', () => this.togglePopover(widget.id));
		} else if (widget.onClick) {
			element.addEventListener('click', () => widget.onClick?.());
		}

		element.appendChild(widget.render());

		return element;
	}

	private createMinimizeButton(): HTMLButtonElement {
		const button = document.createElement('button');
		button.classList.add('toolbar-minimize-button');
		button.type = 'button';
		button.addEventListener('click', () => this.toggle());
		return button;
	}

	private setMinimized(value: boolean): void {
		if (this.isMinimized === value) {
			return;
		}

		if (value) {
			this.closePopover();
		}

		this.element.classList.toggle('minimized', value);
		this.updateMinimizeButton();
		this.onMinimizedChange?.(value);
	}

	private updateMinimizeButton(): void {
		const minimized = this.isMinimized;
		const title = minimized ? 'Expand DevPanel' : 'Minimize DevPanel';

		this.minimizeButton.title = title;
		this.minimizeButton.setAttribute('aria-label', title);
		this.minimizeButton.setAttribute('aria-expanded', String(!minimized));
		this.minimizeButton.replaceChildren(createIcon(minimized ? Terminal : Minus, 18));
	}
}
