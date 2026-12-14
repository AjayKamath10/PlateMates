"use client";

import dynamic from "next/dynamic";

// MapLibre is lazy-loaded to protect the initial bundle (NFR-PERF-4).
const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-black/5" aria-label="Loading map" />,
});

export function MapLoader() {
  return <MapView />;
}
