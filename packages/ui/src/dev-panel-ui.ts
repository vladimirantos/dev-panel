import { styles } from "./styles";
import { Toolbar } from "./toolbar/toolbar";

export class DevPanelUI {
	private readonly host: HTMLElement;
	private readonly shadowRoot: ShadowRoot;
	private readonly toolbar = new Toolbar();

	get isMounted(): boolean {
		return this.host.isConnected;
	}

	constructor() {
		this.host = document.createElement('dev-panel');
		this.shadowRoot = this.host.attachShadow({ mode: 'open' });

		this.toolbar.addWidget({
			id: 'dev-panel',
			title: 'DevPanel',
			render: () => {
				const element = document.createElement('span');
				element.textContent = 'DevPanel';
				return element;
			}
		});

		this.render();
	}

	mount(): void {
		if (this.isMounted) {
			return;
		}

		document.body.appendChild(this.host);
	}

	unmount(): void {
		this.host.remove();
	}

	private render(): void {
		const style = document.createElement('style');
		style.textContent = styles;

		this.shadowRoot.replaceChildren(style, this.toolbar.element);
	}
}
