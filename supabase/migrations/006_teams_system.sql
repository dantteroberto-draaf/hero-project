-- =============================================================================
-- Hero Project — Migration 006: Sistema Completo de Times (Guildas)
-- - Honra de time + Ranking por honra
-- - Banco de Pilas e Churros
-- - 4 expansões: capacity, mission_rewards (upgrade_xp_level), regen, skills
-- - Cargos: lider, comandante, membro
-- - Convites, Chat da equipe, Combates agendados e Check-in de elegibilidade
-- =============================================================================

BEGIN;

ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS honor int NOT NULL DEFAULT 1000 CHECK (honor >= 0),
  ADD COLUMN IF NOT EXISTS treasury_churros int NOT NULL DEFAULT 0 CHECK (treasury_churros >= 0),
  ADD COLUMN IF NOT EXISTS upgrade_regen_level int NOT NULL DEFAULT 0 CHECK (upgrade_regen_level >= 0),
  ADD COLUMN IF NOT EXISTS upgrade_skills_level int NOT NULL DEFAULT 0 CHECK (upgrade_skills_level >= 0),
  ADD COLUMN IF NOT EXISTS is_open boolean NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_name_lower ON public.teams (lower(name));
CREATE INDEX IF NOT EXISTS idx_teams_honor_desc ON public.teams (honor DESC, created_at ASC);

-- -----------------------------------------------------------------------------
-- 1. Membros de times (um herói pode pertencer a apenas um time por vez)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_members (
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  hero_id uuid NOT NULL UNIQUE REFERENCES public.heroes(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('lider', 'comandante', 'membro')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  donated_pilas bigint NOT NULL DEFAULT 0 CHECK (donated_pilas >= 0),
  donated_churros int NOT NULL DEFAULT 0 CHECK (donated_churros >= 0),
  PRIMARY KEY (team_id, hero_id)
);

CREATE INDEX IF NOT EXISTS idx_team_members_hero ON public.team_members (hero_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team_role ON public.team_members (team_id, role, joined_at ASC);

-- -----------------------------------------------------------------------------
-- 2. Convites de entrada para times
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  invited_hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  invited_by_hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_team_invites_hero_status ON public.team_invites (invited_hero_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_invites_team_status ON public.team_invites (team_id, status, created_at DESC);

-- -----------------------------------------------------------------------------
-- 3. Chat interno da equipe
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  hero_name text NOT NULL,
  hero_role text NOT NULL CHECK (hero_role IN ('lider', 'comandante', 'membro')),
  content text NOT NULL CHECK (char_length(content) >= 1 AND char_length(content) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_team_messages_team_created ON public.team_messages (team_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Combates agendados entre times
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_battles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attacker_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  defender_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  scheduled_by_hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE SET NULL,
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  starts_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'resolved')),
  winner_team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  attacker_honor_delta int NOT NULL DEFAULT 0,
  defender_honor_delta int NOT NULL DEFAULT 0,
  battle_log jsonb,
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_team_battles_status_starts ON public.team_battles (status, starts_at ASC);
CREATE INDEX IF NOT EXISTS idx_team_battles_attacker ON public.team_battles (attacker_team_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_battles_defender ON public.team_battles (defender_team_id, scheduled_at DESC);

-- -----------------------------------------------------------------------------
-- 5. Participantes apresentados (check-in) nos combates de time
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_battle_participants (
  battle_id uuid NOT NULL REFERENCES public.team_battles(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  checked_in_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (battle_id, hero_id)
);

CREATE INDEX IF NOT EXISTS idx_team_battle_participants_team ON public.team_battle_participants (battle_id, team_id, checked_in_at ASC);

-- -----------------------------------------------------------------------------
-- RLS e proteção contra escrita direta pelo cliente
-- -----------------------------------------------------------------------------
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_battles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_battle_participants ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE ON public.team_members FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.team_invites FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.team_messages FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.team_battles FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.team_battle_participants FROM anon, authenticated;

CREATE POLICY team_members_select_authenticated
  ON public.team_members
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY team_invites_select_own_or_team
  ON public.team_invites
  FOR SELECT
  TO authenticated
  USING (
    invited_hero_id = public.current_hero_id()
    OR team_id IN (
      SELECT team_id FROM public.team_members WHERE hero_id = public.current_hero_id()
    )
  );

CREATE POLICY team_messages_select_member
  ON public.team_messages
  FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM public.team_members WHERE hero_id = public.current_hero_id()
    )
  );

CREATE POLICY team_battles_select_authenticated
  ON public.team_battles
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY team_battle_participants_select_authenticated
  ON public.team_battle_participants
  FOR SELECT
  TO authenticated
  USING (true);

COMMIT;
