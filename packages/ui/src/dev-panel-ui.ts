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
	private position: Position | undefined;
	private draggable?: Draggable;

	get isMounted(): boolean {
		return this.host.isConnected;
	}

	constructor() {
		this.host = document.createElement('dev-panel');
		this.shadowRoot = this.host.attachShadow({ mode: 'open' });

		this.toolbar.addWidget({
			id: 'dev-panel',
			title: 'DevPanel',
			render: () => createIcon(Terminal, 18)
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
	}

	unmount(): void {
		this.draggable?.destroy();
		delete this.draggable;
		this.host.remove();
	}

	private render(): void {
		const style = document.createElement('style');
		style.textContent = styles;

		this.shadowRoot.replaceChildren(style, this.toolbar.element);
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
