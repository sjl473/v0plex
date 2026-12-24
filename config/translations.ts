/**
 * User-facing text for every supported interface language.
 *
 * Add new UI labels to both language catalogs. TypeScript will report an error
 * if a label is missing from either language.
 */
export const SUPPORTED_LANGUAGES = ['zh-cn', 'en'] as const;

export type SiteLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export interface SiteStrings {
  sidebar: {
    searchPlaceholder: string;
    searchResults: string;
    noResults: string;
    hits: string;
    collapse: string;
    expand: string;
    clearSearch: string;
    allPosts: string;
    catalog: string;
    index: string;
    loadingSearchIndex: string;
  };
  header: {
    siteTitle: string;
    switchToDark: string;
    switchToLight: string;
    openNavigation: string;
    closeNavigation: string;
  };
  footer: {
    siteName: string;
    loading: string;
    lastBuilt: string;
  };
  pageNav: {
    home: string;
    previousPage: string;
    nextPage: string;
    none: string;
  };
  toc: {
    onThisPage: string;
    noHeadings: string;
  };
  codeBlock: {
    copyCode: string;
    from: string;
  };
  boxes: {
    infoDefault: string;
    warningDefault: string;
    successDefault: string;
    errorDefault: string;
  };
  code: {
    loading: string;
    error: string;
    compileError: string;
  };
  postModal: {
    zoomBack: string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
    close: string;
    previousImage: string;
    nextImage: string;
    previous: string;
    next: string;
    noImages: string;
  };
  image: {
    loading: string;
    loadFailed: string;
  };
  mermaid: {
    zoom: string;
    copy: string;
    copied: string;
    downloadSvg: string;
    downloadPng: string;
    loading: string;
    renderFailed: string;
    themeColorsUnavailable: string;
    clipboardUnavailable: string;
    diagramNotReady: string;
    rasterizeFailed: string;
    canvasUnavailable: string;
    pngFailed: string;
    alt: string;
    captionDark: string;
    captionLight: string;
  };
  pageMeta: {
    created: string;
    updated: string;
    author: string;
    timeLabel: string;
    github: string;
  };
  editThisPage: {
    label: string;
  };
  tablePagination: {
    itemsPerPage: string;
    previous: string;
    next: string;
  };
  breadcrumb: {
    label: string;
  };
  tagsLabel: string;
}

export interface FrontpageStrings {
  metadata: {
    description: string;
  };
  hero: {
    tagline: string;
    articleSummary: string;
  };
  header: {
    switchToDark: string;
    switchToLight: string;
  };
  footer: {
    loading: string;
    unavailable: string;
    lastBuilt: string;
  };
  filters: {
    category: string;
    tags: string;
    selectAll: string;
    clearAll: string;
    placeholder: string;
    clearSelection: string;
    clearSelectedItems: string;
    clearSelectedItem: string;
    selectionDescription: string;
    openMenu: string;
    closeMenu: string;
  };
  articles: {
    title: string;
    category: string;
    tags: string;
    created: string;
    lastUpdated: string;
    tableTitle: string;
    tableDescription: string;
    itemsPerPage: string;
    itemRange: string;
    pageRange: string;
    previousPage: string;
    nextPage: string;
    sortAscending: string;
    sortDescending: string;
    unsort: string;
  };
}

export interface TranslationCatalog {
  htmlLang: string;
  dateLocale: string;
  site: SiteStrings;
  frontpage: FrontpageStrings;
}

export const TRANSLATIONS: Record<SiteLanguage, TranslationCatalog> = {
  'zh-cn': {
    htmlLang: 'zh-CN',
    dateLocale: 'zh-CN',
    site: {
      sidebar: {
        searchPlaceholder: '搜索内容……',
        searchResults: '搜索结果',
        noResults: '未找到搜索结果',
        hits: '处匹配',
        collapse: '收起',
        expand: '展开',
        clearSearch: '清除搜索',
        allPosts: '全部文章',
        catalog: '目录',
        index: '首页',
        loadingSearchIndex: '正在加载搜索索引……',
      },
      header: {
        siteTitle: 'clpm-wiki',
        switchToDark: '切换到深色模式',
        switchToLight: '切换到浅色模式',
        openNavigation: '打开导航',
        closeNavigation: '关闭导航',
      },
      footer: {
        siteName: 'clpm-wiki',
        loading: '加载中……',
        lastBuilt: '构建时间：',
      },
      pageNav: {
        home: '首页',
        previousPage: '上一页',
        nextPage: '下一页',
        none: '无',
      },
      toc: {
        onThisPage: '本页目录',
        noHeadings: '暂无标题',
      },
      codeBlock: {
        copyCode: '复制代码',
        from: '来源',
      },
      boxes: {
        infoDefault: '信息：',
        warningDefault: '警告：',
        successDefault: '成功：',
        errorDefault: '错误：',
      },
      code: {
        loading: '正在加载代码……',
        error: '代码加载失败',
        compileError: '编译错误',
      },
      postModal: {
        zoomBack: '关闭缩放',
        zoomIn: '放大',
        zoomOut: '缩小',
        resetZoom: '重置缩放',
        close: '关闭',
        previousImage: '上一张图片',
        nextImage: '下一张图片',
        previous: '上一个',
        next: '下一个',
        noImages: '未找到图片',
      },
      image: {
        loading: '图片加载中……',
        loadFailed: '图片加载失败',
      },
      mermaid: {
        zoom: '放大图表',
        copy: '复制 Mermaid 代码',
        copied: '已复制 Mermaid 代码',
        downloadSvg: '下载 SVG',
        downloadPng: '下载 PNG',
        loading: '正在加载 Mermaid 图表……',
        renderFailed: 'Mermaid 图表渲染失败',
        themeColorsUnavailable: 'Mermaid 主题颜色不可用',
        clipboardUnavailable: '剪贴板不可用',
        diagramNotReady: '图表尚未准备好',
        rasterizeFailed: '图表栅格化失败',
        canvasUnavailable: '画布不可用',
        pngFailed: 'PNG 创建失败',
        alt: 'Mermaid 图表',
        captionDark: 'Mermaid 图表 · 深色主题',
        captionLight: 'Mermaid 图表 · 浅色主题',
      },
      pageMeta: {
        created: '创建于：',
        updated: '更新于：',
        author: '作者：',
        timeLabel: '日期：',
        github: 'GitHub',
      },
      editThisPage: {
        label: '编辑此页',
      },
      tablePagination: {
        itemsPerPage: '每页行数',
        previous: '上一页',
        next: '下一页',
      },
      breadcrumb: {
        label: '位置：',
      },
      tagsLabel: '标签：',
    },
    frontpage: {
      metadata: {
        description: '一个可生成独立分类站点的 Markdown 文档网站生成器。',
      },
      hero: {
        tagline: '一个用于生成独立、可离线使用的分类站点的 Markdown 文档生成器。',
        articleSummary: '共 {total} 篇文章，当前显示 {shown} 篇',
      },
      header: {
        switchToDark: '切换到深色主题',
        switchToLight: '切换到浅色主题',
      },
      footer: {
        loading: '加载中……',
        unavailable: '不可用',
        lastBuilt: '构建时间：',
      },
      filters: {
        category: '分类',
        tags: '标签',
        selectAll: '全选',
        clearAll: '全部清除',
        placeholder: '筛选选项',
        clearSelection: '清除选择',
        clearSelectedItems: '清除已选项目',
        clearSelectedItem: '清除已选项',
        selectionDescription: '已选择项目总数：',
        openMenu: '打开',
        closeMenu: '关闭',
      },
      articles: {
        title: '标题',
        category: '分类',
        tags: '标签',
        created: '创建时间',
        lastUpdated: '最后更新',
        tableTitle: '文章',
        tableDescription: '共 {count} 篇文章',
        itemsPerPage: '每页文章数',
        itemRange: '第 {start}–{end} 项，共 {total} 项',
        pageRange: '第 {current} 页，共 {total} 页',
        previousPage: '上一页',
        nextPage: '下一页',
        sortAscending: '点击按“{header}”升序排列',
        sortDescending: '点击按“{header}”降序排列',
        unsort: '点击取消按“{header}”排序',
      },
    },
  },
  en: {
    htmlLang: 'en',
    dateLocale: 'en-US',
    site: {
      sidebar: {
        searchPlaceholder: 'Search content...',
        searchResults: 'Search results',
        noResults: 'No search results',
        hits: 'matches',
        collapse: 'Collapse',
        expand: 'Expand',
        clearSearch: 'Clear search',
        allPosts: 'All articles',
        catalog: 'Contents',
        index: 'Home',
        loadingSearchIndex: 'Loading search index...',
      },
      header: {
        siteTitle: 'clpm-wiki',
        switchToDark: 'Switch to dark mode',
        switchToLight: 'Switch to light mode',
        openNavigation: 'Open navigation',
        closeNavigation: 'Close navigation',
      },
      footer: {
        siteName: 'clpm-wiki',
        loading: 'Loading...',
        lastBuilt: 'Last built: ',
      },
      pageNav: {
        home: 'Home',
        previousPage: 'Previous page',
        nextPage: 'Next page',
        none: 'None',
      },
      toc: {
        onThisPage: 'On this page',
        noHeadings: 'No headings',
      },
      codeBlock: {
        copyCode: 'Copy code',
        from: 'Source',
      },
      boxes: {
        infoDefault: 'Info: ',
        warningDefault: 'Warning: ',
        successDefault: 'Success: ',
        errorDefault: 'Error: ',
      },
      code: {
        loading: 'Loading code...',
        error: 'Failed to load code',
        compileError: 'Compilation error',
      },
      postModal: {
        zoomBack: 'Close zoom',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        resetZoom: 'Reset zoom',
        close: 'Close',
        previousImage: 'Previous image',
        nextImage: 'Next image',
        previous: 'Previous',
        next: 'Next',
        noImages: 'No images found',
      },
      image: {
        loading: 'Loading image...',
        loadFailed: 'Image failed to load',
      },
      mermaid: {
        zoom: 'Zoom diagram',
        copy: 'Copy Mermaid code',
        copied: 'Mermaid code copied',
        downloadSvg: 'Download SVG',
        downloadPng: 'Download PNG',
        loading: 'Loading Mermaid diagram...',
        renderFailed: 'Failed to render Mermaid diagram',
        themeColorsUnavailable: 'Mermaid theme colors are unavailable',
        clipboardUnavailable: 'Clipboard is unavailable',
        diagramNotReady: 'The diagram is not ready yet',
        rasterizeFailed: 'Failed to rasterize the diagram',
        canvasUnavailable: 'Canvas is unavailable',
        pngFailed: 'Failed to create the PNG',
        alt: 'Mermaid diagram',
        captionDark: 'Mermaid diagram · Dark theme',
        captionLight: 'Mermaid diagram · Light theme',
      },
      pageMeta: {
        created: 'Created:',
        updated: 'Updated:',
        author: 'Author: ',
        timeLabel: 'Date: ',
        github: 'GitHub',
      },
      editThisPage: {
        label: 'Edit this page',
      },
      tablePagination: {
        itemsPerPage: 'Rows',
        previous: 'Previous page',
        next: 'Next page',
      },
      breadcrumb: {
        label: 'Location:',
      },
      tagsLabel: 'Tags: ',
    },
    frontpage: {
      metadata: {
        description: 'A Markdown documentation site generator with independent category sites.',
      },
      hero: {
        tagline: 'A Markdown documentation generator for independent, offline-ready category sites.',
        articleSummary: '{total} articles total, showing {shown}',
      },
      header: {
        switchToDark: 'Switch to dark theme',
        switchToLight: 'Switch to light theme',
      },
      footer: {
        loading: 'Loading...',
        unavailable: 'Unavailable',
        lastBuilt: 'Last built: ',
      },
      filters: {
        category: 'Category',
        tags: 'Tags',
        selectAll: 'Select all',
        clearAll: 'Clear all',
        placeholder: 'Filter options',
        clearSelection: 'Clear selection',
        clearSelectedItems: 'Clear selected items',
        clearSelectedItem: 'Clear selected item',
        selectionDescription: 'Total items selected: ',
        openMenu: 'Open',
        closeMenu: 'Close',
      },
      articles: {
        title: 'Title',
        category: 'Category',
        tags: 'Tags',
        created: 'Created',
        lastUpdated: 'Last updated',
        tableTitle: 'Articles',
        tableDescription: '{count} articles',
        itemsPerPage: 'Items per page',
        itemRange: '{start}–{end} of {total} items',
        pageRange: '{current} of {total} pages',
        previousPage: 'Previous page',
        nextPage: 'Next page',
        sortAscending: 'Click to sort rows by {header} header in ascending order',
        sortDescending: 'Click to sort rows by {header} header in descending order',
        unsort: 'Click to unsort rows by {header} header',
      },
    },
  },
};

export function interpolateString(
  template: string,
  values: Record<string, string>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] || match);
}
