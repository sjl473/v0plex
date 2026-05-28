declare module "@/data/articles.json" {
  import type { Article } from "@/types";
  const value: Article[];
  export default value;
}

declare module "@/data/categories.json" {
  import type { CategoryGroup } from "@/types";
  const value: CategoryGroup[];
  export default value;
}

declare module "@/data/tags.json" {
  import type { TagGroup } from "@/types";
  const value: TagGroup[];
  export default value;
}

declare module "@/data/category-names.json" {
  const value: Record<string, Record<string, string>>;
  export default value;
}
