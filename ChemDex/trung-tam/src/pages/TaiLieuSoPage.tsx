import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { DustBackground } from '../components/DustBackground';
import { Header } from '../components/Header';
import { LibraryGrid } from '../components/LibraryGrid';
import { ReaderView } from '../components/ReaderView';
import { PanelDrawer } from '../components/PanelDrawer';
import { Toast } from '../components/Toast';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { libraryDocs, fetchDocFull, getCategoryConfig, DocFull, categories, categoryCounts, resolveDocId, docURL } from '../utils/config';
import { RefreshCw } from 'lucide-react';
import { filterLibraryDocs } from '../utils/librarySearch';

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../lib/firebase';
import { accountKey } from '../lib/accountState';

export default function App() {
  const [user, loading] = useAuthState(auth);
  if (loading) return <div role="status">Đang mở thư viện…</div>;
  return <AccountLibrary key={user?.uid ?? 'guest'} uid={user?.uid} />;
}

function AccountLibrary({ uid }: { uid?: string }) {
  const progressKey = accountKey('chemdex:reading-progress:v1', uid);
  const [currentView, setCurrentView] = useState<'library' | 'reader' | 'community'>('library');
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [currentDoc, setCurrentDoc] = useState<DocFull | null>(null);
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const pendingDocRequest = useRef(0);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [readingKind, setReadingKind] = useState('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | '10' | '11' | '12'>('all');
  const [textbookSeries, setTextbookSeries] = useState<'all' | 'kntt' | 'ctst' | 'cd'>('all');
  const [resumeEntry, setResumeEntry] = useState<{ id: string; title: string; pct: number; updatedAt: number } | null>(null);
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);
  
  const [bookmarkedIds, setBookmarkedIds] = useLocalStorage<string[]>(accountKey('bookmarks', uid), []);
  const [historyIds, setHistoryIds] = useLocalStorage<string[]>(accountKey('history', uid), []);
  
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    setToastVisible(true);
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
      toastTimerRef.current = null;
    }, 3000);
  };

  const handleDocClick = async (requestedId: string, replace = false) => {
    const id = resolveDocId(requestedId);
    if (!id) return;
    const request = ++pendingDocRequest.current;
    const url = new URL(window.location.href);
    url.pathname = docURL(id);
    url.searchParams.delete('doc');
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
    // Add to history (front)
    setHistoryIds(prev => {
      const newHistory = [id, ...prev.filter(x => x !== id)].slice(0, 50);
      return newHistory;
    });
    
    // Switch view & start loading
    setCurrentDocId(id);
    setCurrentView('reader');
    setIsLoadingDoc(true);
    setMobileMenuOpen(false);
    setHistoryOpen(false);
    setBookmarksOpen(false);
    
    try {
      const fullDoc = await fetchDocFull(id);
      if (request === pendingDocRequest.current) setCurrentDoc(fullDoc);
    } catch (err) {
      console.error("Error fetching doc:", err);
    } finally {
      if (request === pendingDocRequest.current) setIsLoadingDoc(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const syncTheme = (nextTheme?: 'light' | 'dark') => {
      let resolved = nextTheme;
      if (!resolved) {
        const dt = document.documentElement.dataset.theme;
        if (dt === 'light' || dt === 'dark') {
          resolved = dt;
        } else {
          try {
            const raw = localStorage.getItem('chemdex:theme');
            const parsed = raw ? (raw.startsWith('"') ? JSON.parse(raw) : raw) : null;
            if (parsed === 'light' || parsed === 'dark') resolved = parsed;
          } catch {}
        }
      }
      if (!resolved) {
        const docTheme = localStorage.getItem('chemdex_doc_theme');
        resolved = docTheme === 'light' ? 'light' : 'dark';
      }
      const isLight = resolved === 'light';
      document.body.classList.toggle('light-mode', isLight);
      document.documentElement.classList.toggle('dark', !isLight);
      document.documentElement.classList.toggle('cd-light-mode', isLight);
      document.documentElement.dataset.theme = resolved;
    };
    syncTheme();
    const onThemeChange = (ev: Event) => {
      const t = (ev as CustomEvent<{ theme?: 'light' | 'dark' }>).detail?.theme;
      syncTheme(t);
    };
    window.addEventListener('chemdex:theme-change', onThemeChange);
    // Keep existing saved documents and opaque pre-migration links working.
    const migrate = (ids: string[]) => [...new Set(ids.map(resolveDocId).filter(Boolean))] as string[];
    setBookmarkedIds(migrate);
    setHistoryIds(migrate);
    const openLocation = () => {
      const url = new URL(window.location.href);
      const value = url.searchParams.get('doc') ?? decodeURIComponent(url.pathname.split('/tai-lieu-so/')[1]?.split('/')[0] ?? '');
      if (resolveDocId(value)) void handleDocClick(value, true);
      else {
        pendingDocRequest.current++;
        setCurrentView('library'); setCurrentDoc(null); setCurrentDocId(null); setIsLoadingDoc(false);
      }
    };
    openLocation();
    window.addEventListener('popstate', openLocation);
    return () => { pendingDocRequest.current++; window.removeEventListener('popstate', openLocation); window.removeEventListener('chemdex:theme-change', onThemeChange); };
  }, []);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds(prev => {
      if (prev.includes(id)) {
        showToast('Đã xóa khỏi mục đánh dấu');
        return prev.filter(x => x !== id);
      } else {
        showToast('Đã thêm vào mục đánh dấu');
        return [id, ...prev];
      }
    });
  };

  // Load unfinished reading progress whenever returning to library
  useEffect(() => {
    if (currentView !== 'library') return;
    try {
      const raw = JSON.parse(localStorage.getItem(progressKey) || '{}');
      const items = Object.values(raw) as { id: string; title: string; pct: number; updatedAt: number }[];
      const latest = items
        .filter((item) => item && item.id && item.pct > 3 && item.pct < 98 && resolveDocId(item.id))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
      setResumeEntry(latest || null);
    } catch {
      setResumeEntry(null);
    }
  }, [currentView]);

  // Filter docs (with Grade 10/11/12 & GDPT 2018 3-textbook series mapping)
  const filteredDocs = useMemo(() => {
    const matchesGrade = (doc: any) => {
      if (gradeFilter === 'all') return true;
      const text = `${doc.title} ${doc.summary || ''} ${(doc.tags || []).join(' ')} ${doc.category || ''}`.toLowerCase();
      if (gradeFilter === '10') {
        return doc.category === 'nguyento' || /nguyen to|halogen|nhiet|oxi hoa|lien ket|bang tuan hoan|cau tao|clo|flo|brom|iot|h2|o2/.test(text);
      }
      if (gradeFilter === '11') {
        return /can bang|ph|amoniac|nitric|sulfur|h2so4|alkane|alkene|alkyne|benzene|alcohol|phenol|aldehyde|carboxylic|hydrocarbon|ethanol|etanol|axetic/.test(text);
      }
      if (gradeFilter === '12') {
        return /ester|lipid|glucose|tinh bot|saccharose|amine|amino|protein|polymer|pin|dien hoa|kim loai|sat|dong|nhom|fe|cu|al|na|ca|k2cr2o7/.test(text) || doc.category === 'huuco';
      }
      return true;
    };
    const matchesSeries = (doc: any) => {
      if (textbookSeries === 'all') return true;
      // All 3 GDPT 2018 textbook series cover the same MOET core syllabus; prioritize curriculum-aligned docs & stories
      return doc.documentKind !== 'biography' || doc.category === 'nguyento' || doc.category === 'voco' || doc.category === 'huuco';
    };
    return filterLibraryDocs(
      libraryDocs.filter(
        (doc) =>
          (!activeCategory || doc.category === activeCategory) &&
          (readingKind === 'all' || doc.documentKind === readingKind) &&
          matchesGrade(doc) &&
          matchesSeries(doc)
      ),
      searchQuery
    );
  }, [activeCategory, searchQuery, readingKind, gradeFilter, textbookSeries]);

  const handleTagClick = (tag: string) => {
    setSearchQuery(tag);
    setActiveCategory(null);
    
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Find a related doc
  const relatedDoc = useMemo(() => {
    if (!currentDoc) return null;
    const related = libraryDocs.find(d => 
      d.id !== currentDoc.id && 
      (d.category === currentDoc.category || d.tags.some(t => currentDoc.tags.includes(t)))
    );
    return related || libraryDocs.find(d => d.id !== currentDoc.id) || null;
  }, [currentDoc, libraryDocs]);

  // Derived lists for drawers
  const bookmarkedDocs = useMemo(() => 
    bookmarkedIds.map(id => libraryDocs.find(d => d.id === id)).filter(Boolean) as any[],
  [bookmarkedIds, libraryDocs]);
  
  const historyDocs = useMemo(() => 
    historyIds.map(id => libraryDocs.find(d => d.id === id)).filter(Boolean) as any[],
  [historyIds, libraryDocs]);

  // Active category config
  const activeCatConfig = activeCategory ? getCategoryConfig(activeCategory) : null;

  return (
    <div className="min-h-screen bg-[#1E293B] text-slate-200 font-sans selection:bg-blue-500/30">
      <DustBackground />
      
      {currentView === 'library' || currentView === 'community' ? (
        <div className="flex">
          <Sidebar 
            currentView='library'
            isDesktopCollapsed={!isDesktopSidebarOpen}
            onNavigate={(v) => { window.location.href = v === 'community' ? '/trung-tam/cong-dong' : '/trung-tam/tai-lieu-so'; setMobileMenuOpen(false); }}
            activeCategory={activeCategory}
            onSelectCategory={(c) => { setActiveCategory(c);  setMobileMenuOpen(false); }}
            onOpenHistory={() => { setHistoryOpen(true); setMobileMenuOpen(false); }}
            onOpenBookmarks={() => { setBookmarksOpen(true); setMobileMenuOpen(false); }}
          />
          <main className={`flex-1 min-w-0 transition-all duration-300 min-h-screen `}>
            <Header 
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              onOpenBookmarks={() => setBookmarksOpen(true)}
              onOpenHistory={() => setHistoryOpen(true)}
              onToggleDesktopSidebar={() => window.dispatchEvent(new Event('chemdex:toggle-menu'))}
              isDesktopSidebarOpen={isDesktopSidebarOpen}
            />
            <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-7xl mx-auto">
              
                {/* Hero Section */}
                  {!searchQuery && !activeCategory && (
                    <div className="relative w-full rounded-3xl overflow-hidden shadow-xl group border border-sky-200/80 dark:border-slate-700/80 mb-10 flex flex-col lg:flex-row bg-gradient-to-br from-sky-50 via-white to-amber-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/90">
                      <div className="p-5 sm:p-8 lg:p-10 flex-1 min-w-0 relative z-20 flex flex-col justify-center">
                        <div className="flex flex-wrap items-center gap-2 mb-4">
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-gradient-to-r from-sky-500 to-teal-500 text-white text-xs font-extrabold uppercase tracking-wider rounded-full shadow-sm">
                            ✦ Tạp Chí Hóa Học Số
                          </span>
                          <span className="inline-block px-3 py-1 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/60 text-xs font-bold rounded-full">
                            Chuyên đề: Sự ra đời của các chất
                          </span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-slate-100 mb-4 leading-tight tracking-tight">
                          Những câu chuyện <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 dark:from-sky-400 dark:via-teal-400 dark:to-emerald-400">có thật trong hóa học</span>
                        </h2>
                        <p className="text-slate-600 dark:text-slate-300 max-w-2xl mb-6 leading-relaxed text-base sm:text-lg">
                          Theo chân những người đã tìm ra các chất, những thí nghiệm làm thay đổi cách hiểu về tự nhiên và ảnh hưởng của chúng đến đời sống. Đọc câu chuyện có nguồn tư liệu, hoặc tra cứu hồ sơ chất khi cần tìm công thức và tính chất.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">Kỳ báo tiêu điểm:</span>
                          {[
                            { id: 'chat-nuoc', label: '💧 Water (H₂O)' },
                            { id: 'chat-natri-clorua', label: '🧂 Sodium chloride (NaCl)' },
                            { id: 'chat-amoniac', label: '🌾 Ammonia (NH₃)' },
                            { id: 'chat-etanol', label: '🍷 Ethanol (C₂H₅OH)' },
                            { id: '001_H', label: '☀️ Hydrogen (H)' },
                          ].map((featured) => (
                            <button
                              key={featured.id}
                              type="button"
                              onClick={() => void handleDocClick(featured.id)}
                              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-sky-50 dark:hover:bg-slate-700 text-sky-800 dark:text-sky-200 border border-sky-200/90 dark:border-slate-700 shadow-xs text-xs font-bold transition-all hover:-translate-y-0.5 cursor-pointer"
                            >
                              {featured.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <div className="w-full lg:w-[45%] relative p-4 sm:p-6 flex items-center justify-center bg-gradient-to-br from-sky-100/70 via-teal-50/50 to-amber-100/60 dark:from-slate-800/80 dark:via-slate-900/80 dark:to-sky-950/60">
                        <img 
                          src="/assets/library/photos/authored-hydrogen-h.jpg" 
                          alt="Minh họa Tạp chí Hóa Học Số — Sự ra đời của các nguyên tố và hợp chất" 
                          className="w-full aspect-[16/9] object-cover rounded-2xl shadow-lg border border-white/80 dark:border-slate-700/70 group-hover:scale-[1.02] transition-transform duration-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* Library Grid Header */}
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-3">
                      <svg className="w-6 h-6 text-teal-600 dark:text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
                      {activeCatConfig ? activeCatConfig.label : (searchQuery ? 'Kết quả tìm kiếm' : 'Thư viện hóa học')}
                      {searchQuery && <span className="text-slate-500 dark:text-slate-400 text-sm ml-2 font-normal">Từ khóa: "{searchQuery}"</span>}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500 dark:text-slate-400 hidden sm:block">Chế độ:</span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/80">Bài báo khoa học có minh họa</span>
                    </div>
                  </div>

                  {/* Survey #12: Resume reading banner */}
                  {resumeEntry && (
                    <div className="mb-6 rounded-2xl border border-emerald-400/50 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/40 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          📖 Đọc tiếp bài đang dở ({resumeEntry.pct}% đã đọc)
                        </div>
                        <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                          {resumeEntry.title}
                        </div>
                        <div className="mt-1.5 h-1.5 w-full max-w-xs rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${resumeEntry.pct}%` }} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDocClick(resumeEntry.id)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer shrink-0"
                      >
                        Đọc tiếp ngay →
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2.5 mb-4" aria-label="Lọc danh mục tài liệu">
                    <button onClick={() => setActiveCategory(null)} aria-pressed={!activeCategory} className={`px-4 py-2 rounded-xl border text-sm font-bold transition-all cursor-pointer ${!activeCategory ? 'border-sky-500 bg-sky-600 text-white shadow-sm' : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-sky-300 dark:hover:border-sky-500/60 hover:bg-sky-50 dark:hover:bg-slate-800'}`}>Tất cả</button>
                    {categories.map(cat => <button key={cat.id} onClick={() => setActiveCategory(cat.id)} aria-pressed={activeCategory===cat.id} className={`px-4 py-2 rounded-xl border text-sm font-bold transition-all cursor-pointer ${activeCategory===cat.id ? 'border-sky-500 bg-sky-600 text-white shadow-sm' : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-sky-300 dark:hover:border-sky-500/60 hover:bg-sky-50 dark:hover:bg-slate-800'}`}>{cat.label} <span className="ml-1.5 text-xs opacity-75">{categoryCounts[cat.id].toLocaleString('vi-VN')}</span></button>)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mb-3" aria-label="Loại bài đọc">
                    {[['all','Mọi bài đọc'],['story','Câu chuyện'],['biography','Nhà khoa học'],['reference','Hồ sơ chất']].map(([kind,label])=><button key={kind} type="button" aria-pressed={readingKind===kind} onClick={()=>setReadingKind(kind)} className={`px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer ${readingKind===kind?'bg-sky-600 border-sky-600 text-white':'border-slate-400 text-slate-600 dark:text-slate-200'}`}>{label}</button>)}
                  </div>
                  {/* Survey #24: Filter by Grade 10/11/12 & 3 GDPT 2018 Textbook Series */}
                  <div className="flex flex-wrap items-center gap-2 mb-5 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white/70 dark:bg-slate-800/50" aria-label="Lọc theo lớp và bộ sách GDPT 2018">
                    <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">Khối lớp:</span>
                    {([['all', 'Cả 3 khối'], ['10', 'Hóa 10'], ['11', 'Hóa 11'], ['12', 'Hóa 12']] as const).map(([g, label]) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGradeFilter(g)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          gradeFilter === g
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                    <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 ml-1">Bộ sách GDPT 2018:</span>
                    {([
                      ['all', 'Tất cả bộ sách'],
                      ['kntt', 'Kết nối tri thức'],
                      ['ctst', 'Chân trời sáng tạo'],
                      ['cd', 'Cánh diều'],
                    ] as const).map(([s, label]) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTextbookSeries(s)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          textbookSeries === s
                            ? 'bg-teal-600 border-teal-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <LibraryGrid docs={filteredDocs} onDocClick={(id) => void handleDocClick(id)} bookmarkedIds={bookmarkedIds} onToggleBookmark={toggleBookmark} onTagClick={handleTagClick} />

              
            </div>
          </main>
        </div>
      ) : isLoadingDoc ? (
        <div className="min-h-screen bg-slate-100 dark:bg-[#0f172a] flex flex-col items-center justify-center p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center animate-spin shadow-lg">
            <RefreshCw className="text-blue-400" size={24} />
          </div>
          <p className="text-slate-300 font-semibold text-sm animate-pulse">Đang tải nội dung tài liệu Hóa học...</p>
        </div>
      ) : (
        <ReaderView progressKey={progressKey}
          doc={currentDoc} 
          onBack={() => {
            pendingDocRequest.current++;
            const url = new URL(window.location.href);
            url.pathname = '/trung-tam/tai-lieu-so/';
            url.searchParams.delete('doc');
            window.history.pushState(null, '', url);
            setCurrentView('library');
            setCurrentDoc(null);
            setCurrentDocId(null);
            setIsLoadingDoc(false);
          }}
          isBookmarked={currentDocId ? bookmarkedIds.includes(currentDocId) : false}
          onToggleBookmark={toggleBookmark}
          onTagClick={handleTagClick}
          onDocClick={(id) => void handleDocClick(id)}
          relatedDoc={relatedDoc}
        />
      )}

      {/* Drawers */}
      <PanelDrawer 
        isOpen={mobileMenuOpen}
        title="Lọc tài liệu"
        onClose={() => setMobileMenuOpen(false)}
        position="left"
      >
        <Sidebar 
            currentView='library'
            isMobileDrawer={true}
            onNavigate={(v) => { window.location.href = v === 'community' ? '/trung-tam/cong-dong' : '/trung-tam/tai-lieu-so'; setMobileMenuOpen(false); }}
            activeCategory={activeCategory}
            onSelectCategory={(c) => { setActiveCategory(c);  setMobileMenuOpen(false); }}
            onOpenHistory={() => { setHistoryOpen(true); setMobileMenuOpen(false); }}
            onOpenBookmarks={() => { setBookmarksOpen(true); setMobileMenuOpen(false); }}
          />
      </PanelDrawer>

      <PanelDrawer 
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Lịch sử đọc"
        items={historyDocs}
        onItemClick={(id) => void handleDocClick(id)}
        position="right"
      />

      <PanelDrawer 
        isOpen={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        title="Tài liệu đã lưu"
        items={bookmarkedDocs}
        onItemClick={(id) => void handleDocClick(id)}
        onRemoveItem={toggleBookmark}
        position="right"
      />

      <Toast message={toastMsg} visible={toastVisible} />
    </div>
  );
}
