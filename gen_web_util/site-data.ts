import fs from 'node:fs';
import path from 'node:path';
import { BUILD_CONFIG } from './build-config';
import { createEditUrl } from './edit-links';
import type { CategoriesData, NavigationNode, SiteData, TaggedTitles } from '../vmd_parser/types';

export interface SiteDataInput {
  navigation: NavigationNode[];
  images: { originalPath: string; hashPath: string }[];
  categories: Record<string, string>;
}

export function writeSiteData(projectRoot: string, input: SiteDataInput): void {
  const tags: Record<string, { title: string; path: string }[]> = {};
  const taggedTitles: TaggedTitles = {};
  const categoriesData: CategoriesData = {};

  const visit = (nodes: NavigationNode[]): void => {
    for (const node of nodes) {
      if (node.type === 'page') {
        const editUrl = createEditUrl(node.mdPath);
        if (editUrl) node.editUrl = editUrl;
        const category = node.category || 'default';
        (categoriesData[category] ||= { articles: [] }).articles.push({
          title: node.title,
          path: node.path,
          tags: node.tags,
          createdAt: node.createdAt,
          lastUpdatedAt: node.lastUpdatedAt,
          author: node.author,
          folderPath: node.folderPath
        });
        for (const tag of node.tags) {
          (tags[tag] ||= []).push({ title: node.title, path: node.path });
          (taggedTitles[tag] ||= []).push({
            title: node.title,
            path: node.path,
            category: node.category,
            createdAt: node.createdAt,
            lastUpdatedAt: node.lastUpdatedAt,
            author: node.author,
            folderPath: node.folderPath
          });
        }
      }
      visit(node.children || []);
    }
  };
  visit(input.navigation);

  const siteData: SiteData = {
    navigation: input.navigation,
    images: input.images,
    ...(Object.keys(input.categories).length ? { categories: input.categories } : {}),
    ...(Object.keys(tags).length ? { tags, taggedTitles } : {}),
    ...(Object.keys(categoriesData).length ? { categoriesData } : {})
  };

  const directory = path.join(projectRoot, BUILD_CONFIG.PUBLIC_DIR, BUILD_CONFIG.VMD_JSON_DIR);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(
    path.join(directory, BUILD_CONFIG.SITE_DATA_JSON),
    JSON.stringify(siteData, null, 2)
  );
}
