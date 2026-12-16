"use client"

import NextLink from 'next/link';
import React, {ReactNode} from 'react';
import {useTheme} from "@/components/common/theme-provider";
import styles from "./link.module.scss";

interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
    href: string;
    children: ReactNode;
    disabled?: boolean;
    isDark?: boolean;
}

export default function Link({
                                 href, children, className, target, rel, disabled = false, isDark, style, ...props
                             }: LinkProps) {
    const {theme} = useTheme();

    const effectiveTheme = isDark !== undefined ? (isDark ? 'g100' : 'white') : theme;

    const linkClassName = `${styles.link} ${effectiveTheme === 'g100' ? styles.darkTheme : styles.lightTheme} ${disabled ? styles.disabled : ''} ${className || ''}`;

    const combinedStyle = {
        ...style
    };

    const safeHref = href || '';
    const isExternal = safeHref.startsWith('http');
    const isPageAnchor = safeHref.startsWith('#');

    if (disabled || !href) {
        return (<span
            className={linkClassName}
            style={combinedStyle}
            {...props}
        >
        {children}
      </span>);
    }

    if (isExternal || isPageAnchor) {
        return (<a href={safeHref}
                   className={linkClassName}
                   style={combinedStyle}
                   target={isExternal ? target || '_blank' : target}
                   rel={isExternal ? rel || 'noopener noreferrer' : rel}
                   {...props}
        >
            {children}
        </a>);
    }

    return (<NextLink
        href={safeHref}
        className={linkClassName}
        style={combinedStyle}
        target={target}
        rel={rel}
        {...props}
    >
        {children}
    </NextLink>);
}