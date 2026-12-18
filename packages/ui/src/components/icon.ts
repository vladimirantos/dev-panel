import { createElement, type IconNode } from "lucide";

export function createIcon(icon: IconNode, size = 16): SVGElement {
	const element = createElement(icon);

	element.setAttribute('width', String(size));
	element.setAttribute('height', String(size));
	element.setAttribute('stroke-width', '1.75');
	element.setAttribute('aria-hidden', 'true');
	element.classList.add('icon');

	return element;
}