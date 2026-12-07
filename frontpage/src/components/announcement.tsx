"use client";

import { Theme, OrderedList, ListItem } from "@carbon/react";
import styles from "./announcement.module.scss";

export function Announcement() {
  return (
    <Theme>
      <p className={`cds--type-body-long-02 ${styles.intro}`}>
        Build focused documentation sites from one Markdown grammar and one canonical IR.
      </p>
      <OrderedList className={styles.list}>
        <ListItem>
          Each category is an independent small site with its own navigation, articles, assets, and search index.
        </ListItem>
        <ListItem>
          The same VMD syntax drives React pages, search text, and optional per-site VMD archives.
        </ListItem>
        <ListItem>
          MathJax, IBM Plex fonts, images, and other runtime assets are served locally for offline use.
        </ListItem>
        <ListItem>
          Maintained by sjl473. Contact: <a href="mailto:sjl473@outlook.com">sjl473@outlook.com</a>.
        </ListItem>
      </OrderedList>
      <br />
      <br />
    </Theme>
  );
}
