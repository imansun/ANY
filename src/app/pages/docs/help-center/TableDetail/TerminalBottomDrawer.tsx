import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import {
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  HashtagIcon,
  ListBulletIcon,
  NumberedListIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/20/solid";
import { CommandLineIcon } from "@heroicons/react/24/outline";
import { Fragment, useEffect, useState, useCallback } from "react";

import { Button, Input } from "@/components/ui";
import { useDisclosure } from "@/hooks";
import axios from "@/utils/axios";

interface Props {
  serverName: string;
  dbName: string;
  schema: string;
  table: string;
}

interface PageData {
  columns: string[];
  rows: any[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  queryInfo?: string;
}

type ActiveTool = "search" | "count" | "distinct" | "top" | "relations" | null;

function renderCellValue(val: unknown): string {
  if (val == null) return "";
  if (typeof val === "object") {
    try { return JSON.stringify(val); } catch { return String(val); }
  }
  return String(val);
}

export function TerminalBottomDrawer({ serverName, dbName, schema, table }: Props) {
  const [isOpen, { open, close }] = useDisclosure(false);
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [activeTool, setActiveTool] = useState<ActiveTool>(null);
  const pageSize = 20;

  const [searchTerm, setSearchTerm] = useState("");
  const [topN, setTopN] = useState("10");
  const [distinctColumn, setDistinctColumn] = useState("");
  const [distinctFilter, setDistinctFilter] = useState("");
  const [distinctValues, setDistinctValues] = useState<string[]>([]);
  const [distinctLoading, setDistinctLoading] = useState(false);

  const [viewSchema, setViewSchema] = useState(schema);
  const [viewTable, setViewTable] = useState(table);

  const [relations, setRelations] = useState<{
    outgoing: { fkName: string; sourceColumn: string; refSchema: string; refTable: string; refColumn: string }[];
    incoming: { fkName: string; sourceSchema: string; sourceTable: string; sourceColumn: string; refColumn: string }[];
  } | null>(null);
  const [relationsLoading, setRelationsLoading] = useState(false);

  const navigateTo = useCallback((newSchema: string, newTable: string) => {
    setViewSchema(newSchema);
    setViewTable(newTable);
    setPage(1);
    setActiveTool(null);
    setSearchTerm("");
    setTopN("10");
    setDistinctColumn("");
    setDistinctFilter("");
    setDistinctValues([]);
    setRelations(null);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setViewSchema(schema);
    setViewTable(table);
    setPage(1);
    setActiveTool(null);
    setSearchTerm("");
    setTopN("10");
    setDistinctColumn("");
    setDistinctFilter("");
    setDistinctValues([]);
    setRelations(null);
  }, [isOpen, serverName, dbName, schema, table]);

  useEffect(() => {
    if (!isOpen) return;
    fetchData(1);
  }, [isOpen, viewSchema, viewTable]);

  const fetchRelations = useCallback(async () => {
    setRelationsLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `/help-center/${encodeURIComponent(serverName)}/${encodeURIComponent(dbName)}/tables/${viewSchema}/${viewTable}/relations`,
      );
      setRelations(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "خطا در دریافت روابط");
    }
    setRelationsLoading(false);
  }, [serverName, dbName, viewSchema, viewTable]);

  const fetchData = async (p: number, extraParams: Record<string, string> = {}) => {
    setLoading(true);
    setError("");
    setDistinctValues([]);
    const url = `/help-center/${encodeURIComponent(serverName)}/${encodeURIComponent(dbName)}/tables/${viewSchema}/${viewTable}/data`;
    console.log('[Terminal] fetchData', { url, params: { page: p, pageSize, ...extraParams }, viewSchema, viewTable, serverName, dbName });
    try {
      const res = await axios.get(url, { params: { page: p, pageSize, ...extraParams } });
      console.log('[Terminal] response', res.data);
      setData(res.data);
    } catch (err: any) {
      const errMsg = typeof err === 'string' ? err : err?.message || JSON.stringify(err);
      console.error('[Terminal] error', errMsg);
      setError(errMsg || "خطا");
    }
    setLoading(false);
  };

  const handleSearch = () => {
    if (!searchTerm.trim()) { fetchData(1); return; }
    setPage(1);
    fetchData(1, { search: searchTerm.trim() });
  };

  const handleTopN = () => {
    const n = parseInt(topN);
    if (n < 1) return;
    setPage(1);
    setLoading(true);
    setError("");
    setDistinctValues([]);
    axios.get(
      `/help-center/${encodeURIComponent(serverName)}/${encodeURIComponent(dbName)}/tables/${viewSchema}/${viewTable}/data`,
      { params: { top: n } },
    ).then((res) => { setData(res.data); setLoading(false); })
     .catch((err) => { setError(err?.response?.data?.message || "خطا"); setLoading(false); });
  };

  const handleDistinct = () => {
    if (!distinctColumn.trim()) return;
    setDistinctLoading(true);
    setError("");
    axios.get(
      `/help-center/${encodeURIComponent(serverName)}/${encodeURIComponent(dbName)}/tables/${viewSchema}/${viewTable}/distinct`,
      { params: { column: distinctColumn.trim(), ...(distinctFilter.trim() ? { q: distinctFilter.trim() } : {}) } },
    ).then((res) => { setDistinctValues(res.data?.values ?? []); setDistinctLoading(false); })
     .catch((err) => { setError(err?.response?.data?.message || "خطا"); setDistinctLoading(false); });
  };

  const handleExportCsv = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `/help-center/${encodeURIComponent(serverName)}/${encodeURIComponent(dbName)}/tables/${viewSchema}/${viewTable}/export-csv`,
        { params: { search: searchTerm.trim() || undefined } },
      );
      const { columns, rows } = res.data;
      if (!columns || !rows || rows.length === 0) {
        setError("داده‌ای برای خروجی وجود ندارد");
        setLoading(false);
        return;
      }
      const escapeCsv = (v: any) => {
        if (v == null) return '';
        const s = String(v).replace(/"/g, '""');
        return /[",\n\r]/.test(s) ? `"${s}"` : s;
      };
      const header = columns.map(escapeCsv).join(',');
      const body = rows.map((r: any) => columns.map((c: string) => escapeCsv(r[c])).join(',')).join('\r\n');
      const csv = '\uFEFF' + header + '\r\n' + body;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${viewSchema}_${viewTable}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "خطا در خروجی CSV");
    }
    setLoading(false);
  };

  const goToPage = (p: number) => {
    if (p < 1 || (data && p > data.totalPages)) return;
    setPage(p);
    const params: Record<string, string> = {};
    if (activeTool === "search" && searchTerm.trim()) params.search = searchTerm.trim();
    fetchData(p, params);
  };

  const toggleTool = (tool: ActiveTool) => {
    setActiveTool(prev => prev === tool ? null : tool);
  };

  const pages: number[] = [];
  if (data) {
    const total = data.totalPages;
    const current = data.page;
    let start = Math.max(1, current - 2);
    let end = Math.min(total, start + 4);
    if (end - start < 4) start = Math.max(1, end - 4);
    for (let i = start; i <= end; i++) pages.push(i);
  }

  return (
    <>
      <Button
        onClick={open}
        variant="soft"
        color="info"
        size="sm"
        className="gap-1.5"
      >
        <CommandLineIcon className="size-4" />
        ترمینال
      </Button>

      <Transition appear show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-100" onClose={close}>
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity dark:bg-black/40" />
          </TransitionChild>

          <TransitionChild
            as={Fragment}
            enter="ease-out transform-gpu transition-transform duration-200"
            enterFrom="translate-y-full"
            enterTo="translate-y-0"
            leave="ease-in transform-gpu transition-transform duration-200"
            leaveFrom="translate-y-0"
            leaveTo="translate-y-full"
          >
            <DialogPanel className="fixed bottom-0 left-0 flex w-full transform-gpu flex-col rounded-t-2xl bg-white transition-transform duration-200 dark:bg-dark-700">
              <div className="flex items-center justify-between rounded-t-2xl bg-gray-100 px-4 py-3 dark:bg-dark-800 sm:px-5">
                <div className="flex items-center gap-2">
                  <CommandLineIcon className="size-5 text-info" />
                  <DialogTitle
                    as="h3"
                    className="text-sm font-medium text-gray-800 dark:text-dark-100"
                  >
                    ترمینال — {viewSchema}.{viewTable}
                  </DialogTitle>
                  {data && (
                    <span className="text-xs text-gray-400">
                      ({data.totalCount.toLocaleString()} رکورد)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {data?.queryInfo && (
                    <span className="text-[10px] text-info">{data.queryInfo}</span>
                  )}
                  <Button
                    onClick={close}
                    variant="flat"
                    className="size-7 shrink-0 rounded-full p-0"
                  >
                    <XMarkIcon className="size-4.5" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-1 border-b bg-gray-50 px-3 py-1.5 dark:border-dark-500 dark:bg-dark-800">
                <ToolBtn
                  icon={<MagnifyingGlassIcon className="size-4" />}
                  label="جستجو"
                  active={activeTool === "search"}
                  onClick={() => toggleTool("search")}
                />
                <ToolBtn
                  icon={<HashtagIcon className="size-4" />}
                  label="تعداد"
                  active={false}
                  onClick={() => {
                    toggleTool("count");
                    fetchData(1);
                  }}
                />
                <ToolBtn
                  icon={<ListBulletIcon className="size-4" />}
                  label="یکتا"
                  active={activeTool === "distinct"}
                  onClick={() => toggleTool("distinct")}
                />
                <ToolBtn
                  icon={<NumberedListIcon className="size-4" />}
                  label="Top"
                  active={activeTool === "top"}
                  onClick={() => toggleTool("top")}
                />
                <ToolBtn
                  icon={<ArrowRightIcon className="size-4" />}
                  label="روابط"
                  active={activeTool === "relations"}
                  onClick={() => {
                    toggleTool("relations");
                    if (activeTool !== "relations") fetchRelations();
                  }}
                />
                <ToolBtn
                  icon={<ArrowDownTrayIcon className="size-4" />}
                  label="CSV"
                  active={false}
                  onClick={handleExportCsv}
                />
              </div>

              {activeTool && (
                <div className="border-b bg-white px-4 py-3 dark:border-dark-500 dark:bg-dark-750">
                  {activeTool === "search" && (
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="عبارت جستجو..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                        className="flex-1"
                        classNames={{ input: "h-8 text-xs" }}
                      />
                      <Button color="info" size="sm" onClick={handleSearch} className="shrink-0">
                        <MagnifyingGlassIcon className="size-3.5" />
                        جستجو
                      </Button>
                    </div>
                  )}

                  {activeTool === "top" && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 shrink-0">تاپ</span>
                      <Input
                        placeholder="10"
                        value={topN}
                        onChange={(e) => setTopN(e.target.value.replace(/\D/g, ""))}
                        onKeyDown={(e) => { if (e.key === "Enter") handleTopN(); }}
                        className="w-20"
                        classNames={{ input: "h-8 text-xs text-center" }}
                      />
                      <span className="text-xs text-gray-500 shrink-0">رکورد</span>
                      <Button color="info" size="sm" onClick={handleTopN} className="shrink-0">
                        برو
                      </Button>
                    </div>
                  )}

                  {activeTool === "distinct" && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="نام ستون..."
                          value={distinctColumn}
                          onChange={(e) => setDistinctColumn(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleDistinct(); }}
                          className="w-44"
                          classNames={{ input: "h-8 text-xs" }}
                        />
                        <Input
                          placeholder="فیلتر (اختیاری)..."
                          value={distinctFilter}
                          onChange={(e) => setDistinctFilter(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleDistinct(); }}
                          className="flex-1"
                          classNames={{ input: "h-8 text-xs" }}
                        />
                        <Button color="info" size="sm" onClick={handleDistinct} className="shrink-0">
                          <ListBulletIcon className="size-3.5" />
                          نمایش
                        </Button>
                      </div>
                      {distinctLoading && (
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                          <div className="size-3 border-2 border-info border-t-transparent rounded-full animate-spin" />
                          در حال بارگذاری...
                        </div>
                      )}
                      {distinctValues.length > 0 && (
                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                          {distinctValues.slice(0, 100).map((v, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 bg-gray-100 dark:bg-dark-600 text-gray-600 dark:text-dark-200 rounded text-[10px] truncate max-w-[200px]"
                            >
                              {renderCellValue(v)}
                            </span>
                          ))}
                          {distinctValues.length > 100 && (
                            <span className="text-[10px] text-gray-400 px-2 py-0.5">
                              +{distinctValues.length - 100} بیشتر
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTool === "count" && data && (
                    <div className="text-xs text-gray-600 dark:text-dark-200">
                      جمع کل رکوردها: <strong className="text-info">{data.totalCount.toLocaleString()}</strong>
                    </div>
                  )}

                  {activeTool === "relations" && (
                    <div className="max-h-48 overflow-y-auto space-y-3">
                      {relationsLoading ? (
                        <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
                          <div className="size-3 border-2 border-info border-t-transparent rounded-full animate-spin" />
                          در حال بارگذاری...
                        </div>
                      ) : relations ? (
                        <>
                          {relations.outgoing.length > 0 && (
                            <div>
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <ArrowRightIcon className="size-3.5 text-info" />
                                <span className="text-xs font-medium text-gray-700 dark:text-dark-100">
                                  خروجی ({relations.outgoing.length})
                                </span>
                              </div>
                              <div className="space-y-1">
                                {relations.outgoing.map((rel) => (
                                  <RelationRow
                                    key={rel.fkName}
                                    left={`${viewTable}.${rel.sourceColumn}`}
                                    right={`${rel.refSchema}.${rel.refTable}.${rel.refColumn}`}
                                    onClick={() => navigateTo(rel.refSchema, rel.refTable)}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                          {relations.incoming.length > 0 && (
                            <div>
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <ArrowLeftIcon className="size-3.5 text-warning" />
                                <span className="text-xs font-medium text-gray-700 dark:text-dark-100">
                                  ورودی ({relations.incoming.length})
                                </span>
                              </div>
                              <div className="space-y-1">
                                {relations.incoming.map((rel) => (
                                  <RelationRow
                                    key={rel.fkName}
                                    left={`${rel.sourceSchema}.${rel.sourceTable}.${rel.sourceColumn}`}
                                    right={`${viewTable}.${rel.refColumn}`}
                                    onClick={() => navigateTo(rel.sourceSchema, rel.sourceTable)}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                          {relations.outgoing.length === 0 && relations.incoming.length === 0 && (
                            <div className="text-xs text-gray-400 py-2 text-center">
                              هیچ رابطه FK یافت نشد
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-xs text-gray-400 py-2 text-center">
                          برای دریافت روابط دکمه روابط را بزنید
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col flex-1 min-h-0">
                <div className="flex-1 overflow-auto p-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="size-6 border-2 border-info border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : error ? (
                    <div className="text-center py-8 text-xs text-red-500">{error}</div>
                  ) : data && data.columns.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-dark-500 bg-gray-50 dark:bg-dark-600">
                            <th className="text-center px-2 py-2 font-medium text-gray-600 dark:text-dark-200 whitespace-nowrap w-10">#</th>
                            {data.columns.map((col) => (
                              <th key={col} className="text-center px-2 py-2 font-medium text-gray-600 dark:text-dark-200 whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-dark-500">
                          {data.rows.map((row, ri) => (
                            <tr key={ri} className="hover:bg-gray-50 dark:hover:bg-dark-600">
                              <td className="text-center px-2 py-1.5 text-gray-400 text-[10px]">
                                {(data.page - 1) * data.pageSize + ri + 1}
                              </td>
                              {data.columns.map((col) => (
                                <td key={col} className="text-center px-2 py-1.5 text-gray-700 dark:text-dark-100 whitespace-nowrap max-w-[220px] truncate">
                                  {renderCellValue(row[col])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-gray-400">داده‌ای یافت نشد</div>
                  )}
                </div>

                {data && data.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-1 border-t px-4 py-3 dark:border-dark-500">
                    <button
                      onClick={() => goToPage(page - 1)}
                      disabled={page <= 1}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:text-dark-200 dark:hover:bg-dark-600"
                    >
                      <ChevronRightIcon className="size-3.5" />
                      قبلی
                    </button>
                    {pages.map((p) => (
                      <button
                        key={p}
                        onClick={() => goToPage(p)}
                        className={`min-w-[28px] rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                          p === page
                            ? "bg-info text-white"
                            : "text-gray-600 hover:bg-gray-100 dark:text-dark-200 dark:hover:bg-dark-600"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      onClick={() => goToPage(page + 1)}
                      disabled={page >= data.totalPages}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:text-dark-200 dark:hover:bg-dark-600"
                    >
                      بعدی
                      <ChevronLeftIcon className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </DialogPanel>
          </TransitionChild>
        </Dialog>
      </Transition>
    </>
  );
}

function ToolBtn({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "bg-info text-white shadow-xs"
          : "text-gray-600 hover:bg-gray-200/60 dark:text-dark-200 dark:hover:bg-dark-600"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function RelationRow({ left, right, onClick }: { left: string; right: string; onClick: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-gray-50 dark:bg-dark-600 px-2.5 py-1.5 text-xs hover:bg-gray-100 dark:hover:bg-dark-500 transition-colors">
      <span className="text-gray-500 dark:text-dark-300 font-mono truncate min-w-0">{left}</span>
      <ArrowRightIcon className="size-3 shrink-0 text-info" />
      <span className="text-gray-700 dark:text-dark-100 font-mono truncate min-w-0">{right}</span>
      <button
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        className="mr-auto shrink-0 rounded px-2 py-0.5 text-info hover:bg-info/10 text-[10px] font-medium transition-colors"
      >
        رفتن
      </button>
    </div>
  );
}
