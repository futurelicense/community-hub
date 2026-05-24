globalThis.__nitro_main__ = import.meta.url; globalThis.__nitro_main__ = import.meta.url;
function setupVite({ manifest: manifest2, services: services2 }) {
  globalThis.__VITE_MANIFEST__ = manifest2;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = function nitroViteFetch(input, init) {
    const viteEnvName = getViteEnv(init) || getViteEnv(input);
    if (!viteEnvName) {
      return originalFetch(input, init);
    }
    const viteEnv = services2[viteEnvName];
    if (!viteEnv) {
      throw httpError(404);
    }
    if (typeof input === "string" && input[0] === "/") {
      input = new URL(input, "http://localhost");
    }
    const headers2 = new Headers(init?.headers || {});
    headers2.set("x-vite-env", viteEnvName);
    if (!(input instanceof Request) || init && Object.keys(init).join("") !== "viteEnv") {
      input = new Request(input, init);
    }
    return viteEnv.fetch(input);
  };
}
function getViteEnv(input) {
  if (!input || typeof input !== "object") {
    return;
  }
  if ("viteEnv" in input) {
    return input.viteEnv;
  }
  if (input.headers) {
    return input.headers["x-vite-env"] || input.headers.get?.("x-vite-env") || Array.isArray(input.headers) && input.headers.find((h) => h[0].toLowerCase() === "x-vite-env")?.[1];
  }
}
const manifest = { "node_modules/react/cjs/react-jsx-runtime.production.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react/jsx-runtime.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react/cjs/react.production.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react/index.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/scheduler/cjs/scheduler.production.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/scheduler/index.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/react-dom/cjs/react-dom.production.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react-dom/index.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react-dom/cjs/react-dom-client.production.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/react-dom/client.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/start-client-core/dist/esm/constants.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/getStartOptions.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/isServer/client.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/router-core/dist/esm/utils.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/invariant.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/lru-cache.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/new-process-route-tree.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/path.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/not-found.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/qss.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/router-core/dist/esm/searchParams.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/router-core/dist/esm/root.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/redirect.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/load-matches.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/router-core/dist/esm/rewrite.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/stores.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/history/dist/esm/index.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/router.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/router-core/dist/esm/scroll-restoration.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/defer.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/router-core/dist/esm/link.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/router-core/dist/esm/manifest.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/route.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/seroval/dist/esm/production/index.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/serializer/transformer.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/serializer/RawStream.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/serializer/ShallowErrorPlugin.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/seroval-plugins/dist/esm/production/web.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/serializer/seroval-plugins.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/getDefaultSerovalPlugins.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/client-rpc/frame-decoder.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/start-client-core/dist/esm/client-rpc/serverFnFetcher.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/start-client-core/dist/esm/client-rpc/createClientRpc.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/start-client-core/dist/esm/client/ServerFunctionSerializationAdapter.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/ssr-match-id.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/ssr-client.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-router/dist/esm/utils.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/awaited.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-router/dist/esm/CatchBoundary.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/ClientOnly.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/routerContext.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/useRouter.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/matchContext.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/store/dist/esm/alien.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/store/dist/esm/atom.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/use-sync-external-store/cjs/use-sync-external-store-shim.production.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/use-sync-external-store/shim/index.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/use-sync-external-store/cjs/use-sync-external-store-shim/with-selector.production.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/use-sync-external-store/shim/with-selector.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-store/dist/esm/useStore.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-router/dist/esm/useMatch.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/useLoaderData.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/useLoaderDeps.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/useParams.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/useSearch.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/useNavigate.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/useRouteContext.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/link.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/route.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/fileRoute.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/lazyRouteComponent.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/not-found.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/SafeFragment.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/renderRouteNotFound.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/scroll-restoration-script/client.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-router/dist/esm/scroll-restoration.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/Match.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/Transitioner.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-router/dist/esm/Matches.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/routerStores.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/router.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/RouterProvider.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/Asset.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/headContentUtils.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/HeadContent.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-router/dist/esm/Scripts.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/start-client-core/dist/esm/createMiddleware.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/createStart.js": { "file": "assets/start-C_R5jgfc.js" }, "src/start.ts": { "file": "assets/start-C_R5jgfc.js" }, "node_modules/@tanstack/query-core/build/modern/subscribable.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/focusManager.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/timeoutManager.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/utils.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/environmentManager.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/thenable.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/notifyManager.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/onlineManager.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/retryer.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/removable.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/infiniteQueryBehavior.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/query.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/queryObserver.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/mutation.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/mutationCache.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/queryCache.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/query-core/build/modern/queryClient.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/QueryClientProvider.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/IsRestoringProvider.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/QueryErrorResetBoundary.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/errorBoundaryUtils.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/suspense.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/useBaseQuery.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/react-query/build/modern/useQuery.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/tslib/tslib.es6.mjs": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@supabase/functions-js/dist/module/helper.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/functions-js/dist/module/types.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/functions-js/dist/module/FunctionsClient.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/postgrest-js/dist/index.mjs": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/lib/websocket-factory.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/lib/version.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/lib/constants.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/lib/serializer.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/lib/transformers.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/phoenix/priv/static/phoenix.mjs": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/phoenix/presenceAdapter.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/RealtimePresence.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/lib/normalizeChannelError.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/phoenix/channelAdapter.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/RealtimeChannel.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/phoenix/socketAdapter.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/realtime-js/dist/module/RealtimeClient.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/iceberg-js/dist/index.mjs": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/storage-js/dist/index.mjs": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/version.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/constants.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/errors.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/base64url.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/helpers.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/fetch.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/types.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/GoTrueAdminApi.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/local-storage.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/locks.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/polyfills.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/web3/ethereum.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/webauthn.errors.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/lib/webauthn.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/GoTrueClient.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/auth-js/dist/module/AuthClient.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@supabase/supabase-js/dist/index.mjs": { "file": "assets/router-Cl2LaYqZ.js" }, "src/lib/supabase/client.ts": { "file": "assets/router-Cl2LaYqZ.js" }, "src/lib/query-keys.ts": { "file": "assets/router-Cl2LaYqZ.js" }, "src/lib/role.ts": { "file": "assets/router-Cl2LaYqZ.js" }, "src/contexts/AuthContext.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/styles.css?transform-only": { "file": "assets/router-Cl2LaYqZ.js" }, "src/styles.css?url": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/__root.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/lib/guards.ts": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/login.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/onboarding.resident.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/onboarding.estate.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.resident.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.manager.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.guard.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.wallet.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.visitors.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.security.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.orders.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.marketplace.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.complaints.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.artisans.index.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routes/app.visitors.new.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "src/routeTree.gen.ts": { "file": "assets/router-Cl2LaYqZ.js" }, "src/router.tsx": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/@tanstack/start-client-core/dist/esm/client/hydrateStart.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-start-client/dist/esm/hydrateStart.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-start-client/dist/esm/StartClient.js": { "file": "assets/index-BbSW7pG1.js" }, "node_modules/@tanstack/react-start/dist/plugin/default-entry/client.tsx": { "file": "assets/index-BbSW7pG1.js" }, "src/routes/login.tsx?tsr-split=component": { "file": "assets/login-DYClZn_Z.js" }, "node_modules/lucide-react/dist/esm/icons/activity.js": { "file": "assets/index-CZi2Xfic.js" }, "node_modules/lucide-react/dist/esm/icons/bike.js": { "file": "assets/index-CZi2Xfic.js" }, "node_modules/lucide-react/dist/esm/icons/chart-line.js": { "file": "assets/index-CZi2Xfic.js" }, "node_modules/lucide-react/dist/esm/icons/circle-check.js": { "file": "assets/index-CZi2Xfic.js" }, "node_modules/lucide-react/dist/esm/icons/sparkles.js": { "file": "assets/index-CZi2Xfic.js" }, "src/assets/hero-estate.jpg": { "file": "assets/index-CZi2Xfic.js" }, "src/components/ThumbItLanding.tsx": { "file": "assets/index-CZi2Xfic.js" }, "src/routes/index.tsx?tsr-split=component": { "file": "assets/index-CZi2Xfic.js" }, "src/routes/app.index.tsx?tsr-split=component": { "file": "assets/app.index-DWRduVQQ.js" }, "node_modules/lucide-react/dist/esm/icons/badge-check.js": { "file": "assets/onboarding.resident-CZWdAOn-.js" }, "src/routes/onboarding.resident.tsx?tsr-split=component": { "file": "assets/onboarding.resident-CZWdAOn-.js" }, "node_modules/lucide-react/dist/esm/icons/house.js": { "file": "assets/house-CFxOiT3T.js" }, "node_modules/lucide-react/dist/esm/icons/shield.js": { "file": "assets/onboarding.estate-B40b5MCu.js" }, "src/routes/onboarding.estate.tsx?tsr-split=component": { "file": "assets/onboarding.estate-B40b5MCu.js" }, "node_modules/lucide-react/dist/esm/icons/chevron-left.js": { "file": "assets/chevron-right-CfXdFKbF.js" }, "node_modules/lucide-react/dist/esm/icons/chevron-right.js": { "file": "assets/chevron-right-CfXdFKbF.js" }, "src/routes/app.resident.tsx?tsr-split=component": { "file": "assets/app.resident-C-rqj5T9.js" }, "node_modules/lucide-react/dist/esm/icons/bell.js": { "file": "assets/bell-BgZefhuw.js" }, "node_modules/lucide-react/dist/esm/icons/trending-up.js": { "file": "assets/app.manager-BhQbfKRc.js" }, "src/routes/app.manager.tsx?tsr-split=component": { "file": "assets/app.manager-BhQbfKRc.js" }, "src/routes/app.guard.tsx?tsr-split=component": { "file": "assets/app.guard-CKGfPHp9.js" }, "node_modules/lucide-react/dist/esm/icons/arrow-down-left.js": { "file": "assets/app.wallet.index-B-9MnTzy.js" }, "node_modules/lucide-react/dist/esm/icons/arrow-up-right.js": { "file": "assets/app.wallet.index-B-9MnTzy.js" }, "src/hooks/useEstateMembers.ts": { "file": "assets/app.wallet.index-B-9MnTzy.js" }, "src/lib/paystack.ts": { "file": "assets/app.wallet.index-B-9MnTzy.js" }, "src/lib/config.ts": { "file": "assets/app.wallet.index-B-9MnTzy.js" }, "src/routes/app.wallet.index.tsx?tsr-split=component": { "file": "assets/app.wallet.index-B-9MnTzy.js" }, "node_modules/lucide-react/dist/esm/icons/receipt.js": { "file": "assets/receipt-D7J2dfx9.js" }, "node_modules/lucide-react/dist/esm/icons/phone.js": { "file": "assets/app.visitors.index-BKqr3Ee-.js" }, "src/routes/app.visitors.index.tsx?tsr-split=component": { "file": "assets/app.visitors.index-BKqr3Ee-.js" }, "node_modules/lucide-react/dist/esm/icons/car.js": { "file": "assets/car-CgMdsjgv.js" }, "node_modules/lucide-react/dist/esm/icons/qr-code.js": { "file": "assets/qr-code-DB84WfKX.js" }, "node_modules/lucide-react/dist/esm/icons/camera-off.js": { "file": "assets/app.security.index-DSnz_y3d.js" }, "node_modules/lucide-react/dist/esm/icons/camera.js": { "file": "assets/app.security.index-DSnz_y3d.js" }, "node_modules/lucide-react/dist/esm/icons/truck.js": { "file": "assets/app.security.index-DSnz_y3d.js" }, "src/lib/visitor-qr.ts": { "file": "assets/app.security.index-DSnz_y3d.js" }, "src/components/QrScanner.tsx": { "file": "assets/app.security.index-DSnz_y3d.js" }, "src/routes/app.security.index.tsx?tsr-split=component": { "file": "assets/app.security.index-DSnz_y3d.js" }, "node_modules/lucide-react/dist/esm/icons/triangle-alert.js": { "file": "assets/triangle-alert-DxUO4u6f.js" }, "node_modules/lucide-react/dist/esm/icons/log-in.js": { "file": "assets/shield-alert-BRESpcuS.js" }, "node_modules/lucide-react/dist/esm/icons/scan-line.js": { "file": "assets/shield-alert-BRESpcuS.js" }, "node_modules/lucide-react/dist/esm/icons/shield-alert.js": { "file": "assets/shield-alert-BRESpcuS.js" }, "src/hooks/useIncidents.ts": { "file": "assets/useIncidents-6O1qRuTV.js" }, "src/hooks/useEntries.ts": { "file": "assets/useEntries-htGq5d9C.js" }, "src/hooks/useOrders.ts": { "file": "assets/app.orders.index-Bbb8HqVH.js" }, "src/routes/app.orders.index.tsx?tsr-split=component": { "file": "assets/app.orders.index-Bbb8HqVH.js" }, "node_modules/lucide-react/dist/esm/icons/arrow-right.js": { "file": "assets/arrow-right-RlvZGqy8.js" }, "node_modules/lucide-react/dist/esm/icons/minus.js": { "file": "assets/app.marketplace.index-Cwgxjkp-.js" }, "node_modules/lucide-react/dist/esm/icons/search.js": { "file": "assets/app.marketplace.index-Cwgxjkp-.js" }, "node_modules/lucide-react/dist/esm/icons/shopping-cart.js": { "file": "assets/app.marketplace.index-Cwgxjkp-.js" }, "src/routes/app.marketplace.index.tsx?tsr-split=component": { "file": "assets/app.marketplace.index-Cwgxjkp-.js" }, "node_modules/lucide-react/dist/esm/icons/trash-2.js": { "file": "assets/trash-2-BP9RvxL7.js" }, "src/hooks/useMarketplace.ts": { "file": "assets/useMarketplace-LxSOhj-I.js" }, "src/hooks/useWallet.ts": { "file": "assets/useWallet-CP-cRLj2.js" }, "src/hooks/useComplaints.ts": { "file": "assets/app.complaints.index-hLgYnUSu.js" }, "src/routes/app.complaints.index.tsx?tsr-split=component": { "file": "assets/app.complaints.index-hLgYnUSu.js" }, "node_modules/lucide-react/dist/esm/icons/plus.js": { "file": "assets/plus-DAZmOqIB.js" }, "node_modules/lucide-react/dist/esm/icons/star.js": { "file": "assets/app.artisans.index-DkHwSYzj.js" }, "node_modules/lucide-react/dist/esm/icons/zap.js": { "file": "assets/app.artisans.index-DkHwSYzj.js" }, "src/routes/app.artisans.index.tsx?tsr-split=component": { "file": "assets/app.artisans.index-DkHwSYzj.js" }, "node_modules/lucide-react/dist/esm/icons/map-pin.js": { "file": "assets/map-pin-DM679Cd_.js" }, "src/hooks/useArtisans.ts": { "file": "assets/useArtisans-BChH-vXs.js" }, "node_modules/lucide-react/dist/esm/icons/clock.js": { "file": "assets/clock-C8yeFXrC.js" }, "node_modules/lucide-react/dist/esm/icons/copy.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/lucide-react/dist/esm/icons/download.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/lucide-react/dist/esm/icons/share-2.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/can-promise.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/utils.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/error-correction-level.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/bit-buffer.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/bit-matrix.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/alignment-pattern.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/finder-pattern.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/mask-pattern.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/error-correction-code.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/galois-field.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/polynomial.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/reed-solomon-encoder.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/version-check.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/regex.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/mode.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/version.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/format-info.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/numeric-data.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/alphanumeric-data.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/byte-data.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/kanji-data.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/dijkstrajs/dijkstra.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/segments.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/core/qrcode.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/utils.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/canvas.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/svg-tag.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/browser.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "src/lib/share.ts": { "file": "assets/app.visitors.new-podvKtoE.js" }, "src/routes/app.visitors.new.tsx?tsr-split=component": { "file": "assets/app.visitors.new-podvKtoE.js" }, "src/hooks/useVisitors.ts": { "file": "assets/useVisitors-QX7K3Iyn.js" }, "node_modules/lucide-react/dist/esm/icons/check.js": { "file": "assets/check-lu_dMkah.js" }, "node_modules/@tanstack/query-core/build/modern/mutationObserver.js": { "file": "assets/useMutation-C5bwjhcQ.js" }, "node_modules/@tanstack/react-query/build/modern/useMutation.js": { "file": "assets/useMutation-C5bwjhcQ.js" }, "src/lib/format.ts": { "file": "assets/format-CahzpFx_.js" }, "node_modules/@tanstack/react-router/dist/esm/useRouterState.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/chevrons-up-down.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/clipboard-list.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/layout-dashboard.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/log-out.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/megaphone.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/menu.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/package.js": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/icons/x.js": { "file": "assets/AppShell-C8IX03L8.js" }, "src/components/AppShell.tsx": { "file": "assets/AppShell-C8IX03L8.js" }, "node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/defaultAttributes.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/Icon.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/createLucideIcon.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/building-2.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/key-round.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/shield-check.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/shopping-bag.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/users.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/wallet.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/lucide-react/dist/esm/icons/wrench.js": { "file": "assets/wrench-CoHNa1B8.js" }, "node_modules/html5-qrcode/esm/core.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/strings.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/utils.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/third_party/zxing-js.umd.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/zxing-html5-qrcode-decoder.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/native-bar-code-detector.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/code-decoder.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/camera/core-impl.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/camera/factories.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/camera/retriever.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/state-manager.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/html5-qrcode.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/image-assets.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/storage.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/camera/permissions.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui/scanner/scan-type-selector.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui/scanner/base.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui/scanner/torch-button.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui/scanner/file-selection-ui.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui/scanner/camera-selection-ui.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/ui/scanner/camera-zoom-ui.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/html5-qrcode-scanner.js": { "file": "assets/index-BpEoWLVu.js" }, "node_modules/html5-qrcode/esm/index.js": { "file": "assets/index-BpEoWLVu.js" }, "src/lib/error-capture.ts": { "file": "server.js" }, "src/lib/error-page.ts": { "file": "server.js" }, "src/server.ts": { "file": "server.js" }, "node_modules/@tanstack/router-core/dist/esm/isServer/server.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/constants.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/ScriptOnce.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/scroll-restoration-inline.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/scroll-restoration-script/server.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-start-server/dist/esm/StartServer.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react-dom/cjs/react-dom-server-legacy.node.production.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react-dom/cjs/react-dom-server.node.production.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/react-dom/server.node.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/tsrScript.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/ssr-server.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/cookie-es/dist/index.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/headers.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/handlerCallback.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/router-core/dist/esm/ssr/transformStreamWithRouter.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/isbot/index.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-router/dist/esm/ssr/renderRouterToStream.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-start-server/dist/esm/defaultStreamHandler.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/rou3/dist/index.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/srvx/dist/_chunks/_url.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/srvx/dist/adapters/node.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/h3-v2/dist/h3-Bz4OPZv_.mjs": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/request-response.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/constants.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/router-manifest.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/safeObjectMerge.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-storage-context/dist/esm/async-local-storage.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/createServerFn.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-client-core/dist/esm/createCsrfMiddleware.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/frame-protocol.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/server-functions-handler.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/early-hints.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/transformAssetUrls.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/inlineCss.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/finalManifest.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/serializer/ServerFunctionSerializationAdapter.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/start-server-core/dist/esm/createStartHandler.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/@tanstack/react-start/dist/default-entry/esm/server.js": { "file": "assets/server-73-WOzMN.js" }, "node_modules/tslib/tslib.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/tslib/modules/index.js": { "file": "assets/router-Cl2LaYqZ.js" }, "node_modules/pngjs/lib/chunkstream.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/interlace.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/paeth-predictor.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/filter-parse.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/filter-parse-async.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/constants.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/crc.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/parser.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/bitmapper.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/format-normaliser.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/parser-async.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/bitpacker.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/filter-pack.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/packer.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/packer-async.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/sync-inflate.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/sync-reader.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/filter-parse-sync.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/parser-sync.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/packer-sync.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/png-sync.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/pngjs/lib/png.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/png.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/utf8.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/terminal/terminal.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/terminal/terminal-small.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/terminal.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/renderer/svg.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/server.js": { "file": "assets/app.visitors.new-podvKtoE.js" }, "node_modules/qrcode/lib/index.js": { "file": "assets/app.visitors.new-podvKtoE.js" } };
function lazyService(loader) {
  let promise, mod;
  return {
    fetch(req) {
      if (mod) {
        return mod.fetch(req);
      }
      if (!promise) {
        promise = loader().then((_mod) => mod = _mod.default || _mod);
      }
      return promise.then((mod2) => mod2.fetch(req));
    }
  };
}
const services = {
  ["ssr"]: lazyService(() => import("./chunks/build/server.mjs"))
};
setupVite({ manifest, services });
function defineNitroErrorHandler(handler) {
  return handler;
}
const NullProtoObj = /* @__PURE__ */ (() => {
  const e = function() {
  };
  return e.prototype = /* @__PURE__ */ Object.create(null), Object.freeze(e.prototype), e;
})();
function splitSetCookieString$1(cookiesString) {
  if (Array.isArray(cookiesString)) return cookiesString.flatMap((c) => splitSetCookieString$1(c));
  if (typeof cookiesString !== "string") return [];
  const cookiesStrings = [];
  let pos = 0;
  let start;
  let ch;
  let lastComma;
  let nextStart;
  let cookiesSeparatorFound;
  const skipWhitespace = () => {
    while (pos < cookiesString.length && /\s/.test(cookiesString.charAt(pos))) pos += 1;
    return pos < cookiesString.length;
  };
  const notSpecialChar = () => {
    ch = cookiesString.charAt(pos);
    return ch !== "=" && ch !== ";" && ch !== ",";
  };
  while (pos < cookiesString.length) {
    start = pos;
    cookiesSeparatorFound = false;
    while (skipWhitespace()) {
      ch = cookiesString.charAt(pos);
      if (ch === ",") {
        lastComma = pos;
        pos += 1;
        skipWhitespace();
        nextStart = pos;
        while (pos < cookiesString.length && notSpecialChar()) pos += 1;
        if (pos < cookiesString.length && cookiesString.charAt(pos) === "=") {
          cookiesSeparatorFound = true;
          pos = nextStart;
          cookiesStrings.push(cookiesString.slice(start, lastComma));
          start = pos;
        } else pos = lastComma + 1;
      } else pos += 1;
    }
    if (!cookiesSeparatorFound || pos >= cookiesString.length) cookiesStrings.push(cookiesString.slice(start));
  }
  return cookiesStrings;
}
function lazyInherit$1(target, source, sourceKey) {
  for (const key of Object.getOwnPropertyNames(source)) {
    if (key === "constructor") continue;
    const targetDesc = Object.getOwnPropertyDescriptor(target, key);
    const desc = Object.getOwnPropertyDescriptor(source, key);
    let modified = false;
    if (desc.get) {
      modified = true;
      desc.get = targetDesc?.get || function() {
        return this[sourceKey][key];
      };
    }
    if (desc.set) {
      modified = true;
      desc.set = targetDesc?.set || function(value) {
        this[sourceKey][key] = value;
      };
    }
    if (typeof desc.value === "function") {
      modified = true;
      desc.value = function(...args) {
        return this[sourceKey][key](...args);
      };
    }
    if (modified) Object.defineProperty(target, key, desc);
  }
}
const FastURL = /* @__PURE__ */ (() => {
  const NativeURL = globalThis.URL;
  const FastURL$1 = class URL {
    #url;
    #href;
    #protocol;
    #host;
    #pathname;
    #search;
    #searchParams;
    #pos;
    constructor(url) {
      if (typeof url === "string") this.#href = url;
      else {
        this.#protocol = url.protocol;
        this.#host = url.host;
        this.#pathname = url.pathname;
        this.#search = url.search;
      }
    }
    get _url() {
      if (this.#url) return this.#url;
      this.#url = new NativeURL(this.href);
      this.#href = void 0;
      this.#protocol = void 0;
      this.#host = void 0;
      this.#pathname = void 0;
      this.#search = void 0;
      this.#searchParams = void 0;
      this.#pos = void 0;
      return this.#url;
    }
    get href() {
      if (this.#url) return this.#url.href;
      if (!this.#href) this.#href = `${this.#protocol || "http:"}//${this.#host || "localhost"}${this.#pathname || "/"}${this.#search || ""}`;
      return this.#href;
    }
    #getPos() {
      if (!this.#pos) {
        const url = this.href;
        const protoIndex = url.indexOf("://");
        const pathnameIndex = protoIndex === -1 ? -1 : url.indexOf("/", protoIndex + 4);
        const qIndex = pathnameIndex === -1 ? -1 : url.indexOf("?", pathnameIndex);
        this.#pos = [
          protoIndex,
          pathnameIndex,
          qIndex
        ];
      }
      return this.#pos;
    }
    get pathname() {
      if (this.#url) return this.#url.pathname;
      if (this.#pathname === void 0) {
        const [, pathnameIndex, queryIndex] = this.#getPos();
        if (pathnameIndex === -1) return this._url.pathname;
        this.#pathname = this.href.slice(pathnameIndex, queryIndex === -1 ? void 0 : queryIndex);
      }
      return this.#pathname;
    }
    get search() {
      if (this.#url) return this.#url.search;
      if (this.#search === void 0) {
        const [, pathnameIndex, queryIndex] = this.#getPos();
        if (pathnameIndex === -1) return this._url.search;
        const url = this.href;
        this.#search = queryIndex === -1 || queryIndex === url.length - 1 ? "" : url.slice(queryIndex);
      }
      return this.#search;
    }
    get searchParams() {
      if (this.#url) return this.#url.searchParams;
      if (!this.#searchParams) this.#searchParams = new URLSearchParams(this.search);
      return this.#searchParams;
    }
    get protocol() {
      if (this.#url) return this.#url.protocol;
      if (this.#protocol === void 0) {
        const [protocolIndex] = this.#getPos();
        if (protocolIndex === -1) return this._url.protocol;
        const url = this.href;
        this.#protocol = url.slice(0, protocolIndex + 1);
      }
      return this.#protocol;
    }
    toString() {
      return this.href;
    }
    toJSON() {
      return this.href;
    }
  };
  lazyInherit$1(FastURL$1.prototype, NativeURL.prototype, "_url");
  Object.setPrototypeOf(FastURL$1.prototype, NativeURL.prototype);
  Object.setPrototypeOf(FastURL$1, NativeURL);
  return FastURL$1;
})();
const NodeResponse$1 = /* @__PURE__ */ (() => {
  const NativeResponse = globalThis.Response;
  const STATUS_CODES = globalThis.process?.getBuiltinModule?.("node:http")?.STATUS_CODES || {};
  class NodeResponse$12 {
    #body;
    #init;
    #headers;
    #response;
    constructor(body, init) {
      this.#body = body;
      this.#init = init;
    }
    get status() {
      return this.#response?.status || this.#init?.status || 200;
    }
    get statusText() {
      return this.#response?.statusText || this.#init?.statusText || STATUS_CODES[this.status] || "";
    }
    get headers() {
      if (this.#response) return this.#response.headers;
      if (this.#headers) return this.#headers;
      const initHeaders = this.#init?.headers;
      return this.#headers = initHeaders instanceof Headers ? initHeaders : new Headers(initHeaders);
    }
    get ok() {
      if (this.#response) return this.#response.ok;
      const status = this.status;
      return status >= 200 && status < 300;
    }
    get _response() {
      if (this.#response) return this.#response;
      this.#response = new NativeResponse(this.#body, this.#headers ? {
        ...this.#init,
        headers: this.#headers
      } : this.#init);
      this.#init = void 0;
      this.#headers = void 0;
      this.#body = void 0;
      return this.#response;
    }
    nodeResponse() {
      const status = this.status;
      const statusText = this.statusText;
      let body;
      let contentType;
      let contentLength;
      if (this.#response) body = this.#response.body;
      else if (this.#body) if (this.#body instanceof ReadableStream) body = this.#body;
      else if (typeof this.#body === "string") {
        body = this.#body;
        contentType = "text/plain; charset=UTF-8";
        contentLength = Buffer.byteLength(this.#body);
      } else if (this.#body instanceof ArrayBuffer) {
        body = Buffer.from(this.#body);
        contentLength = this.#body.byteLength;
      } else if (this.#body instanceof Uint8Array) {
        body = this.#body;
        contentLength = this.#body.byteLength;
      } else if (this.#body instanceof DataView) {
        body = Buffer.from(this.#body.buffer);
        contentLength = this.#body.byteLength;
      } else if (this.#body instanceof Blob) {
        body = this.#body.stream();
        contentType = this.#body.type;
        contentLength = this.#body.size;
      } else if (typeof this.#body.pipe === "function") body = this.#body;
      else body = this._response.body;
      const rawNodeHeaders = [];
      const initHeaders = this.#init?.headers;
      const headerEntries = this.#response?.headers || this.#headers || (initHeaders ? Array.isArray(initHeaders) ? initHeaders : initHeaders?.entries ? initHeaders.entries() : Object.entries(initHeaders).map(([k, v]) => [k.toLowerCase(), v]) : void 0);
      let hasContentTypeHeader;
      let hasContentLength;
      if (headerEntries) for (const [key, value] of headerEntries) {
        if (key === "set-cookie") {
          for (const setCookie of splitSetCookieString$1(value)) rawNodeHeaders.push(["set-cookie", setCookie]);
          continue;
        }
        rawNodeHeaders.push([key, value]);
        if (key === "content-type") hasContentTypeHeader = true;
        else if (key === "content-length") hasContentLength = true;
      }
      if (contentType && !hasContentTypeHeader) rawNodeHeaders.push(["content-type", contentType]);
      if (contentLength && !hasContentLength) rawNodeHeaders.push(["content-length", String(contentLength)]);
      this.#init = void 0;
      this.#headers = void 0;
      this.#response = void 0;
      this.#body = void 0;
      return {
        status,
        statusText,
        headers: rawNodeHeaders,
        body
      };
    }
  }
  lazyInherit$1(NodeResponse$12.prototype, NativeResponse.prototype, "_response");
  Object.setPrototypeOf(NodeResponse$12, NativeResponse);
  Object.setPrototypeOf(NodeResponse$12.prototype, NativeResponse.prototype);
  return NodeResponse$12;
})();
const kEventNS = "h3.internal.event.";
const kEventRes = /* @__PURE__ */ Symbol.for(`${kEventNS}res`);
const kEventResHeaders = /* @__PURE__ */ Symbol.for(`${kEventNS}res.headers`);
var H3Event = class {
  /**
  * Access to the H3 application instance.
  */
  app;
  /**
  * Incoming HTTP request info.
  *
  * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Request)
  */
  req;
  /**
  * Access to the parsed request URL.
  *
  * [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/URL)
  */
  url;
  /**
  * Event context.
  */
  context;
  /**
  * @internal
  */
  static __is_event__ = true;
  constructor(req, context, app) {
    this.context = context || req.context || new NullProtoObj();
    this.req = req;
    this.app = app;
    const _url = req._url;
    this.url = _url && _url instanceof URL ? _url : new FastURL(req.url);
  }
  /**
  * Prepared HTTP response.
  */
  get res() {
    return this[kEventRes] ||= new H3EventResponse();
  }
  /**
  * Access to runtime specific additional context.
  *
  */
  get runtime() {
    return this.req.runtime;
  }
  /**
  * Tell the runtime about an ongoing operation that shouldn't close until the promise resolves.
  */
  waitUntil(promise) {
    this.req.waitUntil?.(promise);
  }
  toString() {
    return `[${this.req.method}] ${this.req.url}`;
  }
  toJSON() {
    return this.toString();
  }
  /**
  * Access to the raw Node.js req/res objects.
  *
  * @deprecated Use `event.runtime.{node|deno|bun|...}.` instead.
  */
  get node() {
    return this.req.runtime?.node;
  }
  /**
  * Access to the incoming request headers.
  *
  * @deprecated Use `event.req.headers` instead.
  *
  */
  get headers() {
    return this.req.headers;
  }
  /**
  * Access to the incoming request url (pathname+search).
  *
  * @deprecated Use `event.url.pathname + event.url.search` instead.
  *
  * Example: `/api/hello?name=world`
  * */
  get path() {
    return this.url.pathname + this.url.search;
  }
  /**
  * Access to the incoming request method.
  *
  * @deprecated Use `event.req.method` instead.
  */
  get method() {
    return this.req.method;
  }
};
var H3EventResponse = class {
  status;
  statusText;
  get headers() {
    return this[kEventResHeaders] ||= new Headers();
  }
};
const DISALLOWED_STATUS_CHARS = /[^\u0009\u0020-\u007E]/g;
function sanitizeStatusMessage(statusMessage = "") {
  return statusMessage.replace(DISALLOWED_STATUS_CHARS, "");
}
function sanitizeStatusCode(statusCode, defaultStatusCode = 200) {
  if (!statusCode) return defaultStatusCode;
  if (typeof statusCode === "string") statusCode = +statusCode;
  if (statusCode < 100 || statusCode > 599) return defaultStatusCode;
  return statusCode;
}
var HTTPError = class HTTPError2 extends Error {
  get name() {
    return "HTTPError";
  }
  /**
  * HTTP status code in range [200...599]
  */
  status;
  /**
  * HTTP status text
  *
  * **NOTE:** This should be short (max 512 to 1024 characters).
  * Allowed characters are tabs, spaces, visible ASCII characters, and extended characters (byte value 128–255).
  *
  * **TIP:** Use `message` for longer error descriptions in JSON body.
  */
  statusText;
  /**
  * Additional HTTP headers to be sent in error response.
  */
  headers;
  /**
  * Original error object that caused this error.
  */
  cause;
  /**
  * Additional data attached in the error JSON body under `data` key.
  */
  data;
  /**
  * Additional top level JSON body properties to attach in the error JSON body.
  */
  body;
  /**
  * Flag to indicate that the error was not handled by the application.
  *
  * Unhandled error stack trace, data and message are hidden in non debug mode for security reasons.
  */
  unhandled;
  /**
  * Check if the input is an instance of HTTPError using its constructor name.
  *
  * It is safer than using `instanceof` because it works across different contexts (e.g., if the error was thrown in a different module).
  */
  static isError(input) {
    return input instanceof Error && input?.name === "HTTPError";
  }
  /**
  * Create a new HTTPError with the given status code and optional status text and details.
  *
  * @example
  *
  * HTTPError.status(404)
  * HTTPError.status(418, "I'm a teapot")
  * HTTPError.status(403, "Forbidden", { message: "Not authenticated" })
  */
  static status(status, statusText, details) {
    return new HTTPError2({
      ...details,
      statusText,
      status
    });
  }
  constructor(arg1, arg2) {
    let messageInput;
    let details;
    if (typeof arg1 === "string") {
      messageInput = arg1;
      details = arg2;
    } else details = arg1;
    const status = sanitizeStatusCode(details?.status || details?.cause?.status || details?.status || details?.statusCode, 500);
    const statusText = sanitizeStatusMessage(details?.statusText || details?.cause?.statusText || details?.statusText || details?.statusMessage);
    const message = messageInput || details?.message || details?.cause?.message || details?.statusText || details?.statusMessage || [
      "HTTPError",
      status,
      statusText
    ].filter(Boolean).join(" ");
    super(message, { cause: details });
    this.cause = details;
    Error.captureStackTrace?.(this, this.constructor);
    this.status = status;
    this.statusText = statusText || void 0;
    const rawHeaders = details?.headers || details?.cause?.headers;
    this.headers = rawHeaders ? new Headers(rawHeaders) : void 0;
    this.unhandled = details?.unhandled ?? details?.cause?.unhandled ?? void 0;
    this.data = details?.data;
    this.body = details?.body;
  }
  /**
  * @deprecated Use `status`
  */
  get statusCode() {
    return this.status;
  }
  /**
  * @deprecated Use `statusText`
  */
  get statusMessage() {
    return this.statusText;
  }
  toJSON() {
    const unhandled = this.unhandled;
    return {
      status: this.status,
      statusText: this.statusText,
      unhandled,
      message: unhandled ? "HTTPError" : this.message,
      data: unhandled ? void 0 : this.data,
      ...unhandled ? void 0 : this.body
    };
  }
};
function isJSONSerializable(value, _type) {
  if (value === null || value === void 0) return true;
  if (_type !== "object") return _type === "boolean" || _type === "number" || _type === "string";
  if (typeof value.toJSON === "function") return true;
  if (Array.isArray(value)) return true;
  if (typeof value.pipe === "function" || typeof value.pipeTo === "function") return false;
  if (value instanceof NullProtoObj) return true;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
const kNotFound = /* @__PURE__ */ Symbol.for("h3.notFound");
const kHandled = /* @__PURE__ */ Symbol.for("h3.handled");
function toResponse(val, event, config = {}) {
  if (typeof val?.then === "function") return (val.catch?.((error) => error) || Promise.resolve(val)).then((resolvedVal) => toResponse(resolvedVal, event, config));
  const response = prepareResponse(val, event, config);
  if (typeof response?.then === "function") return toResponse(response, event, config);
  const { onResponse: onResponse$1 } = config;
  return onResponse$1 ? Promise.resolve(onResponse$1(response, event)).then(() => response) : response;
}
var HTTPResponse = class {
  #headers;
  #init;
  body;
  constructor(body, init) {
    this.body = body;
    this.#init = init;
  }
  get status() {
    return this.#init?.status || 200;
  }
  get statusText() {
    return this.#init?.statusText || "OK";
  }
  get headers() {
    return this.#headers ||= new Headers(this.#init?.headers);
  }
};
function prepareResponse(val, event, config, nested) {
  if (val === kHandled) return new NodeResponse$1(null);
  if (val === kNotFound) val = new HTTPError({
    status: 404,
    message: `Cannot find any route matching [${event.req.method}] ${event.url}`
  });
  if (val && val instanceof Error) {
    const isHTTPError = HTTPError.isError(val);
    const error = isHTTPError ? val : new HTTPError(val);
    if (!isHTTPError) {
      error.unhandled = true;
      if (val?.stack) error.stack = val.stack;
    }
    if (error.unhandled && !config.silent) console.error(error);
    const { onError: onError$1 } = config;
    return onError$1 && !nested ? Promise.resolve(onError$1(error, event)).catch((error$1) => error$1).then((newVal) => prepareResponse(newVal ?? val, event, config, true)) : errorResponse(error, config.debug);
  }
  const preparedRes = event[kEventRes];
  const preparedHeaders = preparedRes?.[kEventResHeaders];
  if (!(val instanceof Response)) {
    const res = prepareResponseBody(val, event, config);
    const status = res.status || preparedRes?.status;
    return new NodeResponse$1(nullBody(event.req.method, status) ? null : res.body, {
      status,
      statusText: res.statusText || preparedRes?.statusText,
      headers: res.headers && preparedHeaders ? mergeHeaders$1(res.headers, preparedHeaders) : res.headers || preparedHeaders
    });
  }
  if (!preparedHeaders) return val;
  try {
    mergeHeaders$1(val.headers, preparedHeaders, val.headers);
    return val;
  } catch {
    return new NodeResponse$1(nullBody(event.req.method, val.status) ? null : val.body, {
      status: val.status,
      statusText: val.statusText,
      headers: mergeHeaders$1(val.headers, preparedHeaders)
    });
  }
}
function mergeHeaders$1(base, overrides, target = new Headers(base)) {
  for (const [name, value] of overrides) if (name === "set-cookie") target.append(name, value);
  else target.set(name, value);
  return target;
}
const emptyHeaders = /* @__PURE__ */ new Headers({ "content-length": "0" });
const jsonHeaders = /* @__PURE__ */ new Headers({ "content-type": "application/json;charset=UTF-8" });
function prepareResponseBody(val, event, config) {
  if (val === null || val === void 0) return {
    body: "",
    headers: emptyHeaders
  };
  const valType = typeof val;
  if (valType === "string") return { body: val };
  if (val instanceof Uint8Array) {
    event.res.headers.set("content-length", val.byteLength.toString());
    return { body: val };
  }
  if (val instanceof HTTPResponse || val?.constructor?.name === "HTTPResponse") return val;
  if (isJSONSerializable(val, valType)) return {
    body: JSON.stringify(val, void 0, config.debug ? 2 : void 0),
    headers: jsonHeaders
  };
  if (valType === "bigint") return {
    body: val.toString(),
    headers: jsonHeaders
  };
  if (val instanceof Blob) {
    const headers2 = new Headers({
      "content-type": val.type,
      "content-length": val.size.toString()
    });
    let filename = val.name;
    if (filename) {
      filename = encodeURIComponent(filename);
      headers2.set("content-disposition", `filename="${filename}"; filename*=UTF-8''${filename}`);
    }
    return {
      body: val.stream(),
      headers: headers2
    };
  }
  if (valType === "symbol") return { body: val.toString() };
  if (valType === "function") return { body: `${val.name}()` };
  return { body: val };
}
function nullBody(method, status) {
  return method === "HEAD" || status === 100 || status === 101 || status === 102 || status === 204 || status === 205 || status === 304;
}
function errorResponse(error, debug) {
  return new NodeResponse$1(JSON.stringify({
    ...error.toJSON(),
    stack: debug && error.stack ? error.stack.split("\n").map((l) => l.trim()) : void 0
  }, void 0, debug ? 2 : void 0), {
    status: error.status,
    statusText: error.statusText,
    headers: error.headers ? mergeHeaders$1(jsonHeaders, error.headers) : jsonHeaders
  });
}
function callMiddleware(event, middleware, handler, index = 0) {
  if (index === middleware.length) return handler(event);
  const fn = middleware[index];
  let nextCalled;
  let nextResult;
  const next = () => {
    if (nextCalled) return nextResult;
    nextCalled = true;
    nextResult = callMiddleware(event, middleware, handler, index + 1);
    return nextResult;
  };
  const ret = fn(event, next);
  return is404(ret) ? next() : typeof ret?.then === "function" ? ret.then((resolved) => is404(resolved) ? next() : resolved) : ret;
}
function is404(val) {
  return val === void 0 || val === kNotFound || val?.status === 404 && val instanceof Response;
}
function toRequest(input, options) {
  if (typeof input === "string") {
    let url = input;
    if (url[0] === "/") {
      const headers2 = options?.headers ? new Headers(options.headers) : void 0;
      const host = headers2?.get("host") || "localhost";
      const proto = headers2?.get("x-forwarded-proto") === "https" ? "https" : "http";
      url = `${proto}://${host}${url}`;
    }
    return new Request(url, options);
  } else if (options || input instanceof URL) return new Request(input, options);
  return input;
}
function getRequestHost(event, opts = {}) {
  if (opts.xForwardedHost) {
    const _header = event.req.headers.get("x-forwarded-host");
    const xForwardedHost = (_header || "").split(",").shift()?.trim();
    if (xForwardedHost) return xForwardedHost;
  }
  return event.req.headers.get("host") || "";
}
function getRequestProtocol(event, opts = {}) {
  if (opts.xForwardedProto !== false) {
    const forwardedProto = event.req.headers.get("x-forwarded-proto");
    if (forwardedProto === "https") return "https";
    if (forwardedProto === "http") return "http";
  }
  const url = event.url || new URL(event.req.url);
  return url.protocol.slice(0, -1);
}
function getRequestURL(event, opts = {}) {
  const url = new URL(event.url || event.req.url);
  url.protocol = getRequestProtocol(event, opts);
  if (opts.xForwardedHost) {
    const host = getRequestHost(event, opts);
    if (host) {
      url.host = host;
      if (!host.includes(":")) url.port = "";
    }
  }
  return url;
}
function defineHandler(input) {
  if (typeof input === "function") return handlerWithFetch(input);
  const handler = input.handler || (input.fetch ? function _fetchHandler(event) {
    return input.fetch(event.req);
  } : NoHandler);
  return Object.assign(handlerWithFetch(input.middleware?.length ? function _handlerMiddleware(event) {
    return callMiddleware(event, input.middleware, handler);
  } : handler), input);
}
function handlerWithFetch(handler) {
  if ("fetch" in handler) return handler;
  return Object.assign(handler, { fetch: (req) => {
    if (typeof req === "string") req = new URL(req, "http://_");
    if (req instanceof URL) req = new Request(req);
    const event = new H3Event(req);
    try {
      return Promise.resolve(toResponse(handler(event), event));
    } catch (error) {
      return Promise.resolve(toResponse(error, event));
    }
  } });
}
function defineLazyEventHandler(loader) {
  let handler;
  let promise;
  const resolveLazyHandler = () => {
    if (handler) return Promise.resolve(handler);
    return promise ??= Promise.resolve(loader()).then((r) => {
      handler = toEventHandler(r) || toEventHandler(r.default);
      if (typeof handler !== "function") throw new TypeError("Invalid lazy handler", { cause: { resolved: r } });
      return handler;
    });
  };
  return defineHandler(function lazyHandler(event) {
    return handler ? handler(event) : resolveLazyHandler().then((r) => r(event));
  });
}
function toEventHandler(handler) {
  if (typeof handler === "function") return handler;
  if (typeof handler?.handler === "function") return handler.handler;
  if (typeof handler?.fetch === "function") return function _fetchHandler(event) {
    return handler.fetch(event.req);
  };
}
const NoHandler = () => kNotFound;
const H3Core = /* @__PURE__ */ (() => {
  const HTTPMethods = [
    "GET",
    "POST",
    "PUT",
    "DELETE",
    "PATCH",
    "HEAD",
    "OPTIONS",
    "CONNECT",
    "TRACE"
  ];
  class H3Core$1 {
    _middleware;
    _routes = [];
    config;
    constructor(config = {}) {
      this._middleware = [];
      this.config = config;
      this.fetch = this.fetch.bind(this);
      this.request = this.request.bind(this);
      this.handler = this.handler.bind(this);
      config.plugins?.forEach((plugin) => plugin(this));
    }
    fetch(request) {
      return this._request(request);
    }
    request(_req, _init, context) {
      return this._request(toRequest(_req, _init), context);
    }
    _request(request, context) {
      const event = new H3Event(request, context, this);
      let handlerRes;
      try {
        if (this.config.onRequest) {
          const hookRes = this.config.onRequest(event);
          handlerRes = typeof hookRes?.then === "function" ? hookRes.then(() => this.handler(event)) : this.handler(event);
        } else handlerRes = this.handler(event);
      } catch (error) {
        handlerRes = Promise.reject(error);
      }
      return toResponse(handlerRes, event, this.config);
    }
    /**
    * Immediately register an H3 plugin.
    */
    register(plugin) {
      plugin(this);
      return this;
    }
    _findRoute(_event) {
    }
    _addRoute(_route) {
      this._routes.push(_route);
    }
    _getMiddleware(_event, route) {
      return route?.data.middleware ? [...this._middleware, ...route.data.middleware] : this._middleware;
    }
    handler(event) {
      const route = this._findRoute(event);
      if (route) {
        event.context.params = route.params;
        event.context.matchedRoute = route.data;
      }
      const routeHandler = route?.data.handler || NoHandler;
      const middleware = this._getMiddleware(event, route);
      return middleware.length > 0 ? callMiddleware(event, middleware, routeHandler) : routeHandler(event);
    }
    mount(base, input) {
      if ("handler" in input) {
        if (input._middleware.length > 0) this._middleware.push((event, next) => {
          return event.url.pathname.startsWith(base) ? callMiddleware(event, input._middleware, next) : next();
        });
        for (const r of input._routes) this._addRoute({
          ...r,
          route: base + r.route
        });
      } else {
        const fetchHandler = "fetch" in input ? input.fetch : input;
        this.all(`${base}/**`, function _mountedMiddleware(event) {
          const url = new URL(event.url);
          url.pathname = url.pathname.slice(base.length) || "/";
          return fetchHandler(new Request(url, event.req));
        });
      }
      return this;
    }
    all(route, handler, opts) {
      return this.on("", route, handler, opts);
    }
    on(method, route, handler, opts) {
      const _method = (method || "").toUpperCase();
      route = new URL(route, "http://_").pathname;
      this._addRoute({
        method: _method,
        route,
        handler: toEventHandler(handler),
        middleware: opts?.middleware,
        meta: {
          ...handler.meta,
          ...opts?.meta
        }
      });
      return this;
    }
    _normalizeMiddleware(fn, _opts) {
      return fn;
    }
    use(arg1, arg2, arg3) {
      let route;
      let fn;
      let opts;
      if (typeof arg1 === "string") {
        route = arg1;
        fn = arg2;
        opts = arg3;
      } else {
        fn = arg1;
        opts = arg2;
      }
      this._middleware.push(this._normalizeMiddleware(fn, {
        ...opts,
        route
      }));
      return this;
    }
  }
  for (const method of HTTPMethods) H3Core$1.prototype[method.toLowerCase()] = function(route, handler, opts) {
    return this.on(method, route, handler, opts);
  };
  return H3Core$1;
})();
function flatHooks(configHooks, hooks = {}, parentName) {
  for (const key in configHooks) {
    const subHook = configHooks[key];
    const name = parentName ? `${parentName}:${key}` : key;
    if (typeof subHook === "object" && subHook !== null) {
      flatHooks(subHook, hooks, name);
    } else if (typeof subHook === "function") {
      hooks[name] = subHook;
    }
  }
  return hooks;
}
const defaultTask = { run: (function_) => function_() };
const _createTask = () => defaultTask;
const createTask = typeof console.createTask !== "undefined" ? console.createTask : _createTask;
function serialTaskCaller(hooks, args) {
  const name = args.shift();
  const task = createTask(name);
  return hooks.reduce(
    (promise, hookFunction) => promise.then(() => task.run(() => hookFunction(...args))),
    Promise.resolve()
  );
}
function parallelTaskCaller(hooks, args) {
  const name = args.shift();
  const task = createTask(name);
  return Promise.all(hooks.map((hook) => task.run(() => hook(...args))));
}
function callEachWith(callbacks, arg0) {
  for (const callback of [...callbacks]) {
    callback(arg0);
  }
}
class Hookable {
  constructor() {
    this._hooks = {};
    this._before = void 0;
    this._after = void 0;
    this._deprecatedMessages = void 0;
    this._deprecatedHooks = {};
    this.hook = this.hook.bind(this);
    this.callHook = this.callHook.bind(this);
    this.callHookWith = this.callHookWith.bind(this);
  }
  hook(name, function_, options = {}) {
    if (!name || typeof function_ !== "function") {
      return () => {
      };
    }
    const originalName = name;
    let dep;
    while (this._deprecatedHooks[name]) {
      dep = this._deprecatedHooks[name];
      name = dep.to;
    }
    if (dep && !options.allowDeprecated) {
      let message = dep.message;
      if (!message) {
        message = `${originalName} hook has been deprecated` + (dep.to ? `, please use ${dep.to}` : "");
      }
      if (!this._deprecatedMessages) {
        this._deprecatedMessages = /* @__PURE__ */ new Set();
      }
      if (!this._deprecatedMessages.has(message)) {
        console.warn(message);
        this._deprecatedMessages.add(message);
      }
    }
    if (!function_.name) {
      try {
        Object.defineProperty(function_, "name", {
          get: () => "_" + name.replace(/\W+/g, "_") + "_hook_cb",
          configurable: true
        });
      } catch {
      }
    }
    this._hooks[name] = this._hooks[name] || [];
    this._hooks[name].push(function_);
    return () => {
      if (function_) {
        this.removeHook(name, function_);
        function_ = void 0;
      }
    };
  }
  hookOnce(name, function_) {
    let _unreg;
    let _function = (...arguments_) => {
      if (typeof _unreg === "function") {
        _unreg();
      }
      _unreg = void 0;
      _function = void 0;
      return function_(...arguments_);
    };
    _unreg = this.hook(name, _function);
    return _unreg;
  }
  removeHook(name, function_) {
    if (this._hooks[name]) {
      const index = this._hooks[name].indexOf(function_);
      if (index !== -1) {
        this._hooks[name].splice(index, 1);
      }
      if (this._hooks[name].length === 0) {
        delete this._hooks[name];
      }
    }
  }
  deprecateHook(name, deprecated) {
    this._deprecatedHooks[name] = typeof deprecated === "string" ? { to: deprecated } : deprecated;
    const _hooks = this._hooks[name] || [];
    delete this._hooks[name];
    for (const hook of _hooks) {
      this.hook(name, hook);
    }
  }
  deprecateHooks(deprecatedHooks) {
    Object.assign(this._deprecatedHooks, deprecatedHooks);
    for (const name in deprecatedHooks) {
      this.deprecateHook(name, deprecatedHooks[name]);
    }
  }
  addHooks(configHooks) {
    const hooks = flatHooks(configHooks);
    const removeFns = Object.keys(hooks).map(
      (key) => this.hook(key, hooks[key])
    );
    return () => {
      for (const unreg of removeFns.splice(0, removeFns.length)) {
        unreg();
      }
    };
  }
  removeHooks(configHooks) {
    const hooks = flatHooks(configHooks);
    for (const key in hooks) {
      this.removeHook(key, hooks[key]);
    }
  }
  removeAllHooks() {
    for (const key in this._hooks) {
      delete this._hooks[key];
    }
  }
  callHook(name, ...arguments_) {
    arguments_.unshift(name);
    return this.callHookWith(serialTaskCaller, name, ...arguments_);
  }
  callHookParallel(name, ...arguments_) {
    arguments_.unshift(name);
    return this.callHookWith(parallelTaskCaller, name, ...arguments_);
  }
  callHookWith(caller, name, ...arguments_) {
    const event = this._before || this._after ? { name, args: arguments_, context: {} } : void 0;
    if (this._before) {
      callEachWith(this._before, event);
    }
    const result = caller(
      name in this._hooks ? [...this._hooks[name]] : [],
      arguments_
    );
    if (result instanceof Promise) {
      return result.finally(() => {
        if (this._after && event) {
          callEachWith(this._after, event);
        }
      });
    }
    if (this._after && event) {
      callEachWith(this._after, event);
    }
    return result;
  }
  beforeEach(function_) {
    this._before = this._before || [];
    this._before.push(function_);
    return () => {
      if (this._before !== void 0) {
        const index = this._before.indexOf(function_);
        if (index !== -1) {
          this._before.splice(index, 1);
        }
      }
    };
  }
  afterEach(function_) {
    this._after = this._after || [];
    this._after.push(function_);
    return () => {
      if (this._after !== void 0) {
        const index = this._after.indexOf(function_);
        if (index !== -1) {
          this._after.splice(index, 1);
        }
      }
    };
  }
}
function createHooks() {
  return new Hookable();
}
function splitSetCookieString(cookiesString) {
  if (Array.isArray(cookiesString)) return cookiesString.flatMap((c) => splitSetCookieString(c));
  if (typeof cookiesString !== "string") return [];
  const cookiesStrings = [];
  let pos = 0;
  let start;
  let ch;
  let lastComma;
  let nextStart;
  let cookiesSeparatorFound;
  const skipWhitespace = () => {
    while (pos < cookiesString.length && /\s/.test(cookiesString.charAt(pos))) pos += 1;
    return pos < cookiesString.length;
  };
  const notSpecialChar = () => {
    ch = cookiesString.charAt(pos);
    return ch !== "=" && ch !== ";" && ch !== ",";
  };
  while (pos < cookiesString.length) {
    start = pos;
    cookiesSeparatorFound = false;
    while (skipWhitespace()) {
      ch = cookiesString.charAt(pos);
      if (ch === ",") {
        lastComma = pos;
        pos += 1;
        skipWhitespace();
        nextStart = pos;
        while (pos < cookiesString.length && notSpecialChar()) pos += 1;
        if (pos < cookiesString.length && cookiesString.charAt(pos) === "=") {
          cookiesSeparatorFound = true;
          pos = nextStart;
          cookiesStrings.push(cookiesString.slice(start, lastComma));
          start = pos;
        } else pos = lastComma + 1;
      } else pos += 1;
    }
    if (!cookiesSeparatorFound || pos >= cookiesString.length) cookiesStrings.push(cookiesString.slice(start));
  }
  return cookiesStrings;
}
function lazyInherit(target, source, sourceKey) {
  for (const key of Object.getOwnPropertyNames(source)) {
    if (key === "constructor") continue;
    const targetDesc = Object.getOwnPropertyDescriptor(target, key);
    const desc = Object.getOwnPropertyDescriptor(source, key);
    let modified = false;
    if (desc.get) {
      modified = true;
      desc.get = targetDesc?.get || function() {
        return this[sourceKey][key];
      };
    }
    if (desc.set) {
      modified = true;
      desc.set = targetDesc?.set || function(value) {
        this[sourceKey][key] = value;
      };
    }
    if (typeof desc.value === "function") {
      modified = true;
      desc.value = function(...args) {
        return this[sourceKey][key](...args);
      };
    }
    if (modified) Object.defineProperty(target, key, desc);
  }
}
const NodeResponse = /* @__PURE__ */ (() => {
  const NativeResponse = globalThis.Response;
  const STATUS_CODES = globalThis.process?.getBuiltinModule?.("node:http")?.STATUS_CODES || {};
  class NodeResponse$12 {
    #body;
    #init;
    #headers;
    #response;
    constructor(body, init) {
      this.#body = body;
      this.#init = init;
    }
    get status() {
      return this.#response?.status || this.#init?.status || 200;
    }
    get statusText() {
      return this.#response?.statusText || this.#init?.statusText || STATUS_CODES[this.status] || "";
    }
    get headers() {
      if (this.#response) return this.#response.headers;
      if (this.#headers) return this.#headers;
      const initHeaders = this.#init?.headers;
      return this.#headers = initHeaders instanceof Headers ? initHeaders : new Headers(initHeaders);
    }
    get ok() {
      if (this.#response) return this.#response.ok;
      const status = this.status;
      return status >= 200 && status < 300;
    }
    get _response() {
      if (this.#response) return this.#response;
      this.#response = new NativeResponse(this.#body, this.#headers ? {
        ...this.#init,
        headers: this.#headers
      } : this.#init);
      this.#init = void 0;
      this.#headers = void 0;
      this.#body = void 0;
      return this.#response;
    }
    nodeResponse() {
      const status = this.status;
      const statusText = this.statusText;
      let body;
      let contentType;
      let contentLength;
      if (this.#response) body = this.#response.body;
      else if (this.#body) if (this.#body instanceof ReadableStream) body = this.#body;
      else if (typeof this.#body === "string") {
        body = this.#body;
        contentType = "text/plain; charset=UTF-8";
        contentLength = Buffer.byteLength(this.#body);
      } else if (this.#body instanceof ArrayBuffer) {
        body = Buffer.from(this.#body);
        contentLength = this.#body.byteLength;
      } else if (this.#body instanceof Uint8Array) {
        body = this.#body;
        contentLength = this.#body.byteLength;
      } else if (this.#body instanceof DataView) {
        body = Buffer.from(this.#body.buffer);
        contentLength = this.#body.byteLength;
      } else if (this.#body instanceof Blob) {
        body = this.#body.stream();
        contentType = this.#body.type;
        contentLength = this.#body.size;
      } else if (typeof this.#body.pipe === "function") body = this.#body;
      else body = this._response.body;
      const rawNodeHeaders = [];
      const initHeaders = this.#init?.headers;
      const headerEntries = this.#response?.headers || this.#headers || (initHeaders ? Array.isArray(initHeaders) ? initHeaders : initHeaders?.entries ? initHeaders.entries() : Object.entries(initHeaders).map(([k, v]) => [k.toLowerCase(), v]) : void 0);
      let hasContentTypeHeader;
      let hasContentLength;
      if (headerEntries) for (const [key, value] of headerEntries) {
        if (key === "set-cookie") {
          for (const setCookie of splitSetCookieString(value)) rawNodeHeaders.push(["set-cookie", setCookie]);
          continue;
        }
        rawNodeHeaders.push([key, value]);
        if (key === "content-type") hasContentTypeHeader = true;
        else if (key === "content-length") hasContentLength = true;
      }
      if (contentType && !hasContentTypeHeader) rawNodeHeaders.push(["content-type", contentType]);
      if (contentLength && !hasContentLength) rawNodeHeaders.push(["content-length", String(contentLength)]);
      this.#init = void 0;
      this.#headers = void 0;
      this.#response = void 0;
      this.#body = void 0;
      return {
        status,
        statusText,
        headers: rawNodeHeaders,
        body
      };
    }
  }
  lazyInherit(NodeResponse$12.prototype, NativeResponse.prototype, "_response");
  Object.setPrototypeOf(NodeResponse$12, NativeResponse);
  Object.setPrototypeOf(NodeResponse$12.prototype, NativeResponse.prototype);
  return NodeResponse$12;
})();
const errorHandler$0 = defineNitroErrorHandler(
  function defaultNitroErrorHandler(error, event) {
    const res = defaultHandler(error, event);
    return new NodeResponse(JSON.stringify(res.body, null, 2), res);
  }
);
function defaultHandler(error, event, opts) {
  const isSensitive = error.unhandled;
  const status = error.status || 500;
  const url = getRequestURL(event, { xForwardedHost: true, xForwardedProto: true });
  if (status === 404) {
    const baseURL = "/";
    if (/^\/[^/]/.test(baseURL) && !url.pathname.startsWith(baseURL)) {
      const redirectTo = `${baseURL}${url.pathname.slice(1)}${url.search}`;
      return {
        status: 302,
        statusText: "Found",
        headers: { location: redirectTo },
        body: `Redirecting...`
      };
    }
  }
  if (isSensitive && !opts?.silent) {
    const tags = [error.unhandled && "[unhandled]"].filter(Boolean).join(" ");
    console.error(
      `[request error] ${tags} [${event.req.method}] ${url}
`,
      error
    );
  }
  const headers2 = {
    "content-type": "application/json",
    // Prevent browser from guessing the MIME types of resources.
    "x-content-type-options": "nosniff",
    // Prevent error page from being embedded in an iframe
    "x-frame-options": "DENY",
    // Prevent browsers from sending the Referer header
    "referrer-policy": "no-referrer",
    // Disable the execution of any js
    "content-security-policy": "script-src 'none'; frame-ancestors 'none';"
  };
  if (status === 404 || !event.res.headers.has("cache-control")) {
    headers2["cache-control"] = "no-cache";
  }
  const body = {
    error: true,
    url: url.href,
    status,
    statusText: error.statusText,
    message: isSensitive ? "Server Error" : error.message,
    data: isSensitive ? void 0 : error.data
  };
  return {
    status,
    statusText: error.statusText,
    headers: headers2,
    body
  };
}
const errorHandlers = [errorHandler$0];
async function errorHandler(error, event) {
  for (const handler of errorHandlers) {
    try {
      const response = await handler(error, event, { defaultHandler });
      if (response) {
        return response;
      }
    } catch (error2) {
      console.error(error2);
    }
  }
}
const plugins = [];
const headers = ((m) => function headersRouteRule(event) {
  for (const [key, value] of Object.entries(m.options || {})) {
    event.res.headers.set(key, value);
  }
});
const findRouteRules = (m, p) => {
  let r = [];
  if (p[p.length - 1] === "/") p = p.slice(0, -1) || "/";
  let s = p.split("/");
  s.length - 1;
  if (s[1] === "assets") {
    r.unshift({ data: [{ name: "headers", route: "/assets/**", handler: headers, options: { "cache-control": "public, max-age=31536000, immutable" } }], params: { "_": s.slice(2).join("/") } });
  }
  return r;
};
const _lazy_3O0pfJ = defineLazyEventHandler(() => Promise.resolve().then(function() {
  return ssrRenderer$1;
}));
const findRoute = (m, p) => {
  if (p[p.length - 1] === "/") p = p.slice(0, -1) || "/";
  let s = p.split("/");
  s.length - 1;
  return { data: { route: "/**", handler: _lazy_3O0pfJ }, params: { "_": s.slice(1).join("/") } };
};
const findRoutedMiddleware = (m, p) => {
  return [];
};
const globalMiddleware = [];
function useNitroApp() {
  return useNitroApp.__instance__ ??= initNitroApp();
}
function initNitroApp() {
  const nitroApp2 = createNitroApp();
  for (const plugin of plugins) {
    try {
      plugin(nitroApp2);
    } catch (error) {
      nitroApp2.captureError(error, { tags: ["plugin"] });
      throw error;
    }
  }
  return nitroApp2;
}
function createNitroApp() {
  const hooks = createHooks();
  const captureError = (error, errorCtx) => {
    const promise = hooks.callHookParallel("error", error, errorCtx).catch((hookError) => {
      console.error("Error while capturing another error", hookError);
    });
    if (errorCtx?.event) {
      const errors = errorCtx.event.req.context?.nitro?.errors;
      if (errors) {
        errors.push({ error, context: errorCtx });
      }
      if (typeof errorCtx.event.req.waitUntil === "function") {
        errorCtx.event.req.waitUntil(promise);
      }
    }
  };
  const h3App = createH3App(captureError);
  let fetchHandler = async (req) => {
    req.context ??= {};
    req.context.nitro = req.context.nitro || { errors: [] };
    const event = { req };
    const nitroApp2 = useNitroApp();
    await nitroApp2.hooks.callHook("request", event).catch((error) => {
      captureError(error, { event, tags: ["request"] });
    });
    const response = await h3App.request(req, void 0, req.context);
    await nitroApp2.hooks.callHook("response", response, event).catch((error) => {
      captureError(error, { event, tags: ["request", "response"] });
    });
    return response;
  };
  const requestHandler = (input, init, context) => {
    const req = toRequest(input, init);
    req.context = { ...req.context, ...context };
    return Promise.resolve(fetchHandler(req));
  };
  const originalFetch = globalThis.fetch;
  const nitroFetch = (input, init) => {
    if (typeof input === "string" && input.startsWith("/")) {
      return requestHandler(input, init);
    }
    if (input instanceof Request && "_request" in input) {
      input = input._request;
    }
    return originalFetch(input, init);
  };
  globalThis.fetch = nitroFetch;
  const app = {
    _h3: h3App,
    hooks,
    fetch: requestHandler,
    captureError
  };
  return app;
}
function createH3App(captureError) {
  const DEBUG_MODE = ["1", "true", "TRUE"].includes("false");
  const h3App = new H3Core({
    debug: DEBUG_MODE,
    onError: (error, event) => {
      captureError(error, { event, tags: ["request"] });
      return errorHandler(error, event);
    }
  });
  h3App._findRoute = (event) => findRoute(event.req.method, event.url.pathname);
  h3App._getMiddleware = (event, route) => {
    const pathname = event.url.pathname;
    const method = event.req.method;
    const { routeRules, routeRuleMiddleware } = getRouteRules(method, pathname);
    event.context.routeRules = routeRules;
    return [
      ...routeRuleMiddleware,
      ...globalMiddleware,
      ...findRoutedMiddleware().map((r) => r.data),
      ...route?.data?.middleware || []
    ].filter(Boolean);
  };
  return h3App;
}
function getRouteRules(method, pathname) {
  const m = findRouteRules(method, pathname);
  if (!m?.length) {
    return { routeRuleMiddleware: [] };
  }
  const routeRules = {};
  for (const layer of m) {
    for (const rule of layer.data) {
      const currentRule = routeRules[rule.name];
      if (currentRule) {
        if (rule.options === false) {
          delete routeRules[rule.name];
          continue;
        }
        if (typeof currentRule.options === "object" && typeof rule.options === "object") {
          currentRule.options = { ...currentRule.options, ...rule.options };
        } else {
          currentRule.options = rule.options;
        }
        currentRule.route = rule.route;
        currentRule.params = { ...currentRule.params, ...layer.params };
      } else if (rule.options !== false) {
        routeRules[rule.name] = { ...rule, params: layer.params };
      }
    }
  }
  const middleware = [];
  for (const rule of Object.values(routeRules)) {
    if (rule.options === false || !rule.handler) {
      continue;
    }
    middleware.push(rule.handler(rule));
  }
  return {
    routeRules,
    routeRuleMiddleware: middleware
  };
}
const nitroApp = useNitroApp();
const vercel = {
  fetch(req, context) {
    const isrRoute = req.headers.get("x-now-route-matches");
    if (isrRoute) {
      const url = new URL(req.url);
      url.pathname = decodeURIComponent(isrRoute);
      req = new Request(url.toString(), req);
    }
    req.runtime ??= { name: "vercel" };
    req.runtime.vercel = { context };
    req.waitUntil = context?.waitUntil;
    return nitroApp.fetch(req);
  }
};
function ssrRenderer({ req }) {
  return fetch(req, { viteEnv: "ssr" });
}
const ssrRenderer$1 = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  default: ssrRenderer
});
export {
  vercel as default
};
