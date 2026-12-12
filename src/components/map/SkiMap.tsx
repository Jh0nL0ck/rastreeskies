import { OpenSnowMapAdapter } from "./OpenSnowMapAdapter";
import type { MapProviderId, SkiMapProps } from "./types";

interface SkiMapComponentProps extends SkiMapProps {
  /**
   * Decoupled map provider selector.
   * Currently uses OpenSnowMap (Leaflet + OSM + OpenSnowMap pistes).
   * To integrate Google Maps in the future, create GoogleMapsAdapter.tsx
   * implementing SkiMapProps and route provider === "googlemaps" here.
   */
  provider?: MapProviderId;
}

export function SkiMap({ provider = "opensnowmap", ...props }: SkiMapComponentProps) {
  switch (provider) {
    case "opensnowmap":
    default:
      return <OpenSnowMapAdapter {...props} />;
  }
}

export type { SkiMapFocus, SkiMapProps } from "./types";

