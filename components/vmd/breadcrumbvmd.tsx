"use client"

import React from 'react';
import { Breadcrumb, BreadcrumbItem } from '@carbon/react';
import { useLanguage } from '@/components/common/language-provider';
import { getStrings } from '@/config/site.config';
import type { Locale } from '@/config/site.config';
import styles from './breadcrumbvmd.module.css';

interface BreadcrumbvmdProps {
    items: string[];
    locale?: Locale;
}

export function Breadcrumbvmd({ items, locale }: BreadcrumbvmdProps) {
    const { locale: contextLocale } = useLanguage();
    const effectiveLocale = locale || contextLocale;
    const strings = getStrings(effectiveLocale);
    const label = strings.breadcrumb?.label || 'Contents: ';

    if (!items || items.length === 0) return null;

    const allItems = [label, ...items];

    return (
        <div className={styles.breadcrumbWrapper}>
            <Breadcrumb className={styles.breadcrumb} noTrailingSlash>
                {allItems.map((item, index) => {
                    const isLast = index === allItems.length - 1;
                    return (
                        <BreadcrumbItem
                            key={index}
                            isCurrentPage={isLast}
                        >
                            {item}
                        </BreadcrumbItem>
                    );
                })}
            </Breadcrumb>
        </div>
    );
}
