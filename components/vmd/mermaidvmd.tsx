"use client"

import React, {useEffect, useId, useRef, useState} from 'react';
import {Check, Copy, Download, Image as ImageIcon, ZoomIn} from 'lucide-react';
import ImageLightbox from '@/components/common/image-lightbox';
import {useTheme} from '@/components/common/theme-provider';
import styles from './mermaidvmd.module.scss';

interface MermaidvmdProps {
    code: string;
}

interface MermaidThemeColors {
    background: string;
    primaryColor: string;
    primaryTextColor: string;
    primaryBorderColor: string;
    lineColor: string;
    secondaryColor: string;
    tertiaryColor: string;
}

function getMermaidThemeColors(element: Element): MermaidThemeColors {
    const computed = window.getComputedStyle(element);
    const read = (name: string) => computed.getPropertyValue(`--v0plex-mermaid-${name}`).trim();
    const colors = {
        background: read('background'),
        primaryColor: read('primary'),
        primaryTextColor: read('primary-text'),
        primaryBorderColor: read('primary-border'),
        lineColor: read('line'),
        secondaryColor: read('secondary'),
        tertiaryColor: read('tertiary'),
    };

    if (Object.values(colors).some(color => !color)) {
        throw new Error('Mermaid theme colors are unavailable');
    }
    return colors;
}

async function copyText(text: string): Promise<void> {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return;
        } catch {
            // Fall through for embedded or non-secure browser contexts.
        }
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('Clipboard is unavailable');
}

export function Mermaidvmd({code}: MermaidvmdProps) {
    const {theme} = useTheme();
    const dark = theme === 'g100';
    const [svg, setSvg] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [isZoomOpen, setIsZoomOpen] = useState(false);
    const [exportError, setExportError] = useState('');
    const diagramId = `vmd-mermaid-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const diagramRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLElement>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        setSvg('');

        const render = async () => {
            try {
                const {default: mermaid} = await import('mermaid');
                mermaid.initialize({
                    startOnLoad: false,
                    securityLevel: 'strict',
                    htmlLabels: false,
                    theme: dark ? 'dark' : 'default',
                    themeVariables: {
                        ...getMermaidThemeColors(containerRef.current ?? document.documentElement),
                        fontFamily: '"IBM Plex Sans", sans-serif',
                    },
                });
                const result = await mermaid.render(diagramId, code);
                if (!cancelled) setSvg(result.svg);
            } catch (cause) {
                if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
            } finally {
                document.getElementById(diagramId)?.remove();
                if (!cancelled) setLoading(false);
            }
        };
        void render();
        return () => { cancelled = true; };
    }, [code, dark, diagramId]);

    useEffect(() => {
        if (!copied) return;
        const timer = window.setTimeout(() => setCopied(false), 1600);
        return () => window.clearTimeout(timer);
    }, [copied]);

    const copyDiagram = async () => {
        setExportError('');
        try {
            await copyText(code);
            setCopied(true);
        } catch (cause) {
            setExportError(cause instanceof Error ? cause.message : String(cause));
        }
    };

    const downloadSvg = () => {
        setExportError('');
        try {
            const blob = new Blob([svg], {type: 'image/svg+xml;charset=utf-8'});
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'mermaid-diagram.svg';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (cause) {
            setExportError(cause instanceof Error ? cause.message : String(cause));
        }
    };

    const downloadPng = async () => {
        setExportError('');
        let svgUrl = '';
        try {
            const source = diagramRef.current?.querySelector('svg');
            if (!source) throw new Error('The diagram is not ready yet');
            const viewBox = source.viewBox.baseVal;
            const bounds = source.getBoundingClientRect();
            const width = viewBox.width || bounds.width || 1200;
            const height = viewBox.height || bounds.height || 800;
            const clone = source.cloneNode(true) as SVGSVGElement;
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            clone.setAttribute('width', String(width));
            clone.setAttribute('height', String(height));

            svgUrl = URL.createObjectURL(new Blob([
                new XMLSerializer().serializeToString(clone),
            ], {type: 'image/svg+xml;charset=utf-8'}));
            const image = new Image();
            await new Promise<void>((resolve, reject) => {
                image.onload = () => resolve();
                image.onerror = () => reject(new Error('Failed to rasterize the diagram'));
                image.src = svgUrl;
            });

            const scale = 2;
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Canvas is unavailable');
            context.fillStyle = getMermaidThemeColors(containerRef.current ?? document.documentElement).background;
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);

            const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
            if (!png) throw new Error('Failed to create the PNG');
            const downloadUrl = URL.createObjectURL(png);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = 'mermaid-diagram.png';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
        } catch (cause) {
            setExportError(cause instanceof Error ? cause.message : String(cause));
        } finally {
            if (svgUrl) URL.revokeObjectURL(svgUrl);
        }
    };

    return (
        <figure ref={containerRef} className={styles.container} data-theme={dark ? 'dark' : 'light'}>
            <div className={styles.toolbar}>
                <div className={styles.actions}>
                    <button type="button" className={styles.actionButton} aria-label="Zoom diagram" title="Zoom diagram" onClick={() => setIsZoomOpen(true)} disabled={!svg}>
                        <ZoomIn size={16}/>
                    </button>
                    <button
                        type="button"
                        className={styles.actionButton}
                        aria-label={copied ? 'Mermaid code copied' : 'Copy Mermaid code'}
                        title={copied ? 'Mermaid code copied' : 'Copy Mermaid code'}
                        onClick={copyDiagram}
                        disabled={!svg}
                    >
                        {copied ? <Check size={16}/> : <Copy size={16}/>}
                    </button>
                    <button type="button" className={styles.actionButton} aria-label="Download SVG" title="Download SVG" onClick={downloadSvg} disabled={!svg}>
                        <Download size={16}/>
                    </button>
                    <button type="button" className={styles.actionButton} aria-label="Download PNG" title="Download PNG" onClick={downloadPng} disabled={!svg}>
                        <ImageIcon size={16}/>
                    </button>
                </div>
            </div>

            {loading && <div className={styles.message}>Loading Mermaid diagram...</div>}
            {error && <div className={styles.error} role="alert">Failed to render Mermaid diagram: {error}</div>}
            {exportError && <div className={styles.error} role="alert">{exportError}</div>}
            {svg && (
                <div
                    ref={diagramRef}
                    className={styles.diagram}
                    role="button"
                    tabIndex={0}
                    aria-label="Zoom Mermaid diagram"
                    onClick={() => setIsZoomOpen(true)}
                    onKeyDown={event => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setIsZoomOpen(true);
                        }
                    }}
                    dangerouslySetInnerHTML={{__html: svg}}
                />
            )}
            {svg && (
                <ImageLightbox
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
                    alt="Mermaid diagram"
                    caption={`Mermaid diagram · ${dark ? 'Dark' : 'Light'} theme`}
                    isOpen={isZoomOpen}
                    onClose={() => setIsZoomOpen(false)}
                />
            )}
        </figure>
    );
}
