import { useState, useRef, useEffect } from "react";
import {
  ChevronLeftIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/20/solid";
import { Input } from "@/components/ui";
import type { ViewMode, SchemaInfo } from "..";

interface HeaderProps {
  servers: { name: string; host: string }[];
  selectedServer: string;
  onServerChange: (s: string) => void;
  selectedDb: string;
  schemas: SchemaInfo[];
  selectedSchema: SchemaInfo | null;
  selectedTable: { tableName: string; description: string; category: string } | null;
  viewMode: ViewMode;
  onBackToSchemas: () => void;
  onBackToTables: () => void;
  searchQuery: string;
  onSearch: (q: string) => void;
  searchResults: any[];
  searching: boolean;
}

export function Header({
  servers,
  selectedServer,
  onServerChange,
  schemas,
  selectedSchema,
  selectedTable,
  viewMode,
  onBackToSchemas,
  onBackToTables,
  searchQuery,
  onSearch,
  searchResults,
  searching,
}: HeaderProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b px-(--margin-x) py-3 dark:border-dark-500">
      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-dark-300">
        <span>راهنمای دیتابیس</span>
        {viewMode === "tables" && selectedSchema && (
          <>
            <ChevronLeftIcon className="size-3" />
            <button
              onClick={onBackToSchemas}
              className="text-primary hover:underline"
            >
              {selectedSchema.name}
            </button>
          </>
        )}
        {viewMode === "detail" && selectedSchema && selectedTable && (
          <>
            <ChevronLeftIcon className="size-3" />
            <button
              onClick={onBackToTables}
              className="text-primary hover:underline"
            >
              {selectedSchema.name}
            </button>
            <ChevronLeftIcon className="size-3" />
            <span className="text-gray-700 dark:text-dark-100">
              {selectedTable.tableName}
            </span>
          </>
        )}
      </div>
      <div className="mr-auto flex items-center gap-2">
        <SearchBox
          searchQuery={searchQuery}
          onSearch={onSearch}
          searchResults={searchResults}
          searching={searching}
          onSelectSchema={onBackToSchemas}
        />
        <select
          value={selectedServer}
          onChange={(e) => onServerChange(e.target.value)}
          className="h-8 rounded-lg border bg-white px-2 text-xs text-gray-600 dark:border-dark-500 dark:bg-dark-750 dark:text-dark-200"
        >
          {servers.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function SearchBox({
  searchQuery,
  onSearch,
  searchResults,
  searching,
  onSelectSchema,
}: {
  searchQuery: string;
  onSearch: (q: string) => void;
  searchResults: any[];
  searching: boolean;
  onSelectSchema: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <Input
        placeholder="جستجو..."
        value={searchQuery}
        onChange={(e) => {
          onSearch(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        prefix={<MagnifyingGlassIcon className="size-4" />}
        className="h-8 w-56 text-xs"
      />
      {open && searchQuery.length >= 2 && (
        <div className="absolute top-full right-0 z-50 mt-1 w-80 rounded-lg border bg-white shadow-lg dark:border-dark-500 dark:bg-dark-750">
          {searching ? (
            <div className="px-3 py-4 text-center text-xs text-gray-400">
              در حال جستجو...
            </div>
          ) : searchResults.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-gray-400">
              نتیجه‌ای یافت نشد
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {searchResults.map((r, i) => (
                <li
                  key={i}
                  className="cursor-pointer px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-dark-600"
                  onClick={() => {
                    setOpen(false);
                    onSelectSchema();
                  }}
                >
                  <span className="font-medium text-gray-700 dark:text-dark-100">
                    {r.schema}.{r.tableName}
                  </span>
                  <p className="mt-0.5 text-gray-400">{r.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
