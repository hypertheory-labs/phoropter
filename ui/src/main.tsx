import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app/token.ts";
import "./index.css";
import "./renderers/generic.tsx";
import "./renderers/phoropter.tsx";
import "./renderers/annotating.tsx";
import "./renderers/lenses.tsx";
import "./renderers/session.tsx";
import "./renderers/views.tsx";
import "./renderers/walkthroughs.tsx";
import "./renderers/files.tsx";
import { router } from "./app/router.tsx";

// phoropter's server follows HEAD, so a page can change under us: read it again
// whenever the window comes back.
const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: true, staleTime: 0, retry: 1 } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
