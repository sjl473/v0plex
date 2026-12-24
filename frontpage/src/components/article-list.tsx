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
import type { Article } from "@/types";
import { frontpageStrings, interpolateString } from "@/i18n";
import styles from "./article-list.module.scss";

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
  const [pageSize, setPageSize] = useState(16);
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
    { key: "title", header: frontpageStrings.articles.title },
    { key: "category", header: frontpageStrings.articles.category },
    { key: "tags", header: frontpageStrings.articles.tags },
    { key: "createdAt", header: frontpageStrings.articles.created },
    { key: "lastUpdatedAt", header: frontpageStrings.articles.lastUpdated },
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
          <div className={styles.articleList}>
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
    <div className="v0plex-article-section">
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
            title={frontpageStrings.articles.tableTitle}
            description={interpolateString(frontpageStrings.articles.tableDescription, {
              count: String(articles.length),
            })}
          >
            <Table {...getTableProps()}>
              <TableHead>
                <TableRow>
                  {headers.map((header: any) => {
                    const { key: headerKey, ...props } = getHeaderProps({
                      header,
                    });
                    if (header.key === "tags") {
                      delete props.onClick;
                      delete props.onKeyDown;
                      (props as any).isSortable = false;
                    }
                    return (
                      <TableHeader
                        key={headerKey ?? header.key}
                        {...props}
                        translateWithId={(_id, args) => {
                          const template =
                            args?.sortDirection === "ASC"
                              ? frontpageStrings.articles.sortDescending
                              : args?.sortDirection === "DESC"
                                ? frontpageStrings.articles.unsort
                                : frontpageStrings.articles.sortAscending;
                          return interpolateString(template, {
                            header: String(args?.header ?? ""),
                          });
                        }}
                      >
                        {header.header}
                      </TableHeader>
                    );
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row: any) => {
                  const { key: rowKey, ...rowProps } = getRowProps({ row });
                  return (
                    <TableRow key={rowKey ?? row.id} {...rowProps}>
                      {row.cells.map((cell: any) => (
                        <TableCell key={cell.id}>{cell.value}</TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DataTable>

      <div className={styles.pagination}>
        <Pagination
          totalItems={articles.length}
          pageSize={pageSize}
          pageSizes={[16, 32, 64, 128]}
          page={safePage}
          itemsPerPageText={frontpageStrings.articles.itemsPerPage}
          itemRangeText={(start, end, total) =>
            interpolateString(frontpageStrings.articles.itemRange, {
              start: String(start),
              end: String(end),
              total: String(total),
            })
          }
          pageRangeText={(current, total) =>
            interpolateString(frontpageStrings.articles.pageRange, {
              current: String(current),
              total: String(total),
            })
          }
          pageSelectLabelText={(total) =>
            interpolateString(frontpageStrings.articles.pageRange, {
              current: String(safePage),
              total: String(total),
            })
          }
          backwardText={frontpageStrings.articles.previousPage}
          forwardText={frontpageStrings.articles.nextPage}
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
