"use client";

import { useMemo } from "react";
import {
  FilterableMultiSelect,
  Button,
} from "@carbon/react";
import { Restart, Erase } from "@carbon/icons-react";
import { frontpageStrings, htmlLang, translateFilterWithId } from "@/i18n";
import styles from "./filter-bar.module.scss";

interface FilterBarProps {
  categories: string[];
  categoryLabels?: Record<string, string>;
  tags: string[];
  selectedCategories: string[];
  selectedTags: string[];
  onCategoriesChange: (items: string[]) => void;
  onTagsChange: (items: string[]) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
}

export function FilterBar({
  categories,
  categoryLabels,
  tags,
  selectedCategories,
  selectedTags,
  onCategoriesChange,
  onTagsChange,
  onSelectAll,
  onDeselectAll,
}: FilterBarProps) {
  const categoryItems = useMemo(
    () => categories.map((c) => ({ id: c, label: categoryLabels?.[c] || c, text: c })),
    [categories, categoryLabels]
  );

  const tagItems = useMemo(
    () => tags.map((t) => ({ id: t, label: t, text: t })),
    [tags]
  );

  const selectedCategoryItems = useMemo(
    () => selectedCategories.map((c) => ({ id: c, label: categoryLabels?.[c] || c, text: c })),
    [selectedCategories, categoryLabels]
  );

  const selectedTagItems = useMemo(
    () => selectedTags.map((t) => ({ id: t, label: t, text: t })),
    [selectedTags]
  );

  return (
    <div className={styles.filterBar}>
      <div className={styles.filterField}>
        <FilterableMultiSelect
          className={styles.filterSelect}
          id="category-filter"
          titleText={frontpageStrings.filters.category}
          placeholder={frontpageStrings.filters.placeholder}
          clearSelectionText={frontpageStrings.filters.clearSelection}
          clearSelectionDescription={frontpageStrings.filters.selectionDescription}
          translateWithId={translateFilterWithId}
          locale={htmlLang}
          items={categoryItems}
          selectedItems={selectedCategoryItems}
          itemToString={(item: any) => (item ? item.label : "")}
          onChange={({ selectedItems }: { selectedItems?: any[] }) => {
            onCategoriesChange(selectedItems?.map((i) => i.id) ?? []);
          }}
          size="md"
        />
      </div>

      <div className={styles.filterField}>
        <FilterableMultiSelect
          className={styles.filterSelect}
          id="tag-filter"
          titleText={frontpageStrings.filters.tags}
          placeholder={frontpageStrings.filters.placeholder}
          clearSelectionText={frontpageStrings.filters.clearSelection}
          clearSelectionDescription={frontpageStrings.filters.selectionDescription}
          translateWithId={translateFilterWithId}
          locale={htmlLang}
          items={tagItems}
          selectedItems={selectedTagItems}
          itemToString={(item: any) => (item ? item.label : "")}
          onChange={({ selectedItems }: { selectedItems?: any[] }) => {
            onTagsChange(selectedItems?.map((i) => i.id) ?? []);
          }}
          size="md"
        />
      </div>

      <div className={styles.filterActions}>
        <Button
          className={styles.filterBtn}
          kind="primary"
          size="md"
          renderIcon={Restart}
          onClick={onSelectAll}
          disabled={
            selectedCategories.length === categories.length &&
            selectedTags.length === tags.length
          }
        >
          {frontpageStrings.filters.selectAll}
        </Button>
        <Button
          className={styles.filterBtn}
          kind="primary"
          size="md"
          renderIcon={Erase}
          onClick={onDeselectAll}
          disabled={selectedCategories.length === 0 && selectedTags.length === 0}
        >
          {frontpageStrings.filters.clearAll}
        </Button>
      </div>
    </div>
  );
}
