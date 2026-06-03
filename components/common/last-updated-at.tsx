"use client"

import {CalendarAdd, UpdateNow, User} from "@carbon/icons-react"
import {useLanguage} from "./language-provider"
import styles from "./last-updated-at.module.css"

interface AuthorInfo {
    name: string
    email?: string
    url?: string
}

interface PageDatesProps {
    publishedAt: string
    updatedAt: string
    author?: string | AuthorInfo[]
}

function parseAuthor(authorEntry: string): AuthorInfo {
    const parts = authorEntry.split('->').map(p => p.trim())
    if (parts.length >= 2) {
        const name = parts[0]
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        const urlRegex = /^https?:\/\/.+/
        let email: string | undefined
        let url: string | undefined
        for (let i = 1; i < parts.length; i++) {
            const part = parts[i]
            if (emailRegex.test(part)) {
                email = part
            } else if (urlRegex.test(part)) {
                url = part
            }
        }
        return {name, email, url}
    }
    return {name: authorEntry.trim()}
}

function formatAuthor(a: AuthorInfo): string {
    if (a.email) return `${a.name}: ${a.email}`
    return a.name
}

export default function PageDates({publishedAt, updatedAt, author}: PageDatesProps) {
    const {strings} = useLanguage()
    const maintainers: AuthorInfo[] = (() => {
        if (!author) return []
        if (Array.isArray(author)) return author
        return author.split("|").map(a => a.trim()).filter(Boolean).map(parseAuthor)
    })()

    return (
        <div className={styles.metadataContainer}>
            {maintainers.length > 0 && (
                <div className={styles.metaLine}>
                    <span className={styles.icon}>
                        <User size={10} />
                    </span>
                    <span className={styles.label}>{strings.pageMeta.author}</span>
                    <span className={styles.value}>
                        {maintainers.map(formatAuthor).join(', ')}
                    </span>
                </div>
            )}
            <div className={styles.metaLine}>
                <span className={styles.icon}>
                    <CalendarAdd size={10} />
                </span>
                <span className={styles.label}>{strings.pageMeta.created}:</span>
                <span className={styles.value}>{publishedAt}</span>
            </div>
            <div className={styles.metaLine}>
                <span className={styles.icon}>
                    <UpdateNow size={10} />
                </span>
                <span className={styles.label}>{strings.pageMeta.updated}:</span>
                <span className={styles.value}>{updatedAt}</span>
            </div>
        </div>
    )
}
