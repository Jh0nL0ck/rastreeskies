export type DeviceIcon =
  | "ski"
  | "mountain"
  | "snowflake"
  | "compass"
  | "shield"
  | "flame";

export type DeviceStatus = "normal" | "lost" | "sos";

export type PingSource = "simulator" | "mobile_gps" | "beacon" | "finder_qr";

export interface User {
  id: string;
  email: string;
  fullName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyNotes: string;
  iceAlwaysVisible: boolean;
  createdAt: string;
}

export interface Device {
  id: string;
  publicCode: string;
  name: string;
  brandModel: string;
  trackerUid: string;
  icon: DeviceIcon;
  color: string;
  status: DeviceStatus;
  batteryPct: number;
  lastLat: number | null;
  lastLng: number | null;
  lastSeenAt: string | null;
  notes: string;
  createdAt: string;
  unreadReportsCount: number;
}

export interface LocationPing {
  id: number;
  deviceId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  batteryPct: number;
  source: PingSource;
  recordedAt: string;
}

export interface FoundReport {
  id: number;
  deviceId: string;
  finderName: string;
  finderContact: string;
  message: string;
  lat: number | null;
  lng: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface PublicTagInfo {
  publicCode: string;
  name: string;
  brandModel: string;
  icon: DeviceIcon;
  color: string;
  status: DeviceStatus;
  notes: string;
  ownerFirstName: string;
  emergency: {
    mode: "sos" | "ice";
    ownerFullName: string;
    contactName: string;
    contactPhone: string;
    emergencyNotes: string;
    lastLat: number | null;
    lastLng: number | null;
    lastSeenAt: string | null;
  } | null;
}

export const DEVICE_COLORS = [
  { label: "Azul glaciar", value: "#0284c7" },
  { label: "Rojo pista", value: "#dc2626" },
  { label: "Verde pino", value: "#059669" },
  { label: "Naranja rescate", value: "#ea580c" },
  { label: "Violeta alpino", value: "#7c3aed" },
  { label: "Rosa neón", value: "#db2777" },
  { label: "Ámbar solar", value: "#d97706" },
  { label: "Pizarra", value: "#334155" },
] as const;

export const DEVICE_ICONS: Array<{ id: DeviceIcon; label: string }> = [
  { id: "ski", label: "Esquís" },
  { id: "mountain", label: "Montaña" },
  { id: "snowflake", label: "Copo nieve" },
  { id: "compass", label: "Brújula" },
  { id: "shield", label: "Escudo" },
  { id: "flame", label: "Rayo/Fuego" },
];

