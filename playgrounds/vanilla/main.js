import { createDevPanel } from "@dev-panel/core";
import { DevPanelUI } from "@dev-panel/ui";

const devPanel = createDevPanel({
	id: 'vanilla',
	name: 'Vanilla Playground',
	version: '0.0.1',
	framework: 'JavaScript'
});

devPanel.info('Application started');

document.getElementById('debug').addEventListener('click', () => {
	console.log(devPanel.debug('Debug message'));
});

document.getElementById('info').addEventListener('click', () => {
	console.log(devPanel.info('User logged in', { userId: 123 }));
});

document.getElementById('warning').addEventListener('click', () => {
	console.log(devPanel.warning('Session expires soon'));
});

document.getElementById('error').addEventListener('click', () => {
	console.log(devPanel.error('Payment failed', new Error('Connection timeout')));
});


const ui = new DevPanelUI();
ui.mount();