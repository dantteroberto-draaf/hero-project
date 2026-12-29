# Supabase — Migrations SQL

Esta pasta guarda as migrations versionadas do banco PostgreSQL no Supabase.

## Migrations disponíveis (Passo 2)
- `migrations/001_initial_schema.sql`: cria as 11 tabelas do MVP (`poses`, `teams`, `heroes`, `hero_poses`, `item_templates`, `hero_inventory`, `mission_templates`, `active_missions`, `active_trainings`, `hero_boosters`, `duels`), triggers `updated_at`, índices, **Row Level Security (RLS)** e revogação de escrita direta (`INSERT`/`UPDATE`/`DELETE`) para `anon` e `authenticated`.
- `migrations/002_seed_mvp.sql`: seed inicial idempotente (`ON CONFLICT ... DO UPDATE`) com:
  - 2 poses iniciais (`maos_na_cintura`, `bracos_cruzados`);
  - 1 região brasileira (*Subúrbio Tranquilo*) com 7 missões cômicas (4 de tempo + 3 de combate contra vilões folclóricos);
  - 15 itens cômicos iniciais distribuídos pelos 6 slots de equipamento (`head`, `cape`, `chest`, `weapon`, `legs`, `boots`; a migration 009 troca `chest`/`legs` por `suit`/`belt`).
- `migrations/003_training_energy_and_shop.sql`: adiciona `training_energy` (`0–10`) e `shop_free_refresh_used_at` em `heroes`, além da tabela `hero_shop_offers` (grade 3×3 da *Lojinha da Dona Márcia*) com RLS e escrita restrita ao servidor.
- `migrations/004_item_sell_price.sql`: adiciona `sell_price_pilas` em `hero_inventory` para armazenar o valor de venda (60%–80%) calculado na aquisição.
- `migrations/005_regions_and_no_item_levels.sql`: remove requisitos de nível de itens/missões iniciais e adiciona as missões das regiões de nível `10`, `20`, `30`, `40` e `50`.
- `migrations/006_teams_system.sql`, `007_phase2_social_retention.sql` e `008_hero_poses_catalog.sql`: times, patrulha/mensagens e catálogo de poses.
- `migrations/009_suits_and_belts.sql`: troca os slots `chest` → `suit` (Traje) e `legs` → `belt` (Cinto), cadastra 6 trajes e 6 cintos e converte os itens antigos dos jogadores e da loja para o equivalente novo.
- `migrations/010_classic_pose.sql`: pose clássica 3/4 (`postura_lateral`).
- `migrations/011_parody_items.sql`: 18 itens paródia.
- `migrations/012_achievements.sql`, `013_pets.sql` e `014_team_battle_rules.sql`: conquistas, acompanhantes e regras dos combates de time.
- `migrations/016_hero_kit_items.sql`: linha genérica de herói, com 5 máscaras, 5 trajes, 5 botas e 5 capas.

A API desta versão depende das migrations `010` a `014`.

## Como aplicar
1. **Via Supabase CLI:**
   ```bash
   supabase link --project-ref <SEU_PROJECT_REF>
   supabase db push
   ```
2. **Via SQL Editor (painel web do Supabase):**
   Execute os arquivos em ordem numérica (`001_initial_schema.sql` e depois `002_seed_mvp.sql`) no SQL Editor do projeto.
