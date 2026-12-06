import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BUILD_CONFIG } from '../config/site.config';

/** Image and code-file side effects shared by the compiler and site data. */
export class AssetManager {
  private readonly imageMap = new Map<string, string>();
  protected readonly siteImages: { originalPath: string; hashPath: string }[] = [];

  constructor(protected readonly projectRoot: string) {}

  public validateImageExists(imagePath: string, location?: { file?: string }): void {
    if (/^https?:\/\//.test(imagePath)) {
      throw new Error(`Remote images are not allowed: ${imagePath}`);
    }
    if (this.imageMap.has(path.basename(decodeURIComponent(imagePath)))) return;
    if (!this.imageCandidates(imagePath, location?.file).some(candidate => fs.existsSync(candidate))) {
      throw new Error(`Image not found${location?.file ? ` in ${location.file}` : ''}: ${imagePath}`);
    }
  }

  public writeCodeFile(content: string, hash: string): void {
    const directory = path.join(this.projectRoot, BUILD_CONFIG.PUBLIC_DIR, BUILD_CONFIG.VMD_CODE_DIR);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, `${hash}.txt`), content);
  }

  public processImageAndGetHash(originalPath: string, currentFile?: string): string | null {
    const source = this.imageCandidates(originalPath, currentFile).find(candidate => fs.existsSync(candidate));
    if (!source) return null;

    const content = fs.readFileSync(source);
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    const extension = path.extname(source).toLowerCase();
    const hashName = `${hash}${extension}`;
    const directory = path.join(this.projectRoot, BUILD_CONFIG.PUBLIC_DIR, BUILD_CONFIG.VMD_IMAGE_DIR);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, hashName), content);
    this.imageMap.set(path.basename(source), hashName);

    const hashPath = path.join(BUILD_CONFIG.VMD_IMAGE_DIR, hashName);
    if (!this.siteImages.some(image => image.hashPath === hashPath)) {
      this.siteImages.push({
        originalPath: path.relative(this.projectRoot, source),
        hashPath
      });
    }
    return hash;
  }

  private imageCandidates(imagePath: string, currentFile?: string): string[] {
    const decoded = decodeURIComponent(imagePath);
    return [
      path.join(this.projectRoot, 'dev', 'assets', 'images', decoded),
      path.join(this.projectRoot, 'dev', 'assets', 'images', path.basename(decoded)),
      path.join(this.projectRoot, 'public', decoded),
      ...(currentFile ? [path.resolve(path.dirname(path.isAbsolute(currentFile)
        ? currentFile
        : path.join(this.projectRoot, currentFile)), decoded)] : []),
      path.join(this.projectRoot, decoded)
    ];
  }
}
