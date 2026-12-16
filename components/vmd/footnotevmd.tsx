"use client"

import React, {ReactNode} from 'react';
import Link from '../common/link';
import styles from './footnotevmd.module.scss';

interface FootnoteReferenceProps {
    id: string;
    href: string;
    children: ReactNode;
}

export function FootnoteRefvmd({id, href, children}: FootnoteReferenceProps) {
    return (
        <span className={styles.reference}>
            <Link id={id} href={href} aria-describedby="footnote-label">
                [{children}]
            </Link>
        </span>
    );
}

export function Footnotesvmd({children}: { children: ReactNode }) {
    return (
        <section className={styles.footnotes} aria-label="Footnotes">
            <h2 id="footnote-label" className={styles.visuallyHidden}>Footnotes</h2>
            <ol className={styles.list}>{children}</ol>
        </section>
    );
}

export function Footnotevmd({id, children}: { id: string; children: ReactNode }) {
    return <li id={id} className={styles.footnote}>{children}</li>;
}

export function FootnoteBacklinkvmd({href, label}: { href: string; label: string }) {
    return (
        <Link href={href} className={styles.backlink} aria-label={label}>
            ↩
        </Link>
    );
}
