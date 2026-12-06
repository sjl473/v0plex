import fs from 'node:fs';
import path from 'node:path';

export interface ErrorLocation {
  file?: string;
  line?: number;
  column?: number;
}

export enum VmdErrorCode {
  // System-level errors (E1xxx) - lowest level errors
  UNKNOWN_ERROR = 'E1000',
  CONFIG_ERROR = 'E1001',
  FILE_SYSTEM_ERROR = 'E1002',


  // Configuration errors (V0xxx) - site configuration related
  CONFIG_PARSE_ERROR = 'V0001',
  CONFIG_MISSING_REPO_URL = 'V0002',
  CONFIG_INVALID_BRANCH_NAME = 'V0003',
  CONFIG_INVALID_CATEGORY_KEY = 'V0004',
  CONFIG_MISSING_LOCAL_FOLDER_PATH = 'V0005',

  // Git operation errors (V1xxx)
  GIT_CLONE_FAILED = 'V1000',
  GIT_CHECKOUT_FAILED = 'V1001',
  GIT_DELETE_FAILED = 'V1002',
  GIT_NOT_AVAILABLE = 'V1003',

  // dev folder errors (V2xxx)
  DEV_FOLDER_NOT_FOUND = 'V2000',
  DEV_FOLDER_NO_FILES = 'V2002',
  DEV_FOLDER_INVALID_STRUCTURE = 'V2003',

  // Language configuration errors (V3xxx)

  // Frontmatter errors (E2xxx) - metadata at the head of Markdown files
  FRONTMATTER_PARSE_ERROR = 'E2000',
  FRONTMATTER_MISSING_REQUIRED = 'E2001',
  FRONTMATTER_INVALID_VALUE = 'E2002',
  FRONTMATTER_INVALID_FORMAT = 'E2003',
  FRONTMATTER_INVALID_AUTHOR_FORMAT = 'E2004',

  // Markdown compilation errors (E3xxx)
  MARKDOWN_COMPILE_ERROR = 'E3000',
  MARKDOWN_SYNTAX_ERROR = 'E3001',
  MARKDOWN_NESTED_CODE_BLOCK = 'E3002',
  MARKDOWN_XSS_DETECTED = 'E3003',
  MARKDOWN_EMPTY_MARKUP = 'E3004',
  MARKDOWN_SINGLE_BACKTICK_CODEBLOCK = 'E3005',
  MARKDOWN_INVALID_TAG_NESTING = 'E3006',
  MARKDOWN_UNCLOSED_CODE_SPAN = 'E3007',
  MARKDOWN_UNCLOSED_CODE_FENCE = 'E3008',

  // Extension syntax errors (E4xxx) - VMD-specific extensions
  EXTENSION_POST_MISSING_TAGS = 'E4000',
  EXTENSION_POST_INVALID_CONTENT = 'E4001',
  EXTENSION_POST_MISSING_IMAGE = 'E4002',
  EXTENSION_POST_MISSING_ALT = 'E4003',
  EXTENSION_CUSTOM_BLOCK_ERROR = 'E4004',
  EXTENSION_POST_INVALID_FORMAT = 'E4005',
  EXTENSION_POST_LFT_INVALID_TAG = 'E4006',
  EXTENSION_POST_LFT_INVALID_SPACING = 'E4007',
  EXTENSION_POST_LFT_CODE_BLOCK = 'E4008',
  EXTENSION_POST_LFT_DISALLOWED_TAG = 'E4009',
  EXTENSION_POST_LFT_BLOCK_MATH = 'E4010',
  EXTENSION_POST_LFT_IMAGE = 'E4011',
  EXTENSION_POST_LFT_BLOCKQUOTE = 'E4012',
  EXTENSION_POST_LFT_INVALID_SPACING_DUPLICATE = 'E4013',
  EXTENSION_EMPTY_CUSTOM_BLOCK = 'E4014',
  EXTENSION_CALLOUT_TABLE = 'E4015',
  EXTENSION_CALLOUT_CODE_BLOCK = 'E4016',
  EXTENSION_CALLOUT_BLOCK_MATH = 'E4017',
  EXTENSION_CALLOUT_IMAGE = 'E4018',

  // Table errors (E41xx) - tables cannot contain certain block elements
  TABLE_INVALID_CONTENT = 'E4100',
  TABLE_DISALLOWED_BLOCK_ELEMENT = 'E4101',
  TABLE_DISALLOWED_IMAGE = 'E4102',
  TABLE_DISALLOWED_LIST = 'E4103',
  TABLE_DISALLOWED_BLOCKQUOTE = 'E4104',
  TABLE_DISALLOWED_CODE_BLOCK = 'E4105',
  TABLE_DISALLOWED_BLOCK_MATH = 'E4106',
  TABLE_SPACING_REQUIRED = 'E4108',

  // Asset processing errors (E5xxx)
  ASSET_PROCESS_ERROR = 'E5000',
  IMAGE_NOT_FOUND = 'E5001',
  IMAGE_PROCESS_FAILED = 'E5002',
  CODE_FILE_WRITE_ERROR = 'E5003',

  // Build errors (E6xxx)
  BUILD_ERROR = 'E6000',
  BUILD_MISSING_H1 = 'E6001',
  BUILD_INVALID_PATH = 'E6003',
  BUILD_GIT_NOT_AVAILABLE = 'E6004',
  BUILD_INVALID_PREFIX_FORMAT = 'E6007',

  // Filesystem operation errors (E7xxx)
  FS_CLEAN_FAILED = 'E7000',
  FS_DELETE_FILE_FAILED = 'E7001',
  FS_CREATE_DIR_FAILED = 'E7002',
  FS_RESET_DIR_FAILED = 'E7003',
  FS_READ_FILE_FAILED = 'E7004',
  FS_WRITE_FILE_FAILED = 'E7005',
  FS_WRITE_SITE_DATA_FAILED = 'E7006',

  // Author format errors (E8xxx)
  AUTHOR_LIST_EMPTY = 'E8000',
  AUTHOR_MULTIPLE_GIT_PLACEHOLDER = 'E8001',
  AUTHOR_INVALID_ENTRY_FORMAT = 'E8002',
  AUTHOR_NAME_EMPTY = 'E8003',
  AUTHOR_DUPLICATE_EMAIL = 'E8004',
  AUTHOR_DUPLICATE_URL = 'E8005',
  AUTHOR_INVALID_EMAIL_OR_URL = 'E8006',
  AUTHOR_EMPTY_ENTRY = 'E8007',
}

export const ErrorMessages: Record<VmdErrorCode, (details?: Record<string, any>) => string> = {
  // System errors
  [VmdErrorCode.UNKNOWN_ERROR]: (d) => `Unknown error${d?.details ? `: ${d.details}` : ''}`,
  [VmdErrorCode.CONFIG_ERROR]: (d) => `Configuration error: ${d?.message || 'Invalid configuration'}`,
  [VmdErrorCode.FILE_SYSTEM_ERROR]: (d) => `Filesystem error: ${d?.message || 'Unable to access file'}`,


  // Configuration errors
  [VmdErrorCode.CONFIG_PARSE_ERROR]: (d) => `Failed to parse configuration: ${d?.message || 'Unknown error'}`,
  [VmdErrorCode.CONFIG_MISSING_REPO_URL]: (d) => `GIT_REPO_URL is required when CONTENT_SOURCE is git. Please specify the remote repository URL.`,
  [VmdErrorCode.CONFIG_INVALID_BRANCH_NAME]: (d) => `Branch name "${d?.branch}" contains invalid characters. Branch names can only contain letters, numbers, hyphens, underscores, dots, and slashes.`,
  [VmdErrorCode.CONFIG_INVALID_CATEGORY_KEY]: (d) => `Category key "${d?.key}" is invalid. Category keys can only contain letters (including Chinese), numbers (0-9), hyphens (-), and underscores (_). Spaces and URL-reserved characters are not allowed.`,
  [VmdErrorCode.CONFIG_MISSING_LOCAL_FOLDER_PATH]: (d) => `LOCAL_FOLDER_PATH is required when CONTENT_SOURCE is local-folder. Please specify the absolute path to the local content folder.`,

  // Git operation errors
  [VmdErrorCode.GIT_CLONE_FAILED]: (d) => `Failed to clone repository from ${d?.repoUrl || 'unknown address'}`,
  [VmdErrorCode.GIT_CHECKOUT_FAILED]: (d) => `Failed to checkout commit ${d?.commitHash || 'unknown'}`,
  [VmdErrorCode.GIT_DELETE_FAILED]: (d) => `Failed to delete dev folder: ${d?.message || 'Unknown error'}`,
  [VmdErrorCode.GIT_NOT_AVAILABLE]: (d) => `Git is not available. Please ensure Git is installed and added to your system PATH.`,

  // dev folder errors
  [VmdErrorCode.DEV_FOLDER_NOT_FOUND]: (d) => `dev folder does not exist`,
  [VmdErrorCode.DEV_FOLDER_NO_FILES]: (d) => `dev folder must contain at least one file (cannot be folders only)`,
  [VmdErrorCode.DEV_FOLDER_INVALID_STRUCTURE]: (d) => `Invalid content repository structure${d?.reason ? `: ${d.reason}` : ''}`, 

  // Language configuration errors

  // Frontmatter errors
  [VmdErrorCode.FRONTMATTER_PARSE_ERROR]: (d) => `Failed to parse frontmatter`,
  [VmdErrorCode.FRONTMATTER_MISSING_REQUIRED]: (d) => `Missing required frontmatter attribute(s): ${d?.fields?.join(', ') || 'unknown fields'}`,
  [VmdErrorCode.FRONTMATTER_INVALID_VALUE]: (d) => `Invalid value for frontmatter attribute '${d?.field}': ${d?.value}`,
  [VmdErrorCode.FRONTMATTER_INVALID_FORMAT]: (d) => `Invalid frontmatter format: ${d?.message}`,
  [VmdErrorCode.FRONTMATTER_INVALID_AUTHOR_FORMAT]: (d) => `Invalid author format: ${d?.message}. Expected format: "Name1 | Name2 | Name->email@example.com"`,

  // Markdown compilation errors
  [VmdErrorCode.MARKDOWN_COMPILE_ERROR]: (d) => `Markdown compilation failed${d?.details ? `: ${d.details}` : ''}`,
  [VmdErrorCode.MARKDOWN_SYNTAX_ERROR]: (d) => `Markdown syntax error${d?.details ? `: ${d.details}` : ''}`,
  [VmdErrorCode.MARKDOWN_NESTED_CODE_BLOCK]: (d) => `Nested code block detected at line ${d?.line}. Code blocks cannot be nested inside other code blocks.`,
  [VmdErrorCode.MARKDOWN_XSS_DETECTED]: (d) => `XSS attack pattern '${d?.pattern}' detected in math formula: ${d?.formula || ''}`,
  [VmdErrorCode.MARKDOWN_EMPTY_MARKUP]: (d) => `Empty ${d?.type} element(s) detected (${d?.count || 1} occurrence(s))`,
  [VmdErrorCode.MARKDOWN_SINGLE_BACKTICK_CODEBLOCK]: (d) => `Single backtick code blocks are not allowed in VMD compiler. At line ${d?.line || 'unknown'}, please use triple backticks (\`\`\`) for code blocks.`,
  [VmdErrorCode.MARKDOWN_INVALID_TAG_NESTING]: (d) => `Invalid tag nesting: <${d?.outerTag}> cannot contain <${d?.innerTag}>, location: line ${d?.line || 'unknown'}`,
  [VmdErrorCode.MARKDOWN_UNCLOSED_CODE_SPAN]: (d) => `Unclosed inline code span: backtick delimiters must be paired${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.MARKDOWN_UNCLOSED_CODE_FENCE]: (d) => `Unclosed fenced code block: expected a closing fence${d?.line ? ` (at line ${d.line})` : ''}`,

  // Extension syntax errors
  [VmdErrorCode.EXTENSION_POST_MISSING_TAGS]: (d) => `Post block must contain both <lft> and <rt> tags`,
  [VmdErrorCode.EXTENSION_POST_INVALID_CONTENT]: (d) => {
    if (d?.type === 'text_not_allowed') return `Post <rt> can only contain images, no other text is allowed`;
    if (d?.type === 'missing_newline_between_images') return `Each image in Post <rt> must be on its own line`;
    if (d?.type === 'text_between_images') return `Post <rt> can only contain images, no text allowed between images`;
    if (d?.type === 'missing_alt') return `Image is missing alt text`;
    if (d?.type === 'text_after_image') return `Post <rt> can only contain images, text found on same line as image`;
    return `Post <rt> only allows images, found content: '${d?.content || 'unknown'}'`;
  },
  [VmdErrorCode.EXTENSION_POST_MISSING_IMAGE]: (d) => `Post <rt> must contain at least one image`,
  [VmdErrorCode.EXTENSION_POST_MISSING_ALT]: (d) => `Images in Post <rt> must have alt text`,
  [VmdErrorCode.EXTENSION_CUSTOM_BLOCK_ERROR]: (d) => `Custom block <${d?.blockName}> processing failed`,
  [VmdErrorCode.EXTENSION_POST_INVALID_FORMAT]: (d) => {
    if (d?.type === 'post_to_lft_spacing') return `Exactly one space or newline is required between <post> and <lft>`;
    if (d?.type === 'lft_to_rt_spacing') return `Exactly one space or newline is required between </lft> and <rt>`;
    if (d?.type === 'rt_to_post_spacing') return `Exactly one space or newline is required between </rt> and </post>`;
    return `Post block format error`;
  },
  [VmdErrorCode.EXTENSION_POST_LFT_INVALID_TAG]: (d) => `Post <lft> contains invalid HTML tag '${d?.tag}'. Only inline code, smallimg, and inline math are allowed`,
  [VmdErrorCode.EXTENSION_POST_LFT_INVALID_SPACING]: (d) => {
    if (d?.type === 'no_images') return `No images found in <rt> section`;
    if (d?.type === 'after_rt') return `Empty line required after <rt>`;
    if (d?.type === 'before_rt') return `Empty line required before </rt>`;
    return `Post <rt> image spacing error`;
  },
  [VmdErrorCode.EXTENSION_POST_LFT_CODE_BLOCK]: (d) => `Code blocks are not allowed inside <post> blocks${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_POST_LFT_DISALLOWED_TAG]: (d) => `Tag <${d?.tag}> is not allowed inside <post> blocks${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_POST_LFT_BLOCK_MATH]: (d) => `Block-level math is not allowed inside <post> blocks${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_POST_LFT_IMAGE]: (d) => `Regular images are not allowed inside <lft>, please use <smallimg>${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_POST_LFT_BLOCKQUOTE]: (d) => `Blockquotes are not allowed inside <post> blocks${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_POST_LFT_INVALID_SPACING_DUPLICATE]: (d) => `Invalid Post block spacing`,
  [VmdErrorCode.EXTENSION_EMPTY_CUSTOM_BLOCK]: (d) => `Empty custom block detected`,
  [VmdErrorCode.EXTENSION_CALLOUT_TABLE]: (d) => `Tables are not allowed inside <${d?.kind || 'callout'}> callouts${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_CALLOUT_CODE_BLOCK]: (d) => `Code blocks are not allowed inside <${d?.kind || 'callout'}> callouts; only inline code is allowed${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_CALLOUT_BLOCK_MATH]: (d) => `Block-level math is not allowed inside <${d?.kind || 'callout'}> callouts; only inline math is allowed${d?.line ? ` (at line ${d.line})` : ''}`,
  [VmdErrorCode.EXTENSION_CALLOUT_IMAGE]: (d) => `Images are not allowed inside <${d?.kind || 'callout'}> callouts; only :thumb small images are allowed${d?.line ? ` (at line ${d.line})` : ''}`,

  // Table errors
  [VmdErrorCode.TABLE_INVALID_CONTENT]: (d) => `Invalid table content`,
  [VmdErrorCode.TABLE_DISALLOWED_BLOCK_ELEMENT]: (d) => `Block elements are not allowed inside tables`,
  [VmdErrorCode.TABLE_DISALLOWED_IMAGE]: (d) => `Images are not allowed inside tables`,
  [VmdErrorCode.TABLE_DISALLOWED_LIST]: (d) => `Lists are not allowed inside tables`,
  [VmdErrorCode.TABLE_DISALLOWED_BLOCKQUOTE]: (d) => `Blockquotes are not allowed inside tables`,
  [VmdErrorCode.TABLE_DISALLOWED_CODE_BLOCK]: (d) => `Code blocks are not allowed inside tables`,
  [VmdErrorCode.TABLE_DISALLOWED_BLOCK_MATH]: (d) => `Block-level math is not allowed inside tables`,
  [VmdErrorCode.TABLE_SPACING_REQUIRED]: (d) => `A blank line is required ${d?.side || 'before and after'} the table${d?.line ? ` (at line ${d.line})` : ''}`,

  // Asset processing errors
  [VmdErrorCode.ASSET_PROCESS_ERROR]: (d) => `Asset processing error: ${d?.message}`,
  [VmdErrorCode.IMAGE_NOT_FOUND]: (d) => `Image not found: "${d?.imageName || d?.imagePath}"${d?.searchedPaths ? '\n  Searched paths: ' + d.searchedPaths.join(', ') : ''}`,
  [VmdErrorCode.IMAGE_PROCESS_FAILED]: (d) => `Failed to process image "${d?.imagePath}": ${d?.details}`,
  [VmdErrorCode.CODE_FILE_WRITE_ERROR]: (d) => `Failed to write code file "${d?.filePath}": ${d?.details}`,

  // Build errors
  [VmdErrorCode.BUILD_ERROR]: (d) => `Build error: ${d?.details}`,
  [VmdErrorCode.BUILD_MISSING_H1]: (d) => `Markdown file must start with a level 1 heading (# Title)`,
  [VmdErrorCode.BUILD_INVALID_PATH]: (d) => `Invalid build path: "${d?.path}"`,
  [VmdErrorCode.BUILD_GIT_NOT_AVAILABLE]: (d) => `Git is not available. Please install git or remove the git placeholder from frontmatter.`,
  [VmdErrorCode.BUILD_INVALID_PREFIX_FORMAT]: (d) => `Invalid file/folder name format: "${d?.name}". All markdown files and folders must use the "_NN_name" format with a leading underscore.`,

  // Filesystem operation errors
  [VmdErrorCode.FS_CLEAN_FAILED]: (d) => `Failed to clean directory: ${d?.error}`,
  [VmdErrorCode.FS_DELETE_FILE_FAILED]: (d) => `Failed to delete file "${d?.file}": ${d?.error}`,
  [VmdErrorCode.FS_CREATE_DIR_FAILED]: (d) => `Failed to create directory "${d?.dir}": ${d?.error}`,
  [VmdErrorCode.FS_RESET_DIR_FAILED]: (d) => `Failed to reset directory "${d?.dir}": ${d?.error}`,
  [VmdErrorCode.FS_READ_FILE_FAILED]: (d) => `Failed to read file: ${d?.error || 'Unknown error'}`,
  [VmdErrorCode.FS_WRITE_FILE_FAILED]: (d) => `Failed to write file: ${d?.error || 'Unknown error'}`,
  [VmdErrorCode.FS_WRITE_SITE_DATA_FAILED]: (d) => `Failed to write site data: ${d?.error}`,

  // Author format errors
  [VmdErrorCode.AUTHOR_LIST_EMPTY]: (d) => `Author list is empty`,
  [VmdErrorCode.AUTHOR_MULTIPLE_GIT_PLACEHOLDER]: (d) => `Multiple git placeholders found in author list (maximum 1 allowed)`,
  [VmdErrorCode.AUTHOR_INVALID_ENTRY_FORMAT]: (d) => `Invalid author format: "${d?.author}". Please use "Name->email@example.com" or "Name" or "git"`,
  [VmdErrorCode.AUTHOR_NAME_EMPTY]: (d) => `Author name cannot be empty`,
  [VmdErrorCode.AUTHOR_DUPLICATE_EMAIL]: (d) => `Duplicate email found in author list`,
  [VmdErrorCode.AUTHOR_DUPLICATE_URL]: (d) => `Duplicate URL found in author list`,
  [VmdErrorCode.AUTHOR_INVALID_EMAIL_OR_URL]: (d) => `Invalid email or URL format`,
  [VmdErrorCode.AUTHOR_EMPTY_ENTRY]: (d) => `Author entry is empty`,
};

export class VmdError extends Error {
  public readonly code: VmdErrorCode;
  public readonly location: ErrorLocation;
  public readonly timestamp: string;
  public readonly originalError?: Error;

  constructor(
    code: VmdErrorCode,
    message: string,
    options: {
      location?: ErrorLocation;
      originalError?: Error;
    } = {}
  ) {
    super(message);
    this.name = 'VmdError';
    this.code = code;
    this.location = options.location || {};
    this.timestamp = new Date().toISOString();
    this.originalError = options.originalError;

    Object.setPrototypeOf(this, VmdError.prototype);
  }

  public format(): string {
    const parts: string[] = [];
    parts.push(`[${this.code}] ${this.message}`);

    if (this.location.file) {
      const absolutePath = path.isAbsolute(this.location.file)
        ? this.location.file
        : path.resolve(process.cwd(), this.location.file);
      let locationStr = `  File: ${absolutePath}`;
      if (this.location.line !== undefined) {
        locationStr += `:${this.location.line}`;
        if (this.location.column !== undefined) {
          locationStr += `:${this.location.column}`;
        }
      }
      parts.push(locationStr);
      parts.push(`  URL: file://${absolutePath}`);
    }

    if (this.originalError && this.originalError !== this) {
      parts.push(`  Original: ${this.originalError.message}`);
    }

    return parts.join('\n');
  }

  public formatWithContext(fullContent?: string): string {
    const lines: string[] = [];
    lines.push('');
    lines.push(`File: ${this.location.file ? path.basename(this.location.file) : 'unknown'}`);
    lines.push('-'.repeat(70));

    if (this.location.file) {
      const absolutePath = path.isAbsolute(this.location.file)
        ? this.location.file
        : path.resolve(process.cwd(), this.location.file);
      lines.push(`Markdown source: file://${absolutePath}`);
    }

    if (this.location.line && this.location.line > 0) {
      lines.push(`Error location: line ${this.location.line}`);
    }

    lines.push('');
    lines.push(`Error message:`);
    lines.push(`  ${this.message.replace(/\n/g, '\n  ')}`);

    if (this.location.file && this.location.line && this.location.line > 0) {
      try {
        const content = fullContent || fs.readFileSync(this.location.file, 'utf-8');
        const fileLines = content.split('\n');
        const startContext = Math.max(0, this.location.line - 4);
        const endContext = Math.min(fileLines.length, this.location.line + 3);

        lines.push('');
        lines.push('Markdown context:');
        lines.push('-'.repeat(70));

        for (let i = startContext; i < endContext; i++) {
          const isErrorLine = i === this.location.line - 1;
          const prefix = isErrorLine ? '>>> ' : '    ';
          const lineNum = (i + 1).toString().padStart(3);
          lines.push(`${prefix}${lineNum} | ${fileLines[i]}`);
        }

        if (endContext < fileLines.length) {
          lines.push(`    ... (${fileLines.length - endContext} more lines)`);
        }
      } catch {
      }
    }

    lines.push('');
    lines.push('='.repeat(70));
    return lines.join('\n');
  }

  public toJSON(): object {
    return {
      code: this.code,
      message: this.message,
      location: this.location,
      timestamp: this.timestamp,
      originalError: this.originalError?.message,
    };
  }
}

export function createVmdError(
  code: VmdErrorCode,
  details?: Record<string, any>,
  location?: ErrorLocation,
  originalError?: Error
): VmdError {
  const message = ErrorMessages[code](details);
  return new VmdError(code, message, { location, originalError });
}

export function isVmdError(error: unknown): error is VmdError {
  return error instanceof VmdError;
}

export function wrapError(
  error: unknown,
  code: VmdErrorCode = VmdErrorCode.UNKNOWN_ERROR,
  location?: ErrorLocation
): VmdError {
  if (isVmdError(error)) return error;
  if (error instanceof Error) {
    return createVmdError(code, { details: error.message }, location, error);
  }
  return createVmdError(code, { details: String(error) }, location);
}

