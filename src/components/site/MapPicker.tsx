import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

export type LatLng = { lat: number; lng: number };

// Leaflet touches window on import, so it loads in the browser only.
const LeafletMap = lazy(() => import("@/components/site/LeafletMap"));

function MapSkeleton() {
  return (
    <div className="flex h-72 items-center justify-center rounded-3xl bg-muted text-sm text-muted-foreground">
      Loading the map…
    </div>
  );
}

export function MapPicker({ value, onChange }: { value: LatLng | null; onChange: (value: LatLng) => void }) {
  return (
    <ClientOnly fallback={<MapSkeleton />}>
      <Suspense fallback={<MapSkeleton />}>
        <LeafletMap value={value} onChange={onChange} />
      </Suspense>
    </ClientOnly>
  );
}
