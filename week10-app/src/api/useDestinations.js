import { useQuery } from "@tanstack/react-query";
// Server data lives in React Query only. Put destinations.json in /public/data/
export const useDestinations = () =>
  useQuery({
    queryKey: ["destinations"],
    queryFn: async () => {
      const res = await fetch("/data/destinations.json");
      if (!res.ok) throw new Error("Could not load destinations");
      return res.json();
    },
  });
