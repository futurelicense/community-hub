// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { nitro } from "nitro/vite";

// Vercel sets VERCEL=1 during build. Cloudflare uses the custom Worker entry in src/server.ts.
const isVercel = process.env.VERCEL === "1";

export default defineConfig({
  // Cloudflare Worker build (wrangler deploy). Disabled on Vercel — use Nitro instead.
  cloudflare: isVercel ? false : {},
  tanstackStart: isVercel
    ? {}
    : {
        // Custom SSR error wrapper; required for @cloudflare/vite-plugin (see wrangler.jsonc).
        server: { entry: "server" },
      },
  plugins: isVercel ? [nitro()] : [],
});
