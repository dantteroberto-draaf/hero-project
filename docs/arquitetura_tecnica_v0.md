# Arquitetura Técnica e Fórmulas v0 — [Nome Provisório]

> **Stack:** React + TypeScript + Tailwind + Capacitor (Front) · Node.js/TypeScript (API Autoritativa) · Supabase (PostgreSQL + Auth + Storage)  
> **Direção de Arte:** HQ / Quadrinhos Pop  
> **Atributos:** Força · Resistência · Malandragem · Sorte  
> **Moedas:** Pilas (comum) · Churros (premium)

---

## 1. Arquitetura Geral (Servidor Autoritativo)

Em RPGs assíncronos com ranking e timers, o cliente (navegador/app) **nunca decide resultados**. Ele apenas solicita ações e renderiza a resposta validada pelo servidor.

```mermaid
flowchart LR
    Client["App Mobile (Capacitor) / Web (React + TS)"] -->|HTTPS + JWT Supabase| API["API Node.js / TypeScript (Regras de Jogo)"]
    Client -->|Login / Sessão| Auth["Supabase Auth"]
    Client -->|Assets / Capas HQ| Storage["Supabase Storage"]
    API -->|Service Role / SQL| DB["Supabase PostgreSQL"]
```

### Divisão de responsabilidades
* **Supabase Auth:** Cadastro, login (e-mail/senha, Google) e emissão do JWT.
* **Supabase PostgreSQL:** Persistência de heróis, inventário, missões, treinos, duelos, rankings e times. Com **RLS (Row Level Security)** ativado: o cliente pode até fazer leituras simples (ou passar tudo pela API), mas **escritas de progresso, moedas, XP e combate passam 100% pela API Node.js**.
* **API Node.js / TypeScript (Fastify ou Express):**
  * Valida o JWT do Supabase em cada requisição.
  * Calcula regeneração de energia/coragem com base no relógio do servidor (`NOW()`).
  * Inicia e finaliza missões e treinos.
  * Executa o motor de combate determinístico nos duelos e retorna o `combat_log` pronto para animação.
* **Supabase Storage:** Armazena sprites/vetores dos itens, arquivos `.riv` (Rive) das poses e eventuais Capas de HQ geradas.

---

## 2. Modelagem do Banco de Dados (PostgreSQL / Supabase)

```mermaid
erDiagram
    HEROES ||--o{ HERO_INVENTORY : possui
    ITEM_TEMPLATES ||--o{ HERO_INVENTORY : define
    HEROES ||--o{ HERO_POSES : desbloqueia
    POSES ||--o{ HERO_POSES : define
    HEROES ||--o{ ACTIVE_MISSIONS : executa
    MISSION_TEMPLATES ||--o{ ACTIVE_MISSIONS : instancia
    HEROES ||--o{ ACTIVE_TRAININGS : faz
    HEROES ||--o{ HERO_BOOSTERS : ativa
    HEROES ||--o{ DUELS : ataca
    HEROES ||--o{ DUELS : defende
    TEAMS ||--o{ HEROES : agrupa
```

### Tabelas principais do MVP

#### `heroes`
Armazena o estado principal do jogador.
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID do herói |
| `user_id` | `uuid` (UK, FK `auth.users`) | Dono da conta no Supabase Auth |
| `name` | `text` (UK) | Nome do super-herói |
| `title` | `text` | Título cômico equipado (ex.: *"Terror do Boleto"*) |
| `level` | `int` | Nível atual (inicia em 1) |
| `xp` | `bigint` | XP acumulado no nível atual |
| `pilas` | `bigint` | Moeda comum |
| `churros` | `int` | Moeda premium |
| `honor` | `int` | Pontuação PvP / Liga (inicia em 1000) |
| `energy` | `int` | Energia atual (para missões) |
| `energy_updated_at` | `timestamptz` | Último cálculo de regeneração de energia |
| `daily_energy_refills` | `int` | Recargas de energia compradas hoje (máx. 2/dia) |
| `courage` | `int` | Coragem atual (para duelos PvP) |
| `courage_updated_at` | `timestamptz` | Último cálculo de regeneração de coragem |
| `daily_courage_refills` | `int` | Recargas de coragem compradas hoje (máx. 2/dia) |
| `daily_refills_reset_at` | `date` | Data (BRT) do último reset de recargas diárias |
| `stat_forca` | `int` | Atributo base **Força** |
| `stat_resistencia` | `int` | Atributo base **Resistência** |
| `stat_malandragem` | `int` | Atributo base **Malandragem** |
| `stat_sorte` | `int` | Atributo base **Sorte** |
| `active_pose_id` | `text` (FK `poses`) | Pose exibida no menu e na Capa de HQ |
| `avatar_config` | `jsonb` | Cor de pele, cabelo, rosto, cor base do uniforme |
| `team_id` | `uuid` (nullable, FK `teams`) | Time atual (preparado para Fase 2) |

#### `item_templates` e `hero_inventory`
* **`item_templates`:** Catálogo estático de itens (`id`, `name`, `flavor_text`, `slot`, `rarity`, `min_level`, `asset_key`, `base_forca`, `base_resistencia`, `base_malandragem`, `base_sorte`, `special_effect_key`).
  * `slot`: `'head' | 'cape' | 'chest' | 'weapon' | 'legs' | 'boots'`
  * `rarity`: `'comum' | 'raro' | 'epico' | 'lendario'`
* **`hero_inventory`:** Instâncias pertencentes ao herói (`id`, `hero_id`, `template_id`, `item_level`, `bonus_stats jsonb`, `is_equipped boolean`, `is_transmog boolean`, `acquired_at`).
  * Separar `is_equipped` (dá status) de `is_transmog` (define visual) já deixa o sistema cosmético pronto desde o dia 1.

#### `poses` e `hero_poses`
* **`poses`:** Catálogo de poses (`id`, `name`, `rive_state_name`, `unlock_source`).
* **`hero_poses`:** Quais poses o herói já desbloqueou (`hero_id`, `pose_id`, `unlocked_at`).

#### `mission_templates` e `active_missions`
* **`mission_templates`:** Missões por região (`id`, `region_id`, `title`, `description`, `type` [`'timed' | 'combat'`], `energy_cost`, `duration_seconds`, `min_level`, `base_xp`, `base_pilas`, `enemy_config jsonb`).
* **`active_missions`:** Missão em andamento (`id`, `hero_id`, `template_id`, `started_at`, `ends_at`, `status` [`'running' | 'claimed' | 'cancelled'`], `reward_preview jsonb`).
  * **Segurança:** O endpoint `POST /missions/claim` só libera a recompensa se `NOW() >= ends_at`.

#### `active_trainings`
* `id`, `hero_id`, `stat_target` (`'forca' | 'resistencia' | 'malandragem' | 'sorte'`), `started_at`, `ends_at`, `status`.
* Também controlamos `daily_training_used` (reseta às 00h BRT) para manter o teto diário equilibrado entre F2P e pagantes.

#### `hero_boosters` (Energéticos)
* `id`, `hero_id` (FK `heroes`), `booster_type` (`'skills' | 'courage' | 'energy'`), `tier` (`1 | 2 | 3`), `bonus_percent` (`10 | 15 | 20`), `expires_at timestamptz`.
* **Constraint:** `UNIQUE (hero_id, booster_type)` — garante apenas 1 energético ativo por categoria (ao comprar/trocar de tier ou renovar, faz *upsert* atualizando `tier`, `bonus_percent` e `expires_at`).
* **Custo:** Tier 1 e 2 em **Pilas**; Tier 3 em **Churros** (valor baixo e sustentável).

#### `duels`
* `id`, `attacker_id`, `defender_id`, `winner_id`, `honor_delta`, `pilas_reward`, `is_revenge boolean`, `revenge_expires_at timestamptz`, `combat_log jsonb`, `created_at`.

#### `teams` (esquema leve já reservado para Fase 2)
* `id`, `name`, `motto`, `emblem_config jsonb`, `leader_id`, `treasury_pilas`, `upgrade_xp_level`, `upgrade_capacity_level`, `created_at`.

---

## 3. Fórmulas Matemáticas do Jogo (Balanceamento v0)

Todas essas fórmulas podem viver em um pacote compartilhado (`packages/shared`) para facilitar testes unitários e simulações de balanceamento.

### 3.1. Curva de Experiência (XP por Nível)
Progressão rápida nos primeiros níveis (para prender o jogador nos primeiros 15 minutos) e crescente de forma suave depois:

$$\text{XP}_{\text{próximo}}(L) = \lfloor 100 \times L^{1.55} \rfloor$$

* Nível 1 → 2: **100 XP**
* Nível 5 → 6: **1.211 XP**
* Nível 10 → 11: **3.548 XP**
* Nível 20 → 21: **10.396 XP**

### 3.2. Regeneração Preguiçosa (Lazy Regeneration) de Energia e Coragem
Não precisamos de *cron jobs* atualizando o banco a cada minuto. Sempre que o jogador consulta o perfil ou inicia uma ação, o servidor calcula:

$$\text{Energia}_{\text{atual}} = \min\left(\text{Energia}_{\text{máx}},\ \text{Energia}_{\text{salva}} + \left\lfloor \frac{\text{agora} - \text{updated\_at}}{\text{intervalo\_regen}} \right\rfloor\right)$$

* **Energia (Missões):** Máximo `100`, regenera `1` a cada `6 minutos` (10/hora, enche em 10h). Com **Energético de Energia** ativo (+10% / +15% / +20%), o intervalo reduz proporcionalmente:
  $$\text{Intervalo}_{\text{efetivo}} = \frac{\text{Intervalo}_{\text{base}}}{1 + \text{bonus\_percent}/100}$$
* **Coragem (Duelos):** Máximo `100`, custo `20` por duelo, regenera `1` a cada `5 minutos` (1 duelo grátis a cada ~1h40). Aplica a mesma redução proporcional quando o **Energético de Coragem** está ativo.
  *(Importante: ao ativar ou expirar um energético de regeneração, o servidor primeiro consolida a energia/coragem acumulada até aquele instante e atualiza `updated_at`, evitando distorções retroativas).*
* **Recarga Instantânea com Pilas:** O jogador pode recarregar instantaneamente a Energia ou a Coragem até **2 vezes por dia** (reset às 00h BRT) gastando **Pilas**, escalando levemente com o nível do herói:
  $$\text{CustoRecarga}(L, r) = \lfloor 50 \times L^{1.2} \times (1 + 0.5 \times r) \rfloor$$
  *(onde $r = 0$ na 1ª recarga do dia e $r = 1$ na 2ª recarga — garante que a 2ª custe 50% mais que a 1ª e sirva como bom sumidouro de Pilas na economia).*

### 3.3. Custo de Treino de Atributos
Quanto maior o atributo atual $S$, mais Pilas custa subir +1 ponto (mantendo a economia saudável):

$$\text{Custo}_{\text{pilas}}(S) = \lfloor 15 \times S^{1.35} \rfloor$$

### 3.4. Motor de Combate Assíncrono (Duelos e Vilões)
Para cada combatente, somamos atributos base + bônus dos itens equipados (`Força`, `Resistência`, `Malandragem`, `Sorte`) e aplicamos o multiplicador do **Energético de Habilidades** caso ativo ($\times 1.10$, $\times 1.15$ ou $\times 1.20$):

1. **Vida Máxima (HP):**
   $$\text{HP} = 100 + (\text{Resistência} \times 12) + (\text{Nível} \times 15)$$
2. **Dano Base por Turno:**
   $$\text{DanoBase} = 10 + (\text{Força} \times 2.2) + \text{DanoArma}$$
   *(com variação aleatória leve de $\pm 10\%$ por golpe para dar emoção).*
3. **Redução de Dano (Defesa por Resistência — com retorno decrescente):**
   $$\text{Mitigação} = \frac{\text{Resistência}_{\text{defensor}}}{\text{Resistência}_{\text{defensor}} + 150 + (10 \times \text{Nível}_{\text{atacante}})}$$
   *(Nunca chega a 100%, evitando combates infinitos; fica naturalmente entre 5% e ~60%).*
4. **Chance de Crítico e Esquiva (Malandragem — cálculo relativo Atacante vs. Defensor):**
   Em vez de depender apenas do valor bruto, `Malandragem` é comparada diretamente contra a `Malandragem` do adversário (com constante de suavização `+50` para evitar distorções nos níveis iniciais):
   $$\text{ChanceCrit} = \text{clamp}\left(0.05,\ 0.45,\ 0.15 \times \frac{M_{\text{atk}} + 50}{M_{\text{def}} + 50}\right)$$
   $$\text{ChanceEsquiva} = \text{clamp}\left(0.03,\ 0.35,\ 0.12 \times \frac{M_{\text{def}} + 50}{M_{\text{atk}} + 50}\right)$$
   * *Na prática:* se ambos tiverem Malandragem igual (mesmo que muito alta, ex.: 5.000 vs. 5.000), a chance fica equilibrada em **15% de crítico** e **12% de esquiva** — garantindo que um jogador com muita Malandragem ainda possa levar crítico de outro jogador igualmente malandro.
   * Golpe crítico multiplica o dano por `1.6x` e exibe onomatopeia de HQ na tela.
5. **Efeito Especial / "Golpe de Sorte" (Sorte — cálculo relativo Atacante vs. Defensor):**
   Nos combates (duelos e vilões), a `Sorte` do atacante também disputa contra a `Sorte` do defensor:
   $$\text{ChanceSorte} = \text{clamp}\left(0.05,\ 0.40,\ 0.14 \times \frac{S_{\text{atk}} + 50}{S_{\text{def}} + 50}\right)$$
   * Quando ativa no turno, dispara um efeito temático do item equipado (ex.: *+25% de dano extra*, *recuperar 8% do HP* ou *ignorar parte da Resistência*).
   * Fora de combate (drops de missões PvE), a `Sorte` usa uma curva suave em relação ao nível da missão para melhorar a qualidade das recompensas.
6. **Limite de turnos:** Máximo de `25 turnos` (se empatar, vence quem tiver maior % de HP restante).

### 3.5. Pontos de Honra (Elo simplificado) e Revanche
Baseado na diferença de Honra entre atacante e defensor (fórmula Elo com fator $K = 24$):
* Vencer alguém mais forte dá até **+35 de Honra**; vencer alguém muito mais fraco dá **+4 a +8**.
* **Bônus de Revanche:** Devolver uma derrota dentro de 24h concede **+25% de Honra e Pilas** extras.

---

## 4. Estratégia Técnica de Poses + Itens (HQ Pop)

Para você conseguir desenvolver sem travar na parte artística:

1. **Contrato de Componente Único no React:**
   ```tsx
   <HeroCanvas
     poseId="maos_na_cintura"
     avatarConfig={hero.avatar_config}
     visualItems={resolvedTransmogOrEquippedItems}
   />
   ```
2. **Fase 1 (MVP rápido — Camadas SVG/PNG):**
   * Criamos 2 poses iniciais em vetor limpo (estilo HQ Pop).
   * Cada slot (`head`, `cape`, `chest`, `weapon`, `legs`, `boots`) renderiza como camada posicionada por âncoras. Isso permite testar **todo o sistema de inventário, transmog e Capa de HQ** imediatamente.
3. **Fase 2+ (Upgrade para Rive):**
   * Substituímos apenas o miolo de `<HeroCanvas />` pelo runtime `@rive-app/react-canvas` com rigging 2D. O restante do jogo (API, banco, inventário, poses) **não muda nada**.

---

## 5. Estrutura de Pastas Sugerida (Monorepo TypeScript)

```text
projeto-heroi-br/
├── apps/
│   ├── mobile-web/          # React + Vite + Tailwind + Capacitor (testável no browser!)
│   │   ├── src/
│   │   │   ├── components/  # HeroCanvas, HQCardGenerator, CombatViewer
│   │   │   ├── pages/       # Home, Missions, Training, Duels, Inventory, Ranking
│   │   │   ├── hooks/       # React Query + Auth Supabase
│   │   │   └── services/    # Chamadas para a API Node
│   │   └── capacitor.config.ts
│   └── api/                 # Node.js + TypeScript (Fastify)
│       └── src/
│           ├── modules/     # auth, heroes, missions, training, duels, inventory
│           ├── engine/      # Motor de combate determinístico e regen
│           └── db/          # Cliente Supabase (Service Role)
├── packages/
│   └── shared/              # Tipos TS, constantes, fórmulas de XP/combate compartilhadas
└── supabase/
    └── migrations/          # SQL versionado das tabelas e políticas RLS
```

> [!TIP]
> **Por que monorepo com `packages/shared`?**  
> Porque você define os tipos (`Hero`, `ItemTemplate`, `DuelLog`, `Mission`) e fórmulas uma única vez em TypeScript e usa com autocomplete tanto no React quanto no Node.js.
