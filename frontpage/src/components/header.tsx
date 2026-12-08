"use client";

import {
  Header as CarbonHeader,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderName,
} from "@carbon/react";
import { Asleep, Light } from "@carbon/icons-react";
import { useCarbonTheme } from "@/components/theme-provider";
import styles from "./header.module.scss";

export function Header() {
  const { theme, toggleTheme } = useCarbonTheme();
  const dark = theme === "g100";
  const themeLabel = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <CarbonHeader className={styles.header}>
      <HeaderName href="/" prefix="" className={styles.headerBrand} aria-label="v0plex home">
        <span className={styles.headerBrandText}>v0plex</span>
      </HeaderName>
      <HeaderGlobalBar className={styles.headerActions}>
        <HeaderGlobalAction aria-label={themeLabel} onClick={toggleTheme}>
          {dark ? <Light size={16} /> : <Asleep size={16} />}
        </HeaderGlobalAction>
      </HeaderGlobalBar>
    </CarbonHeader>
  );
}
