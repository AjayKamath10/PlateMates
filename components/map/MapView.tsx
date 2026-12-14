"use client";

import { useState } from "react";
import Map, { AttributionControl, GeolocateControl, NavigationControl } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { defaultMapView, externalServices } from "@/config/external-services";

export default function MapView() {
  const [tileError, setTileError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="h-full w-full">
      <Map
        key={attempt}
        initialViewState={defaultMapView}
        mapStyle={externalServices.tiles.styleUrl}
        attributionControl={false}
        onError={() => setTileError(true)}
        onLoad={() => setTileError(false)}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" />
        <GeolocateControl position="top-right" trackUserLocation={false} />
        <AttributionControl position="bottom-right" compact={false} />
      </Map>
      {tileError ? (
        <div
          role="alert"
          className="absolute inset-x-3 bottom-12 z-10 flex items-center justify-between rounded-lg bg-white p-3 text-sm text-black shadow"
        >
          <span>Map tiles could not be loaded.</span>
          <button
            onClick={() => {
              setTileError(false);
              setAttempt((n) => n + 1);
            }}
            className="rounded bg-green-600 px-3 py-1 font-medium text-white"
          >
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
