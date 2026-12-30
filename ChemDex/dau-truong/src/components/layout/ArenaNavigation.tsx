import { useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Swords, LayoutDashboard, PlusCircle, Users, Dumbbell, CalendarDays, NotebookPen,
  BookOpen, Medal, History, User, Settings, CircleHelp, Shield, PanelLeftOpen, X } from 'lucide-react';

const destinations = [
  ['/', 'Tổng quan', LayoutDashboard], ['/create-room', 'Tạo phòng', PlusCircle],
  ['/join', 'Ghép phòng', Users], ['/practice', 'Luyện tập', Dumbbell],
  ['/daily', 'Thử thách ngày', CalendarDays], ['/mistakes', 'Sổ tay câu sai', NotebookPen],
  ['/chapters', 'Ôn chuyên đề', BookOpen], ['/leaderboard', 'Bảng xếp hạng', Medal],
  ['/history', 'Lịch sử đấu', History], ['/profile', 'Hồ sơ', User],
  ['/settings', 'Cài đặt', Settings], ['/help', 'Hướng dẫn', CircleHelp],
  ['/terms', 'Chính sách', Shield],
] as const;

export default function ArenaNavigation() {
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const onResize = () => { if (desktop.matches) drawer.current?.close(); };
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, []);
  const links = <nav aria-label="Điều hướng đấu trường" className="flex flex-col gap-1 p-3">
    <div className="flex items-center gap-2 p-3 font-black text-lg">
      <Swords className="text-cyan-700 dark:text-cyan-300"/> Đấu trường
      <button aria-label="Đóng điều hướng" className="ml-auto p-2 lg:hidden" onClick={()=>drawer.current?.close()}><X size={20}/></button>
    </div>
    {destinations.map(([path,label,Icon]) => <NavLink key={path} to={path} end={path==='/'}
      onClick={()=>drawer.current?.close()}
      className={({isActive}) => `flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold ${isActive
        ? 'bg-cyan-800 text-white dark:bg-cyan-300 dark:text-slate-950'
        : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
      <Icon size={18} aria-hidden/>{label}
    </NavLink>)}
  </nav>;
  const surface='bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100';
  return <>
    <aside className={surface+' hidden lg:block w-48 shrink-0 overflow-y-auto border-r border-slate-200 dark:border-slate-700'}>{links}</aside>
    <button aria-label="Mở điều hướng đấu trường" aria-haspopup="dialog" onClick={()=>drawer.current?.showModal()}
      className="lg:hidden flex items-center gap-2 rounded-xl self-start mx-3 mt-2 bg-cyan-800 text-white px-3 py-2 shadow"><PanelLeftOpen size={18}/> Đấu trường</button>
    <dialog ref={drawer} aria-label="Đấu trường" onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}
      className={surface+' lg:hidden m-0 w-64 h-dvh max-h-none backdrop:bg-slate-950/60'}>{links}</dialog>
  </>;
}
