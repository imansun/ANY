import {
  TableCellsIcon,
  InformationCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui";
import type { SchemaInfo } from "..";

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
}

export function TableDetail({ table, detail, schema }: TableDetailProps) {
  return (
    <div className="pt-5">
      <div className="mb-4 rounded-lg border bg-white p-4 dark:border-dark-500 dark:bg-dark-750">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 dark:bg-primary/15">
            <TableCellsIcon className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-700 dark:text-dark-50">
              {schema.name} &raquo; {table.tableName}
            </h2>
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
    </div>
  );
}
