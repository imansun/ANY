import clsx from "clsx";
import { useState } from "react";
import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { ServerStackIcon, TableCellsIcon } from "@heroicons/react/24/outline";
import { Input, Badge } from "@/components/ui";
import type { SchemaInfo } from "..";

interface SidebarProps {
  schemas: SchemaInfo[];
  selectedSchema: SchemaInfo | null;
  onSelectSchema: (schema: SchemaInfo) => void;
  loading: boolean;
}

export function Sidebar({ schemas, selectedSchema, onSelectSchema, loading }: SidebarProps) {
  const [filter, setFilter] = useState("");

  const filtered = schemas.filter(
    (s) =>
      s.name.toLowerCase().includes(filter.toLowerCase()) ||
      s.schema.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <aside className="flex w-72 flex-col border-l bg-gray-50 dark:border-dark-500 dark:bg-dark-750">
      <div className="flex items-center gap-2 border-b px-4 py-3 dark:border-dark-500">
        <ServerStackIcon className="size-5 text-gray-500 dark:text-dark-300" />
        <span className="text-sm font-medium text-gray-700 dark:text-dark-100">
          جداول راهنما ({schemas.length})
        </span>
      </div>
      <div className="px-3 py-2">
        <Input
          placeholder="جستجوی ماژول..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          prefix={<MagnifyingGlassIcon className="size-4" />}
          className="h-8 text-xs"
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8 text-xs text-gray-400">
            در حال بارگذاری...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-xs text-gray-400">
            نتیجه‌ای یافت نشد
          </div>
        ) : (
          filtered.map((schema) => (
            <button
              key={schema.schema}
              onClick={() => onSelectSchema(schema)}
              className={clsx(
                "flex w-full items-center gap-2 border-r-2 px-4 py-2 text-right text-xs transition-colors",
                selectedSchema?.schema === schema.schema
                  ? "border-primary bg-primary/10 text-primary dark:border-primary dark:bg-primary/15"
                  : "border-transparent text-gray-600 hover:bg-gray-100 dark:text-dark-200 dark:hover:bg-dark-600",
              )}
            >
              <TableCellsIcon className="size-3.5 shrink-0" />
              <span className="truncate font-medium">{schema.name}</span>
              <Badge variant="soft" className="mr-auto shrink-0">
                {schema.tableCount}
              </Badge>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
