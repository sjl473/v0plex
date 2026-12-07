"use client"

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './edit-this-page.module.scss';
import { useStrings } from './strings-provider';

interface NavigationNode {
    path: string;
    editUrl?: string;
    children?: NavigationNode[];
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

function normalizePath(path: string): string {
    return path.replace(/\/$/, '') || '/';
}

function findEditUrl(nodes: NavigationNode[], pathname: string): string | undefined {
    for (const node of nodes) {
        if (normalizePath(node.path) === pathname) return node.editUrl;
        const nested = node.children ? findEditUrl(node.children, pathname) : undefined;
        if (nested) return nested;
    }
    return undefined;
}

const EditThisPage: React.FC = () => {
    const { strings } = useStrings();
    const pathname = usePathname();
    const [href, setHref] = useState<string>();

    useEffect(() => {
        let cancelled = false;
        const articlePath = normalizePath(pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length) : pathname);
        setHref(undefined);

        fetch(`${BASE_PATH}/vmdjson/site-data.json`)
            .then(response => response.ok ? response.json() : null)
            .then(data => {
                if (!cancelled && data?.navigation) {
                    setHref(findEditUrl(data.navigation, articlePath));
                }
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [pathname]);

    return (
        <div className={styles.editThisPageLink}>
            {href ? (
                <a href={href} target="_blank" rel="noreferrer">
                    {strings.editThisPage.label}
                    <span className={styles.returnIcon} aria-hidden="true">↗</span>
                </a>
            ) : (
                <span className={styles.disabled} aria-disabled="true">
                    {strings.editThisPage.label}
                    <span className={styles.returnIcon} aria-hidden="true">↗</span>
                </span>
            )}
        </div>
    );
};

export default EditThisPage;
