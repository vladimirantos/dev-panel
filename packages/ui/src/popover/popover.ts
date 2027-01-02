export class Popover {
	readonly element: HTMLDivElement;
	private readonly shadowRoot: ShadowRoot;

	constructor() {
		this.element = document.createElement('div');
		this.element.className = 'popover';
		this.element.hidden = true;

		const container = document.createElement('div');
		container.className = 'popover-content';
		this.shadowRoot = container.attachShadow({ mode: 'open' });
		this.element.appendChild(container);
	}

	get isOpen(): boolean {
		return !this.element.hidden;
	}

	open(content: HTMLElement): void {
		this.shadowRoot.replaceChildren(content);
		this.element.hidden = false;
	}

	close(): void {
		this.element.hidden = true;
		this.shadowRoot.replaceChildren();
	}
}
