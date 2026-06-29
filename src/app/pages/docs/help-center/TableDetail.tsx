import { useState } from "react";
import {
  TableCellsIcon,
  InformationCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { XMarkIcon } from "@heroicons/react/20/solid";
import { Badge } from "@/components/ui";
import type { SchemaInfo } from "..";
import { TerminalBottomDrawer } from "./TableDetail/TerminalBottomDrawer";
import axios from "@/utils/axios";

interface ColumnInfo {
  columnName: string;
  dataType: string;
  maxLen: number | null;
  nullable: string;
  description: string;
}

interface DetailData {
  columns: ColumnInfo[];
}

interface TableDetailProps {
  table: { tableName: string; description: string; category: string };
  detail: DetailData;
  schema: SchemaInfo;
  serverName: string;
  dbName: string;
}

export function TableDetail({ table, detail, schema, serverName, dbName }: TableDetailProps) {
  const [statsTarget, setStatsTarget] = useState<string | null>(null);
  const [statsData, setStatsData] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const fetchColumnStats = async (columnName: string) => {
    setStatsTarget(columnName);
    setStatsLoading(true);
    setStatsData(null);
    try {
      const res = await axios.get(
        `/help-center/${encodeURIComponent(serverName)}/${encodeURIComponent(dbName)}/tables/${schema.schema}/${table.tableName}/column-stats`,
        { params: { column: columnName } },
      );
      setStatsData(res.data);
    } catch {
      setStatsData(null);
    }
    setStatsLoading(false);
  };

  return (
    <div className="pt-5">
      <div className="mb-4 rounded-lg border bg-white p-4 dark:border-dark-500 dark:bg-dark-750">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 dark:bg-primary/15">
            <TableCellsIcon className="size-5 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-700 dark:text-dark-50">
                {schema.name} &raquo; {table.tableName}
              </h2>
              <TerminalBottomDrawer
                serverName={serverName}
                dbName={dbName}
                schema={schema.schema}
                table={table.tableName}
              />
            </div>
            {table.category && (
              <Badge variant="soft" color="info" className="mt-1 gap-1">
                <InformationCircleIcon className="size-3" />
                {table.category}
              </Badge>
            )}
            {table.description && (
              <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-dark-300">
                {table.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {detail.columns && detail.columns.length > 0 && (
        <div className="overflow-x-auto rounded-lg border dark:border-dark-500">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-dark-600">
                <th className="px-4 py-2.5 text-right font-medium text-gray-600 dark:text-dark-200">
                  نام ستون
                </th>
                <th className="px-4 py-2.5 text-right font-medium text-gray-600 dark:text-dark-200">
                  نوع داده
                </th>
                <th className="px-4 py-2.5 text-right font-medium text-gray-600 dark:text-dark-200">
                  حداکثر طول
                </th>
                <th className="px-4 py-2.5 text-right font-medium text-gray-600 dark:text-dark-200">
                  nullable
                </th>
                <th className="px-4 py-2.5 text-right font-medium text-gray-600 dark:text-dark-200">
                  معادل فارسی
                </th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-dark-500">
              {detail.columns.map((col) => (
                <tr
                  key={col.columnName}
                  className="bg-white hover:bg-gray-50 dark:bg-dark-750 dark:hover:bg-dark-600"
                >
                  <td className="px-4 py-2.5">
                    <span className="font-medium text-gray-700 dark:text-dark-100">
                      {col.columnName}
                    </span>
                    {col.description && (
                      <span className="mr-2 text-xs text-gray-400 dark:text-dark-400">
                        ({col.description})
                      </span>
                    )}
                    <button
                      onClick={() => fetchColumnStats(col.columnName)}
                      className="mr-1.5 rounded px-1.5 py-0.5 text-[10px] text-info hover:bg-info/10 font-medium transition-colors"
                    >
                      آمار
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-gray-500 dark:text-dark-300">
                    {col.dataType}
                  </td>
                  <td className="px-4 py-2.5 text-gray-500 dark:text-dark-300">
                    {col.maxLen ?? "-"}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge
                      variant="soft"
                      color={col.nullable === "YES" ? "success" : "error"}
                      className="gap-1"
                    >
                      <ShieldCheckIcon className="size-3" />
                      {col.nullable === "YES" ? "بله" : "خیر"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-gray-500 dark:text-dark-300">
                    {col.description || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {statsTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setStatsTarget(null)}>
          <div className="w-80 rounded-xl bg-white p-4 shadow-xl dark:bg-dark-700" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-dark-100">
                آمار ستون {statsTarget}
              </h3>
              <XMarkIcon className="size-4 cursor-pointer text-gray-400 hover:text-gray-600" onClick={() => setStatsTarget(null)} />
            </div>
            {statsLoading ? (
              <div className="flex justify-center py-6">
                <div className="size-5 border-2 border-info border-t-transparent rounded-full animate-spin" />
              </div>
            ) : statsData ? (
              <div className="space-y-2 text-xs text-gray-600 dark:text-dark-200">
                <div className="flex justify-between py-1 border-b dark:border-dark-500">
                  <span className="text-gray-400">نوع داده</span>
                  <span className="font-medium">{statsData.dataType}</span>
                </div>
                <div className="flex justify-between py-1 border-b dark:border-dark-500">
                  <span className="text-gray-400">تعداد یکتا</span>
                  <span className="font-medium" dir="ltr">{statsData.distinctCount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 border-b dark:border-dark-500">
                  <span className="text-gray-400">تعداد Null</span>
                  <span className="font-medium" dir="ltr">{statsData.nullCount?.toLocaleString()}</span>
                </div>
                {statsData.min != null && (
                  <div className="flex justify-between py-1 border-b dark:border-dark-500">
                    <span className="text-gray-400">حداقل</span>
                    <span className="font-medium" dir="ltr">{String(statsData.min)}</span>
                  </div>
                )}
                {statsData.max != null && (
                  <div className="flex justify-between py-1 border-b dark:border-dark-500">
                    <span className="text-gray-400">حداکثر</span>
                    <span className="font-medium" dir="ltr">{String(statsData.max)}</span>
                  </div>
                )}
                {statsData.avg != null && (
                  <div className="flex justify-between py-1 border-b dark:border-dark-500">
                    <span className="text-gray-400">میانگین</span>
                    <span className="font-medium" dir="ltr">{Number(statsData.avg).toLocaleString()}</span>
                  </div>
                )}
                {statsData.samples && statsData.samples.length > 0 && (
                  <div className="py-1">
                    <div className="text-gray-400 mb-1.5">نمونه‌ها (۱۰ عدد)</div>
                    <div className="flex flex-wrap gap-1">
                      {statsData.samples.map((s: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 bg-gray-100 dark:bg-dark-600 rounded text-[10px] truncate max-w-[180px]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-red-400">خطا در دریافت آمار</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
