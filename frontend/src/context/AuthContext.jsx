import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getMe, getToken, login as apiLogin, setToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (getToken()) {
      getMe()
        .then(setUser)
        .catch(() => setToken(null))
        .finally(() => setReady(true));
    }
    window.addEventListener("raastaai:unauthorized", logout);
    return () => window.removeEventListener("raastaai:unauthorized", logout);
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const data = await apiLogin(email, password);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
