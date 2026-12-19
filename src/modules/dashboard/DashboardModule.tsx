import React, { useState } from 'react';
import {
  Plus,
  Image as ImageIcon,
  BookMarked,
  FileText,
  Download,
  ShieldCheck,
  ArrowRight,
  Clock,
  Sparkles,
  FolderHeart,
  Layers,
} from 'lucide-react';
import { useStudio, useAssetBlobUrl } from '../../state/StudioContext';
import { PROJECT_STATUSES, resolveTrimDimensions } from '../../lib/kdp/specs';
import type { ArtworkAsset, BookProject, ProjectStatus } from '../../types/studio';
import { StudioBadge, StudioButton, EmptyState } from '../../components/ui/Primitives';
import {
  BookAccent,
  ButterflyAccent,
  FloralGarlandDivider,
  FloralSprigAccent,
  FloralVineAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';
import { CreateProjectModal } from '../projects/CreateProjectModal';

function ArtworkMiniCard({ asset, onClick }: { asset: ArtworkAsset; onClick: () => void }) {
  const url = useAssetBlobUrl(asset.thumbnailBlob);
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left studio-card overflow-hidden hover:border-[var(--studio-pink-strong)] transition-all cursor-pointer"
    >
      <div className="aspect-square bg-[var(--studio-bg-soft)] overflow-hidden relative">
        {url ? (
          <img
            src={url}
            alt={asset.customName}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--studio-plum-muted)]">
            <ImageIcon className="w-6 h-6" />
          </div>
        )}
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/90 text-[var(--studio-plum)] border border-[var(--studio-border-pink)]">
          {asset.widthPx}×{asset.heightPx}
        </span>
      </div>
      <div className="p-2.5">
        <div className="text-xs font-semibold text-[var(--studio-plum)] truncate">{asset.customName}</div>
        <div className="text-[11px] text-[var(--studio-plum-muted)] truncate mt-0.5">{asset.category}</div>
      </div>
    </button>
  );
}

function statusTone(status: ProjectStatus): 'pink' | 'lavender' | 'cream' | 'pass' | 'warn' {
  switch (status) {
    case 'Published':
    case 'Ready for Export':
      return 'pass';
    case 'Compliance Check':
      return 'warn';
    case 'Design Review':
      return 'lavender';
    case 'In Progress':
      return 'pink';
    default:
      return 'cream';
  }
}

export function DashboardModule() {
  const {
    projects,
    assets,
    activeProject,
    setActiveProjectId,
    setActiveModule,
    seriesProfiles,
  } = useStudio();
  const [createOpen, setCreateOpen] = useState(false);

  const visibleProjects = projects.filter((p) => !p.archived);
  const recentProjects = visibleProjects.slice(0, 6);
  const recentArtwork = assets.slice(0, 6);
  const recentlyEditedDesigns = visibleProjects
    .filter((p) => p.coverDesign.layers.length > 0 || p.interiorDesign.pages.some((pg) => pg.layers.length > 0))
    .slice(0, 4);

  const statusCounts = PROJECT_STATUSES.map((status) => ({
    status,
    count: visibleProjects.filter((p) => p.status === status).length,
  }));

  const handleResumeProject = (project: BookProject) => {
    setActiveProjectId(project.id);
    if (project.lastEditedTarget === 'interior') {
      setActiveModule('interior');
    } else if (project.lastEditedTarget === 'designer') {
      setActiveModule('designer');
    } else {
      setActiveModule('cover');
    }
  };

  return (
    <div className="space-y-7">
      {/* Feminine Editorial Welcome Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--studio-border-pink)] bg-white p-6 sm:p-8 shadow-xs">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[var(--studio-blush)] opacity-70 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-44 w-64 h-64 rounded-full bg-[var(--studio-lavender-soft)] opacity-80 blur-2xl"
        />

        {/* Rich pastel butterflies, flowers, and book accents */}
        <div aria-hidden="true" className="pointer-events-none absolute top-2 right-4 hidden sm:block w-80 h-32">
          <ButterflyAccent className="studio-butterfly-float absolute top-0 right-4 w-14 h-12 opacity-90" />
          <SwallowtailButterflyAccent className="studio-butterfly-float-alt absolute top-1 right-48 w-11 h-10 opacity-85" />
          <MiniButterflyAccent className="studio-butterfly-float absolute top-11 right-36 w-7 h-6 opacity-80" />
          <BookAccent className="absolute top-2 right-24 w-10 h-8 -rotate-6 opacity-80" />
          <FlowerAccent className="absolute top-10 right-[4.75rem] w-6 h-6 opacity-85" />
          <LavenderBlossomAccent className="absolute top-11 right-1 w-7 h-7 opacity-85" />
          <FlowerAccent className="absolute top-16 right-16 w-5 h-5 opacity-75" />
          <FloralSprigAccent className="absolute top-8 right-36 w-24 h-16 -scale-x-100 opacity-50" />
        </div>
        <MiniButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-3 left-3 w-6 h-5 opacity-60 hidden sm:block" />
        <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 -left-2 w-36 h-26 opacity-55" />
        <FlowerAccent className="pointer-events-none absolute bottom-12 left-28 w-5 h-5 opacity-45 hidden sm:block" />
        <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 right-1 w-32 h-24 -scale-x-100 opacity-45 hidden sm:block" />
        <SwallowtailButterflyAccent className="studio-butterfly-float pointer-events-none absolute bottom-16 right-10 w-8 h-7 opacity-50 hidden lg:block" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--studio-blush)] border border-[var(--studio-border-pink)] text-xs font-medium text-[var(--studio-rose)]">
              <Sparkles className="w-3.5 h-3.5" />
              Personal Amazon KDP Book Production Studio
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--studio-plum)] leading-tight">
              Welcome back to your creative book atelier
            </h1>
            <p className="text-sm sm:text-base text-[var(--studio-plum-secondary)] leading-relaxed">
              Bring your externally generated illustrations into polished journals, planners, coloring books,
              and illustrated editions—with multi-font typography, exact KDP compliance checks, and print-ready exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <StudioButton variant="primary" size="lg" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Create New Book
            </StudioButton>
            {activeProject && (
              <StudioButton
                variant="lavender"
                size="lg"
                onClick={() => handleResumeProject(activeProject)}
              >
                Resume "{activeProject.title.slice(0, 22)}{activeProject.title.length > 22 ? '…' : ''}"
                <ArrowRight className="w-4 h-4" />
              </StudioButton>
            )}
          </div>
        </div>

        {/* Studio At-a-Glance Counters */}
        <div className="relative mt-6 pt-5 border-t border-[var(--studio-border-pink)] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] px-4 py-3">
            <div className="text-xs text-[var(--studio-plum-muted)]">Active Book Projects</div>
            <div className="font-editorial text-3xl font-bold text-[var(--studio-plum)] mt-0.5">
              {visibleProjects.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] px-4 py-3">
            <div className="text-xs text-[var(--studio-plum-muted)]">Artwork Assets</div>
            <div className="font-editorial text-3xl font-bold text-[var(--studio-plum)] mt-0.5">
              {assets.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] px-4 py-3">
            <div className="text-xs text-[var(--studio-plum-muted)]">Series Profiles</div>
            <div className="font-editorial text-3xl font-bold text-[var(--studio-plum)] mt-0.5">
              {seriesProfiles.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] px-4 py-3">
            <div className="text-xs text-[var(--studio-plum-muted)]">Ready / Published</div>
            <div className="font-editorial text-3xl font-bold text-[var(--studio-rose)] mt-0.5">
              {visibleProjects.filter((p) => p.status === 'Ready for Export' || p.status === 'Published').length}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Access Studio Cards */}
      <section aria-label="Quick studio access">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-2xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
            Quick Studio Access
            <SwallowtailButterflyAccent className="w-7 h-6 rotate-6 opacity-85 shrink-0" />
          </h2>
        </div>
        <FloralGarlandDivider className="mb-4 -mt-1" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {[
            {
              id: 'artwork' as const,
              title: 'Artwork Library',
              desc: 'Upload & organize illustrations',
              icon: ImageIcon,
              bg: 'bg-[var(--studio-blush)]',
            },
            {
              id: 'cover' as const,
              title: 'Cover Studio',
              desc: 'eBook, paperback & hardcover',
              icon: BookMarked,
              bg: 'bg-[var(--studio-lavender-soft)]',
            },
            {
              id: 'interior' as const,
              title: 'Interior Studio',
              desc: 'Multi-page layouts & journals',
              icon: FileText,
              bg: 'bg-[var(--studio-blush)]',
            },
            {
              id: 'compliance' as const,
              title: 'KDP Compliance',
              desc: 'Strict spec checks & QA',
              icon: ShieldCheck,
              bg: 'bg-[var(--studio-lavender-soft)]',
            },
            {
              id: 'export' as const,
              title: 'Export Center',
              desc: 'Print PDF, PNG, JPEG, WebP',
              icon: Download,
              bg: 'bg-[var(--studio-blush)]',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveModule(card.id)}
                className="studio-card p-4 text-left hover:border-[var(--studio-pink-strong)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col gap-3"
              >
                <div
                  className={`w-11 h-11 rounded-2xl ${card.bg} flex items-center justify-center text-[var(--studio-rose)] border border-[var(--studio-border-pink)]`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--studio-plum)]">{card.title}</div>
                  <div className="text-xs text-[var(--studio-plum-muted)] mt-0.5">{card.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Project Status Pipeline Strip */}
      <section className="relative overflow-hidden studio-card-cream p-5">
        <FloralSprigAccent className="pointer-events-none absolute -top-2 right-28 w-28 h-18 opacity-45 hidden sm:block" />
        <MiniButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-2 right-52 w-6 h-5 opacity-75 hidden md:block" />
        <SwallowtailButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-1 right-6 w-8 h-7 opacity-70 hidden sm:block" />
        <FlowerAccent className="pointer-events-none absolute -bottom-2 left-2 w-8 h-8 opacity-50" />
        <LavenderBlossomAccent className="pointer-events-none absolute -bottom-2 right-2 w-9 h-9 opacity-50" />
        <div className="relative flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <h2 className="text-xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
            <FlowerAccent className="w-5 h-5 opacity-85 shrink-0" />
            Project Status Overview
          </h2>
          <button
            type="button"
            onClick={() => setActiveModule('projects')}
            className="text-xs font-semibold text-[var(--studio-rose)] hover:underline cursor-pointer"
          >
            Manage all projects →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {statusCounts.map(({ status, count }) => (
            <div
              key={status}
              className="rounded-2xl bg-white border border-[var(--studio-border-pink)] px-3.5 py-3 flex items-center justify-between"
            >
              <span className="text-xs font-medium text-[var(--studio-plum-secondary)]">{status}</span>
              <span className="w-7 h-7 rounded-full bg-[var(--studio-blush)] text-[var(--studio-rose)] text-xs font-bold flex items-center justify-center">
                {count}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Main Two-Column Grid: Recent Projects + Recently Edited Designs & Artwork */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
              Recent Book Projects
              <MiniButterflyAccent className="w-6 h-5 rotate-6 opacity-80 shrink-0" />
            </h2>
            <StudioButton variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              New Book
            </StudioButton>
          </div>

          {recentProjects.length === 0 ? (
            <EmptyState
              icon={<FolderHeart className="w-6 h-6" />}
              title="Begin your first KDP book project"
              description="Create a journal, planner, coloring book, activity book, or illustrated book workspace to organize artwork, design covers and interiors, and check KDP compliance."
              action={
                <StudioButton variant="primary" onClick={() => setCreateOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Create New Book
                </StudioButton>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recentProjects.map((project) => {
                const trim = resolveTrimDimensions(project);
                const latestReport = project.complianceHistory[0];
                return (
                  <div
                    key={project.id}
                    className={`studio-card p-5 flex flex-col justify-between gap-4 transition-all ${
                      activeProject?.id === project.id ? 'ring-2 ring-[var(--studio-pink)]' : ''
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-xl font-semibold text-[var(--studio-plum)] truncate">
                            {project.title}
                          </h3>
                          {project.subtitle && (
                            <p className="text-xs text-[var(--studio-plum-muted)] truncate">
                              {project.subtitle}
                            </p>
                          )}
                        </div>
                        <StudioBadge tone={statusTone(project.status)}>{project.status}</StudioBadge>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <StudioBadge tone="cream">
                          {project.bookType === 'Custom'
                            ? project.customBookTypeLabel || 'Custom'
                            : project.bookType}
                        </StudioBadge>
                        <StudioBadge tone="lavender">
                          {trim.widthIn}" × {trim.heightIn}" · {project.bindingType}
                        </StudioBadge>
                        <StudioBadge tone="cream">{project.pageCount} pp</StudioBadge>
                        {latestReport && (
                          <StudioBadge
                            tone={
                              latestReport.overallStatus === 'FAIL'
                                ? 'fail'
                                : latestReport.overallStatus === 'WARNING'
                                  ? 'warn'
                                  : 'pass'
                            }
                          >
                            KDP: {latestReport.overallStatus}
                          </StudioBadge>
                        )}
                      </div>

                      <div className="text-xs text-[var(--studio-plum-muted)] flex items-center gap-1.5 pt-1">
                        <Clock className="w-3.5 h-3.5" />
                        Updated {new Date(project.updatedAt).toLocaleDateString()} ·{' '}
                        {project.coverDesign.layers.length} cover layers ·{' '}
                        {project.interiorDesign.pages.length} designed interior page
                        {project.interiorDesign.pages.length === 1 ? '' : 's'}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--studio-border-pink)]">
                      <StudioButton
                        variant="primary"
                        size="sm"
                        onClick={() => handleResumeProject(project)}
                      >
                        Resume Project
                        <ArrowRight className="w-3.5 h-3.5" />
                      </StudioButton>
                      <StudioButton
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          setActiveModule('projects');
                        }}
                      >
                        Settings
                      </StudioButton>
                      <StudioButton
                        variant="lavender"
                        size="sm"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          setActiveModule('interior');
                        }}
                      >
                        Interior
                      </StudioButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {recentProjects.length > 0 && recentProjects.length <= 4 && (
            <div
              aria-hidden="true"
              className="pointer-events-none hidden xl:flex items-center justify-center gap-3 pt-3 opacity-85 select-none"
            >
              <FlowerBouquetAccent className="w-32 h-24 opacity-80" />
              <MiniButterflyAccent className="studio-butterfly-float-alt w-7 h-6 opacity-85" />
              <FloralVineAccent className="w-56 h-9 opacity-85" />
              <SwallowtailButterflyAccent className="studio-butterfly-float w-8 h-7 opacity-85" />
              <FlowerBouquetAccent className="w-32 h-24 -scale-x-100 opacity-80" />
            </div>
          )}
        </section>

        {/* Right Column: Recently Edited Designs & Recently Imported Artwork */}
        <div className="space-y-6">
          <section className="relative overflow-hidden studio-card p-5 space-y-3.5">
            <FloralSprigAccent className="pointer-events-none absolute -bottom-2 right-1 w-24 h-16 -scale-x-100 opacity-45" />
            <MiniButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-3 right-3 w-6 h-5 opacity-70" />
            <div className="relative flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--studio-rose)]" />
                Recently Edited Designs
              </h2>
            </div>

            {recentlyEditedDesigns.length === 0 ? (
              <p className="text-xs text-[var(--studio-plum-muted)] leading-relaxed">
                Designs you edit in the Book Designer, Cover Studio, or Interior Studio will appear here for
                one-tap resumption.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentlyEditedDesigns.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => handleResumeProject(proj)}
                    className="w-full text-left p-3 rounded-2xl bg-[var(--studio-cream)] hover:bg-[var(--studio-blush)] border border-[var(--studio-border-pink)] transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--studio-plum)] truncate">
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-[var(--studio-plum-muted)]">
                        {proj.coverDesign.layers.length} cover layers · {proj.interiorDesign.pages.length} interior
                        pages
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--studio-rose)] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="relative overflow-hidden studio-card p-5 space-y-3.5">
            <FloralSprigAccent className="pointer-events-none absolute -bottom-2 left-1 w-24 h-16 opacity-40" />
            <ButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute -bottom-1 right-2 w-9 h-8 opacity-55" />
            <div className="relative flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[var(--studio-plum)] flex items-center gap-1.5">
                <LavenderBlossomAccent className="w-5 h-5 opacity-85 shrink-0" />
                Recently Imported Artwork
              </h2>
              <button
                type="button"
                onClick={() => setActiveModule('artwork')}
                className="text-xs font-semibold text-[var(--studio-rose)] hover:underline cursor-pointer"
              >
                Open Library →
              </button>
            </div>

            {recentArtwork.length === 0 ? (
              <div className="text-center py-5 space-y-3">
                <p className="text-xs text-[var(--studio-plum-muted)]">
                  Upload artwork created in your external image tools (PNG, JPEG, WebP, SVG) to reuse across covers
                  and interior pages.
                </p>
                <StudioButton variant="secondary" size="sm" onClick={() => setActiveModule('artwork')}>
                  <ImageIcon className="w-3.5 h-3.5" />
                  Import Artwork
                </StudioButton>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-3">
                {recentArtwork.map((asset) => (
                  <ArtworkMiniCard
                    key={asset.id}
                    asset={asset}
                    onClick={() => setActiveModule('artwork')}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => {
          setActiveProjectId(id);
        }}
      />
    </div>
  );
}
