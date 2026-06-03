"use client"

import React from 'react';
import { Tag } from '@carbon/icons-react';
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
    const label = strings.tagsLabel || 'Tags';

    return (
        <div className={styles.tagLine}>
            <span className={styles.tagIcon}>
                <Tag size={10} />
            </span>
            <span className={styles.tagLabel}>{label}</span>
            <span className={styles.tagValue}>{tags.join(', ')}</span>
        </div>
    );
}
