import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import clsx from "clsx";
import { Page } from "@/components/shared/Page";
import { CollapsibleSearch } from "@/components/shared/CollapsibleSearch";
import { TableSortIcon } from "@/components/shared/table/TableSortIcon";
import { PaginationSection } from "@/components/shared/table/PaginationSection";
import { Card, Table, THead, TBody, Th, Tr, Td, Badge } from "@/components/ui";
import { useLocaleContext } from "@/app/contexts/locale/context";
import axios from "@/utils/axios";
import moment from "jalali-moment";

interface LogTable {
  database: string;
  schema: string;
  table: string;
  rowCount: number;
}

interface Server {
  name: string;
  host: string;
}

interface QueryResult {
  columns: string[];
  rows: Record<string, any>[];
  rowCount: number;
  page: number;
  limit: number;
  totalRecords: number;
}

const TABLE_META: Record<string, { label: string; dateCol: string; desc: string; color: string }> = {
  UserLogonAudit: { label: "ورود کاربران", dateCol: "LogonTime", desc: "لاگ ورود و خروج کاربران", color: "info" },
  ErrorLog: { label: "خطاها", dateCol: "Date", desc: "لاگ خطاهای سیستمی", color: "error" },
  SQLScriptExecutionLog: { label: "اسکریپت‌های SQL", dateCol: "StartTime", desc: "لاگ اجرای اسکریپت‌های SQL", color: "warning" },
  AuditLog: { label: "لاگ عمومی", dateCol: "IssueDate", desc: "لاگ عمومی رویدادها", color: "primary" },
  EntityAuditLog: { label: "تغییرات موجودیت‌ها", dateCol: "Date", desc: "لاگ تغییرات روی موجودیت‌ها", color: "secondary" },
};

export default function AuditLogs() {
  const { locale } = useLocaleContext();
  const theadRef = useRef<HTMLTableSectionElement>(null);

  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServer, setSelectedServer] = useState<string>("");
  const [logTables, setLogTables] = useState<LogTable[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [selectedTable, setSelectedTable] = useState<LogTable | null>(null);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [page, setPage] = useState(1);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const limit = 50;

  useEffect(() => {
    axios.get("/servers").then((res) => {
      const data = Array.isArray(res.data) ? res.data : res.data?.value ?? [];
      setServers(data);
      if (data.length > 0) setSelectedServer(data[0].name);
    });
  }, []);

  const fetchLogTables = useCallback(async (server: string) => {
    if (!server) return;
    setLoadingTables(true);
    setSelectedTable(null);
    setQueryResult(null);
    try {
      const res = await axios.get(`/audit-logs/${encodeURIComponent(server)}`);
      setLogTables(Array.isArray(res.data) ? res.data : []);
    } catch {
      setLogTables([]);
    }
    setLoadingTables(false);
  }, []);

  useEffect(() => {
    fetchLogTables(selectedServer);
  }, [selectedServer, fetchLogTables]);

  const fetchTableData = useCallback(async (table: LogTable, p: number) => {
    setLoadingData(true);
    setPage(p);
    try {
      const params: any = { page: p, limit };
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await axios.get(
        `/audit-logs/${encodeURIComponent(selectedServer)}/${encodeURIComponent(table.database)}/${encodeURIComponent(table.schema)}/${encodeURIComponent(table.table)}`,
        { params }
      );
      setQueryResult(res.data);
    } catch {
      setQueryResult(null);
    }
    setLoadingData(false);
  }, [selectedServer, fromDate, toDate]);

  useEffect(() => {
    if (selectedTable) {
      fetchTableData(selectedTable, 1);
    }
  }, [selectedTable, fromDate, toDate, fetchTableData]);

  const dataRows = useMemo(() => queryResult?.rows ?? [], [queryResult]);

  const columns = useMemo(() => {
    const cols = queryResult?.columns ?? [];
    return cols.map((col) => ({
      id: col,
      accessorKey: col,
      header: col,
      cell: (info: any) => {
        const val = info.getValue();
        if (val === null || val === undefined) return <span className="text-gray-400 dark:text-dark-500">NULL</span>;
        const str = String(val);
        if (col.toLowerCase().includes("date") || col.toLowerCase().includes("time")) {
          if (str.match(/^\d{4}-\d{2}-\d{2}/)) {
            return <span dir="ltr">{moment(str).locale(locale).format("DD MMM YYYY HH:mm:ss")}</span>;
          }
        }
        if (str.length > 120) return <span title={str}>{str.slice(0, 120)}...</span>;
        return str;
      },
    }));
  }, [queryResult, locale]);

  const table = useReactTable({
    data: dataRows,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: limit } },
  });

  useEffect(() => {
    if (queryResult && page !== table.getState().pagination.pageIndex + 1) {
      table.setPageIndex(page - 1);
    }
  }, [page, queryResult, table]);

  const meta = selectedTable ? TABLE_META[selectedTable.table] : null;

  return (
    <Page title="لاگ‌های سیستمی">
      <div className="transition-content grid grid-cols-4 gap-8 px-(--margin-x) pt-5 pb-16 lg:pt-6 2xl:gap-16">
        <div className="col-span-4 space-y-8 lg:col-span-3">
          <div className="mx-auto max-w-6xl space-y-6">

            <h1 className="dark:text-dark-50 text-xl font-medium tracking-wide text-gray-800 lg:text-2xl">
              مشاهده لاگ‌های سیستمی
            </h1>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-600 dark:text-dark-300">سرور:</label>
                <select
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                  value={selectedServer}
                  onChange={(e) => setSelectedServer(e.target.value)}
                >
                  {servers.map((s) => (
                    <option key={s.name} value={s.name}>{s.name} ({s.host})</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-600 dark:text-dark-300">از تاریخ:</label>
                <input
                  type="date"
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-600 dark:text-dark-300">تا تاریخ:</label>
                <input
                  type="date"
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </div>

            {loadingTables && (
              <div className="py-8 text-center text-gray-500">در حال بارگذاری...</div>
            )}

            {!loadingTables && logTables.length === 0 && (
              <div className="py-8 text-center text-gray-400">هیچ جدول لاگی یافت نشد</div>
            )}

            {!loadingTables && logTables.length > 0 && (
              <Card className="overflow-hidden">
                <div className="table-wrapper min-w-full overflow-x-auto">
                  <Table hoverable className="w-full text-left rtl:text-right">
                    <THead>
                      <Tr>
                        <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800">دیتابیس</Th>
                        <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800">Schema</Th>
                        <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800">جدول</Th>
                        <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800">توضیحات</Th>
                        <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800">تعداد رکورد</Th>
                        <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800">عملیات</Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {logTables.map((t, i) => {
                        const m = TABLE_META[t.table];
                        return (
                          <Tr key={i} className={clsx("dark:border-b-dark-500 border-y border-transparent border-b-gray-200", selectedTable?.database === t.database && selectedTable?.table === t.table && selectedTable?.schema === t.schema && "bg-primary-500/5")}>
                            <Td className="text-sm text-gray-700 dark:text-dark-200">{t.database}</Td>
                            <Td className="text-sm text-gray-700 dark:text-dark-200">{t.schema}</Td>
                            <Td className="text-sm font-medium text-gray-800 dark:text-dark-100">{t.table}</Td>
                            <Td className="text-sm text-gray-500 dark:text-dark-300">{m?.desc ?? "—"}</Td>
                            <Td className="text-sm text-gray-600 dark:text-dark-300" dir="ltr">{t.rowCount.toLocaleString()}</Td>
                            <Td>
                              <button
                                className={clsx("rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", selectedTable?.database === t.database && selectedTable?.table === t.table && selectedTable?.schema === t.schema ? "bg-primary text-white" : "bg-primary/10 text-primary hover:bg-primary/20")}
                                onClick={() => { setSelectedTable(t); setPage(1); }}
                              >
                                مشاهده
                              </button>
                            </Td>
                          </Tr>
                        );
                      })}
                    </TBody>
                  </Table>
                </div>
              </Card>
            )}

            {loadingData && (
              <div className="py-8 text-center text-gray-500">در حال بارگذاری داده‌ها...</div>
            )}

            {!loadingData && queryResult && (
              <div>
                <div className="table-toolbar flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="dark:text-dark-100 truncate text-base font-medium tracking-wide text-gray-800">
                      {meta?.label ?? selectedTable?.table}
                    </h2>
                    {meta && <Badge color={meta.color as any} variant="soft">{meta.desc}</Badge>}
                    <span className="text-sm text-gray-400">({queryResult.totalRecords.toLocaleString()} رکورد)</span>
                  </div>
                  <div className="flex">
                    <CollapsibleSearch
                      placeholder="جستجو در رکوردها..."
                      value={globalFilter ?? ""}
                      onChange={(e) => setGlobalFilter(e.target.value)}
                    />
                  </div>
                </div>
                <Card className="relative mt-3">
                  <div className="table-wrapper min-w-full overflow-x-auto">
                    <Table hoverable className="w-full text-left rtl:text-right">
                      <THead ref={theadRef}>
                        {table.getHeaderGroups().map((headerGroup) => (
                          <Tr key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                              <Th key={header.id} className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase first:ltr:rounded-tl-lg last:ltr:rounded-tr-lg first:rtl:rounded-tr-lg last:rtl:rounded-tl-lg">
                                {header.column.getCanSort() ? (
                                  <div className="flex cursor-pointer items-center space-x-3 select-none" onClick={header.column.getToggleSortingHandler()}>
                                    <span className="flex-1">{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</span>
                                    <TableSortIcon sorted={header.column.getIsSorted()} />
                                  </div>
                                ) : header.isPlaceholder ? null : (
                                  flexRender(header.column.columnDef.header, header.getContext())
                                )}
                              </Th>
                            ))}
                          </Tr>
                        ))}
                      </THead>
                      <TBody>
                        {table.getRowModel().rows.map((row) => (
                          <Tr key={row.id} className={clsx("dark:border-b-dark-500 border-y border-transparent border-b-gray-200")}>
                            {row.getVisibleCells().map((cell) => (
                              <Td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</Td>
                            ))}
                          </Tr>
                        ))}
                      </TBody>
                    </Table>
                  </div>
                  {table.getCoreRowModel().rows.length > 0 && (
                    <div className="p-4 sm:px-5">
                      <PaginationSection table={table} />
                    </div>
                  )}
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}
