"use client"

import React from 'react';
import { Breadcrumb, BreadcrumbItem } from '@carbon/react';
import { useStrings } from '@/components/common/strings-provider';
import styles from './breadcrumbvmd.module.scss';

interface BreadcrumbvmdProps {
    items: string[];
}

export function Breadcrumbvmd({ items }: BreadcrumbvmdProps) {
    const { strings } = useStrings();
    const label = strings.breadcrumb?.label || 'Location:';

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
