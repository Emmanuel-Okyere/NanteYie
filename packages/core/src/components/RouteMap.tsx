"use client";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import type { Spot } from "../lib/places";
import { drawMap } from "./MapPicker";

/** The journey on a real map */
export default function RouteMap({ from, to, path }: { from: Spot; to: Spot; path: [number, number][] }) {
  const el = useRef<HTMLDivElement>(null), [ready, setReady] = useState<{ L: typeof import("leaflet"); map: LeafletMap; layer: LayerGroup } | null>(null);
  useEffect(() => {
    let map: LeafletMap | undefined, gone = false;
    drawMap(el.current!, () => !gone, { scrollWheelZoom: false }).then((d) => {
      if (!d) return;
      map = d.map;
      setReady({ L: d.L, map, layer: d.L.layerGroup().addTo(map) });
    });
    return () => { gone = true; map?.remove(); };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const { L, map, layer } = ready, road = path.map(([lng, lat]) => [lat, lng] as [number, number]);
    layer.clearLayers();
    const ends: [number, number][] = [[from.lat, from.lng], [to.lat, to.lng]];
    L.polyline(road, { color: "#fff", weight: 9 }).addTo(layer);
    L.polyline(road, { color: "#a5182b", weight: 5 }).addTo(layer);
    ends.forEach((p, i) => L.circleMarker(p, { radius: 9, color: i ? "#fff" : "#a5182b", weight: 4, fillColor: i ? "#a5182b" : "#fff", fillOpacity: 1 }).addTo(layer));
    map.fitBounds(L.latLngBounds([...ends, ...road]), { padding: [36, 36], maxZoom: 15 });
  }, [ready, from, to, path]);
  return <div ref={el} className="isolate h-72 w-full overflow-hidden rounded-md border border-line bg-mist sm:h-80" role="img" aria-label={`Map of the road from ${from.name} to ${to.name}`} />;
}
