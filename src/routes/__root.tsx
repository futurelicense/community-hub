import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/contexts/AuthContext";
import { EstateBrandingEffect } from "@/components/EstateBrandingEffect";
import { ResidentLocationBeacon } from "@/components/ResidentLocationBeacon";
import { NotificationStream } from "@/components/NotificationStream";
import { ConfirmProvider } from "@/components/ConfirmProvider";
import { NavigationProgress } from "@/components/NavigationProgress";
import { NativeAppEffects } from "@/components/NativeAppEffects";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { defaultRootLinks, defaultRootMeta, isPrivateRoute } from "@/lib/seo";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error("[MyVila] route error:", error);
  const router = useRouter();
  const message = error instanceof Error ? error.message : String(error);
  const isAuthish =
    /jwt|session|auth|not authenticated|login/i.test(message) ||
    /jwt|session|auth/i.test(String(error));

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {isAuthish ? "Session expired" : "This page didn't load"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isAuthish
            ? "Please sign in again to continue."
            : "Something went wrong on our end. You can try refreshing or head back home."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          {isAuthish ? (
            <a
              href="/login"
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Sign in
            </a>
          ) : (
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Go home
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Public child routes opt into SSR; their root must also permit server rendering.
  ssr: true,
  head: ({ matches }) => {
    const pathname = matches.at(-1)?.pathname ?? "/";
    const privateRoute = isPrivateRoute(pathname);

    return {
      meta: [
        ...defaultRootMeta(),
        {
          name: "robots",
          content: privateRoute ? "noindex, nofollow" : "index, follow",
        },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap",
        },
        ...defaultRootLinks(),
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ConfirmProvider>
          <NavigationProgress />
          <NativeAppEffects />
          <EstateBrandingEffect />
          <ResidentLocationBeacon />
          <NotificationStream />
          <Outlet />
          <Toaster richColors closeButton position="top-center" />
        </ConfirmProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
