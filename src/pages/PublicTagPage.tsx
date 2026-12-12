import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  MountainSnow,
  Phone,
  Send,
  ShieldAlert,
} from "lucide-react";
import { DeviceIconBadge, StatusPill } from "../components/DeviceIconBadge";
import { api } from "../lib/api";
import type { PublicTagInfo } from "../types";

export function PublicTagPage() {
  const { publicCode } = useParams<{ publicCode: string }>();
  const [tag, setTag] = useState<PublicTagInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const [finderName, setFinderName] = useState("");
  const [finderContact, setFinderContact] = useState("");
  const [message, setMessage] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!publicCode) return;
    setLoading(true);
    api.publicTag
      .get(publicCode)
      .then((res) => {
        setTag(res.tag);
        setNotFoundError(null);
      })
      .catch((err) => {
        setNotFoundError(
          err instanceof Error ? err.message : "Localizador no encontrado."
        );
      })
      .finally(() => setLoading(false));
  }, [publicCode]);

  const handleAttachGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Tu navegador no soporta GPS.");
      return;
    }
    setGeoStatus("Obteniendo ubicación...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGeoStatus("Ubicación GPS adjuntada correctamente.");
      },
      () => {
        setGeoStatus(
          "No se pudo obtener el GPS. Puedes usar el punto de prueba en Grandvalira."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleAttachGrandvaliraDemoPoint = () => {
    // Cafetería / Base Soldeu demo point for classroom demonstration
    setCoords({ lat: 42.5768, lng: 1.6676 });
    setGeoStatus("Ubicación de prueba adjuntada (Base Soldeu, Grandvalira).");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!publicCode) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await api.publicTag.sendReport(publicCode, {
        finderName,
        finderContact,
        message,
        lat: coords?.lat,
        lng: coords?.lng,
      });
      setSubmittedMsg(res.message);
      setFinderName("");
      setFinderContact("");
      setMessage("");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo enviar el aviso."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm text-slate-500">
        Cargando ficha del localizador...
      </div>
    );
  }

  if (notFoundError || !tag) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Código QR no encontrado
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {notFoundError ?? "Este localizador no está registrado."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Ir a rastreeskies
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      {/* Header badge */}
      <div className="mb-4 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700">
          <MountainSnow className="h-4 w-4" />
          Etiqueta Oficial rastreeskies
        </span>
        <span className="rounded-md bg-slate-200/70 px-2.5 py-1 font-mono text-xs font-bold text-slate-700">
          {tag.publicCode}
        </span>
      </div>

      {/* Device info card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <DeviceIconBadge icon={tag.icon} color={tag.color} size="lg" />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                {tag.name}
              </h1>
              {tag.brandModel && (
                <p className="text-sm text-slate-500">{tag.brandModel}</p>
              )}
              <p className="mt-1 text-xs text-slate-500">
                Propietario: <strong>{tag.ownerFirstName}</strong>
              </p>
            </div>
          </div>
          <StatusPill status={tag.status} />
        </div>

        {tag.notes && (
          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">
              Nota del propietario:{" "}
            </span>
            {tag.notes}
          </div>
        )}

        {tag.status === "lost" && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-bold">
              Estos esquís han sido marcados como PERDIDOS.
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Si los has encontrado, por favor usa el formulario inferior para
              avisar inmediatamente a {tag.ownerFirstName}. Si adjuntas tu
              ubicación, su mapa se actualizará automáticamente.
            </p>
          </div>
        )}

        {/* SOS Emergency Block (ONLY visible when status === 'sos') */}
        {tag.status === "sos" && tag.emergency && (
          <div className="mt-5 rounded-2xl border-2 border-red-400 bg-red-50 p-5 text-red-950">
            <div className="flex items-center gap-2 text-base font-extrabold text-red-700">
              <ShieldAlert className="h-5 w-5" />
              ALERTA SOS — INFORMACIÓN DE EMERGENCIA
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-red-900">
              El propietario ({tag.emergency.ownerFullName}) ha activado el modo{" "}
              <strong>Emergencia / Rescate</strong> en este localizador.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-3.5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Contacto de emergencia
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {tag.emergency.contactName || "No especificado"}
                </p>
                {tag.emergency.contactPhone && (
                  <a
                    href={`tel:${tag.emergency.contactPhone}`}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Llamar: {tag.emergency.contactPhone}
                  </a>
                )}
              </div>

              <div className="rounded-xl bg-white p-3.5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Última señal registrada
                </p>
                {tag.emergency.lastLat !== null &&
                tag.emergency.lastLng !== null ? (
                  <>
                    <p className="mt-1 font-mono text-xs font-semibold text-slate-800">
                      {tag.emergency.lastLat.toFixed(5)},{" "}
                      {tag.emergency.lastLng.toFixed(5)}
                    </p>
                    <a
                      href={`https://www.opensnowmap.org/?zoom=15&lat=${tag.emergency.lastLat}&lon=${tag.emergency.lastLng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Ver en OpenSnowMap
                    </a>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Sin coordenadas registradas todavía
                  </p>
                )}
              </div>
            </div>

            {tag.emergency.emergencyNotes && (
              <div className="mt-3 rounded-xl bg-white p-3.5 text-xs text-slate-800 shadow-xs">
                <span className="font-bold text-red-700">
                  Notas de rescate:{" "}
                </span>
                {tag.emergency.emergencyNotes}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Finder report form */}
      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          ¿Has encontrado estos esquís?
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Envía un aviso directo al panel de {tag.ownerFirstName}. Por
          privacidad, sus datos personales permanecen protegidos.
        </p>

        {submittedMsg ? (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">{submittedMsg}</p>
              <p className="mt-1 text-xs text-emerald-800">
                El propietario verá tu mensaje al instante en su mapa de
                rastreeskies.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Tu nombre *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={finderName}
                  onChange={(e) => setFinderName(e.target.value)}
                  placeholder="Ej. Marc (Pistero / Esquiador)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Tu teléfono o contacto (opcional)
                </label>
                <input
                  type="text"
                  value={finderContact}
                  onChange={(e) => setFinderContact(e.target.value)}
                  placeholder="Ej. +376 ... o Taquilla Soldeu"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                ¿Dónde están los esquís? *
              </label>
              <textarea
                rows={3}
                required
                minLength={4}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ej. Los hemos dejado en la oficina de objetos perdidos de la base de Soldeu."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAttachGps}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  <MapPin className="h-3.5 w-3.5 text-sky-600" />
                  Adjuntar mi GPS actual
                </button>
                <button
                  type="button"
                  onClick={handleAttachGrandvaliraDemoPoint}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-sky-700 shadow-xs ring-1 ring-sky-200 hover:bg-sky-50"
                >
                  Adjuntar punto demo (Soldeu)
                </button>
              </div>
              {geoStatus && (
                <p className="mt-2 text-xs text-slate-600">
                  {geoStatus}
                  {coords && (
                    <span className="ml-1 font-mono text-slate-500">
                      ({coords.lat}, {coords.lng})
                    </span>
                  )}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Enviando aviso..." : "Avisar al propietario"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
