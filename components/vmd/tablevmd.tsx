"use client"

import React, { ReactNode, useState, useMemo, useRef, useEffect } from 'react';
import {
  Theme,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  Pagination,
} from '@carbon/react';
import { useTheme } from '@/components/common/theme-provider';
import { useStrings } from '@/components/common/strings-provider';
import styles from './tablevmd.module.scss';

// Table container component with pagination
export function Tablevmd({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const { strings } = useStrings();
  const [pageSize, setPageSize] = useState(8);
  const [page, setPage] = useState(1);
  const tableRef = useRef<HTMLDivElement>(null);
  const paginationRef = useRef<HTMLDivElement>(null);

  // Log widths for debugging
  useEffect(() => {
    if (tableRef.current && paginationRef.current) {
      const tableWidth = tableRef.current.getBoundingClientRect().width;
      const paginationWidth = paginationRef.current.getBoundingClientRect().width;
      // console.log('[Tablevmd] Table width:', tableWidth);
      // console.log('[Tablevmd] Pagination width:', paginationWidth);
    }
  }, [children, page]);

  // Canonical IR guarantees head followed by body. Do not compare component
  // identities here: elements crossing the RSC/client boundary may be client
  // references rather than the locally imported function objects.
  const sections = useMemo(() => React.Children.toArray(children).filter(
    (child): child is React.ReactElement => React.isValidElement(child)
  ), [children]);
  const head: ReactNode = sections[0] || null;

  const rows = useMemo(() => {
    const body = sections[1];
    if (!body) return [];
    const bodyProps = body.props as { children: ReactNode };
    return React.Children.toArray(bodyProps.children).filter(
      (row): row is React.ReactElement => React.isValidElement(row)
    );
  }, [sections]);

  // Calculate paginated rows
  const totalRows = rows.length;
  const shouldPaginate = totalRows > pageSize;
  const startIndex = (page - 1) * pageSize;
  const paginatedRows = shouldPaginate
    ? rows.slice(startIndex, startIndex + pageSize)
    : rows;

  return (
    <div className={styles.tableContainer}>
      <Theme theme={theme} className={styles.tableTheme}>
        {/* Table container with separate scrollable area and pagination */}
        <div className={styles.tableOuterWrapper}>
          <div className={`${styles.tableResponsiveWrapper} table-responsive-wrapper`}>
            <div ref={tableRef}>
              <Table size="xs" stickyHeader={false}>
                {head}
                <TableBody>
                  {paginatedRows}
                </TableBody>
              </Table>
            </div>
          </div>
          {/* Pagination outside scroll container - does not scroll horizontally with table */}
          {totalRows > 0 && (
            <div className={styles.paginationWrapper} ref={paginationRef}>
              <Pagination
                page={page}
                pageSize={pageSize}
                pageSizes={[8, 16, 32, 64, 128]}
                totalItems={totalRows}
                onChange={({ page, pageSize }: { page: number; pageSize: number }) => {
                  setPage(page);
                  setPageSize(pageSize);
                }}
                itemsPerPageText={strings.tablePagination.itemsPerPage}
                itemRangeText={(min, max, total) => `${min}-${max} / ${total}`}
                pageRangeText={(current, total) => `${current} / ${total}`}
                backwardText={strings.tablePagination.previous}
                forwardText={strings.tablePagination.next}
              />
            </div>
          )}
        </div>
      </Theme>
    </div>
  );
}

// Table head component
export function Tableheadvmd({ children }: { children: ReactNode }) {
  return (
    <TableHead>
      {children}
    </TableHead>
  );
}

// Table body component
export function Tablebodyvmd({ children }: { children: ReactNode }) {
  return (
    <TableBody>
      {children}
    </TableBody>
  );
}

// Table row component
export function Tablerowvmd({ children }: { children: ReactNode }) {
  return (
    <TableRow>
      {children}
    </TableRow>
  );
}

// Table cell component
interface TablecellvmdProps {
  children: ReactNode;
  header?: string;
  align?: 'left' | 'center' | 'right' | null;
}

export function Tablecellvmd({ children, header }: TablecellvmdProps) {
  const isHeader = header === 'true';

  if (isHeader) {
    return (
      <TableHeader>
        {children}
      </TableHeader>
    );
  }

  return (
    <TableCell>
      {children}
    </TableCell>
  );
}
