"use client";

import { useEffect, useState } from "react";
import styles from "./footer.module.scss";

const timestamp = process.env.NEXT_PUBLIC_BUILD_DATE;

export function Footer() {
  const [buildTime, setBuildTime] = useState("Loading...");

  useEffect(() => {
    if (timestamp) {
      setBuildTime(`${new Date(timestamp).toISOString().slice(0, 16).replace("T", " ")} UTC`);
    } else {
      setBuildTime("Unavailable");
    }
  }, []);
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span className={styles.brand}>v0plex</span>
        <div className={styles.author}>
          <span>
            sjl473 · <a href="mailto:sjl473@outlook.com">sjl473@outlook.com</a>
          </span>
          <span>Last built: {buildTime}</span>
        </div>
      </div>
    </footer>
  );
}
