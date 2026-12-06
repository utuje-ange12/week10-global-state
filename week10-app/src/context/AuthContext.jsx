import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { sessionEnded } from "../features/session/sessionActions";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const [user, setUser] = useState(null); // not persisted, by design
  const login = useCallback((name, email) => setUser({ name, email }), []);
  const logout = useCallback(() => { setUser(null); dispatch(sessionEnded()); }, [dispatch]);
  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
