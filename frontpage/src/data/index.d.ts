declare module "@/data/articles.json" {
  import type { Article } from "@/types";
  const value: Article[];
  export default value;
}

declare module "@/data/category-names.json" {
  const value: Record<string, string>;
  export default value;
}
