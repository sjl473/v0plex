import React, {useCallback, useState} from 'react'
import Image from 'next/image'
import {useTheme} from '@/components/common/theme-provider'
import {useStrings} from '@/components/common/strings-provider'
import ImageLightbox from '@/components/common/image-lightbox'
import styles from './responsive-img.module.scss'

interface ResponsiveImageProps {
    src: string
    alt: string
    caption?: string
    maxWidth?: string
    aspectRatio?: 'square' | '16:9' | '4:3' | '3:2' | 'auto'
    className?: string
    priority?: boolean
}

export default function ResponsiveImage({
                                            src,
                                            alt,
                                            caption,
                                            maxWidth,
                                            aspectRatio = 'auto',
                                            className = '',
                                            priority = false
                                        }: ResponsiveImageProps) {
    const {theme} = useTheme()
    const {strings} = useStrings()
    const [isLoaded, setIsLoaded] = useState(false)
    const [hasError, setHasError] = useState(false)
    const [isHovering, setIsHovering] = useState(false)
    const [isModalOpen, setIsModalOpen] = useState(false)

    const openModal = () => setIsModalOpen(true)
    const closeModal = useCallback(() => setIsModalOpen(false), [])

    const getImageDimensions = () => {
        if (aspectRatio === 'auto') {
            return {width: 1200, height: 800}
        }

        const ratios = {
            'square': {width: 800, height: 800},
            '16:9': {width: 1920, height: 1080},
            '4:3': {width: 1200, height: 900},
            '3:2': {width: 1200, height: 800}
        }

        return ratios[aspectRatio] || {width: 1200, height: 800}
    }

    const {width, height} = getImageDimensions()

    const containerClasses = [styles.container, styles[`theme-${theme}`], className].filter(Boolean).join(' ')

    const imageContainerClasses = [styles.imageContainer, styles[`aspect-${aspectRatio}`]].join(' ')

    return (<figure
        className={containerClasses}
        style={maxWidth ? {maxWidth} : {}}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
    >
        <div className={imageContainerClasses}>
            <div className={styles.imageContainerContent}>
                {hasError ? (<div className={`${styles.placeholder} ${styles[`theme-${theme}`]}`}>
                    <span>{strings.image.loadFailed}</span>
                </div>) : (<>
                    {!isLoaded && (<div className={`${styles.placeholder} ${styles[`theme-${theme}`]}`}>
                        <span>{strings.image.loading}</span>
                    </div>)}
                    <Image
                        src={src}
                        alt={alt}
                        width={width}
                        height={height}
                        className={`${styles.image} ${isLoaded && !hasError ? styles.loaded : ''}`}
                        style={{ cursor: 'pointer' }}
                        onLoad={() => setIsLoaded(true)}
                        onError={() => {
                            console.error('Image load error:', src)
                            setHasError(true)
                            setIsLoaded(true)
                        }}
                        onClick={openModal}
                        priority={priority}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
                    />
                </>)}
            </div>
        </div>
        {caption && (<figcaption className={`${styles.caption} ${styles[`theme-${theme}`]}`}>
            {caption}
        </figcaption>)}
        <ImageLightbox
            src={src}
            alt={alt}
            caption={caption || alt}
            isOpen={isModalOpen}
            onClose={closeModal}
        />
    </figure>)
}
