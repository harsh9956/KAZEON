import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { Menu, LogOut, ShieldCheck, User as UserIcon } from "lucide-react";
import Sidebar from "./Sidebar";
import PlayerBar from "./PlayerBar";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { getAccentColor } from "../utils/helpers";

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { currentSong } = usePlayer();
  const navigate = useNavigate();

  const accent = getAccentColor(currentSong?._id || "kazeon");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#121212] text-white overflow-hidden">
      {/* Upper Area: Sidebar + Scrollable Content */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Dynamic Ambient Top Gradient (song change pe smoothly shift!) */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-80 transition-all duration-1000"
            style={{
              background: `radial-gradient(ellipse 80% 70% at 30% 0%, ${accent}, transparent 75%)`,
            }}
          />

          {/* Top Bar */}
          <header className="relative z-10 h-16 shrink-0 px-4 md:px-8 flex items-center justify-between border-b border-white/5 bg-[#121212]/40 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#a7a7a7] hover:text-white hover:bg-white/10"
              >
                <Menu size={20} />
              </button>
              <span className="lg:hidden text-sm font-extrabold tracking-[0.2em]">
                KAZEON
              </span>
            </div>

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="hidden sm:flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 transition"
                    >
                      <ShieldCheck size={14} />
                      Admin
                    </Link>
                  )}

                  <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">
                    <UserIcon size={14} className="text-white/70" />
                    <span className="max-w-[120px] truncate">{user?.name}</span>
                  </div>

                  <button
                    onClick={handleLogout}
                    title="Sign out"
                    className="p-2 rounded-full text-[#a7a7a7] hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <LogOut size={17} />
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="text-sm font-medium text-[#a7a7a7] hover:text-white px-3 py-1.5 transition"
                  >
                    Sign up
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-full bg-white text-black text-sm font-semibold px-5 py-1.5 hover:scale-[1.03] transition"
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </header>

          {/* Page Content */}
          <main className="relative z-10 flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-10">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Persistent Global Audio Player */}
      <PlayerBar />
    </div>
  );
};

export default MainLayout;