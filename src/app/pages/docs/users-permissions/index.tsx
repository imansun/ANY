import { useState, useEffect, useCallback, useMemo } from "react";
import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table";
import {
  Popover,
  PopoverButton,
  PopoverPanel,
  Transition,
} from "@headlessui/react";
import { Cog6ToothIcon } from "@heroicons/react/24/outline";
import { ChevronUpIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";

import { Page } from "@/components/shared/Page";
import { Badge } from "@/components/ui/Badge";
import {
  Button,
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
import {
  PaginationSection,
} from "@/components/shared/table/PaginationSection";
import {
  TableSettings,
  type TableSettings as TableSettingsType,
} from "@/components/shared/table/TableSettings";
import axios from "@/utils/axios";

interface Server {
  name: string;
  host: string;
}

interface ColumnMeta {
  name: string;
  type: string;
  maxLen: number | null;
  nullable: string;
  description: string;
}

function renderValue(val: any): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "بله" : "خیر";
  return String(val);
}

function SubRow({ row }: { row: Row<any> }) {
  const user = row.original;
  const groups = user._groups ?? [];
  const policies = user._policySummary ?? [];
  const roles = user._roles ?? [];

  return (
    <div className="dark:bg-dark-750 bg-gray-50 p-4 ltr:left-0 rtl:right-0">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-dark-200 mb-2">
            گروه‌ها ({groups.length})
          </h4>
          {groups.length === 0 && <p className="text-xs text-gray-400">هیچ گروهی یافت نشد</p>}
          {groups.map((g: any, gi: number) => (
            <div
              key={gi}
              className="text-xs text-gray-600 dark:text-dark-300 py-1 px-2 bg-white dark:bg-dark-700 rounded mb-1 border border-gray-200 dark:border-dark-border"
            >
              <span className="font-medium">
                {g._groupName || g.GroupRef || g.GroupID || `گروه ${gi + 1}`}
              </span>
            </div>
          ))}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-dark-200 mb-2">
            خط مشی‌های دسترسی ({user._policyTotal ?? 0})
            <span className="text-[10px] font-normal text-gray-400 mr-2">
              ({user._userPolicyCount ?? 0} مستقیم /{" "}
              {user._groupPolicyCount ?? 0} گروهی)
            </span>
          </h4>
          {(!policies || policies.length === 0) && (
            <p className="text-xs text-gray-400">هیچ خط مشی دسترسی یافت نشد</p>
          )}
          {policies.slice(0, 20).map((pg: any, pgi: number) => (
            <div
              key={pgi}
              className="text-xs text-gray-600 dark:text-dark-300 py-1.5 px-2 bg-white dark:bg-dark-700 rounded mb-1 border border-gray-200 dark:border-dark-border"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-medium truncate max-w-[160px]"
                  title={pg.entityTypeName}
                >
                  {pg.entityTypeName || "سایر"}
                </span>
                <Badge variant="soft" color="info" className="text-[10px] shrink-0">
                  {pg.totalCount}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-gray-400">
                  {pg.operationType}
                </span>
                <span className="text-[10px] text-green-600">
                  {pg.allowedCount} مجاز
                </span>
                {pg.deniedCount > 0 && (
                  <span className="text-[10px] text-red-500">
                    {pg.deniedCount} ممنوع
                  </span>
                )}
              </div>
            </div>
          ))}
          {policies.length > 20 && (
            <p className="text-[10px] text-gray-400 mt-1">
              ... و {policies.length - 20} گروه دیگر
            </p>
          )}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-dark-200 mb-2">
            نقش‌ها ({roles.length})
          </h4>
          {roles.length === 0 && <p className="text-xs text-gray-400">هیچ نقشی یافت نشد</p>}
          {roles.map((r: any, ri: number) => (
            <div
              key={ri}
              className="text-xs text-gray-600 dark:text-dark-300 py-1 px-2 bg-white dark:bg-dark-700 rounded mb-1 border border-gray-200 dark:border-dark-border"
            >
              <span className="font-medium">
                {r.RoleName || r.Name || r._roleName || `نقش ${ri + 1}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function UsersPermissions() {
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServer, setSelectedServer] = useState<string>("");
  const [dbs, setDbs] = useState<string[]>([]);
  const [selectedDb, setSelectedDb] = useState<string>("");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [debugInfo, setDebugInfo] = useState<string>("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [columnPinning, setColumnPinning] = useState({});
  const [expandedRows, setExpandedRows] = useState({});
  const [tableSettings, setTableSettings] = useState<TableSettingsType>({
    enableSorting: true,
    enableColumnFilters: true,
    enableFullScreen: false,
    enableRowDense: false,
  });

  useEffect(() => {
    axios.get("/servers").then((res) => {
      const arr = Array.isArray(res.data) ? res.data : res.data?.value ?? [];
      setServers(arr);
      if (arr.length > 0) setSelectedServer(arr[0].name);
    });
  }, []);

  useEffect(() => {
    if (!selectedServer) return;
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
      const res = await axios.get(
        `/users-permissions/${encodeURIComponent(selectedServer)}/${encodeURIComponent(selectedDb)}/summary`,
      );
      const dt = res.data;
      setData(dt);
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
  }, [selectedServer, selectedDb]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columnsMeta = data?.userColumns ?? [];
  const users = data?.users ?? [];

  const columns = useMemo<ColumnDef<any>[]>(() => {
    const cols: ColumnDef<any>[] = columnsMeta.map((col: ColumnMeta) => ({
      id: col.name,
      accessorKey: col.name,
      header: col.description || col.name,
      label: col.description || col.name,
      enableSorting: true,
      enableColumnFilter: true,
      cell: ({ getValue }) => {
        const val = getValue();
        return (
          <span
            className="text-sm text-gray-700 dark:text-dark-200 max-w-[200px] truncate block"
            title={renderValue(val)}
          >
            {renderValue(val)}
          </span>
        );
      },
    }));

    cols.push({
      id: "actions",
      header: "دسترسی‌ها",
      label: "دسترسی‌ها",
      enableSorting: false,
      enableColumnFilter: false,
      isHiddenColumn: true,
      cell: ({ row }) => {
        const groups = row.original._groups ?? [];
        const actions = row.original._actions ?? [];
        const roles = row.original._roles ?? [];
        const total =
          groups.length +
          actions.length +
          roles.length +
          (row.original._policyTotal ?? 0);
        return (
          <div className="flex items-center gap-1">
            <Badge variant="soft" color="primary">
              {total}
            </Badge>
            <Button
              isIcon
              className="size-7 rounded-full"
              variant="flat"
              onClick={row.getToggleExpandedHandler()}
            >
              <ChevronUpIcon
                className={clsx(
                  "size-4.5 transition-transform",
                  row.getIsExpanded() && "rotate-180",
                )}
              />
            </Button>
          </div>
        );
      },
    });

    return cols;
  }, [columnsMeta]);

  const table = useReactTable({
    data: users,
    columns,
    state: {
      sorting,
      columnVisibility,
      columnPinning,
      expanded: expandedRows,
      tableSettings,
    },
    meta: {
      setTableSettings,
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    onExpandedChange: setExpandedRows,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowCanExpand: () => true,
    enableSorting: tableSettings.enableSorting,
    enableColumnFilters: tableSettings.enableColumnFilters,
    autoResetAll: false,
  });

  return (
    <Page title="کاربران و دسترسی‌ها">
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-4 px-(--margin-x) py-4 border-b border-gray-200 dark:border-dark-border">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 dark:text-dark-400">
              سرور:
            </label>
            <select
              className="select select-sm w-40"
              value={selectedServer}
              onChange={(e) => setSelectedServer(e.target.value)}
            >
              {servers.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 dark:text-dark-400">
              دیتابیس:
            </label>
            <select
              className="select select-sm w-48"
              value={selectedDb}
              onChange={(e) => setSelectedDb(e.target.value)}
            >
              {dbs.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          {users.length > 0 && (
            <Badge variant="soft" color="info">
              {users.length} کاربر
            </Badge>
          )}
          <div className="mr-auto flex items-center gap-2">
            <Popover className="relative">
              <PopoverButton
                isIcon
                variant="flat"
                className="size-8 rounded-full"
                as={Button}
                aria-label="تنظیمات جدول"
                title="تنظیمات جدول"
              >
                <Cog6ToothIcon className="size-5" />
              </PopoverButton>
              <Transition
                as={PopoverPanel}
                enter="transition ease-out"
                enterFrom="opacity-0 translate-y-2"
                enterTo="opacity-100 translate-y-0"
                leave="transition ease-in"
                leaveFrom="opacity-100 translate-y-0"
                leaveTo="opacity-0 translate-y-2"
                style={{ width: "16rem", maxHeight: "27rem" }}
                anchor={{ to: "bottom end", gap: 12 }}
                className="text-xs-plus ring-primary-500/50 dark:border-dark-500 dark:bg-dark-750 absolute z-100 flex flex-col rounded-md border border-gray-300 bg-white shadow-lg shadow-gray-200/50 outline-hidden focus-visible:ring-3 focus-visible:outline-hidden dark:shadow-none"
              >
                <h3 className="text-sm-plus dark:text-dark-100 px-3 pt-2.5 font-medium tracking-wide text-gray-800">
                  تنظیمات جدول
                </h3>
                <TableSettings table={table} />
              </Transition>
            </Popover>
          </div>
        </div>

        <div className="flex-1 overflow-auto px-(--margin-x) py-4">
          {loading && (
            <div className="flex items-center justify-center h-32 text-gray-500">
              در حال بارگذاری...
            </div>
          )}
          {error && (
            <div className="flex flex-col items-center justify-center h-32 text-red-500 gap-2">
              <span>{error}</span>
              <button className="btn btn-sm btn-outline" onClick={fetchData}>
                تلاش مجدد
              </button>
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
                  className="w-full text-right"
                >
                  <THead>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <Tr key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <Th
                            key={header.id}
                            className={clsx(
                              "dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase first:ltr:rounded-tl-lg last:ltr:rounded-tr-lg first:rtl:rounded-tr-lg last:rtl:rounded-tl-lg",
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
                                className="flex cursor-pointer items-center space-x-3 select-none"
                                onClick={
                                  header.column.getToggleSortingHandler()
                                }
                              >
                                <span className="flex-1">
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
                      <tr
                        key={row.id}
                        className={clsx(
                          "dark:border-b-dark-500 relative border-y border-transparent border-b-gray-200",
                          row.getIsExpanded() && "border-dashed",
                        )}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <Td
                            key={cell.id}
                            className={clsx(
                              "relative",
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
                      </tr>
                    ))}
                    {table.getRowModel().rows.map((row) =>
                      row.getIsExpanded() ? (
                        <tr key={`${row.id}-expanded`}>
                          <td
                            colSpan={row.getVisibleCells().length}
                            className="p-0"
                          >
                            <SubRow row={row} />
                          </td>
                        </tr>
                      ) : null,
                    )}
                  </TBody>
                </Table>
              </div>
              {table.getCoreRowModel().rows.length > 0 && (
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