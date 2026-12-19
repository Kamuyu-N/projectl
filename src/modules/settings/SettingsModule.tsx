import React, { useEffect, useRef, useState } from 'react';
import {
  HardDrive,
  Download,
  Upload,
  ShieldCheck,
  Palette,
  Info,
  Package,
  RefreshCw,
  Type,
  Laptop,
  Tablet,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { BOOK_TYPES, KDP_TRIM_SIZES } from '../../lib/kdp/specs';
import { ARTWORK_CATEGORIES } from '../artwork/ArtworkLibraryModule';
import { getStorageEstimate, requestPersistentStorage } from '../../db/database';
import { formatBytes } from '../../lib/image/analysis';
import {
  exportFullStudioBackupBlob,
  exportProjectPackageBlob,
  importProjectPackageFile,
  restoreFullStudioBackupFile,
} from '../../lib/transfer/packageManager';
import { triggerBrowserDownload } from '../../lib/export/download';
import type { ArtworkCategory, BookType, StudioSettings } from '../../types/studio';
import {
  ConfirmDialog,
  StudioBadge,
  StudioButton,
  StudioSelect,
} from '../../components/ui/Primitives';
import {
  ButterflyAccent,
  FloralGarlandDivider,
  FloralSprigAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

export function SettingsModule() {
  const {
    settings,
    updateSettings,
    projects,
    assets,
    customFonts,
    typographyPresets,
    seriesProfiles,
    activeProject,
    setActiveModule,
    setActiveProjectId,
    reloadAll,
    notify,
  } = useStudio();

  const [storageInfo, setStorageInfo] = useState({
    usageBytes: 0,
    quotaBytes: 0,
    percentUsed: 0,
    persisted: false,
  });
  const [busy, setBusy] = useState(false);
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const pkgInputRef = useRef<HTMLInputElement>(null);

  const refreshStorage = async () => {
    const est = await getStorageEstimate();
    setStorageInfo(est);
  };

  useEffect(() => {
    refreshStorage();
  }, [projects.length, assets.length]);

  const handleRequestPersist = async () => {
    const ok = await requestPersistentStorage();
    await refreshStorage();
    notify(
      ok
        ? 'Persistent local storage granted by browser.'
        : 'Browser manages storage persistence automatically. On iPad Safari, add My KDP Studio to your Home Screen and keep regular backups.',
      ok ? 'success' : 'info'
    );
  };

  const handleFullBackup = async () => {
    setBusy(true);
    try {
      const { blob, filename, manifest } = await exportFullStudioBackupBlob();
      triggerBrowserDownload(blob, filename);
      notify(
        `Exported full studio backup (${manifest.counts.projects} projects, ${manifest.counts.assets} artwork files).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup export failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackup = async (replaceAll: boolean) => {
    if (!pendingRestoreFile) return;
    setBusy(true);
    try {
      const manifest = await restoreFullStudioBackupFile(pendingRestoreFile, replaceAll);
      await reloadAll();
      await refreshStorage();
      notify(
        `Restored backup (${manifest.counts.projects} projects, ${manifest.counts.assets} artwork files, ${manifest.counts.series} series profiles).`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup restore failed.', 'error');
    } finally {
      setPendingRestoreFile(null);
      setBusy(false);
    }
  };

  const handleExportActivePkg = async () => {
    if (!activeProject) return;
    setBusy(true);
    try {
      const { blob, filename } = await exportProjectPackageBlob(activeProject.id);
      triggerBrowserDownload(blob, filename);
      notify(`Exported "${filename}" for transfer to your iPad or HP Desktop.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Project package export failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImportPkg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const res = await importProjectPackageFile(file, { mode: 'merge-or-replace' });
      await reloadAll();
      setActiveProjectId(res.project.id);
      notify(`Imported project "${res.project.title}" with ${res.importedAssets} artwork asset(s).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Package import failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2 flex-wrap">
          Studio Settings &amp; Backups
          <FlowerAccent className="w-6 h-6 opacity-85 shrink-0" />
          <ButterflyAccent className="studio-butterfly-float w-7 h-6 opacity-85 shrink-0" />
        </h1>
        <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
          Personal publishing defaults, pastel palette preferences, local IndexedDB storage, and iPad ↔ HP Desktop project transfer.
        </p>
      </div>

      {/* Theme Preferences (Strictly Pastel Pink & Lavender Variants) */}
      <section className="relative overflow-hidden studio-card p-6 space-y-4">
        <FloralSprigAccent className="pointer-events-none absolute -top-1 right-3 w-28 h-18 opacity-45 hidden sm:block" />
        <SwallowtailButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-2 right-32 w-8 h-7 opacity-65 hidden md:block" />
        <LavenderBlossomAccent className="pointer-events-none absolute -bottom-2 left-2 w-7 h-7 opacity-40" />
        <div className="relative flex items-center gap-2 text-lg font-editorial font-bold text-[var(--studio-plum)]">
          <Palette className="w-5 h-5 text-[var(--studio-rose)]" />
          Feminine Atelier Palette Preference
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {(
            [
              {
                id: 'blush-atelier',
                name: 'Blush Atelier',
                desc: 'Signature pastel pink, pale lavender & warm white',
                swatches: ['#FFF7FB', '#FFEAF4', '#F9B1D3', '#E0D3F5', '#3A2347'],
              },
              {
                id: 'lavender-mist',
                name: 'Lavender Mist',
                desc: 'Airy pale lilac & delicate rose-pink accents',
                swatches: ['#FAF7FE', '#F0E9FC', '#F2ADD2', '#D9CBF2', '#3A2347'],
              },
              {
                id: 'warm-petal',
                name: 'Warm Petal Cream',
                desc: 'Soft blush cream & muted lavender touches',
                swatches: ['#FFF8FA', '#FFEBF2', '#FBB0CB', '#E3D6F4', '#3A2347'],
              },
            ] as const
          ).map((theme) => {
            const active = settings.themeVariant === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => updateSettings({ themeVariant: theme.id })}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--studio-rose)] bg-[var(--studio-blush)]/60 ring-2 ring-[var(--studio-pink)]'
                    : 'border-[var(--studio-border-pink)] bg-white hover:bg-[var(--studio-cream)]'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-3">
                  {theme.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-6 h-6 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="text-sm font-semibold text-[var(--studio-plum)]">{theme.name}</div>
                <div className="text-xs text-[var(--studio-plum-muted)] mt-0.5">{theme.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Book, Export & Artwork Import Defaults */}
      <section className="studio-card p-6 space-y-5">
        <div className="text-lg font-editorial font-bold text-[var(--studio-plum)]">
          Default Book, Artwork &amp; Export Preferences
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Default Book Type
            </label>
            <StudioSelect
              value={settings.defaultBookType}
              onChange={(e) => updateSettings({ defaultBookType: e.target.value as BookType })}
            >
              {BOOK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </StudioSelect>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Default Trim Size
            </label>
            <StudioSelect
              value={settings.defaultTrimSizeId}
              onChange={(e) => updateSettings({ defaultTrimSizeId: e.target.value })}
            >
              {KDP_TRIM_SIZES.filter((t) => t.id !== 'custom').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </StudioSelect>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Default Export Format
            </label>
            <StudioSelect
              value={settings.defaultExportFormat}
              onChange={(e) =>
                updateSettings({
                  defaultExportFormat: e.target.value as StudioSettings['defaultExportFormat'],
                })
              }
            >
              <option value="PDF">PDF (Print-Ready)</option>
              <option value="PNG">PNG (Lossless)</option>
              <option value="JPEG">JPEG (eBook / Proof)</option>
              <option value="WebP">WebP (Compact Preview)</option>
            </StudioSelect>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Default Resolution
            </label>
            <StudioSelect
              value={settings.defaultResolutionDpi}
              onChange={(e) => updateSettings({ defaultResolutionDpi: Number(e.target.value) })}
            >
              <option value={300}>300 DPI (Official KDP Print Standard)</option>
              <option value={350}>350 DPI (Ultra-Crisp Illustrations)</option>
              <option value={150}>150 DPI (Fast Draft Preview)</option>
            </StudioSelect>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Default Artwork Import Category
            </label>
            <StudioSelect
              value={settings.defaultArtworkCategory}
              onChange={(e) =>
                updateSettings({ defaultArtworkCategory: e.target.value as ArtworkCategory })
              }
            >
              {ARTWORK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </StudioSelect>
          </div>

          <div className="sm:col-span-2 flex flex-col justify-center gap-2.5 pt-2">
            <label className="flex items-center gap-2.5 text-xs text-[var(--studio-plum)] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoTagFromFilename}
                onChange={(e) => updateSettings({ autoTagFromFilename: e.target.checked })}
              />
              Auto-suggest searchable tags from uploaded artwork filenames
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[var(--studio-plum)] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoSaveEnabled}
                onChange={(e) => updateSettings({ autoSaveEnabled: e.target.checked })}
              />
              Automatically save project edits locally as I design
            </label>
          </div>
        </div>
      </section>

      {/* Typography & Compliance Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="studio-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-lg font-editorial font-bold text-[var(--studio-plum)]">
            <Type className="w-5 h-5 text-[var(--studio-rose)]" />
            Typography &amp; Font Library
          </div>
          <p className="text-xs text-[var(--studio-plum-secondary)] leading-relaxed">
            16 bundled commercial-safe OFL font families (36 embedded TTF variants) plus{' '}
            <strong>{customFonts.length}</strong> imported custom font(s) and{' '}
            <strong>{typographyPresets.length}</strong> saved typography presets.
          </p>
          <StudioButton variant="secondary" size="sm" onClick={() => setActiveModule('typography')}>
            Manage Fonts &amp; Presets in Typography Studio
          </StudioButton>
        </section>

        <section className="studio-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-lg font-editorial font-bold text-[var(--studio-plum)]">
            <ShieldCheck className="w-5 h-5 text-[var(--studio-rose)]" />
            Compliance Settings
          </div>
          <label className="flex items-center gap-2.5 text-xs text-[var(--studio-plum)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.strictComplianceBlock}
              onChange={(e) => updateSettings({ strictComplianceBlock: e.target.checked })}
            />
            Enforce strict blocking pop-up when mandatory KDP cover checks fail
          </label>
          <label className="flex items-center gap-2.5 text-xs text-[var(--studio-plum)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.remindRightsBeforeExport}
              onChange={(e) => updateSettings({ remindRightsBeforeExport: e.target.checked })}
            />
            Show commercial-use licensing &amp; KDP AI-disclosure reminder before export
          </label>
          <label className="flex items-center gap-2.5 text-xs text-[var(--studio-plum)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.snapToGuidesDefault}
              onChange={(e) => updateSettings({ snapToGuidesDefault: e.target.checked })}
            />
            Enable snap-to-guides by default on new canvases
          </label>
        </section>
      </div>

      {/* Cross-Device Transfer (iPad <-> HP Desktop) & Local Storage */}
      <section className="relative overflow-hidden studio-card-cream p-6 space-y-5">
        <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 right-2 w-32 h-24 -scale-x-100 opacity-45 hidden sm:block" />
        <MiniButterflyAccent className="studio-butterfly-float pointer-events-none absolute bottom-14 right-28 w-7 h-6 opacity-60 hidden md:block" />
        <FloralSprigAccent className="pointer-events-none absolute -bottom-2 left-2 w-24 h-16 opacity-40" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xl font-editorial font-bold text-[var(--studio-plum)]">
            <HardDrive className="w-5 h-5 text-[var(--studio-rose)]" />
            Local Storage, Backup &amp; iPad ↔ HP Desktop Transfer
          </div>
          <div className="flex items-center gap-2">
            <StudioBadge tone="pink">
              <Tablet className="w-3 h-3" /> iPad Safari
            </StudioBadge>
            <StudioBadge tone="lavender">
              <Laptop className="w-3 h-3" /> Windows Desktop
            </StudioBadge>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[var(--studio-border-pink)] p-4 space-y-2 text-xs text-[var(--studio-plum-secondary)] leading-relaxed">
          <p>
            <strong>Important cross-device note:</strong> Browser IndexedDB storage stays privately on each device and
            does <strong>not</strong> automatically sync between your iPad Safari browser and your Windows HP Desktop.
            To continue a book seamlessly on your other device, export a <strong>.kdpstudio.zip</strong> Project
            Package (or Full Studio Backup), save it via the iPad Files app / iCloud Drive / USB drive, and import it on
            the other device.
          </p>
          <p>
            On iPad Safari, installing My KDP Studio to your Home Screen (Share → Add to Home Screen) helps protect
            local storage from browser inactivity cleanup. No paid cloud sync or external server is required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[var(--studio-border-pink)] p-4 space-y-2">
            <div className="text-xs font-semibold text-[var(--studio-plum)]">IndexedDB Storage Usage</div>
            <div className="font-editorial text-2xl font-bold text-[var(--studio-rose)]">
              {formatBytes(storageInfo.usageBytes)}
            </div>
            <div className="text-[11px] text-[var(--studio-plum-muted)]">
              {projects.length} project(s) · {assets.length} artwork file(s) · {seriesProfiles.length} series
            </div>
            <StudioButton variant="outline" size="sm" onClick={handleRequestPersist}>
              <RefreshCw className="w-3.5 h-3.5" />
              {storageInfo.persisted ? 'Persistent Storage Active' : 'Request Persistent Storage'}
            </StudioButton>
          </div>

          <div className="rounded-2xl bg-white border border-[var(--studio-border-lavender)] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[var(--studio-plum)]">
              Single Project Transfer (.kdpstudio.zip)
            </div>
            <p className="text-[11px] text-[var(--studio-plum-muted)]">
              Bundles editable layers, original artwork, fonts, and linked series profile.
            </p>
            <div className="flex flex-wrap gap-2">
              <StudioButton
                variant="lavender"
                size="sm"
                disabled={!activeProject || busy}
                onClick={handleExportActivePkg}
              >
                <Package className="w-3.5 h-3.5" />
                Export Active Book
              </StudioButton>
              <input
                ref={pkgInputRef}
                type="file"
                accept=".zip,.kdpstudio.zip,application/zip"
                className="hidden"
                onChange={handleImportPkg}
              />
              <StudioButton
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => pkgInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5" />
                Import Package
              </StudioButton>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[var(--studio-border-pink)] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[var(--studio-plum)]">
              Full Studio Backup &amp; Restore
            </div>
            <p className="text-[11px] text-[var(--studio-plum-muted)]">
              Saves every project, artwork asset, series, preset, and setting into one archive.
            </p>
            <div className="flex flex-wrap gap-2">
              <StudioButton variant="primary" size="sm" disabled={busy} onClick={handleFullBackup}>
                <Download className="w-3.5 h-3.5" />
                Export Backup
              </StudioButton>
              <input
                ref={backupInputRef}
                type="file"
                accept=".zip,.kdpstudio-backup.zip,application/zip"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) setPendingRestoreFile(file);
                }}
              />
              <StudioButton
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => backupInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5" />
                Restore Backup
              </StudioButton>
            </div>
          </div>
        </div>
      </section>

      <FloralGarlandDivider className="opacity-85" />

      {/* Application Information & Privacy */}
      <section className="studio-card p-6 space-y-2">
        <div className="flex items-center gap-2 text-lg font-editorial font-bold text-[var(--studio-plum)]">
          <Info className="w-5 h-5 text-[var(--studio-rose)]" />
          Application Information &amp; Privacy
        </div>
        <div className="text-xs text-[var(--studio-plum-secondary)] space-y-1.5 leading-relaxed">
          <p>
            <strong>My KDP Studio v1.0.0</strong> — Personal, local-first Amazon KDP book design &amp; production
            studio for iPad Safari and Windows Desktop.
          </p>
          <p>
            <strong>Privacy Guarantee:</strong> All artwork, manuscripts, fonts, and book projects stay strictly on
            your local device. No artwork is uploaded to external servers, no telemetry is collected, and no paid APIs
            or subscriptions are connected.
          </p>
          <p>
            <strong>Disclaimer:</strong> My KDP Studio is an independent personal publishing tool and is not officially
            affiliated with or endorsed by Amazon or Kindle Direct Publishing. Automated compliance checks assist with
            technical specifications and do not constitute legal advice or guarantee KDP review approval.
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingRestoreFile)}
        title="Restore Full Studio Backup?"
        message={`Merge backup "${pendingRestoreFile?.name}" into your current workspace? Existing unrelated projects will be preserved, and matching IDs will update with the backup contents.`}
        confirmLabel="Restore & Merge Backup"
        onCancel={() => setPendingRestoreFile(null)}
        onConfirm={() => handleRestoreBackup(false)}
      />
    </div>
  );
}
