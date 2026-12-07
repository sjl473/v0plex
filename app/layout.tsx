import type {Metadata, Viewport} from 'next'
import '@ibm/plex/css/ibm-plex.css'
import './carbon.scss'
import './globals.scss'
import ClientLayout from './client-layout'
import { SITE_METADATA } from '@/config/site.config'

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
}

export const metadata: Metadata = {
    title: SITE_METADATA.title,
    icons: SITE_METADATA.icons,
}

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode
}) {
    return (<html lang="en" v0plex-theme="g100" suppressHydrationWarning>
    <body v0plex-theme="g100">
    <ClientLayout>{children}</ClientLayout>
    </body>
    </html>)
}