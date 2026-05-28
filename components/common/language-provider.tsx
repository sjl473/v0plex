"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  AVAILABLE_LANGUAGES,
  isValidLocale,
  type Locale,
  type I18nStrings,
  getStrings,
} from "@/config/site.config"

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

interface PageLookupEntry {
  locale: string
  languageLinks?: Record<string, string>
  prefixId?: string
}

type LanguageContextType = {
  locale: Locale
  strings: I18nStrings
  availableLanguages: typeof AVAILABLE_LANGUAGES
  toggleLocale: () => void
  setLocale: (locale: Locale) => void
  mounted: boolean
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

function buildPageLookup(navigation: any[]): Map<string, PageLookupEntry> {
  const lookup = new Map<string, PageLookupEntry>()

  function walk(nodes: any[]) {
    for (const node of nodes) {
      if (node.type === 'page' && node.path) {
        lookup.set(node.path, {
          locale: node.locale || '',
          languageLinks: node.languageLinks,
          prefixId: node.prefixId,
        })
      }
      if (node.children && node.children.length > 0) {
        walk(node.children)
      }
    }
  }

  walk(navigation)
  return lookup
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE)
  const [mounted, setMounted] = useState(false)
  const [pageLookup, setPageLookup] = useState<Map<string, PageLookupEntry>>(new Map())
  const pathname = usePathname()
  const router = useRouter()

  // Load saved locale and page lookup on mount
  useEffect(() => {
    // 1. Read localStorage as fallback (fast, synchronous)
    let fallbackLocale: Locale = DEFAULT_LOCALE;
    try {
      const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY)
      if (savedLocale && isValidLocale(savedLocale)) {
        fallbackLocale = savedLocale
      } else if (savedLocale && !isValidLocale(savedLocale)) {
        localStorage.removeItem(LOCALE_STORAGE_KEY)
        if (AVAILABLE_LANGUAGES.length > 0) {
          fallbackLocale = AVAILABLE_LANGUAGES[0].code
        }
      }
    } catch {
      // Ignore localStorage errors
    }

    // 2. Fetch site-data to detect page locale from pathname
    fetch(`${BASE_PATH}/vmdjson/site-data.json`)
      .then(res => res.json())
      .then(data => {
        if (data?.navigation) {
          const lookup = buildPageLookup(data.navigation)
          setPageLookup(lookup)

          // Detect locale from current pathname
          const hashMatch = pathname.match(/\/page\/([^\/]+)/)
          if (hashMatch) {
            const currentHash = '/page/' + hashMatch[1]
            const pageInfo = lookup.get(currentHash)
            if (pageInfo?.locale && isValidLocale(pageInfo.locale)) {
              setLocaleState(pageInfo.locale as Locale)
              return
            }
          }
        }
        // No page locale detected — use localStorage fallback
        setLocaleState(fallbackLocale)
      })
      .catch(() => {
        // Fetch failed — use localStorage fallback
        setLocaleState(fallbackLocale)
      })

    setMounted(true)
  }, [pathname])

  // Save locale to localStorage when it changes
  useEffect(() => {
    if (!mounted) return
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
      // Ignore localStorage errors
    }
  }, [locale, mounted])

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale)
  }, [])

  const strings = getStrings(locale)
  const availableLanguages = AVAILABLE_LANGUAGES

  // Toggle language and navigate to equivalent page
  const toggleLocale = useCallback(() => {
    const currentIndex = availableLanguages.findIndex(lang => lang.code === locale)
    const nextIndex = (currentIndex + 1) % availableLanguages.length
    const nextLocale = availableLanguages[nextIndex].code

    // Extract current page hash from pathname
    // Path format: /<basePath>/page/HASH or /page/HASH/subpath
    const hashMatch = pathname.match(/\/page\/([^\/]+)/)

    if (hashMatch) {
      const currentHash = '/page/' + hashMatch[1]
      const pageInfo = pageLookup.get(currentHash)

      if (pageInfo?.languageLinks?.[nextLocale]) {
        // Navigate to equivalent page in new language
        const newPath = pageInfo.languageLinks[nextLocale]
        setLocaleState(nextLocale)
        router.push(newPath)
        return
      }
    }

    // Fallback: just update locale if no equivalent page found
    setLocaleState(nextLocale)
  }, [locale, availableLanguages, pathname, pageLookup, router])

  return (
    <LanguageContext.Provider
      value={{
        locale,
        strings,
        availableLanguages,
        toggleLocale,
        setLocale,
        mounted,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
