"use client";

// Browser-only: imported by map components that are loaded with `ssr: false`.
import "leaflet.markercluster/dist/MarkerCluster.css";

import { createElementObject, createLayerComponent, extendContext } from "@react-leaflet/core";
import L from "leaflet";
// Adds L.markerClusterGroup to the Leaflet instance imported above.
import "leaflet.markercluster";

import { clusterIcon } from "@/components/map/leaflet-icons";

type MarkerClusterGroupProps = {
  children?: React.ReactNode;
};

/**
 * Groups child <Marker>s into numbered clusters when they're close together
 * (i.e. when zoomed out). A thin react-leaflet wrapper around leaflet.markercluster:
 * markers render as normal children and are added to the cluster layer instead of the map.
 */
export const MarkerClusterGroup = createLayerComponent<L.MarkerClusterGroup, MarkerClusterGroupProps>(
  (_props, context) => {
    const group = L.markerClusterGroup({
      iconCreateFunction: clusterIcon,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 50,
      // Add markers in small batches so hundreds of them don't freeze the page.
      chunkedLoading: true,
    });
    return createElementObject(group, extendContext(context, { layerContainer: group }));
  },
);
