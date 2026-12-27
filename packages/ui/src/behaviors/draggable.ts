export class Draggable {
	private drag?: { pointerId: number; offsetX: number; offsetY: number; listeners: AbortController };

	constructor(private readonly element: HTMLElement, private readonly handle: HTMLElement = element) {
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

		const viewport = this.element.ownerDocument.documentElement;
		const { width, height } = this.element.getBoundingClientRect();
		const x = Math.max(0, Math.min(event.clientX - this.drag.offsetX, viewport.clientWidth - width));
		const y = Math.max(0, Math.min(event.clientY - this.drag.offsetY, viewport.clientHeight - height));

		this.element.style.inset = `${y}px auto auto ${x}px`;
	};

	private readonly stopDragging = (event?: PointerEvent): void => {
		if (!this.drag || (event && event.pointerId !== this.drag.pointerId)) {
			return;
		}

		const { pointerId, listeners } = this.drag;
		delete this.drag;
		listeners.abort();
		this.element.classList.remove('dragging');
		if (this.handle.hasPointerCapture(pointerId)) {
			this.handle.releasePointerCapture(pointerId);
		}
	};

	destroy(): void {
		this.handle.removeEventListener('pointerdown', this.startDragging);
		this.stopDragging();
	}
}
