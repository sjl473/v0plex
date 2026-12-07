"use client"

import type React from "react"
import {useCallback, useEffect, useRef, useState} from "react"
import Link from "next/link"
import {usePathname} from "next/navigation"
import {Search, X} from "lucide-react"
import {ChevronDown, ChevronRight} from "@carbon/icons-react"
import {useStrings} from "@/components/common/strings-provider"
import styles from "./sidebar.module.scss"

interface NavItem {
    title: string
    path?: string
    type?: 'folder' | 'page'
    category?: string
    children?: NavItem[]
}

interface SearchPointer {
    hash: string;
    path: string;
    title: string;
    category?: string;
}

interface SiteData {
    navigation: NavItem[];
    images: any[];
    searchIndex?: SearchPointer[];
}

interface CarbonSidebarProps {
    isMobileOpen: boolean
    onCloseMobile: () => void
    width: number
    onResize: (width: number) => void
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const loadSiteData = async (): Promise<SiteData | null> => {
    try {
        const response = await fetch(`${BASE_PATH}/vmdjson/site-data.json`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Failed to load site data:', error);
        return null;
    }
};

function generateUniqueId(item: NavItem, parentId: string = ""): string {
    const baseId = item.path || item.title;
    return parentId ? `${parentId}/${baseId}` : baseId;
}

function isActivePage(pathname: string, item: NavItem): boolean {
    if (!item.path || (item.children && item.children.length > 0)) {
        return false
    }

    const normalizePath = (path: string) => {
        return path.replace(/\/$/, "") || "/"
    }

    const normalizedPathname = normalizePath(pathname)
    const normalizedItemPath = normalizePath(item.path || '')

    return normalizedPathname === normalizedItemPath
}

function hasActiveChild(pathname: string, item: NavItem): boolean {
    if (!item.children || item.children.length === 0) {
        return false
    }

    return item.children.some(child => isActivePage(pathname, child) || hasActiveChild(pathname, child))
}

function shouldExpand(pathname: string, item: NavItem, itemId: string, manuallyExpandedItems: Set<string>, manuallyCollapsedItems: Set<string>): boolean {
    if (!item.children || item.children.length === 0) {
        return false
    }

    if (manuallyCollapsedItems.has(itemId)) {
        return false
    }

    if (manuallyExpandedItems.has(itemId)) {
        return true
    }

    return hasActiveChild(pathname, item)
}

export default function Sidebar({isMobileOpen, onCloseMobile, width, onResize}: CarbonSidebarProps) {
    const [searchQuery, setSearchQuery] = useState("")
    const [manuallyExpandedItems, setManuallyExpandedItems] = useState<Set<string>>(new Set())
    const [manuallyCollapsedItems, setManuallyCollapsedItems] = useState<Set<string>>(new Set())
    const [isResizing, setIsResizing] = useState(false)
    const [navStructure, setNavStructure] = useState<NavItem[]>([])
    const [siteData, setSiteData] = useState<SiteData | null>(null)
    const [searchStrings, setSearchStrings] = useState<Map<string, string>>(new Map())
    const [searchStringsLoaded, setSearchStringsLoaded] = useState(false)
    const [debouncedQuery, setDebouncedQuery] = useState("")
    const sidebarRef = useRef<HTMLDivElement>(null)
    const pathname = usePathname()
    const { strings } = useStrings()

    useEffect(() => {
        loadSiteData().then(data => {
            if (data) {
                setSiteData(data);
                setNavStructure(data.navigation || []);
            }
        });
    }, []);

    useEffect(() => {
        if (!siteData?.searchIndex || siteData.searchIndex.length === 0) {
            setSearchStringsLoaded(true);
            return;
        }

        let cancelled = false;
        setSearchStringsLoaded(false);

        const loadStrings = async () => {
            const map = new Map<string, string>();
            await Promise.all(
                siteData.searchIndex!.map(async (pointer) => {
                    try {
                        const response = await fetch(`${BASE_PATH}/vmdjson/search-strings/${pointer.hash}.txt`);
                        if (response.ok) {
                            const text = await response.text();
                            map.set(pointer.hash, text);
                        } else {
                            console.warn(`Failed to load search string for ${pointer.hash}: ${response.status}`);
                        }
                    } catch (error) {
                        console.error(`Failed to load search string for ${pointer.hash}:`, error);
                    }
                })
            );

            if (!cancelled) {
                setSearchStrings(map);
                setSearchStringsLoaded(true);
            }
        };

        loadStrings();
        return () => { cancelled = true; };
    }, [siteData]);

    useEffect(() => {
        setManuallyCollapsedItems(prev => {
            const newSet = new Set(prev)

            const clearCollapsedForActiveParents = (items: NavItem[], parentId: string = "") => {
                for (const item of items) {
                    const itemId = generateUniqueId(item, parentId);
                    if (item.children && hasActiveChild(pathname, item)) {
                        newSet.delete(itemId)
                    }
                    if (item.children) {
                        clearCollapsedForActiveParents(item.children, itemId)
                    }
                }
            }

            clearCollapsedForActiveParents(navStructure)
            return newSet
        })
    }, [pathname, navStructure])

    const normalizedQuery = searchQuery.trim().toLowerCase()

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(normalizedQuery), 150);
        return () => clearTimeout(timer);
    }, [normalizedQuery]);

    interface SearchResult {
        title: string;
        path?: string;
        hits?: number;
        score?: number;
        fromTitle?: boolean;
        exactMatch?: boolean;
    }

    const searchResults: SearchResult[] = [];

    const validPaths = new Set<string>();
    const collectPaths = (nodes: NavItem[]) => {
        for (const node of nodes) {
            if (node.path) {
                validPaths.add(node.path);
            }
            if (node.children) {
                collectPaths(node.children);
            }
        }
    };
    collectPaths(navStructure);

    if (debouncedQuery && searchStringsLoaded) {
        interface PageHitData {
            title: string;
            score: number;
            rawHits: number;
            fromTitle: boolean;
            exactMatch: boolean;
        }
        const pageHits: Record<string, PageHitData> = {};

        for (const pointer of siteData?.searchIndex || []) {
            if (!validPaths.has(pointer.path)) {
                continue;
            }

            const content = searchStrings.get(pointer.hash);
            if (!content) {
                continue;
            }

            const lowerContent = content.toLowerCase();
            const lowerTitle = pointer.title.toLowerCase();
            const query = debouncedQuery;

            const contentMatches = lowerContent.split(query).length - 1;
            const titleMatches = lowerTitle.split(query).length - 1;

            if (contentMatches === 0 && titleMatches === 0) {
                continue;
            }

            const titleBoost = 1000;
            const score = contentMatches + titleMatches * titleBoost;

            pageHits[pointer.path] = {
                title: pointer.title,
                score,
                rawHits: contentMatches + titleMatches,
                fromTitle: titleMatches > 0,
                exactMatch: lowerTitle === query,
            };
        }

        for (const [path, data] of Object.entries(pageHits)) {
            searchResults.push({
                title: data.title,
                path: path,
                hits: data.rawHits,
                score: data.score,
                fromTitle: data.fromTitle,
                exactMatch: data.exactMatch
            });
        }

        searchResults.sort((a, b) => {
            if (a.exactMatch && !b.exactMatch) return -1;
            if (!a.exactMatch && b.exactMatch) return 1;
            return (b.score || 0) - (a.score || 0);
        });
    }

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        return
    }, [])

    const toggleExpanded = (itemId: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!itemId) return;

        setManuallyExpandedItems(prevExpanded => {
            const newExpanded = new Set(prevExpanded);

            if (newExpanded.has(itemId)) {
                newExpanded.delete(itemId);
            } else {
                newExpanded.add(itemId);
            }

            setManuallyCollapsedItems(prev => {
                const newCollapsed = new Set(prev);
                if (newExpanded.has(itemId)) {
                    newCollapsed.delete(itemId);
                } else {
                    newCollapsed.add(itemId);
                }
                return newCollapsed;
            });

            return newExpanded;
        });
    };

    const clearSearch = () => {
        setSearchQuery("")
    }

    const handleItemClick = (item: NavItem, itemId: string, e: React.MouseEvent) => {
        const hasChildren = item.children && item.children.length > 0

        if (hasChildren) {
            toggleExpanded(itemId, e)
        } else if (item.path) {
            onCloseMobile()
        } else {
            e.preventDefault()
        }
    }

    const renderNavItem = (item: NavItem, level = 0, parentId: string = "") => {
        const itemId = generateUniqueId(item, parentId);
        const isActive = isActivePage(pathname, item)
        const isExpanded = shouldExpand(pathname, item, itemId, manuallyExpandedItems, manuallyCollapsedItems)
        const hasChildren = item.children && item.children.length > 0
        const paddingLeft = `${0.5 + level * 0.5}rem`

        return (<div key={itemId}>
            <div
                className={`${styles.navItem} ${isActive ? styles.active : ""} ${hasChildren ? styles.hasChildren : ""}`}
                style={{paddingLeft}}
            >
                {hasChildren ? (<button
                    className={styles.navItemButton}
                    onClick={(e) => handleItemClick(item, itemId, e)}
                    aria-label={isExpanded ? strings.sidebar.collapse : strings.sidebar.expand}
                    aria-expanded={isExpanded}
                >
                    <span className={styles.navItemText}>{item.title}</span>
                    <span className={styles.navItemChevron} aria-hidden="true">
                {isExpanded ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
              </span>
                </button>) : item.path ? (
                    <Link href={item.path} className={styles.navItemLink} onClick={onCloseMobile}>
                        <span className={styles.navItemText}>{item.title}</span>
                    </Link>) : (<span className={styles.navItemText}>{item.title}</span>)}
            </div>
            {hasChildren && isExpanded && (<div>
                {item.children?.map((child) => renderNavItem(child, level + 1, itemId))}
            </div>)}
        </div>)
    }

    return (<>
        <div
            ref={sidebarRef}
            className={`${styles.sidebar} ${isMobileOpen ? styles.mobileOpen : ""}`}
            style={{width: `${width}px`}}
        >
            <div className={styles.searchSection}>
                <div className={styles.searchContainer}>
                    <Search size={10} className={styles.searchIcon} strokeWidth={1.5}/>
                    <input
                        type="text"
                        placeholder={strings.sidebar.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={styles.searchInput}
                    />
                    {searchQuery && (<button onClick={clearSearch} className={styles.searchClearButton}
                                             aria-label={strings.sidebar.clearSearch}>
                        <X size={10} strokeWidth={1.5}/>
                    </button>)}
                </div>
            </div>

            <div className={styles.navigationContent}>
                {searchQuery ? (<div className={styles.searchResults}>
                    <div className={styles.searchResultsHeader}>{strings.sidebar.searchResults}({searchResults.length})</div>
                    <div className={styles.searchResultsList}>
                        {!searchStringsLoaded ? (
                            <div className={styles.noResults}>Loading search index...</div>
                        ) : searchResults.length > 0 ? (searchResults.map((item) => (<div
                            key={item.path || item.title}
                            className={`${styles.searchResultItem} ${item.path && isActivePage(pathname, { title: item.title, path: item.path }) ? styles.active : ""}`}
                        >
                            {item.path ? (
                                <Link href={item.path} className={styles.searchResultLink}
                                      onClick={onCloseMobile}>
                                    <div className={styles.searchResultTitle}>
                                        {item.title}
                                        {item.hits ? (
                                            <span className={styles.searchHits}>
                                                ({item.hits} {strings.sidebar.hits})
                                            </span>
                                        ) : null}
                                    </div>
                                </Link>) : (
                                <div className={styles.searchResultTitle}>{item.title}</div>)}
                        </div>))) : (<div className={styles.noResults}>{strings.sidebar.noResults}</div>)}
                    </div>
                </div>) : null}

                <div className={styles.directoryStructure}>
                    <div className={styles.allArticlesHeader}>{strings.sidebar.allPosts || 'All Posts'}</div>
                    <div className={styles.directoryStructureContent}>
                        <div
                            className={`${styles.navItem} ${(pathname === '/' || (/^\/[^/]+\/\s*$/.test(pathname) && pathname.split('/').filter(Boolean).length === 1)) ? styles.active : ''}`}
                            style={{paddingLeft: '0.5rem'}}
                        >
                            <Link href="/" className={styles.navItemLink} onClick={onCloseMobile}>
                                <span className={styles.navItemText}>{strings.sidebar.index}</span>
                            </Link>
                        </div>
                        {navStructure.map((item) => renderNavItem(item))}
                    </div>
                </div>
            </div>

            <div className={`${styles.resizeHandle} ${isResizing ? styles.resizing : ""}`}
                 onMouseDown={handleMouseDown}/>
        </div>

        {isMobileOpen && (<div className={`${styles.mobileOverlay} ${isMobileOpen ? styles.show : ""}`}
                               onClick={onCloseMobile}/>)}
    </>)
}