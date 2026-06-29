import {
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import clsx from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useLocalStorage } from "@/hooks";
import { Page } from "@/components/shared/Page";
import {
  Card,
  Table,
  THead,
  TBody,
  Th,
  Tr,
  Td,
} from "@/components/ui";
import { TableSortIcon } from "@/components/shared/table/TableSortIcon";
import { ColumnFilter } from "@/components/shared/table/ColumnFilter";
import { PaginationSection } from "@/components/shared/table/PaginationSection";
import { TableSettings as TableSettingsType } from "@/components/shared/table/TableSettings";
import axios from "@/utils/axios";

import { createColumns, sqlTypeToFilterType } from "./columns";
import { type Server, type UsersPermissionsResponse } from "./data";
import { Toolbar } from "./Toolbar";

export default function UsersPermissions() {
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServer, setSelectedServer] = useState<string>("");
  const [dbs, setDbs] = useState<string[]>([]);
  const [selectedDb, setSelectedDb] = useState<string>("");
  const [data, setData] = useState<UsersPermissionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [debugInfo, setDebugInfo] = useState<string>("");
  const [sorting, setSorting] = useLocalStorage<SortingState>(
    "sorting-users-permissions",
    [],
  );
  const [columnVisibility, setColumnVisibility] = useLocalStorage(
    "column-visibility-users-permissions",
    {},
  );
  const [columnPinning, setColumnPinning] = useLocalStorage(
    "column-pinning-users-permissions",
    {},
  );
  const [pagination, setPagination] = useLocalStorage<PaginationState>(
    "pagination-users-permissions",
    { pageIndex: 0, pageSize: 20 },
  );
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const typeMapRef = useRef<Record<string, string>>({});
  const [tableSettings, setTableSettings] = useLocalStorage<TableSettingsType>(
    "table-settings-users-permissions",
    {
      enableSorting: true,
      enableColumnFilters: true,
      enableFullScreen: false,
      enableRowDense: false,
    },
  );

  useEffect(() => {
    axios.get("/servers").then((res) => {
      const arr = Array.isArray(res.data) ? res.data : res.data?.value ?? [];
      setServers(arr);
      if (arr.length > 0) setSelectedServer(arr[0].name);
    });
  }, []);

  useEffect(() => {
    if (!selectedServer) return;
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    axios
      .get(`/help-center/${encodeURIComponent(selectedServer)}`)
      .then((res) => {
        const dbs = res.data?.databases ?? [];
        const names = dbs.map((d: any) => d.name);
        setDbs(names);
        if (names.length > 0) setSelectedDb(names[0]);
      });
  }, [selectedServer]);

  const fetchData = useCallback(async () => {
    if (!selectedServer || !selectedDb) return;
    setLoading(true);
    setError("");
    setDebugInfo("");
    try {
      const typeMap = typeMapRef.current;

      const filtersParam = columnFilters
        .filter((f) => {
          const v = f.value;
          if (v === null || v === undefined) return false;
          if (typeof v === "string" && !v) return false;
          if (Array.isArray(v) && v.every((x: any) => x === null || x === "" || x === undefined)) return false;
          return true;
        })
        .map((f) => ({
          id: f.id,
          value: f.value,
          filterType: sqlTypeToFilterType(typeMap[f.id] || "text"),
        }));

      const res = await axios.get(
        `/users-permissions/${encodeURIComponent(selectedServer)}/${encodeURIComponent(selectedDb)}/summary`,
        {
          params: {
            page: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
            filters: filtersParam.length > 0 ? JSON.stringify(filtersParam) : undefined,
          },
        },
      );
      const dt = res.data;
      setData(dt);
      if (dt?.userColumns) {
        typeMapRef.current = Object.fromEntries(
          dt.userColumns.map((c: any) => [c.name, c.type]),
        );
      }
      if (dt?.discoveredTables) {
        const tbl = dt.discoveredTables;
        const parts: string[] = [];
        if (tbl.userTable) parts.push(`کاربران: ${tbl.userTable}`);
        if (tbl.groupTable) parts.push(`گروه: ${tbl.groupTable}`);
        if (tbl.permissionTable) parts.push(`دسترسی: ${tbl.permissionTable}`);
        if (tbl.roleTable) parts.push(`نقش: ${tbl.roleTable}`);
        if (tbl.allFound?.length)
          parts.push(`همه: ${tbl.allFound.join(", ")}`);
        if (parts.length) setDebugInfo(parts.join(" | "));
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || err?.message || "خطا در دریافت اطلاعات";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
      setData(null);
    }
    setLoading(false);
  }, [selectedServer, selectedDb, pagination.pageIndex, pagination.pageSize, columnFilters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columnsMeta = data?.userColumns ?? [];
  const users = data?.users ?? [];
  const totalPages = data?.pagination?.totalPages ?? 0;

  const columns = useMemo(() => createColumns(columnsMeta), [columnsMeta]);

  const table = useReactTable({
    data: users,
    columns,
    state: {
      sorting,
      columnVisibility,
      columnPinning,
      pagination,
      tableSettings,
      columnFilters,
    },
    meta: { setTableSettings },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    onPaginationChange: setPagination,
    onColumnFiltersChange: (updater) => {
      setColumnFilters((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        return next;
      });
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    manualFiltering: true,
    pageCount: totalPages,
    enableSorting: tableSettings.enableSorting,
    enableColumnFilters: tableSettings.enableColumnFilters,
    autoResetAll: false,
  });

  return (
    <Page title="کاربران و دسترسی‌ها">
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <Toolbar
          table={table}
          servers={servers}
          dbs={dbs}
          selectedServer={selectedServer}
          selectedDb={selectedDb}
          onServerChange={setSelectedServer}
          onDbChange={setSelectedDb}
        />

        <div className="flex-1 overflow-auto px-(--margin-x) py-4">
          {loading && (
            <div className="flex items-center justify-center h-32 text-gray-500">
              در حال بارگذاری...
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center h-32 text-red-500 gap-2">
              <span>{error}</span>
            </div>
          )}

          {debugInfo && (
            <div className="mb-3 px-3 py-2 text-xs text-gray-500 bg-gray-50 dark:bg-dark-700 rounded-lg border border-gray-200 dark:border-dark-border">
              {debugInfo}
            </div>
          )}

          {!loading && !error && data && (
            <Card className="flex flex-col">
              <div className="table-wrapper min-w-full grow overflow-x-auto">
                <Table
                  hoverable
                  dense={tableSettings.enableRowDense}
                  className="w-auto text-right mx-auto"
                >
                  <THead>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <Tr key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <Th
                            key={header.id}
                            className={clsx(
                              "dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase text-center first:ltr:rounded-tl-lg last:ltr:rounded-tr-lg first:rtl:rounded-tr-lg last:rtl:rounded-tl-lg",
                              header.column.getCanPin() && [
                                header.column.getIsPinned() === "left" &&
                                  "sticky z-2 ltr:left-0 rtl:right-0",
                                header.column.getIsPinned() === "right" &&
                                  "sticky z-2 ltr:right-0 rtl:left-0",
                              ],
                            )}
                          >
                            {header.column.getCanSort() ? (
                              <div
                                className="flex cursor-pointer items-center justify-center gap-1 select-none"
                                onClick={
                                  header.column.getToggleSortingHandler()
                                }
                              >
                                <span>
                                  {header.isPlaceholder
                                    ? null
                                    : flexRender(
                                        header.column.columnDef.header,
                                        header.getContext(),
                                      )}
                                </span>
                                <TableSortIcon
                                  sorted={header.column.getIsSorted()}
                                />
                              </div>
                            ) : header.isPlaceholder ? null : (
                              flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )
                            )}
                            {header.column.getCanFilter() ? (
                              <ColumnFilter column={header.column} />
                            ) : null}
                          </Th>
                        ))}
                      </Tr>
                    ))}
                  </THead>
                  <TBody>
                    {table.getRowModel().rows.map((row) => (
                      <Tr
                        key={row.id}
                        className="dark:border-b-dark-500 relative border-y border-transparent border-b-gray-200"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <Td
                            key={cell.id}
                            className={clsx(
                              "relative text-center",
                              cell.column.getCanPin() && [
                                cell.column.getIsPinned() === "left" &&
                                  "sticky z-2 ltr:left-0 rtl:right-0",
                                cell.column.getIsPinned() === "right" &&
                                  "sticky z-2 ltr:right-0 rtl:left-0",
                              ],
                            )}
                          >
                            {cell.column.getIsPinned() && (
                              <div
                                className={clsx(
                                  "dark:border-dark-500 pointer-events-none absolute inset-0 border-gray-200",
                                  cell.column.getIsPinned() === "left"
                                    ? "ltr:border-r rtl:border-l"
                                    : "ltr:border-l rtl:border-r",
                                )}
                              />
                            )}
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </Td>
                        ))}
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              </div>
              {data?.pagination && data.pagination.total > 0 && (
                <div className="px-4 pb-4 sm:px-5 sm:pt-4 pt-4">
                  <PaginationSection table={table} />
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}
