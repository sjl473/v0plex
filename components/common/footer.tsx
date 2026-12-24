"use client"

import { useEffect, useState } from "react"
import { Column, Grid } from "@carbon/react"
import { SITE_AUTHOR } from "@/config/min-site.config"
import { SITE_CONFIG } from "@/config/site.config"
import { useStrings } from "./strings-provider"
import styles from "./footer.module.scss"

export default function Footer() {
    const {strings} = useStrings()
    const [buildTime, setBuildTime] = useState(strings.footer.loading)

    useEffect(() => {
        setBuildTime(`${new Date(SITE_CONFIG.BUILD_DATE).toISOString().slice(0, 16).replace('T', ' ')} UTC`)
    }, [])

    return (
        <footer className={styles.footer}>
            <div className={styles.dividerFull} />
            <div className={styles.main}>
                <Grid fullWidth className={styles.container}>
                    <Column sm={4} md={3} lg={6} className={styles.brandColumn}>
                        <img
                            className={styles.logo}
                            src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/eximbank.svg`}
                            alt="中国进出口银行"
                        />
                    </Column>
                    <Column sm={4} md={5} lg={10} className={styles.rightContent}>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>中国进出口银行</span>
                        </div>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>clpm-wiki</span>
                        </div>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>{SITE_AUTHOR.name}</span>
                        </div>
                        <div className={styles.metaRow}>
                            <a className={styles.metaItem} href={`mailto:${SITE_AUTHOR.email}`}>
                                {SITE_AUTHOR.email}
                            </a>
                        </div>
                        <div className={styles.metaRow}>
                            <span className={styles.metaItem}>{strings.footer.lastBuilt}{buildTime}</span>
                        </div>
                    </Column>
                </Grid>
            </div>
        </footer>
    )
}
