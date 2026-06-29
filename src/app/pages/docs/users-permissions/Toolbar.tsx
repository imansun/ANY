import { Table } from "@tanstack/react-table";

import { Badge } from "@/components/ui/Badge";
import { TableConfig } from "./TableConfig";

export function Toolbar({
  table,
  servers,
  dbs,
  selectedServer,
  selectedDb,
  onServerChange,
  onDbChange,
}: {
  table: Table<any>;
  servers: { name: string; host: string }[];
  dbs: string[];
  selectedServer: string;
  selectedDb: string;
  onServerChange: (val: string) => void;
  onDbChange: (val: string) => void;
}) {
  const userCount = table.getCoreRowModel().rows.length;

  return (
    <div className="flex items-center gap-4 px-(--margin-x) py-4 border-b border-gray-200 dark:border-dark-border">
      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-600 dark:text-dark-400">
          سرور:
        </label>
        <select
          className="select select-sm w-40"
          value={selectedServer}
          onChange={(e) => onServerChange(e.target.value)}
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
          onChange={(e) => onDbChange(e.target.value)}
        >
          {dbs.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      {userCount > 0 && (
        <Badge variant="soft" color="info">
          {userCount} کاربر
        </Badge>
      )}
      <div className="mr-auto flex items-center gap-2">
        <TableConfig table={table} />
      </div>
    </div>
  );
}
