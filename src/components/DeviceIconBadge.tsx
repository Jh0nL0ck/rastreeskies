import {
  Compass,
  Flame,
  Mountain,
  Shield,
  Snowflake,
} from "lucide-react";
import type { DeviceIcon, DeviceStatus } from "../types";

export function DeviceGlyph({
  icon,
  className = "h-5 w-5",
}: {
  icon: DeviceIcon;
  className?: string;
}) {
  switch (icon) {
    case "mountain":
      return <Mountain className={className} />;
    case "snowflake":
      return <Snowflake className={className} />;
    case "compass":
      return <Compass className={className} />;
    case "shield":
      return <Shield className={className} />;
    case "flame":
      return <Flame className={className} />;
    case "ski":
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M4 19L20 5" />
          <path d="M8 20L20 10" />
          <path d="M6 8l2 2" />
          <path d="M15 15l2 2" />
        </svg>
      );
  }
}

export function DeviceIconBadge({
  icon,
  color,
  size = "md",
}: {
  icon: DeviceIcon;
  color: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : "h-10 w-10 rounded-xl";
  const glyphDims =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center text-white shadow-sm`}
      style={{ backgroundColor: color }}
    >
      <DeviceGlyph icon={icon} className={glyphDims} />
    </div>
  );
}

export function StatusPill({ status }: { status: DeviceStatus }) {
  if (status === "sos") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700 ring-1 ring-red-200">
        <span className="h-2 w-2 animate-ping rounded-full bg-red-600" />
        SOS Emergencia
      </span>
    );
  }
  if (status === "lost") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
        <span className="h-2 w-2 rounded-full bg-amber-500" />
        Esquís perdidos
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      Normal
    </span>
  );
}

