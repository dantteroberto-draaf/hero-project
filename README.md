# Hero Project

Monorepo TypeScript do RPG assíncrono/idle de super-heróis brasileiros em estilo **HQ / Quadrinhos Pop**, jogado em **orientação horizontal (landscape 16:9, estilo *Hero Zero*)**.

## Estrutura do Monorepo

```text
hero-project/
├── apps/
│   ├── mobile-web/          # Vite + React + TypeScript + Tailwind + Capacitor (16:9 horizontal)
│   └── api/                 # Fastify + TypeScript + Zod + Supabase (API autoritativa)
├── packages/
│   └── shared/              # Tipos TS, constantes e motor de regras/combate (@hero/shared)
├── supabase/
│   └── migrations/          # SQL versionado das tabelas, RLS e seed MVP
└── docs/                    # GDD, arquitetura técnica e handoff de próximos passos
```

## Requisitos

- **Node.js** `>= 20` (com **npm workspaces**)

## Como testar agora (Zero Config — só `npm run dev`!)

Você **não precisa configurar o Supabase** para testar o MVP jogável localmente:

```bash
npm install   # (apenas na primeira vez)
npm run dev   # sobe @hero/shared (watch), API (:3333) e Web (:5173)
```

Depois abra `http://localhost:5173`:
- Sem `.env`, a API sobe automaticamente em **Modo Dev Local** (repositório em memória com 3 rivais prontos para duelo e ranking).
- Na tela inicial, clique em **Entrar Agora** (Entrada Rápida), crie seu herói e teste todas as telas horizontais com **personagem centralizado sobre a cena** e **barra inferior de abas (dock circular)**: **Herói** (mochila, slots laterais, poses e transmog), **Lojinha da Dona Márcia** (9 ofertas aleatórias, refresh grátis 1x/dia ou 2 Churros), **Duelos** (visualizador turno a turno com onomatopeias de HQ), **Missões**, **Treino** (consome **Energia de Treino**, zero Pilas!), **Energéticos** e **Ranking**.
- Os dados em memória reiniciam se você reiniciar o servidor da API.

## Como conectar ao Supabase real

Quando quiser persistência real e login com e-mail/senha:
1. Aplique todas as migrations de `supabase/migrations/`, em ordem, no seu projeto Supabase (veja `supabase/README.md`).
2. Copie os arquivos de exemplo e preencha suas credenciais (nunca commite `.env`):
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/mobile-web/.env.example apps/mobile-web/.env
   ```
3. Rode `npm run dev:supabase`.

## Trocar entre local e Supabase

Pare o servidor (`Ctrl+C`) e suba no modo que quiser; o site acompanha a API sozinho:

```bash
npm run dev:local      # memória: 3 rivais, 9.999 Pilas e Churros, dados zeram ao reiniciar
npm run dev:local:60   # igual ao local, mas o herói nasce no nível 60 (acompanhantes e todas as regiões)
npm run dev:supabase   # banco real: login por e-mail, dados persistem (exige as chaves nos .env)
npm run dev            # automático: Supabase se as chaves existirem, local se não
```

## Novidades da expansão pixel art

- **Conquistas** (medalha no topo): 20 conquistas com 4 tiers, prêmios e títulos.
- **Acompanhantes** (botão Bichos na aba Herói): 6 bichos a partir do nível 60, com bônus e efeito em combate.
- **Missão em andamento**: janela central com contagem regressiva; o mapa volta ao concluir ou cancelar.
- **Combates de time**: lutas 1v1 em fila, com resultado no Correio e replay.
- **Cenários**: desenhados por código em `scripts/assets/draw_scenes.py` (`python3 scripts/assets/draw_scenes.py [nome]`, requer Pillow).

> O modo Supabase desta versão exige as migrations `010` a `014`. Aplique-as antes de rodar `npm run dev:supabase`.

## Comandos Principais

```bash
npm run dev         # Sobe shared (watch), api (:3333) e mobile-web (:5173)
npm run build       # Compila shared, api e mobile-web
npm run typecheck   # Verifica tipos TypeScript em todos os pacotes
npm test            # Executa testes unitários e de integração (Vitest)
```

## Roteiro MVP

- [x] **Passo 1:** Bootstrap do monorepo TypeScript e shell horizontal (16:9)
- [x] **Passo 2:** Migrations SQL e seed inicial no Supabase (`supabase/migrations/`)
- [x] **Passo 3:** Motor de regras e combate em `packages/shared` + testes Vitest
- [x] **Passo 4:** Endpoints autoritativos da API (`apps/api`)
- [x] **Passo 5:** Interface horizontal jogável conectada à API + `<HeroCanvas />` modular + `<CombatViewer />`
