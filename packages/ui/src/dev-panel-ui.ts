import { styles } from "./styles";

export class DevPanelUI {
	private readonly host: HTMLElement;
	private readonly shadowRoot: ShadowRoot;
	
	get isMounted(): boolean {
		return this.host.isConnected;
	}

	constructor() {
		this.host = document.createElement('dev-panel');
		this.shadowRoot = this.host.attachShadow({ mode: 'open' });

		this.render();
	}

	mount(): void {
		if(this.isMounted) {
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

		const toolbar = document.createElement('div');
		toolbar.className = 'toolbar';
		toolbar.textContent = 'DevPanel';

		this.shadowRoot.replaceChildren(style, toolbar);
	}
}