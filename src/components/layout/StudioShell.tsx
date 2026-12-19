import React, { useState } from 'react';
import {
  BookOpen,
  LayoutDashboard,
  FolderHeart,
  Image as ImageIcon,
  Layers,
  BookMarked,
  FileText,
  Type,
  Sparkles,
  ShieldCheck,
  Download,
  Settings,
  Menu,
  X,
  Save,
  Check,
  ChevronRight,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import type { StudioModuleId } from '../../types/studio';
import { StudioButton, StudioBadge } from '../ui/Primitives';
import {
  ButterflyAccent,
  ButterflyDivider,
  CuteSquirrelAccent,
  FloralGarlandDivider,
  FloralSprigAccent,
  FloralVineAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  FlowerDivider,
  FlowerMeadowStrip,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  StudioFloralBackground,
  SwallowtailButterflyAccent,
} from '../ui/Accents';
import { GlitterSettingsMenu } from '../ui/GlitterSettingsMenu';
import { TalkToMeButton, TalkToMeLetterModal } from '../ui/TalkToMeLetterModal';

interface NavGroup {
  label: string;
  items: {
    id: StudioModuleId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Atelier Home',
    items: [
      { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
      { id: 'projects', label: 'Book Projects', shortLabel: 'Books', icon: FolderHeart },
      { id: 'artwork', label: 'Artwork Library', shortLabel: 'Artwork', icon: ImageIcon },
    ],
  },
  {
    label: 'Creative Studios',
    items: [
      { id: 'designer', label: 'Book Designer', shortLabel: 'Designer', icon: Layers },
      { id: 'cover', label: 'Cover Studio', shortLabel: 'Covers', icon: BookMarked },
      { id: 'interior', label: 'Interior Studio', shortLabel: 'Interior', icon: FileText },
      { id: 'typography', label: 'Typography Studio', shortLabel: 'Fonts', icon: Type },
      { id: 'series', label: 'Series Studio', shortLabel: 'Series', icon: Sparkles },
    ],
  },
  {
    label: 'Production & Care',
    items: [
      { id: 'compliance', label: 'KDP Compliance & QA', shortLabel: 'KDP QA', icon: ShieldCheck },
      { id: 'export', label: 'Export Center', shortLabel: 'Export', icon: Download },
      { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
    ],
  },
];

const IPAD_QUICK_TABS: {
  id: StudioModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'artwork', label: 'Artwork', icon: ImageIcon },
  { id: 'cover', label: 'Cover', icon: BookMarked },
  { id: 'interior', label: 'Interior', icon: FileText },
  { id: 'compliance', label: 'KDP QA', icon: ShieldCheck },
  { id: 'export', label: 'Export', icon: Download },
];

export function StudioShell({ children }: { children: React.ReactNode }) {
  const {
    activeModule,
    setActiveModule,
    activeProject,
    projects,
    setActiveProjectId,
    saveStatus,
    saveNow,
  } = useStudio();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const activeProjects = projects.filter((p) => !p.archived);

  const handleSelectModule = (id: StudioModuleId) => {
    setActiveModule(id);
    setDrawerOpen(false);
  };

  const renderNavLinks = (compactDesktop = false) => (
    <nav
      className={`flex-1 overflow-y-auto px-3 ${
        compactDesktop ? 'py-3 space-y-3.5' : 'py-4 space-y-6'
      }`}
      aria-label="Studio navigation"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div
            className={`px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--studio-plum-muted)] ${
              compactDesktop ? 'mb-1.5' : 'mb-2'
            }`}
          >
            {group.label}
          </div>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModule(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                    compactDesktop ? 'py-1.5 min-h-[37px]' : 'py-2.5 min-h-[44px]'
                  } ${
                    isActive
                      ? 'bg-[var(--studio-blush)] text-[var(--studio-plum)] border border-[var(--studio-border-pink)] shadow-xs'
                      : 'text-[var(--studio-plum-secondary)] hover:bg-[var(--studio-bg-soft)] hover:text-[var(--studio-plum)] border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[var(--studio-rose)]' : 'text-[var(--studio-lilac-deep)]'
                    }`}
                  />
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-rose)]" />}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--studio-bg)] text-[var(--studio-plum)]">
      {/* Desktop Persistent Editorial Sidebar */}
      <aside className="relative overflow-hidden hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 bg-white border-r border-[var(--studio-border-pink)] h-screen sticky top-0">
        {/* Soft background florals & butterflies tucked behind sidebar nav */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none">
          <FloralSprigAccent className="absolute top-[36%] -right-4 w-24 h-16 opacity-[0.22]" />
          <MiniButterflyAccent className="studio-butterfly-float-alt absolute top-[44%] right-3 w-7 h-6 opacity-[0.25]" />
          <LavenderBlossomAccent className="absolute top-[60%] -left-3 w-11 h-11 opacity-[0.2]" />
          <FlowerAccent className="absolute top-[68%] right-2 w-8 h-8 opacity-[0.2]" />
        </div>

        <div className="relative z-10 overflow-hidden px-5 py-5 border-b border-[var(--studio-border-pink)] bg-[var(--studio-cream)]">
          <ButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-2.5 right-3.5 w-9 h-8 opacity-90" />
          <MiniButterflyAccent className="pointer-events-none absolute top-11 right-11 w-5 h-4 -rotate-12 opacity-75" />
          <FlowerAccent className="pointer-events-none absolute top-10 right-2.5 w-4 h-4 opacity-80" />
          <LavenderBlossomAccent className="pointer-events-none absolute -top-1 left-1 w-6 h-6 opacity-50" />
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--studio-blush)] border border-[var(--studio-border-pink)] flex items-center justify-center text-[var(--studio-rose)] shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="font-editorial text-xl font-bold leading-tight text-[var(--studio-plum)]">
                My KDP Studio
              </div>
              <div className="text-[11px] text-[var(--studio-plum-muted)] tracking-wide">
                Personal Publishing Atelier
              </div>
            </div>
          </div>

          {/* Active Book Switcher */}
          <div className="mt-4">
            <label
              htmlFor="desktop-project-switcher"
              className="block text-[11px] font-medium text-[var(--studio-plum-muted)] mb-1"
            >
              Active Book Workspace
            </label>
            <select
              id="desktop-project-switcher"
              value={activeProject?.id ?? ''}
              onChange={(e) => setActiveProjectId(e.target.value || null)}
              className="w-full rounded-xl border border-[var(--studio-border-lavender)] bg-white px-3 py-2 text-xs font-medium text-[var(--studio-plum)] cursor-pointer min-h-[38px]"
            >
              {activeProjects.length === 0 ? (
                <option value="">No active book yet</option>
              ) : (
                activeProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.bookType})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="relative z-10 flex-1 flex flex-col min-h-0">{renderNavLinks(true)}</div>

        {/* Cute Animated Squirrel & Wildflower Vignette (Bottom-Left of Studio) */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-10 px-2 pt-1 flex items-end justify-center overflow-hidden bg-gradient-to-t from-[var(--studio-cream)] via-white/95 to-transparent shrink-0"
        >
          <MiniButterflyAccent className="studio-butterfly-float-alt absolute top-1 left-4 w-6 h-5 opacity-80" />
          <SwallowtailButterflyAccent className="studio-butterfly-float absolute top-0 right-4 w-7 h-6 opacity-80" />
          <FlowerAccent className="w-5 h-5 mb-2 -mr-2.5 opacity-85 shrink-0" />
          <LavenderBlossomAccent className="w-4 h-4 mb-6 -mr-2 opacity-75 shrink-0" />
          <CuteSquirrelAccent className="w-36 h-[6.8rem] shrink-0" />
          <FlowerAccent className="w-4 h-4 mb-6 -ml-2 opacity-75 shrink-0" />
          <LavenderBlossomAccent className="w-6 h-6 mb-2 -ml-2.5 opacity-85 shrink-0" />
        </div>

        {/* Local Persistence & Manual Save Footer */}
        <div className="relative z-10 px-4 pb-3.5 pt-2 border-t border-[var(--studio-border-pink)] bg-[var(--studio-cream)] space-y-2">
          <FloralGarlandDivider className="mb-1 opacity-90" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--studio-plum-secondary)] flex items-center gap-1.5">
              {saveStatus === 'saved' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--status-pass-text)]" />
                  Saved locally
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[var(--studio-rose)] animate-pulse" />
                  Saving changes…
                </>
              )}
            </span>
            <StudioButton variant="secondary" size="sm" onClick={() => saveNow()}>
              <Save className="w-3.5 h-3.5" />
              Save
            </StudioButton>
          </div>
          <p className="text-[10px] text-[var(--studio-plum-muted)] leading-snug">
            Local-first studio. Not affiliated with or endorsed by Amazon.
          </p>
        </div>
      </aside>

      {/* iPad & Tablet / Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 studio-glass border-b border-[var(--studio-border-pink)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open studio navigation"
            className="w-11 h-11 rounded-2xl bg-[var(--studio-blush)] border border-[var(--studio-border-pink)] flex items-center justify-center text-[var(--studio-rose)] shrink-0 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <div className="font-editorial text-xl font-bold leading-none text-[var(--studio-plum)] truncate">
                My KDP Studio
              </div>
              <FlowerAccent className="w-4 h-4 shrink-0 opacity-85" />
              <MiniButterflyAccent className="w-4 h-4 shrink-0 rotate-12 opacity-80 hidden xs:block sm:block" />
            </div>
            <div className="text-xs text-[var(--studio-plum-muted)] truncate mt-0.5">
              {activeProject ? activeProject.title : 'Personal Publishing Atelier'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeProjects.length > 0 && (
            <select
              aria-label="Switch active book"
              value={activeProject?.id ?? ''}
              onChange={(e) => setActiveProjectId(e.target.value || null)}
              className="hidden md:block max-w-[160px] rounded-xl border border-[var(--studio-border-lavender)] bg-white px-2.5 py-2 text-xs text-[var(--studio-plum)] min-h-[40px]"
            >
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
          <TalkToMeButton compact onClick={() => setLetterOpen(true)} />
          <GlitterSettingsMenu />
          <StudioButton variant="secondary" size="sm" onClick={() => saveNow()} className="min-h-[42px]">
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline">{saveStatus === 'saved' ? 'Saved' : 'Save'}</span>
          </StudioButton>
        </div>
      </header>

      {/* Slide-Over iPad Navigation Drawer */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-[#3A2347]/35 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] bg-white h-full flex flex-col border-r border-[var(--studio-border-pink)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative overflow-hidden px-5 py-4 bg-[var(--studio-cream)] border-b border-[var(--studio-border-pink)] flex items-center justify-between">
              <ButterflyAccent className="pointer-events-none absolute top-2 right-14 w-8 h-7 rotate-[10deg] opacity-80" />
              <FlowerAccent className="pointer-events-none absolute bottom-1 right-24 w-4 h-4 opacity-70" />
              <MiniButterflyAccent className="pointer-events-none absolute top-1 left-2 w-5 h-4 -rotate-12 opacity-65" />
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--studio-blush)] text-[var(--studio-rose)] flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-editorial text-xl font-bold leading-none">My KDP Studio</div>
                  <div className="text-[11px] text-[var(--studio-plum-muted)] mt-0.5">All 11 Studio Modules</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--studio-blush)] text-[var(--studio-plum)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeProjects.length > 0 && (
              <div className="px-4 pt-3 pb-1">
                <label className="block text-[11px] text-[var(--studio-plum-muted)] mb-1">
                  Active Book Project
                </label>
                <select
                  value={activeProject?.id ?? ''}
                  onChange={(e) => setActiveProjectId(e.target.value || null)}
                  className="w-full rounded-xl border border-[var(--studio-border-lavender)] bg-white px-3 py-2.5 text-sm text-[var(--studio-plum)] min-h-[44px]"
                >
                  {activeProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {renderNavLinks(false)}

            <div className="relative overflow-hidden p-4 border-t border-[var(--studio-border-pink)] bg-[var(--studio-cream)] space-y-2">
              <FlowerBouquetAccent className="pointer-events-none absolute -bottom-2 right-1 w-24 h-18 opacity-55" />
              <ButterflyDivider className="opacity-85" />
              <StudioBadge tone="lavender">iPad & Desktop Compatible</StudioBadge>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area with Ambient Floral & Butterfly Backdrop */}
      <main className="relative flex-1 min-w-0 flex flex-col pb-24 lg:pb-4 overflow-x-clip studio-floral-bg">
        <StudioFloralBackground />

        {/* Desktop top bar: blooming vine & butterflies on left + "Talk to me" & Glitter buttons on right */}
        <div className="relative z-20 hidden lg:flex items-center justify-between gap-4 px-8 pt-3.5">
          <div aria-hidden="true" className="pointer-events-none flex items-center gap-2 opacity-85">
            <FloralVineAccent className="w-64 h-9" />
            <MiniButterflyAccent className="studio-butterfly-float-alt w-6 h-5 opacity-85" />
            <FlowerAccent className="w-4 h-4 opacity-85" />
            <LavenderBlossomAccent className="w-5 h-5 opacity-80" />
            <SwallowtailButterflyAccent className="studio-butterfly-float w-7 h-6 opacity-80 hidden xl:block" />
            <FloralVineAccent className="w-40 h-8 -scale-x-100 opacity-75 hidden xl:block" />
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <TalkToMeButton onClick={() => setLetterOpen(true)} />
            <GlitterSettingsMenu />
          </div>
        </div>

        <div className="relative z-10 flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:pt-2.5 lg:pb-6">
          {children}
        </div>

        {/* Soft floral meadow filling empty bottom space (includes bottom-left animated squirrel on mobile/iPad) */}
        <div className="relative z-10 mt-auto w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-1">
          <div className="lg:hidden flex items-end justify-between gap-2 pointer-events-none select-none">
            <div className="relative flex items-end">
              <MiniButterflyAccent className="studio-butterfly-float-alt absolute -top-2 left-2 w-6 h-5 opacity-85" />
              <CuteSquirrelAccent className="w-32 h-24 shrink-0" />
            </div>
            <div className="flex items-end gap-1.5 pb-1">
              <SwallowtailButterflyAccent className="studio-butterfly-float w-7 h-6 mb-4 opacity-80" />
              <FlowerAccent className="w-5 h-5 opacity-85" />
              <LavenderBlossomAccent className="w-6 h-6 opacity-85" />
              <FlowerBouquetAccent className="w-24 h-18 -scale-x-100 opacity-70" />
            </div>
          </div>
          <FlowerMeadowStrip className="hidden lg:flex" />
        </div>
      </main>

      {/* "Talk to me" Animated Cursive Letter Modal */}
      <TalkToMeLetterModal open={letterOpen} onClose={() => setLetterOpen(false)} />

      {/* iPad / Mobile Bottom Quick Navigation Bar */}
      <nav
        aria-label="Quick studio navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 studio-glass border-t border-[var(--studio-border-pink)] px-2 py-1.5 flex items-center justify-around"
      >
        {IPAD_QUICK_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectModule(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-2xl min-w-[54px] min-h-[48px] transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--studio-blush)] text-[var(--studio-rose)] font-semibold'
                  : 'text-[var(--studio-plum-muted)] hover:text-[var(--studio-plum)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
