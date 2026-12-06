"use client"

import type React from "react"
import {useCallback, useEffect, useState} from "react"
import {ThemeProvider} from "@/components/common/theme-provider"
import {StringsProvider} from "@/components/common/strings-provider"
import {MathJaxProvider} from "@/components/common/mathjax-provider"
import Header from "@/components/common/header"
import Sidebar from "@/components/common/sidebar"
import Footer from "@/components/common/footer"
import styles from "./client-layout.module.css"
import PageNavigation from "@/components/common/page-navigation";
import { LAYOUT_CONFIG } from "@/config/site.config";

const SIDEBAR_WIDTH = LAYOUT_CONFIG.SIDEBAR_WIDTH;
const LEFT_CONTENT_OFFSET = LAYOUT_CONFIG.LEFT_CONTENT_OFFSET;

export default function ClientLayout({
                                         children,
                                     }: {
    children: React.ReactNode
}) {
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
    const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_WIDTH)

    const toggleMobileSidebar = () => {
        setIsMobileSidebarOpen(!isMobileSidebarOpen)
    }

    const closeMobileSidebar = () => {
        setIsMobileSidebarOpen(false)
    }

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.style.setProperty('--sidebar-width', `${SIDEBAR_WIDTH}px`)
            document.documentElement.style.setProperty('--content-left-offset-pc', LEFT_CONTENT_OFFSET.pc)
            document.documentElement.style.setProperty('--content-left-offset-tablet', LEFT_CONTENT_OFFSET.tablet)
            document.documentElement.style.setProperty('--content-left-offset-mobile', LEFT_CONTENT_OFFSET.mobile)
        }
    }, [])

    const handleSidebarResize = useCallback((newWidth: number) => {
        return
    }, [])

    return (<ThemeProvider>
        <StringsProvider>
        <MathJaxProvider>
            <div className={`${styles.container} ${isMobileSidebarOpen ? styles.lockScroll : ''}`}>
                <Header onToggleSidebar={toggleMobileSidebar} isSidebarOpen={isMobileSidebarOpen}/>
                <div className={styles.layout}>
                    <Sidebar
                        isMobileOpen={isMobileSidebarOpen}
                        onCloseMobile={closeMobileSidebar}
                        width={sidebarWidth}
                        onResize={handleSidebarResize}
                    />
                    <main
                        className={styles.mainContent}
                    >
                        <div className={styles.contentWrapper}>{children}</div>
                        <PageNavigation/>
                        <Footer/>
                    </main>
                </div>
            </div>
        </MathJaxProvider>
        </StringsProvider>
    </ThemeProvider>)
}