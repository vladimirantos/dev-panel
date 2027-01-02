export const popoverStyles = `
	.popover {
		position: fixed;
		z-index: 1;
		width: max-content;
		max-width: calc(100% - 32px);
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
