import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import * as authService from '../services/authService';
import type { AuthStatus, SignupInput } from '../services/authService';
import * as userService from '../services/userService';

interface AuthContextValue {
  status: AuthStatus;
  isGuest: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  startGuest: () => void;
  logout: () => void;
  withdrawAccount: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(authService.getStoredStatus);

  const login = useCallback(async (email: string, password: string) => {
    const account = await authService.login(email, password); // 검증 실패 시 throw
    userService.updateProfile({ nickname: account.name });
    setStatus('authenticated');
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    const account = await authService.signup(input); // 검증/중복 실패 시 throw
    userService.updateProfile({ nickname: account.name });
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

  const withdrawAccount = useCallback(async (password: string) => {
    await authService.withdrawAccount(password); // 비밀번호 불일치 시 throw
    setStatus('anonymous');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        status,
        isGuest: status === 'guest',
        login,
        signup,
        startGuest,
        logout,
        withdrawAccount,
      }}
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
