import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { createSupabaseServerClient } from "./lib/supabase/server.server";
import { isSupabaseConfigured } from "./lib/supabase/env";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

/** Refresh Supabase auth cookies on every SSR request so sessions survive page refresh. */
const authMiddleware = createMiddleware().server(async ({ next }) => {
  if (isSupabaseConfigured) {
    const supabase = createSupabaseServerClient();
    await supabase.auth.getUser();
  }
  return next();
});

export const startInstance = createStart(() => ({
  defaultSsr: false,
  requestMiddleware: [errorMiddleware, authMiddleware],
}));
