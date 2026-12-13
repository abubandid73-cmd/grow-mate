export interface AppUpdate {
  build: number;
  version: string;
  /** The installed app is too old to keep working: the notice cannot be put off. */
  required: boolean;
  notes: { uz: string; ru: string; en: string };
}

/** Reads `version.json`; null when the installed build is up to date or the file makes no sense. */
export function parseUpdate(data: unknown, installedBuild: number): AppUpdate | null {
  let d: any = data;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch {
      return null;
    }
  }
  if (!d || !Number.isInteger(d.build) || typeof d.version !== 'string' || !(installedBuild > 0)) return null;
  if (d.build <= installedBuild) return null;
  const note = (lang: string) => (typeof d.notes?.[lang] === 'string' ? d.notes[lang] : '');
  return {
    build: d.build,
    version: d.version,
    required: Number.isInteger(d.minBuild) && installedBuild < d.minBuild,
    notes: { uz: note('uz'), ru: note('ru'), en: note('en') },
  };
}
