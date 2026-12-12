import { Link } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  MountainSnow,
  QrCode,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-b from-sky-50 via-white to-slate-50">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-800">
            <MountainSnow className="h-4 w-4 text-sky-600" />
            Grandvalira · Cartografía OpenSnowMap · 100 % Cloudflare
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Localiza tus esquís.{" "}
            <span className="bg-gradient-to-r from-sky-600 to-blue-700 bg-clip-text text-transparent">
              Protege tu jornada en pistas.
            </span>
          </h1>

          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            <strong>rastreeskies</strong> te permite registrar los localizadores
            de tus esquís, seguir su posición y recorrido sobre pistas reales de{" "}
            <strong>Grandvalira</strong>, generar etiquetas QR privadas para
            recuperarlos si los pierdes y activar un modo{" "}
            <strong>SOS Emergencia</strong> para ayudar a localizarte.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-2xl bg-sky-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition hover:bg-sky-700"
              >
                Ir a Mis Esquís
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-2xl bg-sky-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition hover:bg-sky-700"
                >
                  Empezar gratis
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
                >
                  Ya tengo cuenta
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Feature grid */}
        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Mapa de pistas reales
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Visualiza tus esquís con su icono y color sobre pistas verdes,
              azules, rojas, negras y remontes de Grandvalira con OpenSnowMap.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <QrCode className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Etiqueta QR privada
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Si alguien encuentra tus esquís y escanea el QR, puede enviarte un
              aviso y su ubicación sin ver tu teléfono personal.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Modo Emergencia SOS
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              En caso de extravío, el modo SOS destaca la última posición
              conocida y habilita tu contacto de emergencia en el enlace QR.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Radio className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Simulador + API abierta
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Simula descensos en vivo por Soldeu, Grau Roig, El Tarter o Pas de
              la Casa usando el mismo endpoint listo para futuros ESP32.
            </p>
          </div>
        </div>

        {/* Honest safety disclaimer */}
        <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-900 px-6 py-5 text-slate-200 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
              <p className="text-xs leading-relaxed sm:text-sm">
                <strong className="text-white">
                  Nota de seguridad en montaña:
                </strong>{" "}
                rastreeskies es un proyecto escolar pensado para la recuperación
                de material y el registro de último punto conocido. Un
                localizador BLE/AirTag <strong>no sustituye a un ARVA/DVA</strong>{" "}
                ni a un dispositivo satelital en fuera de pista o avalanchas.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

