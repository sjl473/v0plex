"use client";

import { useMemo } from "react";
import {
  FilterableMultiSelect,
  Dropdown,
  Button,
} from "@carbon/react";
import { Restart, Erase } from "@carbon/icons-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { Locale } from "@/i18n";

interface FilterBarProps {
  categories: string[];
  categoryLabels?: Record<string, string>;
  tags: string[];
  languages: string[];
  selectedCategories: string[];
  selectedTags: string[];
  selectedLanguage: string;
  onCategoriesChange: (items: string[]) => void;
  onTagsChange: (items: string[]) => void;
  onLanguageChange: (lang: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
}

export function FilterBar({
  categories,
  categoryLabels,
  tags,
  languages,
  selectedCategories,
  selectedTags,
  selectedLanguage,
  onCategoriesChange,
  onTagsChange,
  onLanguageChange,
  onSelectAll,
  onDeselectAll,
}: FilterBarProps) {
  const { t } = useI18n();

  const categoryItems = useMemo(
    () => categories.map((c) => ({ id: c, label: categoryLabels?.[c] || c, text: c })),
    [categories, categoryLabels]
  );

  const tagItems = useMemo(
    () => tags.map((t) => ({ id: t, label: t, text: t })),
    [tags]
  );

  const languageItems = useMemo(
    () =>
      languages.map((l) => ({
        id: l,
        label: t(`language.${l}`) || l.toUpperCase(),
        text: l,
      })),
    [languages, t]
  );

  const selectedCategoryItems = useMemo(
    () => selectedCategories.map((c) => ({ id: c, label: categoryLabels?.[c] || c, text: c })),
    [selectedCategories, categoryLabels]
  );

  const selectedTagItems = useMemo(
    () => selectedTags.map((t) => ({ id: t, label: t, text: t })),
    [selectedTags]
  );

  const selectedLanguageItem = useMemo(
    () =>
      selectedLanguage
        ? {
            id: selectedLanguage,
            label: t(`language.${selectedLanguage}`) || selectedLanguage.toUpperCase(),
            text: selectedLanguage,
          }
        : null,
    [selectedLanguage, t]
  );

  const showLang = languages.length > 1;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-end" }}>
      <div style={{ minWidth: 220, flex: "1 1 220px" }}>
        <FilterableMultiSelect
          className="v0plex-filter-select"
          id="category-filter"
          titleText={t("filter.category")}
          items={categoryItems}
          selectedItems={selectedCategoryItems}
          itemToString={(item: any) => (item ? item.label : "")}
          onChange={({ selectedItems }: { selectedItems?: any[] }) => {
            onCategoriesChange(selectedItems?.map((i) => i.id) ?? []);
          }}
          size="md"
        />
      </div>

      <div style={{ minWidth: 220, flex: "1 1 220px" }}>
        <FilterableMultiSelect
          className="v0plex-filter-select"
          id="tag-filter"
          titleText={t("filter.tag")}
          items={tagItems}
          selectedItems={selectedTagItems}
          itemToString={(item: any) => (item ? item.label : "")}
          onChange={({ selectedItems }: { selectedItems?: any[] }) => {
            onTagsChange(selectedItems?.map((i) => i.id) ?? []);
          }}
          size="md"
        />
      </div>

      {showLang && (
        <div style={{ minWidth: 140, flex: "1 1 140px" }}>
          <Dropdown
            id="language-filter"
            titleText={t("filter.language")}
            label={t("filter.allLanguages")}
            items={languageItems}
            selectedItem={selectedLanguageItem}
            itemToString={(item: any) => (item ? item.label : "")}
            onChange={({ selectedItem }: { selectedItem?: any }) => {
              onLanguageChange(selectedItem?.id ?? "");
            }}
            size="md"
          />
        </div>
      )}

      <div style={{ display: "flex", alignItems: "flex-end", gap: "0.5rem" }}>
        <Button
          className="v0plex-filter-btn"
          kind="primary"
          size="md"
          renderIcon={Restart}
          onClick={onSelectAll}
          disabled={
            selectedCategories.length === categories.length &&
            selectedTags.length === tags.length
          }
        >
          {t("filter.selectAll")}
        </Button>
        <Button
          className="v0plex-filter-btn"
          kind="primary"
          size="md"
          renderIcon={Erase}
          onClick={onDeselectAll}
          disabled={
            selectedCategories.length === 0 &&
            selectedTags.length === 0 &&
            (showLang ? selectedLanguage === "" : true)
          }
        >
          {t("filter.deselectAll")}
        </Button>
      </div>
    </div>
  );
}
