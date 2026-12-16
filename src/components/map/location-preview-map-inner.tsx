"use client";

// Browser-only (Leaflet touches `window`): load through <LocationPreviewMap />, which uses `ssr: false`.
import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";

import { pinIcon } from "@/components/map/leaflet-icons";

export type LocationPreviewMapProps = {
  latitude: number;
  longitude: number;
  title: string;
};

/** Small read-only map with one pin, for the property detail page. */
export default function LocationPreviewMapInner({ latitude, longitude, title }: LocationPreviewMapProps) {
  return (
    <MapContainer
      center={[latitude, longitude]}
      zoom={15}
      scrollWheelZoom={false}
      // On phones, one-finger drag would trap page scrolling; pinch-zoom still works.
      dragging={!L.Browser.mobile}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <Marker position={[latitude, longitude]} icon={pinIcon} title={title} alt={title} keyboard={false} />
    </MapContainer>
  );
}
