import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type AuthValue = {
  token: string | null;
  role: string | null;
  setToken: (t: string | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

function decodeRole(token: string | null): string | null {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload?.role ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(sessionStorage.getItem('admin_token'));

  const setToken = (t: string | null) => {
    if (t) {
      sessionStorage.setItem('admin_token', t);
    } else {
      sessionStorage.removeItem('admin_token');
      sessionStorage.removeItem('admin_refresh_token');
    }
    setTokenState(t);
  };

  const logout = () => setToken(null);

  const role = useMemo(() => decodeRole(token), [token]);
  const value = useMemo(() => ({ token, role, setToken, logout }), [token, role]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
