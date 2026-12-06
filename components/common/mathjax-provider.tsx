"use client"

import type React from "react"
import {createContext, useContext, useEffect, useState} from "react"

interface MathJaxContextType {
    isLoaded: boolean
    typeset: (element?: HTMLElement) => Promise<void>
}

const MathJaxContext = createContext<MathJaxContextType>({
    isLoaded: false, typeset: async () => {
    },
})

export function MathJaxProvider({children}: { children: React.ReactNode }) {
    const [isLoaded, setIsLoaded] = useState(false)

    useEffect(() => {
        if (typeof window === "undefined") return

        if ((window as any).MathJax) {
            setIsLoaded(true)
            return
        }
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

        ;(window as any).MathJax = {
            loader: {
                // Keep every MathJax component on the same origin as the local bundle.
                paths: {mathjax: `${basePath}/`},
            },
            tex: {
                inlineMath: [["$", "$"]], displayMath: [["$$", "$$"]], processEscapes: true, processEnvironments: true,
            }, chtml: {
                scale: 1,
                minScale: 0.5,
                matchFontHeight: false,
                fontURL: `${basePath}/mathjax-fonts`,
                adaptiveCSS: true,
            }, options: {
                skipHtmlTags: ["script", "noscript", "style", "textarea", "pre", "code"],
            }, startup: {
                ready: () => {
                    ;(window as any).MathJax.startup.defaultReady()
                    setIsLoaded(true)
                },
            },
        }

        const script = document.createElement("script")
        script.src = `${basePath}/tex-chtml-full-speech.js`
        script.async = true
        script.onerror = () => {
            setIsLoaded(false)
            console.error(`[MathJax] Failed to load offline bundle: ${script.src}`)
        }
        document.head.appendChild(script)
    }, [])

    const typeset = async (element?: HTMLElement) => {
        if (!isLoaded || !(window as any).MathJax) return

        try {
            if ((window as any).MathJax.typesetPromise) {
                await (window as any).MathJax.typesetPromise(element ? [element] : undefined)
            } else if ((window as any).MathJax.typeset) {
                ;(window as any).MathJax.typeset(element ? [element] : undefined)
            }
        } catch (error) {
            console.error("[MathJax] Offline typesetting failed.", error)
        }
    }

    return <MathJaxContext.Provider value={{isLoaded, typeset}}>{children}</MathJaxContext.Provider>
}

export const useMathJax = () => useContext(MathJaxContext)