"use client";

import { useMemo, useState } from "react";
import {
  DataTable,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Tag,
  Pagination,
} from "@carbon/react";
import { useI18n } from "@/i18n/I18nProvider";
import type { Article } from "@/types";

interface ArticleListProps {
  articles: Article[];
  categoryLabels?: Record<string, string>;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export function ArticleList({
  articles,
  categoryLabels,
  currentPage,
  onPageChange,
}: ArticleListProps) {
  const [pageSize, setPageSize] = useState(8);
  const { t } = useI18n();
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(articles.length / pageSize)),
    [articles.length, pageSize]
  );

  const safePage = Math.min(currentPage, totalPages);

  const pageArticles = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return articles.slice(start, start + pageSize);
  }, [articles, safePage, pageSize]);

  const headers = [
    { key: "title", header: t("table.title") },
    { key: "category", header: t("table.category") },
    { key: "tags", header: t("table.tags") },
    { key: "createdAt", header: t("table.createdAt") },
    { key: "lastUpdatedAt", header: t("table.lastUpdatedAt") },
  ];

  const rows = useMemo(
    () =>
      pageArticles.map((article) => ({
        id: article.hash,
        title: (
          <a href={article.path} className="cds--link">
            {article.title}
          </a>
        ),
        category: categoryLabels?.[article.category] || article.category,
        tags: (
          <div className="v0plex-article-list" style={{ display: "flex", gap: "0.25rem", flexWrap: "nowrap" }}>
            {article.tags.map((tag) => (
              <Tag key={tag} type="cool-gray" size="sm">
                {tag}
              </Tag>
            ))}
          </div>
        ),
        createdAt: article.createdAt,
        lastUpdatedAt: article.lastUpdatedAt,
      })),
    [pageArticles]
  );

  return (
    <div style={{ overflowX: "auto" }}>
      <DataTable rows={rows} headers={headers} isSortable>
        {({
          rows,
          headers,
          getHeaderProps,
          getRowProps,
          getTableProps,
          getTableContainerProps,
        }: any) => (
          <TableContainer
            {...getTableContainerProps()}
            title={t("table.articles")}
            description={t("table.totalArticles", { count: articles.length })}
          >
            <Table {...getTableProps()} style={{ minWidth: 720 }}>
              <TableHead style={{ position: "relative" }}>
                <TableRow>
                  {headers.map((header: any) => {
                    const props = getHeaderProps({ header });
                    if (header.key === "tags") {
                      delete props.onClick;
                      delete props.onKeyDown;
                      (props as any).isSortable = false;
                    }
                    return (
                      <TableHeader key={header.key} {...props}>
                        {header.header}
                      </TableHeader>
                    );
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row: any) => (
                  <TableRow key={row.id} {...getRowProps({ row })}>
                    {row.cells.map((cell: any) => (
                      <TableCell key={cell.id}>{cell.value}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DataTable>

      <div style={{ marginTop: "1rem" }}>
        <Pagination
          totalItems={articles.length}
          pageSize={pageSize}
          pageSizes={[8, 16, 32, 64]}
          page={safePage}
          onChange={({ page, pageSize: newSize }: { page?: number; pageSize?: number }) => {
            if (newSize && newSize !== pageSize) {
              setPageSize(newSize);
              onPageChange(1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else if (page && page !== safePage) {
              onPageChange(page);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          size="md"
        />
      </div>
    </div>
  );
}
