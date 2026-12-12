import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MountainSnow } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { setUser, inviteRequired } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = isRegister
        ? await api.auth.register({
            email,
            password,
            fullName,
            inviteCode: inviteRequired ? inviteCode : undefined,
            emergencyContactName,
            emergencyContactPhone,
          })
        : await api.auth.login({ email, password });

      setUser(res.user);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo completar el acceso."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-gradient-to-b from-sky-50 to-slate-100 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-200/60">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-md">
            <MountainSnow className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {isRegister ? "Crea tu cuenta de esquiador" : "Bienvenido de nuevo"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRegister
              ? "Registra tus esquís y localizadores en rastreeskies"
              : "Inicia sesión para ver tus esquís en Grandvalira"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {isRegister && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nombre completo *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. Airam García"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Correo electrónico *
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Contraseña *
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          {isRegister && inviteRequired && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Código de invitación *
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Introduce tu código de acceso"
                className="w-full rounded-xl border border-sky-300 bg-sky-50/40 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Acceso controlado para evitar registros públicos no autorizados.
              </p>
            </div>
          )}

          {isRegister && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Contacto de emergencia (opcional, solo visible en SOS)
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                  placeholder="Nombre familiar/amigo"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
                />
                <input
                  type="tel"
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                  placeholder="+34 600 000 000"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sky-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
          >
            {loading
              ? "Procesando..."
              : isRegister
                ? "Crear cuenta y entrar"
                : "Iniciar sesión"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {isRegister ? (
            <>
              ¿Ya tienes cuenta?{" "}
              <Link
                to="/login"
                className="font-semibold text-sky-600 hover:underline"
              >
                Inicia sesión
              </Link>
            </>
          ) : (
            <>
              ¿Primera vez en rastreeskies?{" "}
              <Link
                to="/register"
                className="font-semibold text-sky-600 hover:underline"
              >
                Regístrate gratis
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

