import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { updateBGMState } from '../../utils/audio';
import FloatingChat from './FloatingChat';
import ArenaNavigation from './ArenaNavigation';

export default function MainLayout() {
  const location = useLocation();

  useEffect(() => {
    updateBGMState();
  }, [location.pathname]);

  const isPractice = location.pathname.replace(/\/$/, '') === '/practice';
  const isMatchPage = location.pathname.startsWith('/match/');

  return (
    <div className="arena-shell flex w-full bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans overflow-hidden">
      {!isMatchPage && <ArenaNavigation />}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 transition-all duration-300">
        <div className={`flex-1 flex flex-col overflow-y-auto custom-scrollbar ${isMatchPage ? 'p-2 sm:p-4 lg:p-6' : 'arena-content p-3 lg:p-5'}`}>
          <div key={location.pathname} className="min-w-0"><Outlet /></div>
        </div>
      </main>

      {!isMatchPage && !isPractice && <FloatingChat />}
    </div>
  );
}
