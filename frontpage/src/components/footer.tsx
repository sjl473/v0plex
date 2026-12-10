"use client";

import { useEffect, useState } from "react";
import { SITE_AUTHOR, SITE_TITLE_BASE } from "../../../config/min-site.config";
import { frontpageStrings } from "@/i18n";
import styles from "./footer.module.scss";

const timestamp = process.env.NEXT_PUBLIC_BUILD_DATE;

export function Footer() {
  const [buildTime, setBuildTime] = useState(frontpageStrings.footer.loading);

  useEffect(() => {
    if (timestamp) {
      setBuildTime(`${new Date(timestamp).toISOString().slice(0, 16).replace("T", " ")} UTC`);
    } else {
      setBuildTime(frontpageStrings.footer.unavailable);
    }
  }, []);
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span className={styles.brand}>{SITE_TITLE_BASE}</span>
        <div className={styles.author}>
          <span>
            {SITE_AUTHOR.name} · <a href={`mailto:${SITE_AUTHOR.email}`}>{SITE_AUTHOR.email}</a>
          </span>
          <span>{frontpageStrings.footer.lastBuilt}{buildTime}</span>
        </div>
      </div>
    </footer>
  );
}
