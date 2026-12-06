"use client"
import { useEffect, useRef } from "react"
import { formatDate, interpolateString } from "@/config/site.config"
import { useStrings } from "./strings-provider"
import styles from "./footer.module.css"

interface FooterProps {
    version?: string;
    lastUpdated?: string;
    copyright?: string;
}

export default function Footer({
    version: versionProp,
    lastUpdated: lastUpdatedProp,
    copyright: copyrightProp
}: FooterProps = {}) {
    const {strings} = useStrings()
    const footerRef = useRef<HTMLElement>(null)
    
    const siteName = strings.footer.siteName
    const version = versionProp || strings.footer.version
    const copyright = copyrightProp || strings.footer.copyright
    const copyrightSymbol = strings.footer.copyrightSymbol
    const dateStr = formatDate(new Date())
    const lastUpdated = lastUpdatedProp || dateStr

    return (
        <footer ref={footerRef} className={styles.footer}>
            <div className={styles.dividerFull} />
            <div className={styles.main}>
                <div className={styles.container}>
                    <div className={styles.logo}>{siteName}</div>
                    <div className={styles.rightContent}>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>
                                {strings.footer.versionLabel} {version}
                            </span>
                        </div>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>
                                {interpolateString(strings.footer.lastUpdated, { date: lastUpdated })}
                            </span>
                        </div>
                        <div className={styles.metaRow}>
                            <span className={styles.copyright}>
                                {copyrightSymbol} {copyright}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    )
}
