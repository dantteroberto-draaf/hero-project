# Handoff e Próximos Passos — [Nome Provisório]

> **Objetivo deste documento:** Servir como ponto de partida imediato para a nova sessão remota (acessível do PC e do laptop), consolidando todas as decisões tomadas e listando a ordem exata de execução para construir o MVP.  
> **Documentos da documentação base:**
> 1. [gdd_v0.md](file:///C:/Users/dantt/.gemini/antigravity/brain/9186fb43-21a0-49e5-a7dc-9e93037cafcb/gdd_v0.md) — Game Design Document (conceito, sistemas, retenção, monetização)
> 2. [arquitetura_tecnica_v0.md](file:///C:/Users/dantt/.gemini/antigravity/brain/9186fb43-21a0-49e5-a7dc-9e93037cafcb/arquitetura_tecnica_v0.md) — Arquitetura, Banco Supabase (ER + tabelas) e Fórmulas de Combate/Economia
> 3. **Este arquivo** — Resumo de decisões e roteiro de desenvolvimento

---

## 1. Resumo Consolidado das Escolhas Feitas

| Tema | Decisão Fechada |
| :--- | :--- |
| **Inspiração e Posicionamento** | Sucessor espiritual brasileiro de *Hero Zero* (cujos servidores BR encerraram em nov/2026), pensado para sessões curtas no celular, competição justa e identidade nacional. |
| **Tom e Temática** | **Sátira cômica brasileira**: itens, títulos, missões e vilões bem-humorados baseados no **folclore brasileiro** e cenários inspirados em regiões/bairros do Brasil (com possibilidade de expandir para outras regiões no futuro). |
| **Direção de Arte** | **HQ / Quadrinhos Pop** (contornos pretos marcantes, cores vibrantes, sombras chapadas, onomatopeias em combate). |
| **Nome Oficial** | *Em aberto* (não bloqueia o início do código — usar slug provisório no repositório). |
| **Plataformas e Fluxo de Teste** | **Orientação horizontal (landscape 16:9, estilo *Hero Zero*)** para **Mobile** (via Capacitor) e **Web** usando o mesmo código responsivo. O dev não possui celular Android, então todo o desenvolvimento inicial precisa ser **100% testável no navegador do PC**. |
| **Stack Tecnológica** | **Frontend:** React + TypeScript + Tailwind CSS + Vite + **Capacitor** (empacotamento mobile futuro).<br>**Backend:** API autoritativa em **Node.js + TypeScript** (Fastify).<br>**Dados/Auth/Storage:** **Supabase** (PostgreSQL + Auth + Storage).<br>**Estrutura:** Monorepo (`apps/mobile-web`, `apps/api`, `packages/shared`, `supabase/migrations`). |
| **Atributos do Herói** | **Força** (dano), **Resistência** (HP e mitigação), **Malandragem** (crítico e esquiva) e **Sorte** (efeito especial em combate + qualidade de drops). |
| **Regra Chave de Combate** | Combate assíncrono 100% calculado no servidor. **Força** e **Resistência** escalam por valor bruto/mitigação, enquanto **Malandragem** e **Sorte** são calculadas **comparativamente contra o adversário** (razão relativa Atacante vs. Defensor com suavização `+50` e `clamp`). |
| **Moedas** | **Pilas** (moeda comum) e **Churros** (moeda premium). |
| **Recarga de Recursos** | Regeneração preguiçosa (por timestamp no servidor). Jogador pode comprar recarga instantânea de **Energia** (missões) e **Coragem** (duelos) até **2 vezes por dia** usando **Pilas** (custo escalonado). |
| **Energéticos (Boosters)** | 3 categorias (**Habilidades**, **Coragem**, **Energia**) × 3 tiers (**+10%**, **+15%** em **Pilas**; **+20%** em **Churros** a custo acessível). Máximo 1 ativo por categoria. |
| **Diferenciais Visuais** | Trajes inspirados em super-heróis reais + cultura brasileira, sistema de **Transmog**, **poses selecionáveis no menu** que refletem dinamicamente os itens equipados (SVG modular na Fase 1 → Rive na Fase 2+) e **Gerador de Capa de HQ** compartilhável. |
| **Mecânicas Sociais/Retenção** | Times com base coletiva e **Disputa de Territórios**, **Ameaças Nacionais** (chefão mundial semanal cooperativo), **Revanche** em duelos, **Ligas Mensais** e **Patrulha do Dia**. |
| **Monetização e Compliance** | **Zero *loot boxes* / caixas surpresa pagas** (conformidade total com o ECA Digital — Lei nº 15.211/2025). Receita via **Passe de Temporada** (recompensas 100% visíveis), **cosméticos diretos** (poses, trajes, molduras), **VIP de qualidade de vida** e **Energéticos Tier 3** acessíveis. |

---

## 2. Próximos Passos para Iniciar o Desenvolvimento (Roteiro Ordenado)

### Passo 0 — Setup Remoto (Antes de codar na nova sessão)
1. **Criar um repositório Git privado** (GitHub/GitLab) para trabalhar de forma sincronizada entre o PC e o laptop.
2. **Copiar os 3 arquivos de documentação** (`gdd_v0.md`, `arquitetura_tecnica_v0.md`, `handoff_proximos_passos.md`) para uma pasta `/docs` na raiz do repositório.
3. **Criar um projeto gratuito no Supabase** (anotar `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` para usar em `.env`, nunca commitados no Git).

---

### Passo 1 — Bootstrap do Monorepo TypeScript
* Inicializar workspaces (`npm` ou `pnpm` workspaces) com:
  * `packages/shared`: tipos compartilhados (`Hero`, `ItemTemplate`, `DuelLog`, `Booster`, etc.) e constantes.
  * `apps/api`: servidor **Fastify + TypeScript** com validação (Zod) e cliente Supabase (Service Role).
  * `apps/mobile-web`: **Vite + React + TypeScript + Tailwind CSS** configurado com container **horizontal/landscape (16:9, estilo *Hero Zero*)** testável no navegador + configuração inicial do **Capacitor**.

---

### Passo 2 — Banco de Dados (Migrations SQL no Supabase)
Criar a migration inicial (`supabase/migrations/001_initial_schema.sql`) com:
* Tabelas do MVP: `heroes`, `poses`, `hero_poses`, `item_templates`, `hero_inventory`, `mission_templates`, `active_missions`, `active_trainings`, `hero_boosters`, `duels` (e `teams` já reservada).
* Políticas básicas de **RLS (Row Level Security)** no Supabase protegendo as tabelas contra escrita direta pelo cliente.
* **Seed inicial (`002_seed_mvp.sql`):**
  * 2 poses iniciais (*Mãos na Cintura* e *Braços Cruzados*);
  * 1 região brasileira inicial (ex.: *Subúrbio Tranquilo*) com 6–8 missões cômicas (tempo e combate contra vilões folclóricos);
  * 12–15 itens cômicos iniciais distribuídos pelos 6 slots de equipamento.

---

### Passo 3 — Motor de Regras e Combate (`packages/shared` + Testes Unitários)
Implementar e cobrir com testes unitários (Vitest):
* Curva de XP e subida de nível (`levelUp`).
* Cálculo preguiçoso de regeneração de Energia e Coragem (considerando Energéticos ativos e consolidação ao trocar/expirar).
* Custo de treino e custo das 2 recargas diárias com Pilas.
* **Motor de combate determinístico** (HP, dano, mitigação de Resistência, cálculo relativo de Malandragem e Sorte, multiplicador do Energético de Habilidades e geração do `combat_log` turno a turno).

---

### Passo 4 — API Autoritativa (Endpoints do MVP)
Construir as rotas autenticadas (validando JWT do Supabase):
* `GET /me/hero` e `POST /me/hero` (criar herói + consolidar regen de recursos).
* `GET /missions`, `POST /missions/start`, `POST /missions/claim`.
* `POST /resources/refill` (recarga instantânea de Energia ou Coragem com Pilas, máx. 2/dia).
* `POST /training/start`, `POST /training/claim`.
* `GET /boosters`, `POST /boosters/activate` (Habilidades, Coragem, Energia — Tiers 1, 2 e 3).
* `GET /inventory`, `POST /inventory/equip`, `POST /inventory/transmog`, `POST /hero/pose`.
* `GET /duels/opponents`, `POST /duels/attack`, `GET /rankings/players`.

---

### Passo 5 — Interface Horizontal Jogável no Navegador
Montar o app React em estética **HQ / Quadrinhos Pop** (bordas pretas, sombras sólidas deslocadas, cores vibrantes) e **orientação horizontal (landscape 16:9, estilo *Hero Zero*)**:
* Personagem no **centro da cena ilustrada** com painéis flutuantes translúcidos por cima, HUD superior flutuante e **dock inferior de ícones circulares** (`Herói`, `Dona Márcia`, `Duelos`, `Missões`, `Treino`, `Energéticos`, `Ranking`).
* Treinos consomem **Energia de Treino** (`10`/dia, sem custo de Pilas) e a aba **Lojinha da Dona Márcia** traz 9 ofertas aleatórias com refresh grátis `1x/dia` ou imediato por `2` Churros.
* Componente `<HeroCanvas />` com 2 poses em SVG modular que já reflete os itens equipados/transmog.
* Telas funcionais conectadas à API real (com timers regressivos ao vivo e visualizador de duelo turno a turno com onomatopeias de HQ).

---

### Passo 6 — Próximas Fases (Pós-MVP)
* **Fase 2:** Times + Ranking de Times, Revanche em Duelos, Patrulha do Dia e **Gerador de Capa de HQ** compartilhável.
* **Fase 3:** Ameaças Nacionais (chefão semanal), Disputa de Territórios, Ligas Sazonais, Passe de Temporada e loja cosmética.
* **Fase 4:** Migração do `<HeroCanvas />` para **Rive** (rigging 2D completo) e build Android/iOS via **Capacitor**.

---

## 3. Prompt Pronto para Colar na Nova Sessão Remota

Quando abrir a nova sessão remota com o repositório já contendo a pasta `/docs`, você pode começar enviando algo como:

> *"Leia os 3 documentos em `/docs` (`gdd_v0.md`, `arquitetura_tecnica_v0.md` e `handoff_proximos_passos.md`). Vamos iniciar o desenvolvimento do MVP seguindo o roteiro de próximos passos, começando pelo Passo 1 (estrutura do monorepo TypeScript com `apps/mobile-web`, `apps/api`, `packages/shared` e `supabase/migrations`)."*
