import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Keep production builds on the published entry points.
export default defineConfig(({ command }) => {
	if (command !== 'serve') {
		return {};
	}

	return {
		server: {
			watch: { usePolling: true, interval: 300 }
		},
		resolve: {
			alias: {
				'@dev-panel/core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
				'@dev-panel/ui': fileURLToPath(new URL('../../packages/ui/src/index.ts', import.meta.url))
			}
		}
	};
});
