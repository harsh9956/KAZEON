import { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [likedIds, setLikedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = await SecureStore.getItemAsync("kazeon_token");
        if (!token) {
          setLoading(false);
          return;
        }
        const { data } = await api.get("/auth/me");
        setUser(data.user);
        setLikedIds((data.user.likedSongs || []).map((id) => id.toString()));
      } catch {
        await SecureStore.deleteItemAsync("kazeon_token");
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
    await SecureStore.setItemAsync("kazeon_token", data.token);
    setUser(data.user);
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
    await SecureStore.setItemAsync("kazeon_token", data.token);
    setUser(data.user);
    setLikedIds([]);
    return data.user;
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync("kazeon_token");
    setUser(null);
    setLikedIds([]);
  };

  const toggleLike = async (songId) => {
    if (!user) return;
    const { data } = await api.post(`/users/likes/${songId}`);
    setLikedIds((data.likedSongs || []).map((id) => id.toString()));
    return data.liked;
  };

  const isLiked = (songId) => likedIds.includes(songId?.toString());

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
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