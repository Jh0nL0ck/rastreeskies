import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Layers, MountainSnow } from "lucide-react";
import {
  GRANDVALIRA_CENTER,
  GRANDVALIRA_SECTORS,
} from "../../lib/grandvaliraRoutes";
import type { Device, DeviceIcon } from "../../types";
import type { SkiMapProps } from "./types";

const ICON_PATHS: Record<DeviceIcon, string> = {
  ski: `<path d="M4 19l16-14M8 20l12-10M6 8l2 2M15 15l2 2" stroke="white" stroke-width="2.1" stroke-linecap="round"/>`,
  mountain: `<path d="M3 18l6-11 4 6 3-4 5 9H3z" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/>`,
  snowflake: `<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" stroke="white" stroke-width="2" stroke-linecap="round"/>`,
  compass: `<circle cx="12" cy="12" r="8" fill="none" stroke="white" stroke-width="2"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" fill="white"/>`,
  shield: `<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/>`,
  flame: `<path d="M12 3c2 3 5 5.2 5 9a5 5 0 11-10 0c0-2.5 1.5-4.7 3-6.5.3 1.7 1.2 2.7 2 3.2 0-2.2.3-4.1 0-5.7z" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/>`,
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildDeviceDivIcon(device: Device, isSelected: boolean): L.DivIcon {
  const statusClass =
    device.status === "sos"
      ? "ski-marker-sos"
      : device.status === "lost"
        ? "ski-marker-lost"
        : "";
  const ringColor =
    device.status === "sos"
      ? "#ef4444"
      : device.status === "lost"
        ? "#f59e0b"
        : isSelected
          ? "#0f172a"
          : "#ffffff";
  const badgeHtml =
    device.status === "sos"
      ? `<span style="position:absolute;top:-8px;right:-10px;background:#dc2626;color:white;font-size:9px;font-weight:800;padding:1px 5px;border-radius:999px;border:1.5px solid white;letter-spacing:0.04em;">SOS</span>`
      : device.status === "lost"
        ? `<span style="position:absolute;top:-8px;right:-10px;background:#d97706;color:white;font-size:9px;font-weight:800;padding:1px 4px;border-radius:999px;border:1.5px solid white;">!</span>`
        : "";

  const size = isSelected ? 42 : 36;
  const svgIcon = ICON_PATHS[device.icon] ?? ICON_PATHS.ski;

  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      <div class="${statusClass}" style="
        width:${size}px;
        height:${size}px;
        border-radius:999px;
        background:${escapeHtml(device.color)};
        border:3px solid ${ringColor};
        box-shadow:0 4px 12px rgba(15,23,42,0.35);
        display:flex;
        align-items:center;
        justify-content:center;
        transition:transform 0.15s ease;
      ">
        <svg viewBox="0 0 24 24" width="${size - 16}" height="${size - 16}" aria-hidden="true">
          ${svgIcon}
        </svg>
      </div>
      ${badgeHtml}
    </div>
  `;

  return L.divIcon({
    html,
    className: "rastreeskies-div-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "Sin señal aún";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return "Justo ahora";
  if (diffSec < 60) return `Hace ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Hace ${diffH} h`;
  return new Date(iso).toLocaleDateString("es-ES");
}

export function OpenSnowMapAdapter({
  devices,
  selectedDeviceId,
  historyPings = [],
  previewRoute = [],
  center = GRANDVALIRA_CENTER,
  zoom = 13,
  focusPoint,
  onSelectDevice,
  onMapClick,
  clickHint,
  showSectorShortcuts = true,
  heightClass = "h-[520px]",
}: SkiMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const pistesLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const historyLayerRef = useRef<L.LayerGroup | null>(null);
  const previewLayerRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const onSelectDeviceRef = useRef(onSelectDevice);

  const [baseStyle, setBaseStyle] = useState<"osm" | "topo">("osm");
  const [showPistes, setShowPistes] = useState(true);

  onMapClickRef.current = onMapClick;
  onSelectDeviceRef.current = onSelectDevice;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: true,
    });

    const osmLayer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }
    ).addTo(map);

    const pistesLayer = L.tileLayer(
      "https://tiles.opensnowmap.org/pistes/{z}/{x}/{y}.png",
      {
        maxZoom: 18,
        opacity: 0.92,
        attribution:
          'Pistas: &copy; <a href="https://www.opensnowmap.org/" target="_blank" rel="noreferrer">OpenSnowMap.org</a> (ODbL)',
      }
    ).addTo(map);

    const previewLayer = L.layerGroup().addTo(map);
    const historyLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    map.on("click", (ev: L.LeafletMouseEvent) => {
      if (onMapClickRef.current) {
        onMapClickRef.current({
          lat: Number(ev.latlng.lat.toFixed(6)),
          lng: Number(ev.latlng.lng.toFixed(6)),
        });
      }
    });

    mapRef.current = map;
    baseLayerRef.current = osmLayer;
    pistesLayerRef.current = pistesLayer;
    previewLayerRef.current = previewLayer;
    historyLayerRef.current = historyLayer;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch base layer (OSM vs OpenTopoMap)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
    }

    const nextBase =
      baseStyle === "topo"
        ? L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
            maxZoom: 17,
            attribution:
              '&copy; <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a> (&copy; OpenStreetMap)',
          })
        : L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 18,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
          });

    nextBase.addTo(map);
    nextBase.bringToBack();
    baseLayerRef.current = nextBase;
  }, [baseStyle]);

  // Toggle OpenSnowMap ski pistes overlay
  useEffect(() => {
    const map = mapRef.current;
    const pistes = pistesLayerRef.current;
    if (!map || !pistes) return;

    if (showPistes) {
      if (!map.hasLayer(pistes)) {
        pistes.addTo(map);
      }
    } else if (map.hasLayer(pistes)) {
      map.removeLayer(pistes);
    }
  }, [showPistes]);

  // Focus camera on requested point
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusPoint) return;
    map.flyTo([focusPoint.lat, focusPoint.lng], focusPoint.zoom ?? 15, {
      duration: 0.7,
    });
  }, [focusPoint?.seq, focusPoint?.lat, focusPoint?.lng, focusPoint?.zoom]);

  // Render devices markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const device of devices) {
      if (device.lastLat === null || device.lastLng === null) continue;
      const isSelected = device.id === selectedDeviceId;

      if (isSelected) {
        const radiusColor =
          device.status === "sos"
            ? "#ef4444"
            : device.status === "lost"
              ? "#f59e0b"
              : device.color;
        L.circle([device.lastLat, device.lastLng], {
          radius: 35,
          color: radiusColor,
          fillColor: radiusColor,
          fillOpacity: 0.14,
          weight: 1.5,
        }).addTo(layer);
      }

      const statusLabel =
        device.status === "sos"
          ? "EMERGENCIA SOS"
          : device.status === "lost"
            ? "ESQUÍS PERDIDOS"
            : "Normal";

      const marker = L.marker([device.lastLat, device.lastLng], {
        icon: buildDeviceDivIcon(device, isSelected),
        zIndexOffset: isSelected ? 500 : device.status === "sos" ? 400 : 100,
      });

      marker.bindPopup(`
        <div style="min-width:185px;line-height:1.4;">
          <div style="font-weight:700;font-size:14px;color:#0f172a;">${escapeHtml(device.name)}</div>
          ${device.brandModel ? `<div style="font-size:12px;color:#475569;">${escapeHtml(device.brandModel)}</div>` : ""}
          <div style="margin-top:6px;font-size:12px;display:flex;justify-content:space-between;gap:8px;">
            <span><strong>Estado:</strong> ${statusLabel}</span>
            <span><strong>Bat:</strong> ${device.batteryPct}%</span>
          </div>
          <div style="margin-top:4px;font-size:11px;color:#64748b;">
            ${formatRelativeTime(device.lastSeenAt)} · ${device.lastLat.toFixed(5)}, ${device.lastLng.toFixed(5)}
          </div>
        </div>
      `);

      marker.on("click", () => {
        onSelectDeviceRef.current?.(device.id);
      });

      marker.addTo(layer);
    }
  }, [devices, selectedDeviceId]);

  // Render selected device trail history
  useEffect(() => {
    const layer = historyLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (historyPings.length === 0) return;

    const selectedDevice = devices.find((d) => d.id === selectedDeviceId);
    const trailColor =
      selectedDevice?.status === "sos"
        ? "#dc2626"
        : selectedDevice?.status === "lost"
          ? "#d97706"
          : (selectedDevice?.color ?? "#0284c7");

    const coords = historyPings.map(
      (p) => [p.lat, p.lng] as [number, number]
    );

    if (coords.length >= 2) {
      L.polyline(coords, {
        color: trailColor,
        weight: 4,
        opacity: 0.85,
      }).addTo(layer);
    }

    historyPings.forEach((p, idx) => {
      if (idx === historyPings.length - 1) return; // Latest already has main marker
      L.circleMarker([p.lat, p.lng], {
        radius: 3.5,
        color: "#ffffff",
        weight: 1.5,
        fillColor: trailColor,
        fillOpacity: 0.9,
      })
        .bindTooltip(
          `${new Date(p.recordedAt).toLocaleTimeString("es-ES", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })} (${p.source})`,
          { direction: "top" }
        )
        .addTo(layer);
    });
  }, [historyPings, selectedDeviceId, devices]);

  // Render preview route (Simulator)
  useEffect(() => {
    const layer = previewLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (previewRoute.length < 2) return;
    const coords = previewRoute.map((p) => [p.lat, p.lng] as [number, number]);
    L.polyline(coords, {
      color: "#0ea5e9",
      weight: 3,
      dashArray: "7 7",
      opacity: 0.75,
    }).addTo(layer);
  }, [previewRoute]);

  const handleSectorJump = (lat: number, lng: number, sectorZoom: number) => {
    mapRef.current?.flyTo([lat, lng], sectorZoom, { duration: 0.65 });
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
      {/* Top floating controls */}
      <div className="pointer-events-none absolute top-3 right-3 left-14 z-[400] flex flex-wrap items-center justify-between gap-2">
        {showSectorShortcuts ? (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl bg-white/92 p-1 shadow-md backdrop-blur">
            {GRANDVALIRA_SECTORS.map((sector) => (
              <button
                key={sector.id}
                type="button"
                onClick={() =>
                  handleSectorJump(sector.lat, sector.lng, sector.zoom)
                }
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-sky-50 hover:text-sky-700"
              >
                {sector.name}
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-white/92 p-1 shadow-md backdrop-blur">
          <button
            type="button"
            onClick={() => setShowPistes((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              showPistes
                ? "bg-sky-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
            title="Mostrar u ocultar pistas de OpenSnowMap"
          >
            <MountainSnow className="h-3.5 w-3.5" />
            Pistas
          </button>
          <button
            type="button"
            onClick={() =>
              setBaseStyle((prev) => (prev === "osm" ? "topo" : "osm"))
            }
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            title="Alternar mapa estándar / topográfico"
          >
            <Layers className="h-3.5 w-3.5" />
            {baseStyle === "osm" ? "Relieve Topo" : "Mapa OSM"}
          </button>
        </div>
      </div>

      {clickHint && (
        <div className="pointer-events-none absolute bottom-9 left-3 z-[400] rounded-lg bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-white shadow">
          {clickHint}
        </div>
      )}

      {/* Map canvas */}
      <div ref={containerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}

