/**
 * Cross-device file download helper compatible with Windows Desktop browsers
 * and iPad Safari (Files app download manager).
 */
export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const safeName = sanitizeFilename(filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Give iPad Safari generous time before revoking the object URL
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120) || 'my-kdp-studio-file';
}

export function makeStudioSlug(title: string): string {
  return sanitizeFilename(title.toLowerCase()) || 'book-project';
}
