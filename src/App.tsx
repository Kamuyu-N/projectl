import React from 'react';
import { StudioProvider, useStudio } from './state/StudioContext';
import { StudioShell } from './components/layout/StudioShell';
import { DashboardModule } from './modules/dashboard/DashboardModule';
import { ProjectsModule } from './modules/projects/ProjectsModule';
import { ArtworkLibraryModule } from './modules/artwork/ArtworkLibraryModule';
import { BookDesignerModule } from './modules/designer/BookDesignerModule';
import { CoverStudioModule } from './modules/cover/CoverStudioModule';
import { InteriorStudioModule } from './modules/interior/InteriorStudioModule';
import { TypographyStudioModule } from './modules/typography/TypographyStudioModule';
import { SeriesStudioModule } from './modules/series/SeriesStudioModule';
import { ComplianceModule } from './modules/compliance/ComplianceModule';
import { ExportCenterModule } from './modules/export/ExportCenterModule';
import { SettingsModule } from './modules/settings/SettingsModule';
import { ButterflyAccent } from './components/ui/Accents';
import { GlitterTrail } from './components/ui/GlitterTrail';

function StudioWorkspaceRouter() {
  const { ready, activeModule } = useStudio();

  if (!ready) {
    return (
      <div className="min-h-screen bg-[var(--studio-bg)] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-3xl bg-[var(--studio-blush)] border border-[var(--studio-border-pink)] flex items-center justify-center mb-4 animate-pulse">
          <ButterflyAccent className="w-12 h-11" />
        </div>
        <h1 className="font-editorial text-3xl font-bold text-[var(--studio-plum)]">My KDP Studio</h1>
        <p className="text-sm text-[var(--studio-plum-muted)] mt-1">
          Opening your local creative workspace…
        </p>
      </div>
    );
  }

  return (
    <StudioShell>
      {activeModule === 'dashboard' && <DashboardModule />}
      {activeModule === 'projects' && <ProjectsModule />}
      {activeModule === 'artwork' && <ArtworkLibraryModule />}
      {activeModule === 'designer' && <BookDesignerModule />}
      {activeModule === 'cover' && <CoverStudioModule />}
      {activeModule === 'interior' && <InteriorStudioModule />}
      {activeModule === 'typography' && <TypographyStudioModule />}
      {activeModule === 'series' && <SeriesStudioModule />}
      {activeModule === 'compliance' && <ComplianceModule />}
      {activeModule === 'export' && <ExportCenterModule />}
      {activeModule === 'settings' && <SettingsModule />}
    </StudioShell>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <StudioWorkspaceRouter />
      <GlitterTrail />
    </StudioProvider>
  );
}
