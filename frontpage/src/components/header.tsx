"use client";

import { Asleep, Light } from "@carbon/icons-react";
import { useCarbonTheme } from "@/components/theme-provider";
import styles from "./header.module.scss";

export function Header() {
  const { theme, toggleTheme } = useCarbonTheme();
  const dark = theme === "g100";
  const themeLabel = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <a className={styles.headerBrand} href="/" aria-label="v0plex home">
          <img
            className={styles.headerLogo}
            src="/v0plex_avatar.svg"
            alt=""
            width={24}
            height={24}
          />
          <span>v0plex</span>
        </a>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.headerBtn}
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
          >
            {dark ? <Light size={16} /> : <Asleep size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
