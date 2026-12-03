import { Link, Outlet } from "react-router";
import { useAuth } from "../AuthContext";
import Logo from "./Logo";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <Logo className="h-9 w-9" />
            <div>
              <div className="font-bold leading-tight">NeoSight</div>
              <div className="text-xs leading-tight text-slate-500">ROP Screening Records</div>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:inline">{user?.name}</span>
            <button onClick={logout} className="btn btn-secondary">Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}