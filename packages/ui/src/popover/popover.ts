import { calculatePopoverPosition } from "../geometry/popover-position";

export class Popover {
	readonly element: HTMLDivElement;
	private readonly container: HTMLDivElement;
	private readonly shadowRoot: ShadowRoot;
	private anchor?: HTMLElement;
	private toolbar?: HTMLElement;
	private observer?: ResizeObserver;

	constructor() {
		this.element = document.createElement('div');
		this.element.className = 'popover';
		this.element.hidden = true;

		this.container = document.createElement('div');
		this.container.className = 'popover-content';
		this.shadowRoot = this.container.attachShadow({ mode: 'open' });
		this.element.appendChild(this.container);
	}

	get isOpen(): boolean {
		return !this.element.hidden;
	}

	open(content: HTMLElement, anchor: HTMLElement, toolbar: HTMLElement): void {
		if (this.isOpen) {
			this.close();
		}

		this.anchor = anchor;
		this.toolbar = toolbar;
		this.shadowRoot.replaceChildren(content);
		this.element.hidden = false;
		this.updatePosition();

		this.observer = new ResizeObserver(this.updatePosition);
		this.observer.observe(this.container);
		this.observer.observe(toolbar);
		for (const child of toolbar.children) {
			this.observer.observe(child);
		}
		toolbar.addEventListener('scroll', this.updatePosition);
	}

	readonly updatePosition = (): void => {
		if (!this.anchor || !this.toolbar || !this.element.isConnected) {
			return;
		}

		const viewport = this.element.ownerDocument.documentElement;
		const { style } = this.element;
		// Measure the natural height before choosing a side on a larger viewport.
		style.maxHeight = 'none';
		const { x, y, maxHeight, placement } = calculatePopoverPosition(
			this.anchor.getBoundingClientRect(),
			this.toolbar.getBoundingClientRect(),
			this.element.getBoundingClientRect(),
			{ width: viewport.clientWidth, height: viewport.clientHeight }
		);

		style.left = `${x}px`;
		style.top = `${y}px`;
		style.maxHeight = `${maxHeight}px`;
		this.element.dataset.placement = placement;
	};

	close(): void {
		this.observer?.disconnect();
		this.toolbar?.removeEventListener('scroll', this.updatePosition);
		delete this.observer;
		delete this.toolbar;
		delete this.anchor;
		this.element.hidden = true;
		this.shadowRoot.replaceChildren();
	}
}
