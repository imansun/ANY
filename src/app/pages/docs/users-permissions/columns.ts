import { ColumnDef } from "@tanstack/react-table";

import { type ColumnMeta } from "./data";
import { DefaultCell } from "./rows";
import { RowActions } from "./RowActions";

function getFilterColumn(colType: string): string {
  const t = colType.toLowerCase();
  if (t === "bit") return "select";
  if (["int","bigint","smallint","tinyint","decimal","float","real","money","numeric"].includes(t)) return "numberRange";
  if (["datetime","datetime2","date","smalldatetime","datetimeoffset"].includes(t)) return "dateRange";
  return "text";
}

function getColumnOptions(colType: string): any[] | undefined {
  if (colType.toLowerCase() === "bit") {
    return [
      { value: "1", label: "بله" },
      { value: "0", label: "خیر" },
    ];
  }
  return undefined;
}

export function createColumns(columnsMeta: ColumnMeta[]): ColumnDef<any>[] {
  const cols: ColumnDef<any>[] = columnsMeta.map((col) => ({
    id: col.name,
    accessorKey: col.name,
    header: col.description || col.name,
    label: col.description || col.name,
    enableSorting: true,
    enableColumnFilter: true,
    filterColumn: getFilterColumn(col.type),
    options: getColumnOptions(col.type),
    filterFn: "auto",
    cell: DefaultCell,
  }));

  cols.push({
    id: "actions",
    header: "دسترسی‌ها",
    label: "دسترسی‌ها",
    enableSorting: false,
    enableColumnFilter: false,
    isHiddenColumn: true,
    cell: RowActions,
  });

  return cols;
}

export function sqlTypeToFilterType(colType: string): string {
  const t = colType.toLowerCase();
  if (t === "bit") return "select";
  if (["int","bigint","smallint","tinyint","decimal","float","real","money","numeric"].includes(t)) return "numberRange";
  if (["datetime","datetime2","date","smalldatetime","datetimeoffset"].includes(t)) return "dateRange";
  return "text";
}
