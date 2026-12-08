"use client"

import type React from "react"
import {createContext, useContext, useEffect, useState} from "react"
import {Theme as CarbonTheme} from "@carbon/react"

type Theme = "white" | "g100"

const THEME_STORAGE_KEY = "v0plex-theme"

interface ThemeContextType {
    theme: Theme
    toggleTheme: () => void
    mounted: boolean
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({children}: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>("g100")
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)

        try {
            const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem("carbon-theme")
            if (savedTheme === "white" || savedTheme === "g100") {
                setTheme(savedTheme)
            }
        } catch (error) {
        }
    }, [])

    useEffect(() => {
        if (mounted) {
            try {
                document.documentElement.setAttribute("v0plex-theme", theme)
                document.body.setAttribute("v0plex-theme", theme)
                localStorage.setItem(THEME_STORAGE_KEY, theme)
            } catch (error) {
            }
        }
    }, [theme, mounted])

    const toggleTheme = () => {
        setTheme((prev) => (prev === "white" ? "g100" : "white"))
    }

    return (
        <ThemeContext.Provider value={{theme, toggleTheme, mounted}}>
            <CarbonTheme theme={theme} className="v0plex-carbon-theme">
                {children}
            </CarbonTheme>
        </ThemeContext.Provider>
    )
}

export function useTheme() {
    const context = useContext(ThemeContext)
    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider")
    }
    return context
}
