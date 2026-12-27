import { applyPosition, type Position } from "../geometry/position";

interface Drag {
	pointerId: number;
	offsetX: number;
	offsetY: number;
	start: Position;
	initialInset: string;
	position?: Position;
	listeners: AbortController;
}

export class Draggable {
	private drag?: Drag;

	constructor(
		private readonly element: HTMLElement,
		private readonly handle: HTMLElement = element,
		private readonly onDragEnd?: (position: Position) => void
	) {
		this.handle.addEventListener('pointerdown', this.startDragging);
	}

	isDragging(): boolean {
		return this.drag !== undefined;
	}

	private readonly startDragging = (event: PointerEvent): void => {
		if (this.drag || !event.isPrimary || event.button !== 0) {
			return;
		}

		const rect = this.element.getBoundingClientRect();
		const listeners = new AbortController();
		this.handle.setPointerCapture(event.pointerId);
		this.drag = {
			pointerId: event.pointerId,
			start: { x: rect.left, y: rect.top },
			initialInset: this.element.style.inset,
			offsetX: event.clientX - rect.left,
			offsetY: event.clientY - rect.top,
			listeners
		};

		this.element.classList.add('dragging');
		const options = { signal: listeners.signal };
		this.handle.addEventListener('pointermove', this.move, options);
		this.handle.addEventListener('pointerup', this.stopDragging, options);
		this.handle.addEventListener('pointercancel', this.stopDragging, options);
		this.handle.addEventListener('lostpointercapture', this.stopDragging, options);
	};

	private readonly move = (event: PointerEvent): void => {
		if (this.drag?.pointerId !== event.pointerId) {
			return;
		}

		this.drag.position = applyPosition(this.element, {
			x: event.clientX - this.drag.offsetX,
			y: event.clientY - this.drag.offsetY
		});
	};

	private readonly stopDragging = (event?: PointerEvent): void => {
		if (!this.drag || (event && event.pointerId !== this.drag.pointerId)) {
			return;
		}

		const { pointerId, listeners, start, position, initialInset } = this.drag;
		delete this.drag;
		listeners.abort();
		this.element.classList.remove('dragging');
		if (this.handle.hasPointerCapture(pointerId)) {
			this.handle.releasePointerCapture(pointerId);
		}

		if (!position) {
			return;
		}

		if (event?.type !== 'pointerup' || (position.x === start.x && position.y === start.y)) {
			this.element.style.inset = initialInset;
			return;
		}

		this.onDragEnd?.(position);
	};

	destroy(): void {
		this.handle.removeEventListener('pointerdown', this.startDragging);
		this.stopDragging();
	}
}
