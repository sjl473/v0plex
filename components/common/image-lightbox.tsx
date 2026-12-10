"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, Reset, Close, CaretLeft, CaretRight } from '@carbon/icons-react';
import { Button } from '@carbon/react';
import { useTheme } from './theme-provider';
import { useStrings } from './strings-provider';
import styles from './image-lightbox.module.scss';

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

interface Point {
    x: number;
    y: number;
}

interface PinchStart {
    distance: number;
    midpoint: Point;
    zoom: number;
    offset: Point;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function twoPointerGesture(points: Point[]) {
    const [first, second] = points;
    return {
        distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
        midpoint: {
            x: (first.x + second.x) / 2,
            y: (first.y + second.y) / 2,
        },
    };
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
    const { strings } = useStrings();
    const [mounted, setMounted] = useState(false);
    const [zoom, setZoom] = useState(MIN_ZOOM);
    const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const scrollYRef = useRef(0);
    const pointersRef = useRef(new Map<number, Point>());
    const dragStartRef = useRef<Point>({ x: 0, y: 0 });
    const pinchStartRef = useRef<PinchStart | null>(null);
    const offsetRef = useRef<Point>({ x: 0, y: 0 });

    const imageList = images ?? [{ src, alt, caption }];
    const hasMultiple = imageList.length > 1;
    const canGoPrev = hasMultiple && !!onNavigate && currentIndex > 0;
    const canGoNext = hasMultiple && !!onNavigate && currentIndex < imageList.length - 1;

    const displayImage = imageList[currentIndex] ?? { src, alt, caption };
    const displaySrc = displayImage.src;
    const displayAlt = displayImage.alt;
    const displayCaption = displayImage.caption;

    const updateOffset = useCallback((next: Point) => {
        offsetRef.current = next;
        setOffset(next);
    }, []);

    const resetZoom = useCallback(() => {
        pointersRef.current.clear();
        pinchStartRef.current = null;
        setZoom(MIN_ZOOM);
        updateOffset({ x: 0, y: 0 });
        setIsDragging(false);
    }, [updateOffset]);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        scrollYRef.current = lockBodyScroll();
        resetZoom();
        return () => unlockBodyScroll(scrollYRef.current);
    }, [isOpen, resetZoom]);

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
        setZoom(prev => Math.min(prev + 0.5, MAX_ZOOM));
    }, []);

    const handleZoomOut = useCallback((e?: any) => {
        e?.stopPropagation?.();
        setZoom(prev => {
            const newZoom = Math.max(prev - 0.5, MIN_ZOOM);
            if (newZoom === MIN_ZOOM) updateOffset({ x: 0, y: 0 });
            return newZoom;
        });
    }, [updateOffset]);

    const handleResetZoom = useCallback((e?: any) => {
        e?.stopPropagation?.();
        resetZoom();
    }, [resetZoom]);

    const handlePointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointersRef.current.size === 1) {
            dragStartRef.current = {
                x: e.clientX - offsetRef.current.x,
                y: e.clientY - offsetRef.current.y,
            };
            setIsDragging(zoom > MIN_ZOOM);
        } else if (pointersRef.current.size === 2) {
            const gesture = twoPointerGesture([...pointersRef.current.values()]);
            pinchStartRef.current = {
                ...gesture,
                zoom,
                offset: offsetRef.current,
            };
            setIsDragging(false);
        }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
        if (!pointersRef.current.has(e.pointerId)) return;
        e.preventDefault();
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointersRef.current.size >= 2 && pinchStartRef.current) {
            const gesture = twoPointerGesture([...pointersRef.current.values()]);
            const pinch = pinchStartRef.current;
            const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, pinch.zoom * gesture.distance / pinch.distance));
            setZoom(nextZoom);
            updateOffset(nextZoom === MIN_ZOOM ? { x: 0, y: 0 } : {
                x: pinch.offset.x + gesture.midpoint.x - pinch.midpoint.x,
                y: pinch.offset.y + gesture.midpoint.y - pinch.midpoint.y,
            });
            setIsDragging(false);
            return;
        }

        if (pointersRef.current.size === 1 && isDragging && zoom > MIN_ZOOM) {
            updateOffset({
                x: e.clientX - dragStartRef.current.x,
                y: e.clientY - dragStartRef.current.y,
            });
        }
    };

    const handlePointerEnd = (e: React.PointerEvent<HTMLImageElement>) => {
        if (!pointersRef.current.has(e.pointerId)) return;
        pointersRef.current.delete(e.pointerId);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }

        if (pointersRef.current.size === 0) {
            pinchStartRef.current = null;
            setIsDragging(false);
            return;
        }

        if (pointersRef.current.size === 1) {
            pinchStartRef.current = null;
            const remaining = [...pointersRef.current.values()][0];
            dragStartRef.current = {
                x: remaining.x - offsetRef.current.x,
                y: remaining.y - offsetRef.current.y,
            };
            setIsDragging(zoom > MIN_ZOOM);
        }
    };

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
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
                <Button className={styles.modalToolbarBtn} onClick={handleZoomIn} kind="ghost" size="lg" title={strings.postModal.zoomIn}>
                    <ZoomIn size={24} />
                </Button>
                <Button className={styles.modalToolbarBtn} onClick={handleZoomOut} kind="ghost" size="lg" title={strings.postModal.zoomOut}>
                    <ZoomOut size={24} />
                </Button>
                <Button className={styles.modalToolbarBtn} onClick={handleResetZoom} kind="ghost" size="lg" title={strings.postModal.resetZoom}>
                    <Reset size={24} />
                </Button>
                <Button className={`${styles.modalToolbarBtn} ${styles.modalCloseBtn}`} onClick={onClose} kind="ghost" size="lg" title={strings.postModal.close}>
                    <Close size={24} />
                </Button>
            </div>

            {canGoPrev && (
                <button
                    className={`${styles.navArrow} ${styles.navArrowLeft}`}
                    onClick={handlePrev}
                    title={strings.postModal.previousImage}
                    aria-label={strings.postModal.previousImage}
                >
                    <CaretLeft size={32} />
                </button>
            )}

            {canGoNext && (
                <button
                    className={`${styles.navArrow} ${styles.navArrowRight}`}
                    onClick={handleNext}
                    title={strings.postModal.nextImage}
                    aria-label={strings.postModal.nextImage}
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
                        cursor: zoom > MIN_ZOOM ? (isDragging ? 'grabbing' : 'grab') : 'default',
                        transition: isDragging || pointersRef.current.size >= 2 ? 'none' : 'transform 0.2s ease-out'
                    }}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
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
