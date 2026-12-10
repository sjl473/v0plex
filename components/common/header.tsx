"use client"

import type React from "react"
import {
    Header as CarbonHeader,
    HeaderGlobalAction,
    HeaderGlobalBar,
    HeaderMenuButton,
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

    return (
        <CarbonHeader className={styles.header}>
            <HeaderMenuButton
                className={styles.mobileMenuBtn}
                aria-label={isSidebarOpen ? strings.header.closeNavigation : strings.header.openNavigation}
                isActive={isSidebarOpen}
                isCollapsible={false}
                onClick={onToggleSidebar}
            />
            <span className={styles.logoLink}>
                <span className={styles.logoText}>{strings.header.siteTitle}</span>
            </span>
            <HeaderGlobalBar className={styles.rightSection}>
                <HeaderGlobalAction
                    aria-label={strings.pageNav.home}
                    onClick={() => window.location.assign('/')}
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
