import { LogIn, Sparkles, UserPlus, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { HeroCanvas } from '../components/HeroCanvas';
import { useApiHealth } from '../hooks/useApiHealth';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseClientConfigured } from '../services/supabase';

const PREVIEW_AVATAR = {
  skinTone: '#f1c27d',
  hairStyle: 'curto_classico',
  hairColor: '#1f2937',
  faceStyle: 'confiante',
  suitPrimaryColor: '#2563eb',
  suitSecondaryColor: '#facc15',
};

export function AuthGatePage() {
  const { data: health, isError, isLoading } = useApiHealth();
  const { signInDev, signInWithEmail, signUpWithEmail } = useAuth();

  const [devHandle, setDevHandle] = useState('heroi_local');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSupabaseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      if (authMode === 'login') {
        await signInWithEmail(email, password);
      } else {
        const msg = await signUpWithEmail(email, password);
        if (msg) setFeedback(msg);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hq-halftone grid h-full w-full grid-cols-12 gap-4 p-5">
      {/* Left: Brand & Hero Showcase */}
      <div className="hq-card col-span-6 flex flex-col items-center justify-between bg-gradient-to-b from-blue-600 via-sky-500 to-amber-200 p-5 text-white">
        <div className="flex w-full items-center justify-between">
          <span className="rounded-full border-2 border-slate-950 bg-yellow-400 px-3 py-0.5 text-[11px] font-extrabold uppercase text-slate-950">
            Edição MVP • 16:9
          </span>
          <span className="flex items-center gap-1.5 rounded-full border-2 border-slate-950 bg-slate-900 px-2.5 py-0.5 text-[10px] font-extrabold">
            <span
              className={`h-2 w-2 rounded-full ${
                isLoading ? 'bg-yellow-400' : isError ? 'bg-red-500' : 'bg-emerald-400'
              }`}
            />
            {isLoading
              ? 'Verificando API...'
              : isError
                ? 'API Offline (:3333)'
                : health?.devAuthMode
                  ? 'API Online (Modo Dev)'
                  : 'API Online (Supabase)'}
          </span>
        </div>

        <div className="flex flex-col items-center">
          <h1 className="hq-title text-center text-5xl leading-none text-yellow-300 drop-shadow-[3px_3px_0_#111827] sm:text-6xl">
            Hero Project
          </h1>
          <p className="mt-1 text-center text-xs font-extrabold text-white drop-shadow-[1px_1px_0_#111827]">
            Sátira heroica brasileira • Missões, Treinos, Transmog & Duelos PvP
          </p>
          <HeroCanvas
            poseId="maos_na_cintura"
            avatarConfig={PREVIEW_AVATAR}
            visualItems={[]}
            className="mt-3 h-48 w-40 sm:h-56 sm:w-48"
          />
        </div>

        <div className="rounded-lg border-2 border-slate-950 bg-slate-900/90 px-3 py-1.5 text-[11px] font-bold text-yellow-200">
          Dica: jogue na horizontal para a melhor experiência estilo Hero Zero!
        </div>
      </div>

      {/* Right: Auth Panel */}
      <div className="hq-card col-span-6 flex flex-col justify-center gap-4 bg-[#fffdf5] p-6">
        {isError && (
          <div className="rounded-lg border-2 border-red-700 bg-red-100 p-3 text-xs font-bold text-red-900">
            Não foi possível conectar à API em <code>localhost:3333</code>. Suba tudo com{' '}
            <code>npm run dev</code> na raiz do projeto.
          </div>
        )}

        {/* Local Dev Login (shown automatically when API reports devAuthMode) */}
        {health?.devAuthMode && (
          <div className="hq-card-sm bg-yellow-100 p-4">
            <div className="mb-2 flex items-center gap-1.5">
              <Zap className="h-5 w-5 fill-yellow-400 text-slate-900" />
              <h2 className="hq-title text-2xl text-slate-900">Entrada Rápida (Modo Dev Local)</h2>
            </div>
            <p className="mb-3 text-xs font-semibold text-slate-700">
              API em memória com 3 rivais prontos para duelo. Não precisa configurar Supabase agora!
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={devHandle}
                onChange={(e) => setDevHandle(e.target.value)}
                placeholder="identificador_dev"
                className="flex-1 rounded-lg border-2 border-slate-900 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => signInDev(devHandle)}
                className="hq-button flex cursor-pointer items-center gap-1.5 bg-emerald-500 px-4 py-2 text-xs text-white"
              >
                <Sparkles className="h-4 w-4" />
                Entrar Agora
              </button>
            </div>
          </div>
        )}

        {/* Supabase Auth form when configured */}
        {isSupabaseClientConfigured ? (
          <form onSubmit={(e) => void handleSupabaseSubmit(e)} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="hq-title text-2xl text-slate-900">
                {authMode === 'login' ? 'Entrar com Conta' : 'Criar Conta'}
              </h2>
              <button
                type="button"
                onClick={() => setAuthMode((m) => (m === 'login' ? 'signup' : 'login'))}
                className="cursor-pointer text-xs font-extrabold text-blue-700 underline"
              >
                {authMode === 'login' ? 'Quero me cadastrar' : 'Já tenho conta'}
              </button>
            </div>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full rounded-lg border-2 border-slate-900 bg-white px-3 py-2 text-xs font-bold"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha (mín. 6 caracteres)"
              className="w-full rounded-lg border-2 border-slate-900 bg-white px-3 py-2 text-xs font-bold"
            />

            {errorMsg && (
              <div className="rounded-lg border-2 border-red-600 bg-red-100 px-3 py-2 text-xs font-bold text-red-900">
                {errorMsg}
              </div>
            )}
            {feedback && (
              <div className="rounded-lg border-2 border-emerald-600 bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-900">
                {feedback}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="hq-button flex w-full cursor-pointer items-center justify-center gap-1.5 bg-blue-600 py-2.5 text-sm text-white disabled:opacity-60"
            >
              {authMode === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" /> Entrar
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" /> Criar Conta
                </>
              )}
            </button>
          </form>
        ) : (
          !health?.devAuthMode && (
            <div className="rounded-lg border-2 border-slate-900 bg-slate-100 p-4 text-xs font-bold text-slate-700">
              Aguardando conexão com a API ou configuração das variáveis do Supabase em{' '}
              <code>apps/mobile-web/.env</code> e <code>apps/api/.env</code>.
            </div>
          )
        )}
      </div>
    </div>
  );
}
