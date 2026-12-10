import fs from 'node:fs';
import path from 'node:path';
import { strToU8, zipSync } from 'fflate';

const VMD_OUTPUT_PATHS = [
  'app/page',
  'app/page.tsx',
  'public/vmdcode',
  'public/vmdimage',
  'public/vmdjson',
] as const;

export interface VmdArchiveCategory {
  id: string;
  slug: string;
  files: string[];
}

function listFiles(root: string, directory = root): string[] {
  if (!fs.existsSync(directory)) return [];
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(root, absolute));
    } else if (entry.isFile()) {
      files.push(path.relative(root, absolute).split(path.sep).join('/'));
    }
  }
  return files.sort();
}

/** Stage one category before the shared app/public directories are rebuilt. */
export function stageVmdSite(
  projectRoot: string,
  stagingRoot: string,
  category: string,
  categorySlug: string,
): VmdArchiveCategory {
  const slug = categorySlug || 'site';
  const siteRoot = path.join(stagingRoot, slug);
  fs.rmSync(siteRoot, { recursive: true, force: true });

  for (const relativePath of VMD_OUTPUT_PATHS) {
    const source = path.join(projectRoot, relativePath);
    if (!fs.existsSync(source)) continue;
    const destination = path.join(siteRoot, relativePath);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.cpSync(source, destination, { recursive: true });
  }

  const files = listFiles(siteRoot);
  if (files.length === 0) {
    throw new Error(`[archive] No generated VMD files found for category "${category}".`);
  }
  return { id: category, slug, files };
}

/** Write one archive containing a separate top-level folder for every site. */
export function writeVmdArchive(
  stagingRoot: string,
  outputPath: string,
  categories: VmdArchiveCategory[],
): void {
  if (categories.length === 0) throw new Error('[archive] No sites were staged.');

  const entries: Record<string, Uint8Array> = {};
  for (const relativePath of listFiles(stagingRoot)) {
    entries[relativePath] = fs.readFileSync(path.join(stagingRoot, relativePath));
  }
  entries['manifest.json'] = strToU8(`${JSON.stringify({
    formatVersion: 1,
    categories: categories.map(({ id, slug, files }) => ({
      id,
      slug,
      directory: `${slug}/`,
      files,
    })),
  }, null, 2)}\n`);

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, zipSync(entries, { level: 6 }));
}
