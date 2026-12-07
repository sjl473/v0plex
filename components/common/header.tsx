"use client"

import type React from "react"
import Link from "next/link"
import {useTheme} from "./theme-provider"
import {useStrings} from "./strings-provider"
import {Asleep, Light, Home} from "@carbon/icons-react"
import styles from "./header.module.scss"

interface CarbonHeaderProps {
    onToggleSidebar?: () => void
    isSidebarOpen?: boolean
}

export default function Header({onToggleSidebar, isSidebarOpen}: CarbonHeaderProps) {
    const {theme, toggleTheme} = useTheme()
    const {strings} = useStrings()

    return (<header className={styles.header}>
        <div className={styles.leftSection}>
            <button onClick={onToggleSidebar} className={`${styles.mobileMenuBtn} ${isSidebarOpen ? styles.active : ''}`}>
                <span className={styles.hamburgerLine}></span>
                <span className={styles.hamburgerLine}></span>
                <span className={styles.hamburgerLine}></span>
            </button>
            <Link href="/" className={styles.logoLink} aria-label="v0plex home">
                <img src="/v0plex_avatar.svg" alt="" width={24} height={24} className={styles.logoImg} />
                <span>v0plex</span>
            </Link>
        </div>
        <div className={styles.rightSection}>
            <a
                href="/"
                className={styles.homeLink}
                aria-label={strings.pageNav.home}
                title={strings.pageNav.home}
            >
                <Home size={16}/>
            </a>
            <button
                aria-label={theme === "white" ? strings.header.switchToDark : strings.header.switchToLight}
                title={theme === "white" ? strings.header.switchToDark : strings.header.switchToLight}
                onClick={toggleTheme}
                className={styles.themeToggle}
            >
                {theme === "white" ? <Asleep size={16}/> : <Light size={16}/>}
            </button>
        </div>
    </header>)
}
