declare module 'react-syntax-highlighter/dist/esm/languages/prism/typescript' {
  const typescript: any;
  export default typescript;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/javascript' {
  const javascript: any;
  export default javascript;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/jsx' {
  const jsx: any;
  export default jsx;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/tsx' {
  const tsx: any;
  export default tsx;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/css' {
  const css: any;
  export default css;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/json' {
  const json: any;
  export default json;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/bash' {
  const bash: any;
  export default bash;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/markdown' {
  const markdown: any;
  export default markdown;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/sql' {
  const sql: any;
  export default sql;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/python' {
  const python: any;
  export default python;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/csharp' {
  const csharp: any;
  export default csharp;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/java' {
  const java: any;
  export default java;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/swift' {
  const swift: any;
  export default swift;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/kotlin' {
  const kotlin: any;
  export default kotlin;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/rust' {
  const rust: any;
  export default rust;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/c' {
  const c: any;
  export default c;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/cpp' {
  const cpp: any;
  export default cpp;
}

declare module 'react-syntax-highlighter/dist/cjs/languages/prism/go' {
  const go: any;
  export default go;
}

declare module 'react-syntax-highlighter/dist/esm/languages/prism/go' {
  const go: any;
  export default go;
}

// Main react-syntax-highlighter package and style modules
// These declarations suppress VSCode/TypeScript errors when the package does not ship its own types.
declare module 'react-syntax-highlighter' {
  import * as React from 'react';

  export interface SyntaxHighlighterProps {
    language?: string;
    style?: Record<string, unknown>;
    showLineNumbers?: boolean;
    wrapLongLines?: boolean;
    className?: string;
    codeTagProps?: React.HTMLProps<HTMLElement>;
    children?: string;
  }

  export class PrismLight extends React.Component<SyntaxHighlighterProps> {
    static registerLanguage(name: string, language: unknown): void;
  }
}

declare module 'react-syntax-highlighter/dist/esm/styles/prism' {
  export const vscDarkPlus: Record<string, unknown>;
  export const vs: Record<string, unknown>;
}
