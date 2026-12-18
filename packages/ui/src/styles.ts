export const styles = `
	:host {
		all: initial;
		position: fixed;
		right: 16px;
		bottom: 16px;
		z-index: 2147483647;
		font-family: system-ui, sans-serif;
		font-size: 13px;
		line-height: 1.4;
		color: #e4e4e7;
	}

	*, *::before, *::after {
		box-sizing: border-box;
	}

	.toolbar {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 36px;
		padding: 0 12px;
		background: #202124;
		border: 1px solid #3f3f46;
		border-radius: 8px;
		box-shadow: 0 4px 16px rgb(0 0 0 / 25%);
		user-select: none;
	}
`;