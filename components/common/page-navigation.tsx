"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { useEffect, useRef, useState, useCallback } from "react"
import { useStrings } from "@/components/common/strings-provider"
import styles from "./page-navigation.module.scss"

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const CONTENT_MAX_WIDTH = 800;

interface SiteNode {
  title: string;
  type: 'folder' | 'page';
  path: string;
  hash: string;
  children: SiteNode[];
}

interface SiteData {
  navigation: SiteNode[];
  images: any[];
}

const flattenPages = (nodes: SiteNode[]): SiteNode[] => {
  let pages: SiteNode[] = [];
  for (const node of nodes) {
    if (node.type === 'page') {
      pages.push(node);
    }
    if (node.children && node.children.length > 0) {
      pages = pages.concat(flattenPages(node.children));
    }
  }
  return pages;
};

const normalizePath = (path: string) => {
  return path.replace(/\/$/, "") || "/"
}

function estimateWidth(text: string, fontSize = 12): number {
  let w = 0;
  for (const char of text) {
    w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(char) ? fontSize : fontSize * 0.6;
  }
  return w;
}

function truncateTitleByWidth(title: string, maxWidth: number): string {
  if (!maxWidth || maxWidth <= 0) return title;
  const ellipsisWidth = estimateWidth('...');
  if (estimateWidth(title) + ellipsisWidth <= maxWidth) return title;

  let low = 0;
  let high = title.length;
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (estimateWidth(title.slice(0, mid)) + ellipsisWidth <= maxWidth) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return title.slice(0, low) + '...';
}

function getButtonAvailableWidth(): number {
  if (typeof window === 'undefined') return 200;

  const firstLink = document.querySelector('[class*="navLink"]') as HTMLElement | null;
  if (firstLink) {
    const style = window.getComputedStyle(firstLink);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;
    return Math.max(40, firstLink.clientWidth - padLeft - padRight);
  }

  const vw = window.innerWidth;
  const padding = vw <= 600 ? 40 : 80;
  return Math.max(40, vw / 2 - padding);
}

export default function PageNavigation() {
  const pathname = usePathname()
  const normalizedPath = normalizePath(pathname)
  const [pages, setPages] = useState<SiteNode[]>([])
  const { strings } = useStrings()
  const navRef = useRef<HTMLDivElement>(null)

  const [prevTruncated, setPrevTruncated] = useState<string>('')
  const [nextTruncated, setNextTruncated] = useState<string>('')

  useEffect(() => {
    const timer = setTimeout(() => {
      if (navRef.current) {
        navRef.current.style.setProperty('--page-nav-max-width', `${CONTENT_MAX_WIDTH}px`)
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    fetch(`${BASE_PATH}/vmdjson/site-data.json`)
      .then(response => response.json())
      .then((data: SiteData) => {
        setPages(flattenPages(data.navigation))
      })
      .catch(() => {
        setPages([])
      })
  }, [])

  const isRoot = normalizedPath === '/' || normalizedPath === '';

  let currentIndex = -1;
  if (!isRoot) {
    currentIndex = pages.findIndex(page => normalizedPath.endsWith(page.path))
  }

  let prevPage: SiteNode | null = null;
  let nextPage: SiteNode | null = null;

  const homePage: SiteNode = {
    title: strings.pageNav.home,
    type: "page",
    path: "",
    hash: "",
    children: []
  };

  if (isRoot) {
    prevPage = null;
    nextPage = pages.length > 0 ? pages[0] : null;
  } else if (currentIndex >= 0) {
    prevPage = currentIndex === 0 ? homePage : (currentIndex > 0 ? pages[currentIndex - 1] : null);
    nextPage = currentIndex < pages.length - 1 ? pages[currentIndex + 1] : null;
  }

  const getNavHref = (page: SiteNode | null) => {
    if (!page) return "#";
    if (!page.path) return "/";
    return page.path;
  };

  const prevTitleRaw = prevPage ? prevPage.title : strings.pageNav.none
  const nextTitleRaw = nextPage ? nextPage.title : strings.pageNav.none

  const recalcTruncation = useCallback(() => {
    const available = getButtonAvailableWidth();
    setPrevTruncated(truncateTitleByWidth(prevTitleRaw, available));
    setNextTruncated(truncateTitleByWidth(nextTitleRaw, available));
  }, [prevTitleRaw, nextTitleRaw]);

  useEffect(() => {
    recalcTruncation();
    window.addEventListener('resize', recalcTruncation);
    return () => window.removeEventListener('resize', recalcTruncation);
  }, [recalcTruncation]);

  return (
    <div ref={navRef} className={styles.navigation}>
      <div className={styles.navContainer}>
        {prevPage ? (
          <Link href={getNavHref(prevPage)} className={styles.navLink} title={prevTitleRaw}>
            <div className={styles.navLabel}>{strings.pageNav.previousPage}</div>
            <div className={styles.navTitle}>{prevTruncated}</div>
          </Link>
        ) : (
          <div className={`${styles.navLink} ${styles.disabled}`}>
            <div className={styles.navLabel}>{strings.pageNav.previousPage}</div>
            <div className={styles.navTitle}>{prevTruncated}</div>
          </div>
        )}

        {nextPage ? (
          <Link href={getNavHref(nextPage)} className={`${styles.navLink} ${styles.nextLink}`} title={nextTitleRaw}>
            <div className={styles.navLabel}>{strings.pageNav.nextPage}</div>
            <div className={styles.navTitle}>{nextTruncated}</div>
          </Link>
        ) : (
          <div className={`${styles.navLink} ${styles.disabled}`}>
            <div className={styles.navLabel}>{strings.pageNav.nextPage}</div>
            <div className={styles.navTitle}>{nextTruncated}</div>
          </div>
        )}
      </div>
    </div>
  )
}
