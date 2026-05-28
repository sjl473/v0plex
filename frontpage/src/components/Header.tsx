"use client";

import { Asleep, Light } from "@carbon/icons-react";
import { Grid, Column } from "@carbon/react";
import { useCarbonTheme } from "./ThemeProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/I18nProvider";

interface HeaderProps {
  languages?: string[];
}

export function Header({ languages = [] }: HeaderProps) {
  const { theme, toggleTheme } = useCarbonTheme();
  const { t } = useI18n();
  const isDark = theme === "g100";
  const showLang = languages.length > 1;

  return (
    <header className="v0plex-header" aria-label="v0plex">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <div className="v0plex-header-inner">
            <a className="v0plex-header-brand" href="/">
              <span>v0plex</span>
            </a>
            <div className="v0plex-header-actions">
              {showLang && (
                <div className="v0plex-header-language">
                  <span className="v0plex-header-lang-label">
                    {t("header.uiLanguage")}
                  </span>
                  <LanguageSwitcher />
                </div>
              )}
              <button
                className="v0plex-header-btn"
                aria-label={
                  isDark
                    ? t("header.switchToLight")
                    : t("header.switchToDark")
                }
                onClick={toggleTheme}
                type="button"
              >
                {isDark ? <Asleep size={20} /> : <Light size={20} />}
              </button>
            </div>
          </div>
        </Column>
      </Grid>
    </header>
  );
}
