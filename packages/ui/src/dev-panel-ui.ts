import { Terminal } from "lucide";
import { Draggable } from "./behaviors/draggable";
import { createIcon } from "./components/icon";
import { styles } from "./styles";
import { Toolbar } from "./toolbar/toolbar";

export class DevPanelUI {
	private readonly host: HTMLElement;
	private readonly shadowRoot: ShadowRoot;
	private readonly toolbar = new Toolbar();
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

		document.body.appendChild(this.host);
		this.draggable ??= new Draggable(this.host, this.toolbar.dragHandle);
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
}
