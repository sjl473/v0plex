/**
 * Category slug utilities.
 *
 * Category folder names may contain Unicode characters (e.g. Chinese).
 * To keep URLs clean and URL-safe, we derive a deterministic slug from the
 * original folder name using the first 6 hex characters of its SHA256 hash.
 */

import crypto from 'crypto';

export function hashCategory(name: string): string {
  return crypto.createHash('sha256').update(name).digest('hex').slice(0, 6);
}

export function isCategorySlug(value: string): boolean {
  return /^[a-f0-9]{6}$/i.test(value);
}

export function getCategorySlug(value: string): string {
  return isCategorySlug(value) ? value : hashCategory(value);
}
