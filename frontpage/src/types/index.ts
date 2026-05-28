export interface Article {
  title: string;
  path: string;
  hash: string;
  locale: string;
  category: string;
  tags: string[];
  createdAt: string;
  lastUpdatedAt: string;
  folderPath: string;
}

export interface CategoryGroup {
  name: string;
  articles: Article[];
}

export interface TagGroup {
  name: string;
  articles: Article[];
}

export type ViewMode = "categories" | "tags";
