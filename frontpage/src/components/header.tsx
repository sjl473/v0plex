"use client";

import { Asleep, Light } from "@carbon/icons-react";
import { useCarbonTheme } from "@/components/theme-provider";
import styles from "./header.module.css";

export function Header() {
  const { theme, toggleTheme } = useCarbonTheme();
  const dark = theme === "g100";

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <a className={styles.headerBrand} href="/" aria-label="CLPM-WIKI 首页">
          <img
            className={styles.headerLogo}
            src="/eximbank.svg"
            alt="CLPM-WIKI"
            width={72}
            height={72}
          />
        </a>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.headerBtn}
            onClick={toggleTheme}
            aria-label={dark ? "切换到浅色主题" : "切换到深色主题"}
            title={dark ? "切换到浅色主题" : "切换到深色主题"}
          >
            {dark ? <Light size={16} /> : <Asleep size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
