import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DevPanelUIStateStorage } from "./dev-panel-ui-state-storage";

describe('DevPanelUIStateStorage', () => {
	const key = 'dev-panel:ui:v1';
	const state = { isMinimized: false, position: { x: 0, y: 12.5 } };
	const storage = new DevPanelUIStateStorage();
	const getItem = vi.fn<(key: string) => string | null>();
	const setItem = vi.fn();
	const removeItem = vi.fn();

	beforeEach(() => {
		vi.stubGlobal('localStorage', { getItem, setItem, removeItem });
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.resetAllMocks();
	});

	it('returns undefined for a missing entry', () => {
		getItem.mockReturnValue(null);
		expect(storage.load()).toBeUndefined();
	});

	it('reads the versioned entry exactly once', () => {
		getItem.mockReturnValue(JSON.stringify(state));
		expect(storage.load()).toEqual(state);
		expect(getItem).toHaveBeenCalledExactlyOnceWith(key);
	});

	it('accepts a minimized toolbar at its default position', () => {
		getItem.mockReturnValue('{"isMinimized":true}');
		expect(storage.load()).toEqual({ isMinimized: true });
	});

	it.each([
		'{', 'null', '[]', '{}', '{"isMinimized":"false"}',
		'{"isMinimized":false,"position":null}',
		'{"isMinimized":true,"position":{"x":1}}',
		'{"isMinimized":true,"position":{"x":"0","y":2}}',
		'{"isMinimized":true,"position":{"x":0,"y":1e400}}'
	])('rejects invalid input %s', raw => {
		getItem.mockReturnValue(raw);
		expect(storage.load()).toBeUndefined();
	});

	it('saves the state under the versioned key', () => {
		storage.save(state);
		expect(setItem).toHaveBeenCalledExactlyOnceWith(key, JSON.stringify(state));
	});

	it('saves the default position without coordinates', () => {
		storage.save({ isMinimized: true });
		expect(setItem).toHaveBeenCalledExactlyOnceWith(key, '{"isMinimized":true}');
	});

	it.each([false, 0, ''])('rejects a present but invalid position %j', position => {
		getItem.mockReturnValue(JSON.stringify({ isMinimized: true, position }));
		expect(storage.load()).toBeUndefined();
	});

	it.each([NaN, Infinity, -Infinity])('does not overwrite valid data with coordinate %s', x => {
		storage.save({ isMinimized: false, position: { x, y: 1 } });
		expect(setItem).not.toHaveBeenCalled();
	});

	it('handles a blocked localStorage getter', () => {
		Object.defineProperty(globalThis, 'localStorage', {
			configurable: true,
			get() { throw new Error('Access denied'); }
		});

		expect(storage.load()).toBeUndefined();
		expect(() => storage.save(state)).not.toThrow();
		expect(() => storage.clear()).not.toThrow();
	});

	it('removes only the versioned entry', () => {
		storage.clear();
		expect(removeItem).toHaveBeenCalledExactlyOnceWith(key);
	});

	it('handles a failed read', () => {
		getItem.mockImplementation(() => { throw new Error('Access denied'); });
		expect(storage.load()).toBeUndefined();
	});

	it('handles an exhausted quota', () => {
		setItem.mockImplementation(() => { throw new Error('Quota exceeded'); });
		expect(() => storage.save(state)).not.toThrow();
	});

	it('handles a failed removal', () => {
		removeItem.mockImplementation(() => { throw new Error('Access denied'); });
		expect(() => storage.clear()).not.toThrow();
	});
});
