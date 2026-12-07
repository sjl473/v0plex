"use client"

import React from 'react';
import styles from './smallimgvmd.module.scss';

interface SmallimgvmdProps {
    src: string;
    alt?: string;
    title?: string;
}

export function Smallimgvmd({ src, alt, title }: SmallimgvmdProps) {
    return (
        <img
            src={src}
            alt={alt || ""}
            title={title}
            className={styles.smallImage}
        />
    );
}