import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import * as authService from '../services/authService';
import type { AuthStatus } from '../services/authService';

interface AuthContextValue {
  status: AuthStatus;
  isGuest: boolean;
  login: (email: string, password: string) => Promise<void>;
  startGuest: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(authService.getStoredStatus);

  const login = useCallback(async (email: string, password: string) => {
    await authService.login(email, password); // 검증 실패 시 throw
    setStatus('authenticated');
  }, []);

  const startGuest = useCallback(() => {
    authService.startGuest();
    setStatus('guest');
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setStatus('anonymous');
  }, []);

  return (
    <AuthContext.Provider
      value={{ status, isGuest: status === 'guest', login, startGuest, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  // 예외 처리: Provider 밖에서 호출
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 사용할 수 있어요');
  return ctx;
}
