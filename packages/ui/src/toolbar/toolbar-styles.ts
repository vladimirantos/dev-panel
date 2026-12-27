export const toolbarStyles = `
	.toolbar {
		display: flex;
		align-items: center;
		gap: 2px;
		height: 36px;
		overflow-x: auto;
		scrollbar-width: none;
		padding: 4px;
		background: var(--dev-panel-color-background);
		border: 1px solid var(--dev-panel-color-border);
		border-radius: var(--dev-panel-radius);
		box-shadow: var(--dev-panel-shadow);
		user-select: none;
	}

	.toolbar-grip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 26px;
		height: 100%;
		color: var(--dev-panel-color-text-muted);
		border-radius: var(--dev-panel-radius-small);
		cursor: grab;
		touch-action: none;
	}

	.toolbar-grip:hover,
	.toolbar-grip:active {
		color: var(--dev-panel-color-text);
		background: var(--dev-panel-color-hover);
	}

	.toolbar-grip:active {
		cursor: grabbing;
	}

	.toolbar-grip > svg {
		pointer-events: none;
	}

	.toolbar-widget,
	.toolbar-minimize-button {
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

	.toolbar-minimize-button {
		width: 26px;
		padding: 0;
		color: var(--dev-panel-color-text-muted);
	}

	.toolbar.minimized > :not(.toolbar-minimize-button) {
		display: none;
	}

	.toolbar.minimized .toolbar-minimize-button {
		color: var(--dev-panel-color-accent);
	}

	.icon {
		display: block;
		flex-shrink: 0;
	}

	button.toolbar-minimize-button,
	button.toolbar-widget {
		cursor: pointer;
		transition: background-color 120ms ease;
	}

	button.toolbar-minimize-button:hover,
	button.toolbar-widget:hover {
		background: var(--dev-panel-color-hover);
	}

	button.toolbar-minimize-button:active,
	button.toolbar-widget:active,
	button.toolbar-widget:not(.toolbar-minimize-button)[aria-expanded="true"] {
		background: var(--dev-panel-color-active);
	}

	button.toolbar-minimize-button:focus-visible,
	button.toolbar-widget:focus-visible {
		outline: 2px solid var(--dev-panel-color-accent);
		outline-offset: -2px;
	}
`;
