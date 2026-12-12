import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Navigation,
  Pause,
  Play,
  Radio,
  RotateCcw,
} from "lucide-react";
import { DeviceIconBadge } from "../components/DeviceIconBadge";
import { SkiMap, type SkiMapFocus } from "../components/map/SkiMap";
import { useSimulator } from "../context/SimulatorContext";
import { api } from "../lib/api";
import { GRANDVALIRA_ROUTES } from "../lib/grandvaliraRoutes";
import type { Device, LocationPing } from "../types";

export function SimulatorPage() {
  const [searchParams] = useSearchParams();
  const requestedDeviceId = searchParams.get("deviceId");

  const {
    selectedDeviceId,
    setSelectedDeviceId,
    routeId,
    selectedRoute,
    smoothPoints,
    speedMs,
    setSpeedMs,
    isRunning,
    stepIndex,
    simBattery,
    logs,
    lastPingSeq,
    selectRoute,
    toggleRun,
    resetRoute,
    emitPing,
  } = useSimulator();

  const [devices, setDevices] = useState<Device[]>([]);
  const [pings, setPings] = useState<LocationPing[]>([]);
  const [focusPoint, setFocusPoint] = useState<SkiMapFocus | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) ?? null;

  const loadDevices = useCallback(async () => {
    const res = await api.devices.list();
    setDevices(res.devices);
    if (!selectedDeviceId || !res.devices.some((d) => d.id === selectedDeviceId)) {
      if (
        requestedDeviceId &&
        res.devices.some((d) => d.id === requestedDeviceId)
      ) {
        setSelectedDeviceId(requestedDeviceId);
      } else if (res.devices[0]) {
        setSelectedDeviceId(res.devices[0].id);
      }
    }
  }, [requestedDeviceId, selectedDeviceId, setSelectedDeviceId]);

  const loadPings = useCallback(async (deviceId: string) => {
    if (!deviceId) {
      setPings([]);
      return;
    }
    const res = await api.devices.pings(deviceId);
    setPings(res.pings);
  }, []);

  useEffect(() => {
    void loadDevices();
  }, [loadDevices]);

  useEffect(() => {
    if (selectedDeviceId) {
      void loadPings(selectedDeviceId);
    }
  }, [selectedDeviceId, loadPings]);

  // Keep map devices and trail in sync with every ping emitted by SimulatorContext
  useEffect(() => {
    if (lastPingSeq === 0) return;
    void loadDevices();
    if (selectedDeviceId) {
      void loadPings(selectedDeviceId);
    }
  }, [lastPingSeq, loadDevices, loadPings, selectedDeviceId]);

  const handleRouteSelect = (nextRouteId: string) => {
    selectRoute(nextRouteId);
    const route = GRANDVALIRA_ROUTES.find((r) => r.id === nextRouteId);
    if (route && route.points[0]) {
      setFocusPoint({
        lat: route.points[0].lat,
        lng: route.points[0].lng,
        zoom: 15,
        seq: Date.now(),
      });
    }
  };

  const handleToggleRun = () => {
    if (!selectedDeviceId) return;
    if (!isRunning && smoothPoints[0]) {
      const targetPt =
        smoothPoints[Math.min(stepIndex, smoothPoints.length - 1)];
      setFocusPoint({
        lat: targetPt.lat,
        lng: targetPt.lng,
        zoom: 15,
        seq: Date.now(),
      });
    }
    toggleRun();
  };

  const handleMapClick = async (point: { lat: number; lng: number }) => {
    if (!selectedDeviceId) return;
    await emitPing(point.lat, point.lng, "simulator", simBattery, 8);
  };

  const handleSendRealGps = () => {
    if (!selectedDeviceId) return;
    if (!navigator.geolocation) {
      setGeoMsg("Tu navegador no soporta geolocalización GPS.");
      return;
    }
    setGeoMsg("Leyendo GPS del dispositivo...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        await emitPing(
          lat,
          lng,
          "mobile_gps",
          simBattery,
          Math.round(pos.coords.accuracy || 15)
        );
        setFocusPoint({ lat, lng, zoom: 16, seq: Date.now() });
        setGeoMsg(`Ping GPS real enviado (${lat}, ${lng}).`);
      },
      () => {
        setGeoMsg(
          "Permiso GPS denegado o no disponible. Usa una ruta o haz clic en el mapa."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const difficultyBadge = (diff: string) => {
    if (diff === "roja") return "bg-red-100 text-red-700";
    if (diff === "azul") return "bg-sky-100 text-sky-700";
    if (diff === "verde") return "bg-emerald-100 text-emerald-700";
    return "bg-slate-800 text-white";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a Mis Esquís (la simulación sigue activa en segundo plano)
            </Link>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Simulador de Balizas · Grandvalira
          </h1>
          <p className="text-sm text-slate-500">
            Emite pings reales a{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
              POST /api/pings
            </code>{" "}
            — la simulación continúa en vivo aunque vuelvas a{" "}
            <strong>Mis Esquís</strong>.
          </p>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <Radio className="mx-auto h-10 w-10 text-sky-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Primero registra unos esquís
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Necesitas al menos un localizador dado de alta para enviarle
            coordenadas desde el simulador.
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-block rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
          >
            Ir a Mis Esquís
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls column */}
          <div className="space-y-4 lg:col-span-4">
            {/* Device selector */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-600">
                1. Dispositivo a simular
              </label>
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-sky-500"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.publicCode})
                  </option>
                ))}
              </select>

              {selectedDevice && (
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <DeviceIconBadge
                    icon={selectedDevice.icon}
                    color={selectedDevice.color}
                    size="sm"
                  />
                  <div className="min-w-0 text-xs">
                    <p className="truncate font-bold text-slate-800">
                      {selectedDevice.name}
                    </p>
                    <p className="text-slate-500">
                      Batería simulada: <strong>{simBattery}%</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Route selector */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                2. Ruta en Grandvalira
              </p>
              <div className="space-y-2">
                {GRANDVALIRA_ROUTES.map((route) => {
                  const active = route.id === routeId;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => handleRouteSelect(route.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-sky-500 bg-sky-50/70 ring-2 ring-sky-500/20"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {route.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${difficultyBadge(route.difficulty)}`}
                        >
                          {route.difficulty}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {route.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Speed & playback controls */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">Velocidad de pings</span>
                  <span className="font-mono">
                    Paso {Math.min(stepIndex, smoothPoints.length)}/
                    {smoothPoints.length}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: "Rápido (0.8s)", ms: 800 },
                    { label: "Normal (1.4s)", ms: 1400 },
                    { label: "Lento (2.8s)", ms: 2800 },
                  ].map((opt) => (
                    <button
                      key={opt.ms}
                      type="button"
                      onClick={() => setSpeedMs(opt.ms)}
                      className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                        speedMs === opt.ms
                          ? "border-sky-500 bg-sky-50 text-sky-800"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleRun}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold text-white shadow-sm transition ${
                    isRunning
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-sky-600 hover:bg-sky-700"
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Iniciar bajada
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetRoute}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                  title="Reiniciar ruta"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Real GPS mode */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                3. Modo GPS real (móvil / portátil)
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Usa tu navegador como si fuera el localizador físico de los
                esquís.
              </p>
              <button
                type="button"
                onClick={handleSendRealGps}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-100"
              >
                <Navigation className="h-4 w-4" />
                Enviar mi ubicación GPS real
              </button>
              {geoMsg && (
                <p className="mt-2 text-xs text-slate-600">{geoMsg}</p>
              )}
            </div>
          </div>

          {/* Map + live ingestion log */}
          <div className="space-y-4 lg:col-span-8">
            <SkiMap
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              historyPings={pings}
              previewRoute={selectedRoute.points}
              focusPoint={focusPoint}
              onSelectDevice={(id) => setSelectedDeviceId(id)}
              onMapClick={handleMapClick}
              clickHint="Haz clic en cualquier punto de Grandvalira para emitir un ping manual"
              heightClass="h-[460px] sm:h-[510px]"
            />

            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-slate-200 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="font-mono text-xs font-bold text-sky-400">
                  LOG EN VIVO · POST /api/pings → Cloudflare D1
                </span>
                <span className="text-[11px] text-slate-400">
                  {logs.length} pings emitidos en esta sesión
                </span>
              </div>
              {logs.length === 0 ? (
                <p className="py-4 font-mono text-xs text-slate-400">
                  Pulsa &quot;Iniciar bajada&quot; o haz clic en el mapa para
                  ver los paquetes de telemetría enviados al Worker.
                </p>
              ) : (
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto font-mono text-[11px]">
                  {logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-800/70 px-2.5 py-1"
                    >
                      <span className="text-emerald-400">
                        [{entry.time}] 201 OK
                      </span>
                      <span>
                        lat={entry.lat.toFixed(5)}, lng={entry.lng.toFixed(5)}
                      </span>
                      <span className="text-sky-300">
                        bat={entry.batteryPct}% · src={entry.source}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
