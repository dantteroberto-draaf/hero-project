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
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(DEV_TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [mode, setMode] = useState<'none' | 'dev' | 'supabase'>(() =>
    token?.startsWith('dev:') ? 'dev' : 'none',
  );
  const [userLabel, setUserLabel] = useState<string | null>(() =>
    token?.startsWith('dev:') ? token.slice(4) : null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseClientConfigured);

  useEffect(() => {
    if (!isSupabaseClientConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        setToken(data.session.access_token);
        setMode('supabase');
        setUserLabel(data.session.user.email ?? data.session.user.id);
      }
      setIsLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) {
        setToken(session.access_token);
        setMode('supabase');
        setUserLabel(session.user.email ?? session.user.id);
      } else {
        const storedDev = localStorage.getItem(DEV_TOKEN_STORAGE_KEY);
        if (!storedDev) {
          setToken(null);
          setMode('none');
          setUserLabel(null);
        }
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signInDev = useCallback(
    (handle = 'heroi_local') => {
      const slug = sanitizeDevHandle(handle);
      const devToken = `dev:${slug}`;
      try {
        localStorage.setItem(DEV_TOKEN_STORAGE_KEY, devToken);
      } catch {
        // ignora storage bloqueado
      }
      queryClient.clear();
      setToken(devToken);
      setMode('dev');
      setUserLabel(slug);
    },
    [queryClient],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        throw new Error('Supabase Auth não configurado no frontend.');
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      queryClient.clear();
    },
    [queryClient],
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
      queryClient.clear();
      return null;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    try {
      localStorage.removeItem(DEV_TOKEN_STORAGE_KEY);
    } catch {
      // ignora
    }
    if (mode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    }
    queryClient.clear();
    setToken(null);
    setMode('none');
    setUserLabel(null);
  }, [mode, queryClient]);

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
