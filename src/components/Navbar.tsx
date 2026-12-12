import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LogOut,
  MapPin,
  MountainSnow,
  Radio,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-sky-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to={user ? "/dashboard" : "/"}
          className="flex items-center gap-2.5 font-extrabold tracking-tight text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-sm">
            <MountainSnow className="h-5 w-5" />
          </span>
          <span className="text-lg">
            rastree<span className="text-sky-600">skies</span>
          </span>
        </Link>

        {user ? (
          <div className="flex items-center gap-1 sm:gap-2">
            <nav className="flex items-center gap-1">
              <NavLink to="/dashboard" className={navClass}>
                <MapPin className="h-4 w-4" />
                <span className="hidden sm:inline">Mis Esquís</span>
              </NavLink>
              <NavLink to="/simulator" className={navClass}>
                <Radio className="h-4 w-4" />
                <span className="hidden sm:inline">Simulador</span>
              </NavLink>
              <NavLink to="/profile" className={navClass}>
                <ShieldAlert className="h-4 w-4" />
                <span className="hidden sm:inline">Perfil SOS</span>
              </NavLink>
            </nav>

            <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-2 sm:pl-3">
              <span className="hidden text-xs font-medium text-slate-500 md:inline">
                {user.fullName}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                title="Cerrar sesión"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Entrar
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              Crear cuenta
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
