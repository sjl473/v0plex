"use client"

import type React from "react"
import {createContext, useContext} from "react"
import {getStrings} from "@/config/site.config"
import type {SiteStrings} from "@/config/translations"

interface StringsContextType {
    strings: SiteStrings
}

const StringsContext = createContext<StringsContextType | undefined>(undefined)
const strings = getStrings()

export function StringsProvider({children}: { children: React.ReactNode }) {
    return (
        <StringsContext.Provider value={{strings}}>
            {children}
        </StringsContext.Provider>
    )
}

export function useStrings() {
    const context = useContext(StringsContext)
    if (context === undefined) {
        throw new Error("useStrings must be used within a StringsProvider")
    }
    return context
}
