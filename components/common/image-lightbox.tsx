"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, Reset, Close, CaretLeft, CaretRight } from '@carbon/icons-react';
import { Button } from '@carbon/react';
import { useTheme } from './theme-provider';
import styles from './image-lightbox.module.css';

interface LightboxImage {
    src: string;
    alt: string;
    caption?: string;
}

interface ImageLightboxProps {
    src: string;
    alt: string;
    caption?: string;
    isOpen: boolean;
    onClose: () => void;
    images?: LightboxImage[];
    currentIndex?: number;
    onNavigate?: (index: number) => void;
}

function lockBodyScroll() {
    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    return scrollY;
}

function unlockBodyScroll(scrollY: number) {
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    document.body.style.touchAction = '';
    window.scrollTo(0, scrollY);
}

export default function ImageLightbox({
    src,
    alt,
    caption,
    isOpen,
    onClose,
    images,
    currentIndex = 0,
    onNavigate
}: ImageLightboxProps) {
    const { theme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const scrollYRef = useRef(0);

    const imageList = images ?? [{ src, alt, caption }];
    const hasMultiple = imageList.length > 1;
    const canGoPrev = hasMultiple && !!onNavigate && currentIndex > 0;
    const canGoNext = hasMultiple && !!onNavigate && currentIndex < imageList.length - 1;

    const displayImage = imageList[currentIndex] ?? { src, alt, caption };
    const displaySrc = displayImage.src;
    const displayAlt = displayImage.alt;
    const displayCaption = displayImage.caption;

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        scrollYRef.current = lockBodyScroll();
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setIsDragging(false);
        return () => unlockBodyScroll(scrollYRef.current);
    }, [isOpen]);

    const resetZoom = useCallback(() => {
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setIsDragging(false);
    }, []);

    const handlePrev = useCallback((e?: any) => {
        e?.stopPropagation?.();
        if (canGoPrev && onNavigate) {
            onNavigate(currentIndex - 1);
            resetZoom();
        }
    }, [canGoPrev, currentIndex, onNavigate, resetZoom]);

    const handleNext = useCallback((e?: any) => {
        e?.stopPropagation?.();
        if (canGoNext && onNavigate) {
            onNavigate(currentIndex + 1);
            resetZoom();
        }
    }, [canGoNext, currentIndex, onNavigate, resetZoom]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowLeft') {
                handlePrev();
            } else if (e.key === 'ArrowRight') {
                handleNext();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, handlePrev, handleNext]);

    const handleZoomIn = useCallback((e?: any) => {
        e?.stopPropagation?.();
        setZoom(prev => Math.min(prev + 0.5, 4));
    }, []);

    const handleZoomOut = useCallback((e?: any) => {
        e?.stopPropagation?.();
        setZoom(prev => {
            const newZoom = Math.max(prev - 0.5, 1);
            if (newZoom === 1) setOffset({ x: 0, y: 0 });
            return newZoom;
        });
    }, []);

    const handleResetZoom = useCallback((e?: any) => {
        e?.stopPropagation?.();
        setZoom(1);
        setOffset({ x: 0, y: 0 });
    }, []);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (zoom > 1) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging && zoom > 1) {
            setOffset({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleWheel = (e: React.WheelEvent) => {
        if (e.deltaY < 0) {
            handleZoomIn();
        } else {
            handleZoomOut();
        }
    };

    if (!isOpen || !mounted) return null;

    return createPortal(
        <div
            className={`${styles.modalOverlay} ${styles[`theme-${theme}`]}`}
            onClick={onClose}
            onWheel={handleWheel}
        >
            <div className={styles.modalToolbar}>
                <Button className={styles.modalToolbarBtn} onClick={handleZoomIn} kind="ghost" size="lg" title="Zoom In">
                    <ZoomIn size={24} />
                </Button>
                <Button className={styles.modalToolbarBtn} onClick={handleZoomOut} kind="ghost" size="lg" title="Zoom Out">
                    <ZoomOut size={24} />
                </Button>
                <Button className={styles.modalToolbarBtn} onClick={handleResetZoom} kind="ghost" size="lg" title="Reset Zoom">
                    <Reset size={24} />
                </Button>
                <Button className={`${styles.modalToolbarBtn} ${styles.modalCloseBtn}`} onClick={onClose} kind="ghost" size="lg" title="Close">
                    <Close size={24} />
                </Button>
            </div>

            {canGoPrev && (
                <button
                    className={`${styles.navArrow} ${styles.navArrowLeft}`}
                    onClick={handlePrev}
                    title="Previous image"
                    aria-label="Previous image"
                >
                    <CaretLeft size={32} />
                </button>
            )}

            {canGoNext && (
                <button
                    className={`${styles.navArrow} ${styles.navArrowRight}`}
                    onClick={handleNext}
                    title="Next image"
                    aria-label="Next image"
                >
                    <CaretRight size={32} />
                </button>
            )}

            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <img
                    src={displaySrc}
                    alt={displayAlt}
                    className={styles.modalImage}
                    style={{
                        transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                        cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
                        transition: isDragging ? 'none' : 'transform 0.2s ease-out'
                    }}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onDoubleClick={handleResetZoom}
                    draggable={false}
                />
            </div>

            {displayCaption && (
                <div className={styles.modalCaption}>
                    <div className={styles.modalCaptionText}>{displayCaption}</div>
                </div>
            )}
        </div>,
        document.body
    );
}
