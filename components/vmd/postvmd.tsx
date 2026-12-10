"use client";

import React, { useState, Children, ReactElement, useEffect, useCallback, useRef } from 'react';
import { CaretLeft, CaretRight, CaretUp, CaretDown } from '@carbon/icons-react';
import styles from './postvmd.module.scss';
import { Pvmd } from './pvmd';
import { useStrings } from '@/components/common/strings-provider';
import ImageLightbox from '@/components/common/image-lightbox';

export function Postvmd({ children }: { children: React.ReactNode }) {
    return (
        <div className={styles.container}>
            {children}
        </div>
    );
}

export function Lftvmd({ children }: { children: React.ReactNode }) {
    return (
        <div className={styles.leftColumn}>
            {children}
        </div>
    );
}

interface ImageProps {
    src: string;
    alt: string;
    title?: string;
}

export function Rtvmd({ children }: { children: React.ReactNode }) {
    const { strings } = useStrings();
    // Extract image data from children
    const images: ImageProps[] = [];

    Children.forEach(children, (child) => {
        if (React.isValidElement(child)) {
            const props = child.props as ImageProps;
            if (props.src) {
                images.push({
                    src: props.src,
                    alt: props.alt || '',
                    title: props.title
                });
            }
        }
    });

    const [currentIndex, setCurrentIndex] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [useVerticalNav, setUseVerticalNav] = useState(false);
    const imageWrapperRef = useRef<HTMLDivElement>(null);

    // Check if we need to use vertical navigation based on container width
    useEffect(() => {
        const checkWidth = () => {
            if (imageWrapperRef.current) {
                const width = imageWrapperRef.current.offsetWidth;
                // If container is less than 120px (roughly 2 * 3rem arrow width + margins), use vertical nav
                setUseVerticalNav(width < 120);
            }
        };

        checkWidth();
        window.addEventListener('resize', checkWidth);
        return () => window.removeEventListener('resize', checkWidth);
    }, []);

    if (images.length === 0) {
        return <div className={styles.rightColumn}>{strings.postModal.noImages}</div>;
    }

    const currentImage = images[currentIndex];
    const hasMultiple = images.length > 1;
    const counterText = `${currentIndex + 1}/${images.length}`;

    const prevImage = useCallback((e?: any) => {
        e?.stopPropagation?.();
        if (hasMultiple) {
            setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
        }
    }, [hasMultiple, images.length]);

    const nextImage = useCallback((e?: any) => {
        e?.stopPropagation?.();
        if (hasMultiple) {
            setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
        }
    }, [hasMultiple, images.length]);

    const openModal = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsModalOpen(true);
    };

    const closeModal = useCallback(() => {
        setIsModalOpen(false);
    }, []);

    useEffect(() => {
        // Preload next and previous images
        if (hasMultiple) {
            const nextIdx = (currentIndex + 1) % images.length;
            const prevIdx = (currentIndex - 1 + images.length) % images.length;

            const imgNext = new Image();
            imgNext.src = images[nextIdx].src;

            const imgPrev = new Image();
            imgPrev.src = images[prevIdx].src;
        }
    }, [currentIndex, images, hasMultiple]);

    return (
        <div className={styles.rightColumn}>
            <div className={styles.imageWrapper} ref={imageWrapperRef}>
                <img
                    src={currentImage.src}
                    alt={currentImage.alt}
                    className={styles.activeImage}
                    onClick={openModal}
                />

                {/* Image Counter */}
                {hasMultiple && (
                    <div className={styles.imageCounter}>
                        {counterText}
                    </div>
                )}

                {hasMultiple && (
                    <>
                        {useVerticalNav ? (
                            <>
                                <div className={`${styles.navArrow} ${styles.navArrowUp}`} onClick={prevImage}>
                                    <CaretUp size={24} />
                                </div>
                                <div className={`${styles.navArrow} ${styles.navArrowDown}`} onClick={nextImage}>
                                    <CaretDown size={24} />
                                </div>
                            </>
                        ) : (
                            <>
                                <div className={`${styles.navArrow} ${styles.navArrowLeft}`} onClick={prevImage}>
                                    <CaretLeft size={24} />
                                </div>
                                <div className={`${styles.navArrow} ${styles.navArrowRight}`} onClick={nextImage}>
                                    <CaretRight size={24} />
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>

            {currentImage.title && (
                <div className={styles.caption}>
                    <Pvmd>
                        {currentImage.title}
                    </Pvmd>
                </div>
            )}

            <ImageLightbox
                src={currentImage.src}
                alt={currentImage.alt}
                caption={currentImage.title || currentImage.alt}
                isOpen={isModalOpen}
                onClose={closeModal}
                images={images.map((img) => ({ src: img.src, alt: img.alt, caption: img.title || img.alt }))}
                currentIndex={currentIndex}
                onNavigate={setCurrentIndex}
            />
        </div>
    );
}
