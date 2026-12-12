import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Battery,
  Check,
  Clock,
  Crosshair,
  Edit3,
  Eraser,
  Mail,
  Plus,
  QrCode,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { DeviceFormModal } from "../components/DeviceFormModal";
import { DeviceIconBadge, StatusPill } from "../components/DeviceIconBadge";
import { SkiMap, type SkiMapFocus } from "../components/map/SkiMap";
import { QrModal } from "../components/QrModal";
import { useSimulator } from "../context/SimulatorContext";
import { api } from "../lib/api";
import type {
  Device,
  DeviceIcon,
  DeviceStatus,
  FoundReport,
  LocationPing,
} from "../types";

// Default initial placement on Grandvalira Grau Roig base when user checks the option
const GRAU_ROIG_BASE = { lat: 42.5318, lng: 1.6989 };

function formatLastSeen(iso: string | null): string {
  if (!iso) return "Sin señal aún";
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 15) return "Justo ahora";
  if (diffSec < 60) return `Hace ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Hace ${diffH} h`;
  return new Date(iso).toLocaleDateString("es-ES");
}

export function DashboardPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pings, setPings] = useState<LocationPing[]>([]);
  const [reports, setReports] = useState<FoundReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [focusPoint, setFocusPoint] = useState<SkiMapFocus | null>(null);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [qrDevice, setQrDevice] = useState<Device | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const { lastPingSeq } = useSimulator();

  const selectedDevice = devices.find((d) => d.id === selectedId) ?? null;

  const loadDevices = useCallback(async () => {
    try {
      const res = await api.devices.list();
      setDevices(res.devices);
      setSelectedId((prev) => {
        if (prev && res.devices.some((d) => d.id === prev)) return prev;
        return res.devices[0]?.id ?? null;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSelectedDetails = useCallback(async (deviceId: string | null) => {
    if (!deviceId) {
      setPings([]);
      setReports([]);
      return;
    }
    try {
      const [pingsRes, reportsRes] = await Promise.all([
        api.devices.pings(deviceId),
        api.devices.reports(deviceId),
      ]);
      setPings(pingsRes.pings);
      setReports(reportsRes.reports);
    } catch {
      // Ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    void loadDevices();
  }, [loadDevices]);

  useEffect(() => {
    void loadSelectedDetails(selectedId);
  }, [selectedId, loadSelectedDetails]);

  // Immediate refresh whenever background simulator emits a new ping
  useEffect(() => {
    if (lastPingSeq === 0) return;
    void loadDevices();
    if (selectedId) {
      void loadSelectedDetails(selectedId);
    }
  }, [lastPingSeq, loadDevices, loadSelectedDetails, selectedId]);

  // Live polling every 4s so QR updates from other devices show up automatically
  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadDevices();
      if (selectedId) {
        void loadSelectedDetails(selectedId);
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [loadDevices, loadSelectedDetails, selectedId]);

  const focusCoords = (lat: number, lng: number, zoom = 15) => {
    setFocusPoint({ lat, lng, zoom, seq: Date.now() });
  };

  const handleSelectDevice = (deviceId: string) => {
    setSelectedId(deviceId);
    const dev = devices.find((d) => d.id === deviceId);
    if (dev && dev.lastLat !== null && dev.lastLng !== null) {
      focusCoords(dev.lastLat, dev.lastLng, 15);
    }
  };

  const handleSaveDevice = async (data: {
    name: string;
    brandModel: string;
    trackerUid: string;
    icon: DeviceIcon;
    color: string;
    notes: string;
    placeInGrandvalira: boolean;
  }) => {
    if (editingDevice) {
      const res = await api.devices.update(editingDevice.id, {
        name: data.name,
        brandModel: data.brandModel,
        trackerUid: data.trackerUid,
        icon: data.icon,
        color: data.color,
        notes: data.notes,
      });
      setDevices((prev) =>
        prev.map((d) => (d.id === res.device.id ? res.device : d))
      );
    } else {
      const res = await api.devices.create({
        name: data.name,
        brandModel: data.brandModel,
        trackerUid: data.trackerUid,
        icon: data.icon,
        color: data.color,
        notes: data.notes,
        ...(data.placeInGrandvalira
          ? {
              initialLat: GRAU_ROIG_BASE.lat,
              initialLng: GRAU_ROIG_BASE.lng,
            }
          : {}),
      });
      setDevices((prev) => [res.device, ...prev]);
      setSelectedId(res.device.id);
      if (res.device.lastLat !== null && res.device.lastLng !== null) {
        focusCoords(res.device.lastLat, res.device.lastLng, 15);
      }
    }
  };

  const handleChangeStatus = async (status: DeviceStatus) => {
    if (!selectedDevice || selectedDevice.status === status) return;
    if (
      status === "sos" &&
      !window.confirm(
        "¿Activar modo EMERGENCIA SOS?\n\nEsto mostrará tu contacto de emergencia y última posición registrada en la página pública del QR para ayudar en el rescate."
      )
    ) {
      return;
    }
    setBusyAction(true);
    try {
      const res = await api.devices.update(selectedDevice.id, { status });
      setDevices((prev) =>
        prev.map((d) => (d.id === res.device.id ? res.device : d))
      );
      // Automatically center the map on the last known location when marked Lost or SOS
      if (
        (status === "lost" || status === "sos") &&
        res.device.lastLat !== null &&
        res.device.lastLng !== null
      ) {
        focusCoords(res.device.lastLat, res.device.lastLng, 16);
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearPings = async () => {
    if (!selectedDevice) return;
    if (!window.confirm("¿Limpiar el historial de recorrido de este localizador?")) {
      return;
    }
    setBusyAction(true);
    try {
      await api.devices.clearPings(selectedDevice.id);
      await loadDevices();
      setPings([]);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteDevice = async () => {
    if (!selectedDevice) return;
    if (
      !window.confirm(
        `¿Eliminar definitivamente "${selectedDevice.name}" y todo su historial?`
      )
    ) {
      return;
    }
    setBusyAction(true);
    try {
      await api.devices.remove(selectedDevice.id);
      const next = devices.filter((d) => d.id !== selectedDevice.id);
      setDevices(next);
      setSelectedId(next[0]?.id ?? null);
    } finally {
      setBusyAction(false);
    }
  };

  const handleMarkReportRead = async (reportId: number) => {
    await api.devices.markReportRead(reportId);
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, isRead: true } : r))
    );
    await loadDevices();
  };

  const handleDeleteReport = async (reportId: number) => {
    await api.devices.deleteReport(reportId);
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    await loadDevices();
  };

  const handleClearReports = async () => {
    if (!selectedDevice) return;
    if (
      !window.confirm(
        "¿Vaciar todos los avisos recibidos por QR de este dispositivo?"
      )
    ) {
      return;
    }
    setBusyAction(true);
    try {
      await api.devices.clearReports(selectedDevice.id);
      setReports([]);
      await loadDevices();
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Mis Esquís en Grandvalira
          </h1>
          <p className="text-sm text-slate-500">
            Localización en tiempo real sobre OpenSnowMap · Actualización
            automática activa
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={
              selectedDevice
                ? `/simulator?deviceId=${selectedDevice.id}`
                : "/simulator"
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Radio className="h-4 w-4 text-sky-600" />
            Abrir Simulador
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingDevice(null);
              setShowFormModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" />
            Registrar esquís
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Devices list */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
                Dispositivos ({devices.length})
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                En vivo
              </span>
            </div>

            {loading ? (
              <p className="py-8 text-center text-sm text-slate-400">
                Cargando tus esquís...
              </p>
            ) : devices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Aún no has registrado ningún localizador
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Da de alta tu primer par de esquís para verlos en Grandvalira
                  y generar su código QR.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDevice(null);
                    setShowFormModal(true);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
                >
                  <Plus className="h-4 w-4" />
                  Registrar mis primeros esquís
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {devices.map((device) => {
                  const isSelected = device.id === selectedId;
                  return (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => handleSelectDevice(device.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-sky-500 bg-sky-50/70 ring-2 ring-sky-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <DeviceIconBadge
                          icon={device.icon}
                          color={device.color}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {device.name}
                            </p>
                            {device.unreadReportsCount > 0 && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                <Mail className="h-3 w-3" />
                                {device.unreadReportsCount}
                              </span>
                            )}
                          </div>
                          {device.brandModel && (
                            <p className="truncate text-xs text-slate-500">
                              {device.brandModel}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <StatusPill status={device.status} />
                            <div className="flex items-center gap-2.5 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-0.5">
                                <Battery className="h-3.5 w-3.5" />
                                {device.batteryPct}%
                              </span>
                              <span className="inline-flex items-center gap-0.5">
                                <Clock className="h-3 w-3" />
                                {formatLastSeen(device.lastSeenAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected device details & controls */}
          {selectedDevice && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Control · {selectedDevice.name}
                </h3>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                  {selectedDevice.publicCode}
                </span>
              </div>

              {/* Status switcher */}
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Estado de seguridad
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleChangeStatus("normal")}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                      selectedDevice.status === "normal"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Normal
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleChangeStatus("lost")}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                      selectedDevice.status === "lost"
                        ? "border-amber-500 bg-amber-50 text-amber-900"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Perdidos
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => handleChangeStatus("sos")}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-bold transition ${
                      selectedDevice.status === "sos"
                        ? "border-red-600 bg-red-600 text-white shadow-sm"
                        : "border-red-200 text-red-700 hover:bg-red-50"
                    }`}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    SOS
                  </button>
                </div>
              </div>

              {/* Quick actions */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQrDevice(selectedDevice)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  Etiqueta QR
                </button>
                <Link
                  to={`/simulator?deviceId=${selectedDevice.id}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-100"
                >
                  <Radio className="h-3.5 w-3.5" />
                  Simular pistas
                </Link>
                {selectedDevice.lastLat !== null &&
                  selectedDevice.lastLng !== null && (
                    <button
                      type="button"
                      onClick={() =>
                        focusCoords(
                          selectedDevice.lastLat!,
                          selectedDevice.lastLng!,
                          16
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      Centrar mapa
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingDevice(selectedDevice);
                    setShowFormModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  disabled={busyAction || pings.length === 0}
                  onClick={handleClearPings}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Limpiar rastro
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleDeleteDevice}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Right column: Map + Finder Reports */}
        <section className="space-y-5 lg:col-span-8">
          <SkiMap
            devices={devices}
            selectedDeviceId={selectedId}
            historyPings={pings}
            focusPoint={focusPoint}
            onSelectDevice={handleSelectDevice}
            heightClass="h-[480px] sm:h-[540px]"
          />

          {/* Found reports inbox for selected device */}
          {selectedDevice && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Avisos recibidos vía código QR ({reports.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mensajes enviados por personas que escanearon la etiqueta{" "}
                    <span className="font-mono font-semibold">
                      {selectedDevice.publicCode}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">
                    Puntos en rastro: <strong>{pings.length}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setQrDevice(selectedDevice)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Ver etiqueta QR
                  </button>
                  {reports.length > 0 && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleClearReports}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Eraser className="h-3.5 w-3.5" />
                      Limpiar avisos
                    </button>
                  )}
                </div>
              </div>

              {reports.length === 0 ? (
                <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Todavía no hay avisos de hallazgo para este dispositivo.
                  Puedes probar el flujo abriendo{" "}
                  <button
                    type="button"
                    onClick={() => setQrDevice(selectedDevice)}
                    className="font-semibold text-sky-600 underline"
                  >
                    Etiqueta QR → Probar página QR
                  </button>
                  .
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className={`rounded-xl border p-4 ${
                        report.isRead
                          ? "border-slate-200 bg-slate-50/70"
                          : "border-amber-300 bg-amber-50/60"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {report.finderName}
                            {!report.isRead && (
                              <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                NUEVO
                              </span>
                            )}
                          </p>
                          {report.finderContact && (
                            <p className="text-xs text-slate-600">
                              Contacto: <strong>{report.finderContact}</strong>
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {new Date(report.createdAt).toLocaleString("es-ES")}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-800">
                        {report.message}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {report.lat !== null && report.lng !== null && (
                          <button
                            type="button"
                            onClick={() =>
                              focusCoords(report.lat!, report.lng!, 16)
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50"
                          >
                            <Crosshair className="h-3.5 w-3.5" />
                            Ver punto del aviso ({report.lat.toFixed(4)},{" "}
                            {report.lng.toFixed(4)})
                          </button>
                        )}
                        {!report.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkReportRead(report.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                          >
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Marcar como leído
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteReport(report.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Borrar aviso
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {showFormModal && (
        <DeviceFormModal
          initial={editingDevice}
          onClose={() => {
            setShowFormModal(false);
            setEditingDevice(null);
          }}
          onSubmit={handleSaveDevice}
        />
      )}

      {qrDevice && (
        <QrModal device={qrDevice} onClose={() => setQrDevice(null)} />
      )}
    </div>
  );
}

