"use client";

import { ReactNode, useEffect } from "react";
import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "@/server/router";

export const trpc = createTRPCReact<AppRouter>();
const queryClient = new QueryClient();

export function TRPCProvider({ children }: { children: ReactNode }) {
  const client = trpc.createClient({
    links: [
      httpBatchLink({
        url: "/api/trpc",
        transformer: superjson,
      }),
    ],
  });

  return (
    <trpc.Provider client={client} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <WorkspaceThemeProvider>{children}</WorkspaceThemeProvider>
        </SessionProvider>
      </QueryClientProvider>
    </trpc.Provider>
  );
}

function WorkspaceThemeProvider({ children }: { children: ReactNode }) {
  const workspaceQuery = trpc.workspace.getCurrent.useQuery();
  const workspace = workspaceQuery.data;

  const primary = workspace?.primary_color ?? "#2563eb";
  const logo = workspace?.logo_url ?? "";

  useEffect(() => {
    // set CSS variable on document root for global theming
    try {
      document.documentElement.style.setProperty("--primary", primary);
    } catch (e) {
      /* noop on server */
    }
  }, [primary]);

  useEffect(() => {
    // inject or update favicon to workspace logo if present
    if (!logo) return;
    let link = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = logo;
    return () => {
      // optionally restore or leave as-is
    };
  }, [logo]);

  return (
    <div data-workspace={workspace?.slug ?? "default"}>
      {children}
    </div>
  );
}

// small helper hook for other components to use workspace data
export function useWorkspace() {
  const q = trpc.workspace.getCurrent.useQuery();
  return { data: q.data, isLoading: q.isLoading, isError: q.isError };
}
