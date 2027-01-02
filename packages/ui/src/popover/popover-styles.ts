export const popoverStyles = `
	.popover {
		position: absolute;
		right: 0;
		bottom: calc(100% + 8px);
		width: max-content;
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 68px);
		overflow: auto;
		background: var(--dev-panel-color-background);
		color: var(--dev-panel-color-text);
		border: 1px solid var(--dev-panel-color-border);
		border-radius: var(--dev-panel-radius);
		box-shadow: var(--dev-panel-shadow);
	}

	.popover[hidden] {
		display: none;
	}

	.popover-content {
		display: block;
		padding: 12px;
	}
`;
