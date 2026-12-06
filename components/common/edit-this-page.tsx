"use client"

import React, {useEffect, useState} from 'react';
import styles from './edit-this-page.module.css';
import { useStrings } from './strings-provider';

interface Downloads {
    pdf: string;
    docx: string;
    md: string;
    all: string;
}

interface SiteData {
    downloads?: Downloads;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const EditThisPage: React.FC = () => {
    const { strings } = useStrings();
    const [href, setHref] = useState<string>('');

    useEffect(() => {
        fetch(`${BASE_PATH}/vmdjson/site-data.json`)
            .then(res => res.ok ? res.json() : null)
            .then((data: SiteData | null) => {
                if (data?.downloads?.all) {
                    setHref(`${BASE_PATH}/${data.downloads.all}`);
                }
            })
            .catch(() => {});
    }, []);

    return (
        <div className={styles.editThisPageLink}>
            <a href={href || undefined} download>
                {strings.editThisPage.label}
                <span className={styles.returnIcon} aria-hidden="true">↵</span>
            </a>
        </div>
    );
};

export default EditThisPage;
