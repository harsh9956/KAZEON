import { NavLink, Link } from "react-router-dom";
import {
  Home,
  Search,
  Library,
  Heart,
  BarChart3,
  Radio,
  ShieldCheck,
  Disc3,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Sidebar = ({ open, onClose }) => {
  const { isAuthenticated, isAdmin } = useAuth();

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? "bg-white/10 text-white"
        : "text-[#a7a7a7] hover:text-white hover:bg-white/5"
    }`;

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#0b0b0b] border-r border-white/5 flex flex-col p-4 transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between px-2 mb-8">
          <Link to="/" onClick={onClose} className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-emerald-400 flex items-center justify-center shadow-lg">
              <Disc3 className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-[0.18em] leading-none">
                KAZEON
              </span>
              <span className="block text-[9px] uppercase tracking-[0.2em] text-[#a7a7a7] mt-1">
                Music. Feel. Freedom.
              </span>
            </div>
          </Link>

          <button
            onClick={onClose}
            className="lg:hidden p-1.5 text-[#a7a7a7] hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-1">
          <NavLink to="/" end onClick={onClose} className={navClass}>
            <Home size={18} />
            Home
          </NavLink>
          <NavLink to="/search" onClick={onClose} className={navClass}>
            <Search size={18} />
            Search
          </NavLink>
          <NavLink to="/library" onClick={onClose} className={navClass}>
            <Library size={18} />
            Your Library
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/liked" onClick={onClose} className={navClass}>
                <Heart size={18} />
                Liked Songs
              </NavLink>
              <NavLink to="/wrapped" onClick={onClose} className={navClass}>
                <BarChart3 size={18} />
                Your Wrapped
              </NavLink>
              <NavLink to="/jam" onClick={onClose} className={navClass}>
                <Radio size={18} className="text-emerald-400" />
                Jam Room
              </NavLink>
            </>
          )}
        </nav>

        {isAdmin && (
          <div className="mt-6 pt-6 border-t border-white/5">
            <p className="px-3.5 mb-2 text-[11px] font-semibold uppercase tracking-widest text-white/35">
              Management
            </p>
            <NavLink to="/admin" onClick={onClose} className={navClass}>
              <ShieldCheck size={18} className="text-emerald-400" />
              Admin Dashboard
            </NavLink>
          </div>
        )}

        <div className="mt-auto px-3 pt-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/25">
            A new way to experience music
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;