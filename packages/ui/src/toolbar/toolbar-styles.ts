export const toolbarStyles = `
	.toolbar {
		display: flex;
		align-items: center;
		gap: 2px;
		height: 36px;
		padding: 4px;
		background: var(--dev-panel-color-background);
		border: 1px solid var(--dev-panel-color-border);
		border-radius: var(--dev-panel-radius);
		box-shadow: var(--dev-panel-shadow);
		user-select: none;
	}

	.toolbar-widget {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 100%;
		padding: 0 8px;
		border: none;
		border-radius: var(--dev-panel-radius-small);
		background: transparent;
		color: inherit;
		font: inherit;
		white-space: nowrap;
	}

	.toolbar-widget[data-widget-id="dev-panel"] {
		color: var(--dev-panel-color-accent);
	}

	.icon {
		display: block;
		flex-shrink: 0;
	}

	button.toolbar-widget {
		cursor: pointer;
		transition: background-color 120ms ease;
	}

	button.toolbar-widget:hover {
		background: var(--dev-panel-color-hover);
	}

	button.toolbar-widget:active,
	button.toolbar-widget[aria-expanded="true"] {
		background: var(--dev-panel-color-active);
	}

	button.toolbar-widget:focus-visible {
		outline: 2px solid var(--dev-panel-color-accent);
		outline-offset: -2px;
	}
`;