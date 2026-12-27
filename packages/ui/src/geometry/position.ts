export interface Position {
	readonly x: number;
	readonly y: number;
}

export function applyPosition(element: HTMLElement, position: Position): Position {
	const viewport = element.ownerDocument.documentElement;
	const { width, height } = element.getBoundingClientRect();
	const x = Math.max(0, Math.min(position.x, viewport.clientWidth - width));
	const y = Math.max(0, Math.min(position.y, viewport.clientHeight - height));

	element.style.inset = `${y}px auto auto ${x}px`;
	return { x, y };
}
