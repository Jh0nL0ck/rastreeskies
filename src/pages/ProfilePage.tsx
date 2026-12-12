import { useState, type FormEvent } from "react";
import { CheckCircle2, ShieldAlert, User as UserIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [emergencyContactName, setEmergencyContactName] = useState(
    user?.emergencyContactName ?? ""
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    user?.emergencyContactPhone ?? ""
  );
  const [emergencyNotes, setEmergencyNotes] = useState(
    user?.emergencyNotes ?? ""
  );
  const [iceAlwaysVisible, setIceAlwaysVisible] = useState<boolean>(
    user?.iceAlwaysVisible ?? false
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await api.auth.updateProfile({
        fullName,
        emergencyContactName,
        emergencyContactPhone,
        emergencyNotes,
        iceAlwaysVisible,
      });
      setUser(res.user);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al actualizar el perfil."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Perfil y Ficha de Emergencia SOS
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configura quién debe ser avisado si activas el modo{" "}
          <strong>SOS Emergencia</strong> en alguno de tus esquís.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {saved && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            Datos guardados correctamente en Cloudflare D1.
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <UserIcon className="h-4 w-4 text-sky-600" />
            Datos de cuenta
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nombre completo
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Correo (privado)
              </label>
              <input
                type="email"
                disabled
                value={user?.email ?? ""}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-red-700">
            <ShieldAlert className="h-4 w-4" />
            Información de rescate (solo visible cuando un dispositivo está en
            modo SOS)
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <strong>Privacidad por defecto:</strong> mientras tus esquís estén
            en estado <strong>Normal</strong> o <strong>Perdidos</strong>, estos
            datos permanecen ocultos y solo se muestran al activar{" "}
            <strong>SOS Emergencia</strong> — salvo que actives el{" "}
            <strong>Modo ICE</strong> justo debajo.
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
            <input
              type="checkbox"
              checked={iceAlwaysVisible}
              onChange={(e) => setIceAlwaysVisible(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-sky-300 text-sky-600 focus:ring-sky-500"
            />
            <div className="text-xs leading-relaxed text-slate-700">
              <p className="text-sm font-bold text-slate-900">
                Activar Modo ICE (In Case of Emergency)
              </p>
              <p className="mt-0.5">
                Muestra tu <strong>contacto de emergencia y notas de rescate</strong>{" "}
                siempre al escanear el QR, incluso si no pudiste entrar en la
                web para pulsar SOS (por ejemplo tras una caída o sin batería en
                el móvil). Tu ubicación privada y correo siguen protegidos.
              </p>
            </div>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nombre del contacto de emergencia
              </label>
              <input
                type="text"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="Ej. Laura (Madre / Acompañante)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Teléfono de emergencia
              </label>
              <input
                type="tel"
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                placeholder="+34 600 123 456"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Notas útiles para pisteros / rescate (opcional)
            </label>
            <textarea
              rows={3}
              maxLength={400}
              value={emergencyNotes}
              onChange={(e) => setEmergencyNotes(e.target.value)}
              placeholder="Ej. Chaqueta azul marino, casco negro. Sin alergias conocidas. Seguro de pistas Grandvalira."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar perfil SOS"}
          </button>
        </div>
      </form>
    </div>
  );
}

