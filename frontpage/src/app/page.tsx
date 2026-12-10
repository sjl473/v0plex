"use client";

import { useState, useMemo } from "react";
import { Header } from "@/components/header";
import { FilterBar } from "@/components/filter-bar";
import { ArticleList } from "@/components/article-list";
import { Footer } from "@/components/footer";
import articlesData from "@/data/articles.json";
import categoryNamesData from "@/data/category-names.json";
import {
  Grid,
  Column,
  Stack,
} from "@carbon/react";
import type { Article } from "@/types";
import { SITE_TITLE_BASE } from "../../../config/min-site.config";
import { frontpageStrings, interpolateString } from "@/i18n";
import styles from "./page.module.scss";

export default function HomePage() {
  const allArticles = articlesData as Article[];

  const allCategories = useMemo(() => {
    const set = new Set(allArticles.map((a) => a.category));
    return Array.from(set).sort();
  }, [allArticles]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const a of allArticles) {
      for (const t of a.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [allArticles]);

  const [selectedCategories, setSelectedCategories] = useState<string[]>(allCategories);
  const [selectedTags, setSelectedTags] = useState<string[]>(allTags);
  const [page, setPage] = useState(1);

  const categoryNames = categoryNamesData as Record<string, string>;

  const categoryLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const key of allCategories) {
      labels[key] = categoryNames[key] || key;
    }
    return labels;
  }, [allCategories, categoryNames]);

  const filteredArticles = useMemo(() => {
    return allArticles.filter((article) => {
      const categoryMatch =
        selectedCategories.length === 0 ||
        selectedCategories.includes(article.category);

      const tagMatch =
        selectedTags.length === 0 ||
        selectedTags.some((t) => article.tags.includes(t));

      return categoryMatch && tagMatch;
    });
  }, [allArticles, selectedCategories, selectedTags]);

  const handleSelectAll = () => {
    setSelectedCategories(allCategories);
    setSelectedTags(allTags);
    setPage(1);
  };

  const handleDeselectAll = () => {
    setSelectedCategories([]);
    setSelectedTags([]);
    setPage(1);
  };

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.pageMain}>
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <Stack gap={6}>
              <h1 className="cds--type-productive-heading-05">
                {SITE_TITLE_BASE}
              </h1>
              <p className="cds--type-body-long-02">
                {frontpageStrings.hero.tagline}
              </p>
              <p className="cds--type-body-short-01">
                {interpolateString(frontpageStrings.hero.articleSummary, {
                  total: String(allArticles.length),
                  shown: String(filteredArticles.length),
                })}
              </p>
            </Stack>
          </Column>
        </Grid>


        <Grid>
          <Column sm={4} md={8} lg={16}>
            <FilterBar
              categories={allCategories}
              categoryLabels={categoryLabels}
              tags={allTags}
              selectedCategories={selectedCategories}
              selectedTags={selectedTags}
              onCategoriesChange={(items) => {
                setSelectedCategories(items);
                setPage(1);
              }}
              onTagsChange={(items) => {
                setSelectedTags(items);
                setPage(1);
              }}
              onSelectAll={handleSelectAll}
              onDeselectAll={handleDeselectAll}
            />
          </Column>
        </Grid>

        <Grid>
          <Column sm={4} md={8} lg={16}>
            <ArticleList
              articles={filteredArticles}
              categoryLabels={categoryLabels}
              currentPage={page}
              onPageChange={setPage}
            />
          </Column>
        </Grid>
      </main>
      <Footer />
    </div>
  );
}
