"use client";

import { useEffect, useState } from "react";
import { Column, Grid } from "@carbon/react";
import { SITE_AUTHOR } from "../../../config/min-site.config";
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
      <Grid className={styles.footerInner}>
        <Column sm={4} md={3} lg={6} className={styles.brandColumn}>
          <img className={styles.brand} src="/eximbank.svg" alt="中国进出口银行" />
        </Column>
        <Column sm={4} md={5} lg={10} className={styles.author}>
          <span>中国进出口银行</span>
          <span>clpm-wiki</span>
          <span>{SITE_AUTHOR.name}</span>
          <span>
            <a href={`mailto:${SITE_AUTHOR.email}`}>{SITE_AUTHOR.email}</a>
          </span>
          <span>{frontpageStrings.footer.lastBuilt}{buildTime}</span>
        </Column>
      </Grid>
    </footer>
  );
}
