/** @type {import('next').NextConfig} */
const category = process.env.VMD_CATEGORY || '';
const urlPrefix = process.env.URL_PREFIX || '';

// Build basePath: supports both standalone category and prefixed mode
//   - URL_PREFIX=''       -> basePath = '/folder_1' or ''
//   - URL_PREFIX='wiki'   -> basePath = '/wiki/folder_1' or '/wiki'
function buildBasePath(prefix, cat) {
    const parts = [prefix, cat].filter(Boolean);
    return parts.length > 0 ? '/' + parts.join('/') : '';
}

const basePath = buildBasePath(urlPrefix, category);

const nextConfig = {
    output: 'export',
    distDir: category ? `gh-page-output/${category}` : 'gh-page-output',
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
