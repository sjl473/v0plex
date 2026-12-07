"use client"

import React from 'react';
import { Tag } from '@carbon/icons-react';
import { useStrings } from '@/components/common/strings-provider';
import styles from './tagvmd.module.scss';

interface TagvmdProps {
    tags: string[];
}

export function Tagvmd({ tags }: TagvmdProps) {
    const { strings } = useStrings();
    if (!tags || tags.length === 0) return null;

    const label = strings.tagsLabel || 'Tags: ';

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
