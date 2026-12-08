"use client"

import type React from "react"
import {useRouter} from "next/navigation"
import {
    Header as CarbonHeader,
    HeaderGlobalAction,
    HeaderGlobalBar,
    HeaderMenuButton,
    HeaderName,
} from "@carbon/react"
import {Asleep, Home, Light} from "@carbon/icons-react"
import {useTheme} from "./theme-provider"
import {useStrings} from "./strings-provider"
import styles from "./header.module.scss"

interface CarbonHeaderProps {
    onToggleSidebar?: () => void
    isSidebarOpen?: boolean
}

export default function Header({onToggleSidebar, isSidebarOpen}: CarbonHeaderProps) {
    const {theme, toggleTheme} = useTheme()
    const {strings} = useStrings()
    const router = useRouter()

    return (
        <CarbonHeader className={styles.header}>
            <HeaderMenuButton
                className={styles.mobileMenuBtn}
                aria-label={isSidebarOpen ? 'Close navigation' : 'Open navigation'}
                isActive={isSidebarOpen}
                isCollapsible={false}
                onClick={onToggleSidebar}
            />
            <HeaderName href="/" prefix="" className={styles.logoLink} aria-label="v0plex home">
                <span className={styles.logoText}>v0plex</span>
            </HeaderName>
            <HeaderGlobalBar className={styles.rightSection}>
                <HeaderGlobalAction
                    aria-label={strings.pageNav.home}
                    onClick={() => router.push('/')}
                >
                    <Home size={16}/>
                </HeaderGlobalAction>
                <HeaderGlobalAction
                    aria-label={theme === "white" ? strings.header.switchToDark : strings.header.switchToLight}
                    onClick={toggleTheme}
                >
                    {theme === "white" ? <Asleep size={16}/> : <Light size={16}/>}
                </HeaderGlobalAction>
            </HeaderGlobalBar>
        </CarbonHeader>
    )
}
