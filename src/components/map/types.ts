import type { Device, LocationPing } from "../../types";
import type { GeoPoint } from "../../lib/grandvaliraRoutes";

export type MapProviderId = "opensnowmap"; // Future: | "googlemaps"

export interface SkiMapFocus {
  lat: number;
  lng: number;
  zoom?: number;
  seq: number;
}

/**
 * Provider-agnostic contract for the rastreeskies map component.
 * Switching to Google Maps (or supporting both) only requires adding
 * a new adapter implementing SkiMapProps without touching any page.
 */
export interface SkiMapProps {
  devices: Device[];
  selectedDeviceId?: string | null;
  historyPings?: LocationPing[];
  previewRoute?: GeoPoint[];
  center?: { lat: number; lng: number };
  zoom?: number;
  focusPoint?: SkiMapFocus | null;
  onSelectDevice?: (deviceId: string) => void;
  onMapClick?: (point: { lat: number; lng: number }) => void;
  clickHint?: string;
  showSectorShortcuts?: boolean;
  heightClass?: string;
}

