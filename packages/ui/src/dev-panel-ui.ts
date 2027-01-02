import { Terminal } from "lucide";
import { Draggable } from "./behaviors/draggable";
import { createIcon } from "./components/icon";
import { applyPosition, type Position } from "./geometry/position";
import { styles } from "./styles";
import { Toolbar } from "./toolbar/toolbar";
import { DevPanelUIStateStorage } from "./state/dev-panel-ui-state-storage";

export class DevPanelUI {
	private readonly host: HTMLElement;
	private readonly shadowRoot: ShadowRoot;
	private readonly toolbar = new Toolbar(() => {
		if (this.isMounted) {
			this.applyPosition();
			this.saveState();
		}
	});
	private readonly stateStorage = new DevPanelUIStateStorage();
	private frameId: number | undefined;
	private readonly schedulePositionUpdate = (): void => {
		if (!this.isMounted || (!this.position && !this.toolbar.popover.isOpen) || this.frameId !== undefined) {
			return;
		}

		this.frameId = requestAnimationFrame(() => {
			this.frameId = undefined;
			if (this.isMounted && !this.draggable?.isDragging()) {
				this.applyPosition();
				if (this.toolbar.popover.isOpen) {
					this.toolbar.popover.updatePosition();
				}
			}
		});
	};
	private readonly resizeObserver = new ResizeObserver(this.schedulePositionUpdate);
	private position: Position | undefined;
	private draggable?: Draggable;
	private listeners?: AbortController;

	get isMounted(): boolean {
		return this.host.isConnected;
	}

	constructor() {
		this.host = document.createElement('dev-panel');
		this.shadowRoot = this.host.attachShadow({ mode: 'open' });

		this.toolbar.addWidget({
			id: 'dev-panel',
			title: 'DevPanel',
			render: () => createIcon(Terminal, 18),
			renderPopover: () => {
				const content = document.createElement('div');
				const title = document.createElement('strong');
				title.textContent = 'DevPanel';
				const description = document.createElement('div');
				description.textContent = 'Developer diagnostics and debugging tools';
				content.append(title, description);
				return content;
			}
		});

		this.render();
	}

	mount(): void {
		if (this.isMounted) {
			return;
		}

		this.restoreState();
		document.body.appendChild(this.host);
		this.applyPosition();
		this.draggable ??= new Draggable(this.host, this.toolbar.dragHandle, position => {
			this.position = position;
			this.saveState();
		});

		this.listeners?.abort();
		this.listeners = new AbortController();
		const { signal } = this.listeners;
		document.addEventListener('pointerdown', this.onDocumentPointerDown, { capture: true, signal });
		document.addEventListener('keydown', this.onDocumentKeyDown, { signal });
		window.addEventListener('resize', this.schedulePositionUpdate, { signal });
		this.toolbar.dragHandle.addEventListener('pointerdown', () => {
			if (this.draggable?.isDragging() && this.toolbar.popover.isOpen) {
				this.toolbar.closePopover();
			}
		}, { signal });
		this.toolbar.dragHandle.addEventListener('lostpointercapture', this.schedulePositionUpdate, { signal });
		this.resizeObserver.observe(this.host);
	}

	unmount(): void {
		this.listeners?.abort();
		delete this.listeners;
		this.toolbar.closePopover();
		this.resizeObserver.disconnect();
		if (this.frameId !== undefined) {
			cancelAnimationFrame(this.frameId);
			this.frameId = undefined;
		}

		this.draggable?.destroy();
		delete this.draggable;
		this.host.remove();
	}

	private readonly onDocumentPointerDown = (event: PointerEvent): void => {
		if (this.toolbar.popover.isOpen && !event.composedPath().includes(this.host)) {
			this.toolbar.closePopover();
		}
	};

	private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
		if (event.key === 'Escape' && !event.defaultPrevented && this.toolbar.popover.isOpen) {
			this.toolbar.closePopover();
		}
	};

	private render(): void {
		const style = document.createElement('style');
		style.textContent = styles;

		this.shadowRoot.replaceChildren(style, this.toolbar.element, this.toolbar.popover.element);
	}

	private saveState(): void {
		this.stateStorage.save({
			isMinimized: this.toolbar.isMinimized,
			...(this.position && { position: this.position })
		});
	}

	private restoreState(): void {
		const state = this.stateStorage.load();
		this.position = state?.position;
		if (state?.isMinimized) {
			this.toolbar.minimize();
		} else {
			this.toolbar.expand();
		}
	}

	private applyPosition(): void {
		if (this.position) {
			applyPosition(this.host, this.position);
		} else {
			this.host.style.removeProperty('inset');
		}
	}
}
