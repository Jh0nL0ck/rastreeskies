import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  DEVICE_COLORS,
  DEVICE_ICONS,
  type Device,
  type DeviceIcon,
} from "../types";
import { DeviceGlyph, DeviceIconBadge } from "./DeviceIconBadge";

interface DeviceFormModalProps {
  initial?: Device | null;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    brandModel: string;
    trackerUid: string;
    icon: DeviceIcon;
    color: string;
    notes: string;
    placeInGrandvalira: boolean;
  }) => Promise<void>;
}

export function DeviceFormModal({
  initial,
  onClose,
  onSubmit,
}: DeviceFormModalProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [brandModel, setBrandModel] = useState(initial?.brandModel ?? "");
  const [trackerUid, setTrackerUid] = useState(initial?.trackerUid ?? "");
  const [icon, setIcon] = useState<DeviceIcon>(initial?.icon ?? "ski");
  const [color, setColor] = useState<string>(initial?.color ?? "#0284c7");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [placeInGrandvalira, setPlaceInGrandvalira] = useState(!initial);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name,
        brandModel,
        trackerUid,
        icon,
        color,
        notes,
        placeInGrandvalira,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el dispositivo."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <DeviceIconBadge icon={icon} color={color} />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {initial ? "Editar localizador" : "Registrar nuevos esquís"}
              </h2>
              <p className="text-xs text-slate-500">
                Elige un icono y color para identificarlos en OpenSnowMap
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nombre identificativo *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Esquís Atomic Redster / Snowboard Azul"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Marca y modelo
              </label>
              <input
                type="text"
                maxLength={100}
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Ej. Rossignol Hero 172cm"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                ID de baliza (opcional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={trackerUid}
                onChange={(e) => setTrackerUid(e.target.value)}
                placeholder="Ej. ESP32-TAG-01"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Icono
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {DEVICE_ICONS.map((item) => {
                const active = icon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIcon(item.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-medium transition ${
                      active
                        ? "border-sky-500 bg-sky-50 text-sky-700 ring-2 ring-sky-500/20"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <DeviceGlyph icon={item.id} className="h-5 w-5" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Color identificativo
            </label>
            <div className="flex flex-wrap gap-2.5">
              {DEVICE_COLORS.map((c) => {
                const active = color === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColor(c.value)}
                    title={c.label}
                    className={`h-8 w-8 rounded-full transition ${
                      active
                        ? "scale-110 ring-2 ring-slate-900 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Notas visibles en el QR (opcional)
            </label>
            <textarea
              rows={2}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Llevan una pegatina amarilla en la espátula izquierda."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          {!initial && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-sky-50/70 px-3.5 py-2.5 text-xs font-medium text-sky-900">
              <input
                type="checkbox"
                checked={placeInGrandvalira}
                onChange={(e) => setPlaceInGrandvalira(e.target.checked)}
                className="h-4 w-4 rounded border-sky-300 text-sky-600"
              />
              Ubicar inicialmente en Grandvalira (base Grau Roig) para verlos ya
              en el mapa
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
            >
              {submitting
                ? "Guardando..."
                : initial
                  ? "Guardar cambios"
                  : "Registrar esquís"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

