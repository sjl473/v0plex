import type {Metadata, Viewport} from 'next'
import '@ibm/plex/css/ibm-plex.css'
import './carbon.scss'
import './globals.scss'
import ClientLayout from './client-layout'
import { getTranslationCatalog } from '@/config/site.config'
import { SITE_METADATA } from '@/config/min-site.config'

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
}

export const metadata: Metadata = {
    title: SITE_METADATA.title,
    icons: {
        icon: [{url: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/favicon.svg`, type: 'image/svg+xml'}],
    },
}

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode
}) {
    return (<html lang={getTranslationCatalog().htmlLang} v0plex-theme="g100" suppressHydrationWarning>
    <body v0plex-theme="g100">
    <ClientLayout>{children}</ClientLayout>
    </body>
    </html>)
}