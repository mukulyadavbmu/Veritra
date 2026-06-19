import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      retry: (failureCount, error) => {
        if (failureCount >= 2) return false;
        return !String(error.message).toLowerCase().includes("unauthorized");
      },
      refetchOnWindowFocus: false
    },
    mutations: {
      retry: false
    }
  }
});
