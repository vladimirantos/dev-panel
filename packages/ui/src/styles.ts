import { popoverStyles } from "./popover/popover-styles";
import { theme } from "./theme";
import { toolbarStyles } from "./toolbar/toolbar-styles";

export const styles = `
	${theme}

	:host {
		all: initial;
		position: fixed;
		width: max-content;
		max-width: calc(100% - 16px);
		right: 16px;
		bottom: 16px;
		z-index: 2147483647;
		font-family: var(--dev-panel-font-family);
		font-size: var(--dev-panel-font-size);
		line-height: 1.4;
		color: var(--dev-panel-color-text);
	}

	*, *::before, *::after {
		box-sizing: border-box;
	}

	${toolbarStyles}
	${popoverStyles}
`;
