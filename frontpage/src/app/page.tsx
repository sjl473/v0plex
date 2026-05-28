"use client";

import { useState, useMemo } from "react";
import { Header } from "@/components/Header";
import { FilterBar } from "@/components/FilterBar";
import { ArticleList } from "@/components/ArticleList";
import { useI18n } from "@/i18n/I18nProvider";
import articlesData from "@/data/articles.json";
import categoryNamesData from "@/data/category-names.json";
import {
  Grid,
  Column,
  Stack,
} from "@carbon/react";
import type { Article } from "@/types";

export default function HomePage() {
  const { t } = useI18n();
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

  const allLanguages = useMemo(() => {
    const set = new Set(allArticles.map((a) => a.locale));
    return Array.from(set).sort();
  }, [allArticles]);

  // Default language: prefer "en", fallback to first available
  const defaultLanguage = useMemo(() => {
    if (allLanguages.includes("en")) return "en";
    return allLanguages[0] || "";
  }, [allLanguages]);

  const [selectedCategories, setSelectedCategories] = useState<string[]>(allCategories);
  const [selectedTags, setSelectedTags] = useState<string[]>(allTags);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(defaultLanguage);
  const [page, setPage] = useState(1);

  const categoryNames = categoryNamesData as Record<string, Record<string, string>>;

  const categoryLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const key of allCategories) {
      labels[key] = categoryNames[key]?.[selectedLanguage] || key;
    }
    return labels;
  }, [allCategories, categoryNames, selectedLanguage]);

  // If a filter group has selections, article must match at least one.
  // If a filter group is empty, that condition is ignored (auto-true).
  const filteredArticles = useMemo(() => {
    return allArticles.filter((article) => {
      const categoryMatch =
        selectedCategories.length === 0 ||
        selectedCategories.includes(article.category);

      const tagMatch =
        selectedTags.length === 0 ||
        selectedTags.some((t) => article.tags.includes(t));

      const languageMatch =
        selectedLanguage === "" || article.locale === selectedLanguage;

      return categoryMatch && tagMatch && languageMatch;
    });
  }, [allArticles, selectedCategories, selectedTags, selectedLanguage]);

  const handleSelectAll = () => {
    setSelectedCategories(allCategories);
    setSelectedTags(allTags);
    // Keep current language selection
    setPage(1);
  };

  const handleDeselectAll = () => {
    setSelectedCategories([]);
    setSelectedTags([]);
    // Do NOT clear language selection
    setPage(1);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "var(--cds-background)",
      }}
    >
      <Header languages={allLanguages} />
      <main style={{ flex: 1, padding: "4.5rem 0 3rem" }}>
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <Stack gap={6}>
              <h1 className="cds--type-productive-heading-05">
                {t("page.title")}
              </h1>
              <p className="cds--type-body-long-01">
                {t("page.description")}
              </p>
              <p className="cds--type-body-short-01">
                {t("page.articleCount", {
                  count: filteredArticles.length,
                  total: allArticles.length,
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
              languages={allLanguages}
              selectedCategories={selectedCategories}
              selectedTags={selectedTags}
              selectedLanguage={selectedLanguage}
              onCategoriesChange={(items) => {
                setSelectedCategories(items);
                setPage(1);
              }}
              onTagsChange={(items) => {
                setSelectedTags(items);
                setPage(1);
              }}
              onLanguageChange={(lang) => {
                setSelectedLanguage(lang);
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
    </div>
  );
}
