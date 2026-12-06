import crypto from 'crypto';

function hashCategory(name) {
    return crypto.createHash('sha256').update(name).digest('hex').slice(0, 6);
}

function isCategorySlug(value) {
    return /^[a-f0-9]{6}$/i.test(value);
}

function getCategorySlug(value) {
    return isCategorySlug(value) ? value : hashCategory(value);
}

/** @type {import('next').NextConfig} */
const category = process.env.VMD_CATEGORY || '';
const urlPrefix = process.env.URL_PREFIX || '';
const categorySlug = category ? getCategorySlug(category) : '';

// Build basePath: supports both standalone category and prefixed mode
//   - URL_PREFIX=''       -> basePath = '/<slug>' or ''
//   - URL_PREFIX='wiki'   -> basePath = '/wiki/<slug>' or '/wiki'
function buildBasePath(prefix, cat) {
    const parts = [prefix, cat].filter(Boolean);
    return parts.length > 0 ? '/' + parts.join('/') : '';
}

const basePath = buildBasePath(urlPrefix, categorySlug);

const nextConfig = {
    output: 'export',
    distDir: categorySlug ? `gh-page-output/${categorySlug}` : 'gh-page-output',
    basePath: basePath,
    trailingSlash: true,
    env: {
        NEXT_PUBLIC_BASE_PATH: basePath,
    },
    eslint: {
        ignoreDuringBuilds: true,
    },
    typescript: {
        ignoreBuildErrors: true,
    },
    images: {
        unoptimized: true
    },
    async generateBuildId() {
        return 'build'
    }
}

export default nextConfig
