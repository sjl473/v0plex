"use client";

import { Dropdown } from "@carbon/react";
import { useI18n } from "@/i18n/I18nProvider";
import { locales, type Locale } from "@/i18n";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();

  const items = locales.map((l) => ({
    id: l,
    label: t(`language.${l}`) || l.toUpperCase(),
    text: l,
  }));

  const selectedItem = items.find((i) => i.id === locale) || items[0];

  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <Dropdown
        id="language-switcher"
        label="Language"
        titleText=""
        hideLabel
        items={items}
        selectedItem={selectedItem}
        itemToString={(item: any) => (item ? item.label : "")}
        onChange={({ selectedItem }: { selectedItem?: any }) => {
          if (selectedItem?.id) {
            setLocale(selectedItem.id as Locale);
          }
        }}
        size="sm"
        style={{ minWidth: 140 }}
      />
    </div>
  );
}
