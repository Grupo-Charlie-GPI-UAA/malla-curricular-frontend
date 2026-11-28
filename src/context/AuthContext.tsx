import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api';
import { authService } from '../services/endpoints';
import type { LoginPayload, Usuario } from '../types/models';
import { AuthContext, type AuthContextValue } from './authContextStore';

function readStoredUser(): Usuario | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Usuario;
  } catch {
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [usuario, setUsuario] = useState<Usuario | null>(() =>
    readStoredUser(),
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUsuario(null);
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<Usuario> => {
    const response = await authService.login(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, response.access_token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.usuario));
    setToken(response.access_token);
    setUsuario(response.usuario);
    return response.usuario;
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUsuario(null);
    };
    window.addEventListener('uaa:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('uaa:unauthorized', handleUnauthorized);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      usuario,
      isAuthenticated: Boolean(token && usuario),
      login,
      logout,
    }),
    [token, usuario, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
