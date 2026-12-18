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
  FlowerAccent,
  FlowerDivider,
} from '../ui/Accents';
import { GlitterSettingsMenu } from '../ui/GlitterSettingsMenu';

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
  const activeProjects = projects.filter((p) => !p.archived);

  const handleSelectModule = (id: StudioModuleId) => {
    setActiveModule(id);
    setDrawerOpen(false);
  };

  const renderNavLinks = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Studio navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--studio-plum-muted)]">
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
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all cursor-pointer min-h-[44px] ${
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
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 bg-white border-r border-[var(--studio-border-pink)] h-screen sticky top-0">
        <div className="relative overflow-hidden px-5 py-5 border-b border-[var(--studio-border-pink)] bg-[var(--studio-cream)]">
          <ButterflyAccent className="pointer-events-none absolute top-3 right-4 w-9 h-8 rotate-[12deg] opacity-90" />
          <FlowerAccent className="pointer-events-none absolute top-10 right-2.5 w-4 h-4 opacity-70" />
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

        {renderNavLinks()}

        {/* Local Persistence & Manual Save Footer */}
        <div className="p-4 border-t border-[var(--studio-border-pink)] bg-[var(--studio-cream)] space-y-2">
          <ButterflyDivider className="mb-1 opacity-85" />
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
            </div>
            <div className="text-xs text-[var(--studio-plum-muted)] truncate mt-0.5">
              {activeProject ? activeProject.title : 'Personal Publishing Atelier'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeProjects.length > 0 && (
            <select
              aria-label="Switch active book"
              value={activeProject?.id ?? ''}
              onChange={(e) => setActiveProjectId(e.target.value || null)}
              className="hidden sm:block max-w-[180px] rounded-xl border border-[var(--studio-border-lavender)] bg-white px-2.5 py-2 text-xs text-[var(--studio-plum)] min-h-[40px]"
            >
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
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
              <ButterflyAccent className="pointer-events-none absolute top-2 right-14 w-8 h-7 rotate-[10deg] opacity-70" />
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

            {renderNavLinks()}

            <div className="p-4 border-t border-[var(--studio-border-pink)] bg-[var(--studio-cream)] space-y-2">
              <FlowerDivider className="opacity-80" />
              <StudioBadge tone="lavender">iPad & Desktop Compatible</StudioBadge>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-8">
        {/* Desktop top-right settings tab */}
        <div className="hidden lg:flex justify-end px-8 pt-4">
          <GlitterSettingsMenu />
        </div>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:pt-3 lg:pb-7">{children}</div>
      </main>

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
