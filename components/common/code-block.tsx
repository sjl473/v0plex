"use client"

import React, {useEffect, useState} from "react"
import {PrismLight as SyntaxHighlighter} from "react-syntax-highlighter"
import {Checkmark, Copy} from "@carbon/icons-react"
import {useTheme} from "@/components/common/theme-provider"
import {useStrings} from "./strings-provider"
import styles from "./code-block.module.scss"

import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import csharp from 'react-syntax-highlighter/dist/esm/languages/prism/csharp'
import java from 'react-syntax-highlighter/dist/esm/languages/prism/java'
import swift from 'react-syntax-highlighter/dist/esm/languages/prism/swift'
import kotlin from 'react-syntax-highlighter/dist/esm/languages/prism/kotlin'
import rust from 'react-syntax-highlighter/dist/esm/languages/prism/rust'
import c from 'react-syntax-highlighter/dist/esm/languages/prism/c'
import cpp from 'react-syntax-highlighter/dist/esm/languages/prism/cpp'
import go from 'react-syntax-highlighter/dist/cjs/languages/prism/go'


SyntaxHighlighter.registerLanguage('typescript', typescript)
SyntaxHighlighter.registerLanguage('javascript', javascript)
SyntaxHighlighter.registerLanguage('jsx', jsx)
SyntaxHighlighter.registerLanguage('tsx', tsx)
SyntaxHighlighter.registerLanguage('css', css)
SyntaxHighlighter.registerLanguage('json', json)
SyntaxHighlighter.registerLanguage('bash', bash)
SyntaxHighlighter.registerLanguage('markdown', markdown)
SyntaxHighlighter.registerLanguage('sql', sql)
SyntaxHighlighter.registerLanguage('python', python)
SyntaxHighlighter.registerLanguage('csharp', csharp)
SyntaxHighlighter.registerLanguage('java', java)
SyntaxHighlighter.registerLanguage('swift', swift)
SyntaxHighlighter.registerLanguage('kotlin', kotlin)
SyntaxHighlighter.registerLanguage('rust', rust)
SyntaxHighlighter.registerLanguage('c', c)
SyntaxHighlighter.registerLanguage('cpp', cpp)
SyntaxHighlighter.registerLanguage('go', go)

interface CodeBlockProps {
    children?: string
    language?: string
    inline?: boolean
    showLineNumbers?: boolean
    filePath?: string
}

// The runtime supports class-based highlighting, but the installed types omit this prop.
const ThemedSyntaxHighlighter = SyntaxHighlighter as React.ComponentType<
    React.ComponentProps<typeof SyntaxHighlighter> & { useInlineStyles?: boolean }
>

export default function CodeBlock({
                                       children, language = "text", inline = false, showLineNumbers = false, filePath
                                   }: CodeBlockProps) {
    const {strings} = useStrings()
    const [copied, setCopied] = useState(false)
    const [codeContent, setCodeContent] = useState<string>(children || "")
    const [isLoading, setIsLoading] = useState(!!filePath)
    const [error, setError] = useState<string | null>(null)
    const {theme} = useTheme()
    const isDarkTheme = theme === "g100"
    const themeClass = isDarkTheme ? styles.darkTheme : styles.lightTheme

    // Normalize language aliases that should render as plain text without highlighting.
    const normalizedLanguage = language?.toLowerCase() === 'txt' ? 'text' : (language || 'text')

    useEffect(() => {
        if (filePath) {
            setIsLoading(true)
            fetch(filePath)
                .then(response => {
                    if (!response.ok) {
                    }
                    return response.text()
                })
                .then(code => {
                    setCodeContent(code)
                    setIsLoading(false)
                })
                .catch(err => {
                    setError(err.message)
                    setIsLoading(false)
                })
        }
    }, [filePath])

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(codeContent)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
        }
    }

    if (inline) {
        return (<code className={`${styles.inlineCode} ${themeClass}`}>
            {children || codeContent}
        </code>)
    }

    if (isLoading) {
        return (<div className={`${styles.codeBlockContainer} ${themeClass}`}>
            <div className={styles.loadingContainer}>
                {strings.code.loading}
            </div>
        </div>)
    }

    if (error) {
        return (<div className={`${styles.codeBlockContainer} ${themeClass} ${styles.errorContainer}`}>
            {strings.code.error}: {error}
        </div>)
    }

    return (<div className={`${styles.codeBlockContainer} ${themeClass}`}>
        <div className={styles.codeBlockWrapper}>
            <div className={styles.codeBlockHeader}>
          <span className={styles.codeBlockLanguage}>
            {normalizedLanguage} {filePath && <span className={styles.filePath}>({strings.codeBlock.from}: {filePath.split('/').pop()})</span>}
          </span>
                <button
                    onClick={handleCopy}
                    className={styles.copyButton}
                    title={strings.codeBlock.copyCode}
                    aria-label={strings.codeBlock.copyCode}
                >
                    {copied ? <Checkmark size={10}/> : <Copy size={10}/>}
                </button>
            </div>

            <ThemedSyntaxHighlighter
                language={normalizedLanguage}
                useInlineStyles={false}
                showLineNumbers={showLineNumbers}
                wrapLongLines={true}
                className={styles.syntaxHighlighter}
                codeTagProps={{
                    style: {
                        fontFamily: '"IBM Plex Mono", monospace'
                    }
                }}
            >
                {codeContent}
            </ThemedSyntaxHighlighter>
        </div>
    </div>)
}