import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [likedIds, setLikedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Page refresh par login session restore karo
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem("kazeon_token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");
        setUser(data.user);
        setLikedIds((data.user.likedSongs || []).map((id) => id.toString()));
      } catch {
        // Token expired ya invalid hai -> logout cleanly
        localStorage.removeItem("kazeon_token");
        setUser(null);
        setLikedIds([]);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("kazeon_token", data.token);
    setUser(data.user);

    // Fresh likedSongs sync karo
    const me = await api.get("/auth/me");
    setLikedIds((me.data.user.likedSongs || []).map((id) => id.toString()));
    return data.user;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post("/auth/register", {
      name,
      email,
      password,
    });
    localStorage.setItem("kazeon_token", data.token);
    setUser(data.user);
    setLikedIds([]);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("kazeon_token");
    setUser(null);
    setLikedIds([]);
  };

  const toggleLike = async (songId) => {
    if (!user) return { requiresAuth: true };
    const { data } = await api.post(`/users/likes/${songId}`);
    setLikedIds((data.likedSongs || []).map((id) => id.toString()));
    return { liked: data.liked };
  };

  const isLiked = (songId) => likedIds.includes(songId?.toString());

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        likedIds,
        isLiked,
        toggleLike,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};