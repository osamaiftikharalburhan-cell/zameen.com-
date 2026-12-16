"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

// Leaflet's default icon paths break under bundlers; point them at the bundled assets.
const pinIcon = L.icon({
  iconUrl: markerIcon.src,
  iconRetinaUrl: markerIcon2x.src,
  shadowUrl: markerShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

export type LatLng = [number, number];

type LocationMapProps = {
  /** Where the map should focus. Changing it re-centres the map (e.g. new city). */
  focus: LatLng;
  focusZoom: number;
  position: LatLng | null;
  onPick: (lat: number, lng: number) => void;
};

function round(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

function ClickToPick({ onPick }: { onPick: LocationMapProps["onPick"] }) {
  useMapEvents({
    click(event) {
      onPick(round(event.latlng.lat), round(event.latlng.lng));
    },
  });
  return null;
}

function FocusController({ focus, zoom }: { focus: LatLng; zoom: number }) {
  const map = useMap();
  const [lat, lng] = focus;
  useEffect(() => {
    map.setView([lat, lng], zoom);
  }, [map, lat, lng, zoom]);
  return null;
}

export default function LocationMap({ focus, focusZoom, position, onPick }: LocationMapProps) {
  return (
    <MapContainer
      center={focus}
      zoom={focusZoom}
      scrollWheelZoom={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickToPick onPick={onPick} />
      <FocusController focus={focus} zoom={focusZoom} />
      {position && (
        <Marker
          position={position}
          icon={pinIcon}
          draggable
          eventHandlers={{
            dragend(event) {
              const { lat, lng } = (event.target as L.Marker).getLatLng();
              onPick(round(lat), round(lng));
            },
          }}
        />
      )}
    </MapContainer>
  );
}
