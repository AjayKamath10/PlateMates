// Single place for external endpoints (NFR-EXT-2). Swap here to change providers.
export const externalServices = {
  tiles: {
    // OpenFreeMap vector style. Fallback documented in ADR-004: MapTiler free tier.
    styleUrl: process.env.NEXT_PUBLIC_MAP_STYLE_URL ?? "https://tiles.openfreemap.org/styles/liberty",
  },
} as const;

// India centre fallback (FR-MAP-1) until a home city exists.
export const defaultMapView = { longitude: 78.9629, latitude: 20.5937, zoom: 4 } as const;
