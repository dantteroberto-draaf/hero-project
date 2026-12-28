import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useApiHealth } from './useApiHealth';
import { isSupabaseClientConfigured, supabase } from '../services/supabase';

const DEV_TOKEN_STORAGE_KEY = 'hero_project_dev_token';

export interface AuthContextValue {
  token: string | null;
  mode: 'none' | 'dev' | 'supabase';
  userLabel: string | null;
  isLoading: boolean;
  signInDev: (handle?: string) => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeDevHandle(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
  return clean || 'heroi_local';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // A API diz em que modo está; o login do outro modo fica guardado, mas não é usado
  const { data: health, isFetched: isHealthChecked } = useApiHealth();
  const [devToken, setDevToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(DEV_TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [isSessionPending, setIsSessionPending] = useState<boolean>(isSupabaseClientConfigured);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setIsSessionPending(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const isDevApi = health?.devAuthMode === true;
  const isSupabaseApi = health?.devAuthMode === false;
  const token = isDevApi ? devToken : isSupabaseApi ? (session?.access_token ?? null) : null;
  const mode: AuthContextValue['mode'] = !token ? 'none' : isDevApi ? 'dev' : 'supabase';
  const userLabel = !token
    ? null
    : isDevApi
      ? token.replace(/^dev:/, '')
      : (session?.user.email ?? session?.user.id ?? null);
  const isLoading = !isHealthChecked || (isSupabaseApi && isSessionPending);

  /** Troca de conta: descarta os dados do jogo, mas mantém o modo da API já conhecido. */
  const forgetGameData = useCallback(() => {
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'api-health' });
  }, [queryClient]);

  const signInDev = useCallback(
    (handle = 'heroi_local') => {
      const slug = sanitizeDevHandle(handle);
      const newToken = `dev:${slug}`;
      try {
        localStorage.setItem(DEV_TOKEN_STORAGE_KEY, newToken);
      } catch {
        // ignora storage bloqueado
      }
      forgetGameData();
      setDevToken(newToken);
    },
    [forgetGameData],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        throw new Error('Supabase Auth não configurado no frontend.');
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      forgetGameData();
    },
    [forgetGameData],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        throw new Error('Supabase Auth não configurado no frontend.');
      }
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw new Error(error.message);
      if (!data.session) {
        return 'Conta criada! Confirme seu e-mail para entrar.';
      }
      forgetGameData();
      return null;
    },
    [forgetGameData],
  );

  const signOut = useCallback(async () => {
    if (mode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    } else {
      try {
        localStorage.removeItem(DEV_TOKEN_STORAGE_KEY);
      } catch {
        // ignora storage bloqueado
      }
      setDevToken(null);
    }
    forgetGameData();
  }, [mode, forgetGameData]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      mode,
      userLabel,
      isLoading,
      signInDev,
      signInWithEmail,
      signUpWithEmail,
      signOut,
    }),
    [token, mode, userLabel, isLoading, signInDev, signInWithEmail, signUpWithEmail, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
