import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  flexRender,
  getCoreRowModel,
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
import { Card, Table, THead, TBody, Th, Tr, Td, Badge, Button } from "@/components/ui";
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

interface ColumnDef {
  table: string;
  column: string;
  alias?: string;
}

interface TableSchema {
  columns: string[];
  rows: { COLUMN_NAME: string; DATA_TYPE: string }[];
}

const TABLE_META: Record<string, { label: string; dateCol: string; desc: string; color: string }> = {
  UserLogonAudit: { label: "ورود کاربران", dateCol: "LogonTime", desc: "لاگ ورود و خروج کاربران", color: "info" },
  ErrorLog: { label: "خطاها", dateCol: "Date", desc: "لاگ خطاهای سیستمی", color: "error" },
  SQLScriptExecutionLog: { label: "اسکریپت‌های SQL", dateCol: "StartTime", desc: "لاگ اجرای اسکریپت‌های SQL", color: "warning" },
  AuditLog: { label: "لاگ عمومی", dateCol: "IssueDate", desc: "لاگ عمومی رویدادها", color: "primary" },
  EntityAuditLog: { label: "تغییرات موجودیت‌ها", dateCol: "Date", desc: "لاگ تغییرات روی موجودیت‌ها", color: "secondary" },
};

const SCHEMA_ORDER: Record<string, string> = {
  UserLogonAudit: "SYS3",
  ErrorLog: "SYS3",
  SQLScriptExecutionLog: "SYS3",
  AuditLog: "HCM3",
  EntityAuditLog: "HCM3",
};

const TABLE_DISPLAY: Record<string, string> = {
  UserLogonAudit: "ورود کاربران",
  ErrorLog: "خطاها",
  SQLScriptExecutionLog: "اجرای اسکریپت SQL",
  AuditLog: "لاگ عمومی",
  EntityAuditLog: "تغییرات موجودیت‌ها",
};

const TABLE_LABELS: Record<string, string> = {
  UserLogonAudit: "کاربران",
  ErrorLog: "خطا",
  SQLScriptExecutionLog: "اسکریپت",
  AuditLog: "عمومی",
  EntityAuditLog: "موجودیت",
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

  const [showQueryBuilder, setShowQueryBuilder] = useState(false);
  const [tableSchemas, setTableSchemas] = useState<Record<string, TableSchema>>({});
  const [selectedColumns, setSelectedColumns] = useState<ColumnDef[]>([]);
  const [availableTables, setAvailableTables] = useState<string[]>([]);
  const [queryFilters, setQueryFilters] = useState<Record<string, string>>({});
  const [queryDateFrom, setQueryDateFrom] = useState("");
  const [queryDateTo, setQueryDateTo] = useState("");
  const [queryDateCol, setQueryDateCol] = useState("");
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryResult2, setQueryResult2] = useState<QueryResult | null>(null);
  const [queryPage, setQueryPage] = useState(1);
  const [querySorting, setQuerySorting] = useState<SortingState>([]);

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
      const tables = Array.isArray(res.data) ? res.data : [];
      setLogTables(tables);
      const tableNames = [...new Set(tables.map((t: LogTable) => t.table))];
      setAvailableTables(tableNames);
    } catch {
      setLogTables([]);
      setAvailableTables([]);
    }
    setLoadingTables(false);
  }, []);

  useEffect(() => {
    fetchLogTables(selectedServer);
    setTableSchemas({});
    setSelectedColumns([]);
    setQueryResult2(null);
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

  const fetchTableSchema = useCallback(async (tableName: string, db: string) => {
    const schema = SCHEMA_ORDER[tableName];
    if (!schema) return;
    try {
      const res = await axios.get(`/audit-logs/${encodeURIComponent(selectedServer)}/schema/${encodeURIComponent(db)}/${schema}/${encodeURIComponent(tableName)}`);
      setTableSchemas(prev => ({ ...prev, [tableName]: res.data }));
    } catch {
      // ignore
    }
  }, [selectedServer]);

  const toggleQueryBuilder = useCallback(() => {
    setShowQueryBuilder(prev => !prev);
  }, []);

  useEffect(() => {
    if (showQueryBuilder) {
      const dbs = [...new Set(logTables.filter(t => availableTables.includes(t.table)).map(t => t.database))];
      const primaryDb = dbs[0] || "";
      if (primaryDb) {
        for (const t of availableTables) {
          if (!tableSchemas[t]) {
            fetchTableSchema(t, primaryDb);
          }
        }
      }
    }
  }, [showQueryBuilder, logTables, availableTables, tableSchemas, fetchTableSchema]);

  const toggleColumn = useCallback((table: string, column: string) => {
    setSelectedColumns(prev => {
      const idx = prev.findIndex(c => c.table === table && c.column === column);
      if (idx >= 0) return prev.filter((_, i) => i !== idx);
      return [...prev, { table, column }];
    });
  }, []);

  const isColumnSelected = useCallback((table: string, column: string) => {
    return selectedColumns.some(c => c.table === table && c.column === column);
  }, [selectedColumns]);

  const clearSelected = useCallback(() => {
    setSelectedColumns([]);
    setQueryFilters({});
    setQueryDateFrom("");
    setQueryDateTo("");
    setQueryDateCol("");
    setQueryResult2(null);
  }, []);

  const executeQuery = useCallback(async (p: number) => {
    if (selectedColumns.length === 0) return;
    setQueryLoading(true);
    setQueryPage(p);
    try {
      const dbs = [...new Set(logTables.filter(t => availableTables.includes(t.table)).map(t => t.database))];
      const primaryDb = dbs[0] || "";
      const body: any = {
        columns: selectedColumns,
        page: p,
        pageSize: 50,
      };
      if (queryDateCol && (queryDateFrom || queryDateTo)) {
        body.dateColumn = queryDateCol;
        if (queryDateFrom) body.dateFrom = queryDateFrom;
        if (queryDateTo) body.dateTo = queryDateTo;
      }
      const filterEntries = Object.entries(queryFilters).filter(([, v]) => v.trim() !== "");
      if (filterEntries.length > 0) {
        body.filters = Object.fromEntries(filterEntries);
      }
      const res = await axios.post(
        `/audit-logs/${encodeURIComponent(selectedServer)}/${encodeURIComponent(primaryDb)}/query`,
        body
      );
      setQueryResult2(res.data);
    } catch {
      setQueryResult2(null);
    }
    setQueryLoading(false);
  }, [selectedColumns, logTables, availableTables, selectedServer, queryFilters, queryDateFrom, queryDateTo, queryDateCol]);

  const queryDataRows = useMemo(() => queryResult2?.rows ?? [], [queryResult2]);

  const queryColumns = useMemo(() => {
    const cols = queryResult2?.columns ?? [];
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
  }, [queryResult2, locale]);

  const queryTable = useReactTable({
    data: queryDataRows,
    columns: queryColumns,
    state: { sorting: querySorting },
    onSortingChange: setQuerySorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 50 } },
  });

  useEffect(() => {
    if (queryResult2 && queryPage !== queryTable.getState().pagination.pageIndex + 1) {
      queryTable.setPageIndex(queryPage - 1);
    }
  }, [queryPage, queryResult2, queryTable]);

  const getDateColumns = useCallback((tableName: string) => {
    const schema = tableSchemas[tableName];
    if (!schema) return [];
    return schema.rows.filter(r =>
      r.DATA_TYPE.toLowerCase().includes("date") || r.DATA_TYPE.toLowerCase().includes("time")
    ).map(r => r.COLUMN_NAME);
  }, [tableSchemas]);

  const allDateCols = useMemo(() => {
    const cols: { label: string; value: string }[] = [];
    for (const t of availableTables) {
      const dateCols = getDateColumns(t);
      for (const dc of dateCols) {
        cols.push({ label: `${TABLE_LABELS[t] || t} > ${dc}`, value: `${t}.${dc}` });
      }
    }
    return cols;
  }, [availableTables, getDateColumns]);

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

            <div className="border-t border-gray-200 pt-6 dark:border-dark-500">
              <div className="flex items-center justify-between">
                <h2 className="dark:text-dark-100 text-base font-medium tracking-wide text-gray-800">
                  پرس‌وجوی ترکیبی
                </h2>
                <div className="flex items-center gap-2">
                  {showQueryBuilder && selectedColumns.length > 0 && (
                    <Button color="warning" variant="soft" onClick={clearSelected}>
                      پاک کردن
                    </Button>
                  )}
                  <Button
                    color="info"
                    variant={showQueryBuilder ? "filled" : "soft"}
                    onClick={toggleQueryBuilder}
                  >
                    {showQueryBuilder ? "بستن" : "ساخت پرس‌وجو"}
                  </Button>
                </div>
              </div>

              {showQueryBuilder && (
                <div className="mt-4 space-y-4">
                  <Card className="p-4">
                    <div className="mb-3">
                      <h3 className="dark:text-dark-100 text-sm font-medium text-gray-700">انتخاب ستون‌ها</h3>
                      <p className="text-xs text-gray-400">روی ستون‌ها کلیک کنید تا به پرس‌وجو اضافه شوند</p>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      {availableTables.map(tbl => {
                        const schema = tableSchemas[tbl];
                        if (!schema) {
                          return <div key={tbl} className="rounded-lg border border-gray-200 p-3 dark:border-dark-500"><span className="text-xs text-gray-400">در حال بارگذاری {TABLE_DISPLAY[tbl] || tbl}...</span></div>;
                        }
                        return (
                          <div key={tbl} className="min-w-[180px] flex-1 rounded-lg border border-gray-200 p-3 dark:border-dark-500">
                            <div className="mb-1.5 text-xs font-medium text-gray-500 dark:text-dark-300">
                              {TABLE_DISPLAY[tbl] || tbl}
                              <span className="mr-1 text-gray-300 dark:text-dark-400">({schema.rows.length})</span>
                            </div>
                            <div className="space-y-0.5">
                              {schema.rows.map(r => {
                                const sel = isColumnSelected(tbl, r.COLUMN_NAME);
                                return (
                                  <button
                                    key={r.COLUMN_NAME}
                                    className={clsx(
                                      "block w-full rounded px-2 py-1 text-left text-xs transition-colors",
                                      sel
                                        ? "bg-primary-500/10 text-primary dark:bg-primary-500/20 dark:text-primary-300"
                                        : "text-gray-600 hover:bg-gray-100 dark:text-dark-200 dark:hover:bg-dark-600"
                                    )}
                                    onClick={() => toggleColumn(tbl, r.COLUMN_NAME)}
                                  >
                                    <span className="ml-1">{sel ? "✓" : "+"}</span>
                                    {r.COLUMN_NAME}
                                    <span className="mr-1 text-[10px] text-gray-400 dark:text-dark-400">({r.DATA_TYPE})</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>

                  {selectedColumns.length > 0 && (
                    <Card className="p-4">
                      <h3 className="dark:text-dark-100 mb-2 text-sm font-medium text-gray-700">
                        ستون‌های انتخاب شده ({selectedColumns.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedColumns.map((c, i) => (
                          <span
                            key={`${c.table}.${c.column}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-primary-500/10 px-3 py-1 text-xs text-primary dark:bg-primary-500/20 dark:text-primary-300"
                          >
                            <span className="font-medium">{TABLE_LABELS[c.table] || c.table}</span>
                            <span>{c.column}</span>
                            <button
                              className="text-primary/60 hover:text-primary"
                              onClick={() => toggleColumn(c.table, c.column)}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </Card>
                  )}

                  {selectedColumns.length > 0 && (
                    <Card className="p-4">
                      <h3 className="dark:text-dark-100 mb-3 text-sm font-medium text-gray-700">فیلترها</h3>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {allDateCols.length > 0 && (
                          <>
                            <div>
                              <label className="mb-1 block text-xs text-gray-500 dark:text-dark-300">ستون تاریخ</label>
                              <select
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                                value={queryDateCol}
                                onChange={(e) => setQueryDateCol(e.target.value)}
                              >
                                <option value="">بدون فیلتر تاریخ</option>
                                {allDateCols.map(dc => (
                                  <option key={dc.value} value={dc.value}>{dc.label}</option>
                                ))}
                              </select>
                            </div>
                            {queryDateCol && (
                              <>
                                <div>
                                  <label className="mb-1 block text-xs text-gray-500 dark:text-dark-300">از تاریخ</label>
                                  <input
                                    type="date"
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                                    value={queryDateFrom}
                                    onChange={(e) => setQueryDateFrom(e.target.value)}
                                  />
                                </div>
                                <div>
                                  <label className="mb-1 block text-xs text-gray-500 dark:text-dark-300">تا تاریخ</label>
                                  <input
                                    type="date"
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                                    value={queryDateTo}
                                    onChange={(e) => setQueryDateTo(e.target.value)}
                                  />
                                </div>
                              </>
                            )}
                            {selectedColumns.map(c => (
                              <div key={`filter.${c.table}.${c.column}`}>
                                <label className="mb-1 block text-xs text-gray-500 dark:text-dark-300">
                                  {TABLE_LABELS[c.table] || c.table} &gt; {c.column}
                                </label>
                                <input
                                  type="text"
                                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                                  placeholder="جستجو..."
                                  value={queryFilters[`${c.table}.${c.column}`] ?? ""}
                                  onChange={(e) => setQueryFilters(prev => ({ ...prev, [`${c.table}.${c.column}`]: e.target.value }))}
                                />
                              </div>
                            ))}
                          </>
                        )}
                        {allDateCols.length === 0 && selectedColumns.map(c => (
                          <div key={`filter.${c.table}.${c.column}`}>
                            <label className="mb-1 block text-xs text-gray-500 dark:text-dark-300">
                              {TABLE_LABELS[c.table] || c.table} &gt; {c.column}
                            </label>
                            <input
                              type="text"
                              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-dark-600 dark:bg-dark-800 dark:text-dark-100"
                              placeholder="جستجو..."
                              value={queryFilters[`${c.table}.${c.column}`] ?? ""}
                              onChange={(e) => setQueryFilters(prev => ({ ...prev, [`${c.table}.${c.column}`]: e.target.value }))}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex justify-end">
                        <Button color="primary" onClick={() => executeQuery(1)} disabled={queryLoading}>
                          {queryLoading ? "در حال اجرا..." : "اجرای پرس‌وجو"}
                        </Button>
                      </div>
                    </Card>
                  )}

                  {queryLoading && (
                    <div className="py-8 text-center text-gray-500">در حال بارگذاری نتایج...</div>
                  )}

                  {!queryLoading && queryResult2 && (
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h3 className="dark:text-dark-100 text-sm font-medium text-gray-700">نتایج</h3>
                          <span className="text-xs text-gray-400">({queryResult2.totalRecords.toLocaleString()} رکورد)</span>
                        </div>
                      </div>
                      <Card className="relative mt-2">
                        <div className="table-wrapper min-w-full overflow-x-auto">
                          <Table hoverable className="w-full text-left rtl:text-right">
                            <THead>
                              {queryTable.getHeaderGroups().map((headerGroup) => (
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
                              {queryTable.getRowModel().rows.map((row) => (
                                <Tr key={row.id} className={clsx("dark:border-b-dark-500 border-y border-transparent border-b-gray-200")}>
                                  {row.getVisibleCells().map((cell) => (
                                    <Td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</Td>
                                  ))}
                                </Tr>
                              ))}
                            </TBody>
                          </Table>
                        </div>
                        {queryTable.getCoreRowModel().rows.length > 0 && (
                          <div className="p-4 sm:px-5">
                            <PaginationSection table={queryTable} />
                          </div>
                        )}
                      </Card>
                    </div>
                  )}
                </div>
              )}
            </div>



          </div>
        </div>
      </div>
    </Page>
  );
}
