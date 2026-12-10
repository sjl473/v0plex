"use client"

import {CalendarAdd, UpdateNow, User} from "@carbon/icons-react"
import {useStrings} from "./strings-provider"
import styles from "./last-updated-at.module.scss"

interface AuthorInfo {
    name: string
    email?: string
    github?: string
}

interface PageDatesProps {
    publishedAt?: string
    updatedAt?: string
    authors?: AuthorInfo[]
}

export default function PageDates({publishedAt, updatedAt, authors = []}: PageDatesProps) {
    const {strings} = useStrings()

    return (
        <div className={styles.metadataContainer}>
            {authors.length > 0 && (
                <div className={styles.metaLine}>
                    <span className={styles.icon}>
                        <User size={10} />
                    </span>
                    <span className={styles.label}>{strings.pageMeta.author}</span>
                    <span className={styles.value}>
                        {authors.map((author, index) => (
                            <span key={`${author.name}-${index}`}>
                                {author.name}
                                {author.email && (
                                    <> (<a href={`mailto:${author.email}`}>{author.email}</a>)</>
                                )}
                                {author.github && (
                                    <> (<a href={author.github} target="_blank" rel="noreferrer">{strings.pageMeta.github}</a>)</>
                                )}
                                {index < authors.length - 1 ? ', ' : ''}
                            </span>
                        ))}
                    </span>
                </div>
            )}
            {publishedAt && (
                <div className={styles.metaLine}>
                    <span className={styles.icon}>
                        <CalendarAdd size={10} />
                    </span>
                    <span className={styles.label}>{strings.pageMeta.created}</span>
                    <span className={styles.value}>{publishedAt}</span>
                </div>
            )}
            {updatedAt && (
                <div className={styles.metaLine}>
                    <span className={styles.icon}>
                        <UpdateNow size={10} />
                    </span>
                    <span className={styles.label}>{strings.pageMeta.updated}</span>
                    <span className={styles.value}>{updatedAt}</span>
                </div>
            )}
        </div>
    )
}
