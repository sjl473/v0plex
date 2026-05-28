"use client"

import React from 'react';
import { useLanguage } from '@/components/common/language-provider';
import { getStrings } from '@/config/site.config';
import type { Locale } from '@/config/site.config';
import styles from './tagvmd.module.css';

interface TagvmdProps {
    tags: string[];
    locale?: Locale;
}

export function Tagvmd({ tags, locale }: TagvmdProps) {
    if (!tags || tags.length === 0) return null;

    const { locale: contextLocale } = useLanguage();
    const effectiveLocale = locale || contextLocale;
    const strings = getStrings(effectiveLocale);
    const label = strings.tagsLabel || 'Tags: ';

    return (
        <div className={styles.tagWrapper}>
            <span className={styles.tagLabel}>{label}</span>
            {tags.map((tag, index) => (
                <span
                    key={index}
                    className={styles.tag}
                    role="button"
                    aria-disabled="true"
                    tabIndex={-1}
                >
                    {tag}
                </span>
            ))}
        </div>
    );
}
