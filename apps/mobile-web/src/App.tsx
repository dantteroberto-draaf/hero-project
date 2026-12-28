import type { CombatLog } from '@hero/shared';
import { useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { BottomNavDock, type NavTab } from './components/BottomNavDock';
import { CombatViewer } from './components/CombatViewer';
import { DailyPatrolModal } from './components/DailyPatrolModal';
import { InboxModal } from './components/InboxModal';
import { LandscapeGameFrame } from './components/LandscapeGameFrame';
import { SceneBackdrop } from './components/SceneBackdrop';
import { TopHudBar } from './components/TopHudBar';
import { useAuth } from './hooks/useAuth';
import { useServerCountdown } from './hooks/useCountdown';
import { useHero } from './hooks/useGameData';
import { AuthGatePage } from './pages/AuthGatePage';
import { BoostersPage } from './pages/BoostersPage';
import { CreateHeroPage } from './pages/CreateHeroPage';
import { DuelsPage } from './pages/DuelsPage';
import { HeroPage } from './pages/HeroPage';
import { HeroProfilePage } from './pages/HeroProfilePage';
import { MissionsPage } from './pages/MissionsPage';
import { RankingPage } from './pages/RankingPage';
import { ShopPage } from './pages/ShopPage';
import { TeamPage } from './pages/TeamPage';
import { TrainingPage } from './pages/TrainingPage';
import { ApiError } from './services/api';

export function App() {
  const { token, isLoading: authLoading, signOut } = useAuth();
  const heroQuery = useHero();
  const [activeTab, setActiveTab] = useState<NavTab>('hero');
  const [visitedHeroId, setVisitedHeroId] = useState<string | null>(null);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [patrolOpen, setPatrolOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [globalCombatViewer, setGlobalCombatViewer] = useState<{
    combatLog: CombatLog;
    title: string;
    badges: string[];
  } | null>(null);

  const missionCountdown = useServerCountdown(heroQuery.data?.activeMission, heroQuery.dataUpdatedAt);

  const handleSelectTab = (tab: NavTab) => {
    setVisitedHeroId(null);
    setActiveTab(tab);
  };

  const renderContent = () => {
    if (authLoading) {
      return (
        <div className="hq-halftone flex h-full w-full items-center justify-center">
          <div className="hq-card bg-yellow-200 px-6 py-4 text-center">
            <div className="hq-title text-3xl text-slate-900">Carregando...</div>
          </div>
        </div>
      );
    }

    if (!token) {
      return <AuthGatePage />;
    }

    if (heroQuery.isLoading) {
      return (
        <div className="hq-halftone flex h-full w-full items-center justify-center">
          <div className="hq-card bg-sky-200 px-6 py-4 text-center">
            <div className="hq-title text-3xl text-slate-900">Buscando seu herói...</div>
          </div>
        </div>
      );
    }

    if (heroQuery.isError) {
      if (heroQuery.error instanceof ApiError && heroQuery.error.status === 404) {
        return <CreateHeroPage />;
      }

      return (
        <div className="hq-halftone flex h-full w-full items-center justify-center p-6">
          <div className="hq-card max-w-md space-y-3 bg-red-100 p-6 text-center">
            <h2 className="hq-title text-3xl text-red-700">Ops! Erro ao carregar herói</h2>
            <p className="text-xs xl:text-sm font-bold text-slate-800">{heroQuery.error.message}</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => void heroQuery.refetch()}
                className="hq-button cursor-pointer bg-blue-600 px-4 py-1.5 text-xs xl:text-sm text-white"
              >
                Tentar novamente
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="hq-button cursor-pointer bg-slate-900 px-4 py-1.5 text-xs xl:text-sm text-white"
              >
                Voltar ao Login
              </button>
            </div>
          </div>
        </div>
      );
    }

    const heroData = heroQuery.data;
    if (!heroData) {
      return <CreateHeroPage />;
    }

    const renderPage = () => {
      if (visitedHeroId) {
        return (
          <HeroProfilePage
            heroId={visitedHeroId}
            playerHeroId={heroData.hero.id}
            onBack={() => setVisitedHeroId(null)}
          />
        );
      }

      switch (activeTab) {
        case 'hero':
          return <HeroPage heroData={heroData} />;
        case 'missions':
          return <MissionsPage heroData={heroData} />;
        case 'shop':
          return <ShopPage heroData={heroData} />;
        case 'duels':
          return (
            <DuelsPage
              heroData={heroData}
              onOpenProfile={(heroId) => setVisitedHeroId(heroId)}
            />
          );
        case 'training':
          return <TrainingPage heroData={heroData} />;
        case 'boosters':
          return <BoostersPage />;
        case 'team':
          return (
            <TeamPage
              heroData={heroData}
              onOpenProfile={(heroId) => setVisitedHeroId(heroId)}
            />
          );
        case 'ranking':
          return (
            <RankingPage
              heroData={heroData}
              onOpenProfile={(heroId) => setVisitedHeroId(heroId)}
            />
          );
      }
    };

    const backdropTab: NavTab = visitedHeroId ? 'hero' : activeTab;

    return (
      <div className="relative h-full w-full overflow-hidden">
        <SceneBackdrop tab={backdropTab} />
        <main className="relative z-10 h-full w-full overflow-hidden">{renderPage()}</main>
        <TopHudBar
          heroData={heroData}
          activeTab={backdropTab}
          onOpenInbox={() => setInboxOpen(true)}
          onOpenPatrol={() => setPatrolOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
        />
        <BottomNavDock
          activeTab={activeTab}
          onSelect={handleSelectTab}
          missionStatus={missionCountdown.isRunning ? (missionCountdown.isFinished ? 'ready' : 'running') : null}
        />

        {inboxOpen && (
          <InboxModal
            playerHeroId={heroData.hero.id}
            onClose={() => setInboxOpen(false)}
            onOpenProfile={(heroId) => {
              setInboxOpen(false);
              setVisitedHeroId(heroId);
            }}
            onOpenCombatViewer={(viewer) => {
              setInboxOpen(false);
              setGlobalCombatViewer(viewer);
            }}
          />
        )}

        {patrolOpen && <DailyPatrolModal onClose={() => setPatrolOpen(false)} />}

        {achievementsOpen && <AchievementsModal onClose={() => setAchievementsOpen(false)} />}

        {globalCombatViewer && (
          <CombatViewer
            combatLog={globalCombatViewer.combatLog}
            playerHeroId={heroData.hero.id}
            title={globalCombatViewer.title}
            summaryBadges={globalCombatViewer.badges}
            onClose={() => setGlobalCombatViewer(null)}
          />
        )}
      </div>
    );
  };

  return <LandscapeGameFrame>{renderContent()}</LandscapeGameFrame>;
}
