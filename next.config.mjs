/** @type {import('next').NextConfig} */
const categorySlug = process.env.VMD_CATEGORY || '';
const urlPrefix = process.env.URL_PREFIX || '';
const basePath = `/${[urlPrefix, categorySlug].filter(Boolean).join('/')}`.replace(/\/$/, '');

const nextConfig = {
  output: 'export',
  distDir: categorySlug ? `gh-page-output/${categorySlug}` : 'gh-page-output',
  basePath,
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_BUILD_DATE: process.env.NEXT_PUBLIC_BUILD_DATE || new Date().toISOString(),
  },
  images: {
    unoptimized: true,
  },
  generateBuildId() {
    return 'build';
  },
};

export default nextConfig;
