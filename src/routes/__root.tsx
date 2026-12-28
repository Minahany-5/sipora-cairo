import { BottleRush } from "@/components/site/BottleRush";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { AuthSessionProvider } from "@lovable.dev/lovable-auth-js";

import { BottomNav } from "@/components/site/BottomNav";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { themeScript } from "@/components/site/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { loadSession } from "@/integrations/auth/session";
import { lovable } from "@/integrations/lovable-client";
import { BagProvider } from "@/lib/bag";
import { FALLBACK_SETTINGS, settingsQuery } from "@/lib/queries";
import { SettingsProvider } from "@/lib/settings-context";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-display text-8xl font-semibold text-salmon">404</p>
      <h1 className="mt-4 text-2xl font-semibold">This page ran dry</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The page you are looking for does not exist or has moved.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold">This page did not load</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Something went wrong on our side. Please try again.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
        <Button asChild variant="outline">
          <a href="/">Back to home</a>
        </Button>
      </div>
    </div>
  );
}

const SITE_DESCRIPTION =
  "SIPORA is an independent online store in Cairo, Egypt selling Owala FreeSip bottles. Find your own Owala.";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  headers: () => ({ "Cache-Control": "private, no-store" }),
  beforeLoad: async () => ({ session: await loadSession() }),
  loader: async ({ context }) => ({
    settings: await context.queryClient.ensureQueryData(settingsQuery).catch(() => FALLBACK_SETTINGS),
  }),
  head: () => ({
    // Each content route sets its own head(). Never add og:image or twitter:image here:
    // every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "SIPORA — Find your own Owala" },
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:site_name", content: "SIPORA" },
      { property: "og:title", content: "SIPORA — Find your own Owala" },
      { property: "og:description", content: SITE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Inter:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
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
  const { queryClient, session } = Route.useRouteContext();
  const { settings } = Route.useLoaderData();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider client={lovable.auth} session={session}>
        <SettingsProvider value={settings}>
          <BagProvider>
            <div className="flex min-h-screen flex-col">
              <Header />
              <main className="flex-1">
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                <Outlet />
              </main>
              <div className="mx-auto w-full max-w-6xl px-5 py-4"><BottleRush /></div>
              <Footer />
              <BottomNav />
            </div>
            <Toaster position="top-center" />
          </BagProvider>
        </SettingsProvider>
      </AuthSessionProvider>
    </QueryClientProvider>
  );
}
