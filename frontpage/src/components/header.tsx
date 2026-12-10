"use client";

import {
  Header as CarbonHeader,
  HeaderGlobalAction,
  HeaderGlobalBar,
} from "@carbon/react";
import { Asleep, Light } from "@carbon/icons-react";
import { useCarbonTheme } from "@/components/theme-provider";
import { SITE_TITLE_BASE } from "../../../config/min-site.config";
import { frontpageStrings } from "@/i18n";
import styles from "./header.module.scss";

export function Header() {
  const { theme, toggleTheme } = useCarbonTheme();
  const dark = theme === "g100";
  const themeLabel = dark
    ? frontpageStrings.header.switchToLight
    : frontpageStrings.header.switchToDark;

  return (
    <CarbonHeader className={styles.header}>
      <span className={styles.headerBrand}>
        <span className={styles.headerBrandText}>{SITE_TITLE_BASE}</span>
      </span>
      <HeaderGlobalBar className={styles.headerActions}>
        <HeaderGlobalAction aria-label={themeLabel} onClick={toggleTheme}>
          {dark ? <Light size={16} /> : <Asleep size={16} />}
        </HeaderGlobalAction>
      </HeaderGlobalBar>
    </CarbonHeader>
  );
}
