"use client"

import React from 'react';
import styles from './categoryvmd.module.css';

interface CategoryvmdProps {
    label: string;
    href?: string;
}

export function Categoryvmd({ label, href = 'https://baidu.com' }: CategoryvmdProps) {
    return (
        <div className={styles.categoryWrapper}>
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.categoryTag}
            >
                {label}
            </a>
        </div>
    );
}
