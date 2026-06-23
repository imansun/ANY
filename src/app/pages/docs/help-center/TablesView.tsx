import { ListBulletIcon } from "@heroicons/react/20/solid";
import { Badge } from "@/components/ui";
import clsx from "clsx";

interface SchemaTable {
  tableName: string;
  description: string;
  category: string;
}

interface TablesViewProps {
  tables: SchemaTable[];
  loading: boolean;
  selectedTable: SchemaTable | null;
  onSelectTable: (table: SchemaTable) => void;
}

export function TablesView({
  tables,
  loading,
  selectedTable,
  onSelectTable,
}: TablesViewProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-xs text-gray-400">
        در حال بارگذاری جداول...
      </div>
    );
  }

  if (tables.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-xs text-gray-400">
        هیچ جدولی یافت نشد
      </div>
    );
  }

  return (
    <div className="pt-5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => (
          <button
            key={table.tableName}
            onClick={() => onSelectTable(table)}
            className={clsx(
              "flex items-start gap-3 rounded-lg border p-3 text-right shadow-xs transition-all dark:bg-dark-750",
              selectedTable?.tableName === table.tableName
                ? "border-primary bg-primary/5 dark:border-primary dark:bg-primary/10"
                : "border-gray-200 bg-white hover:border-gray-300 dark:border-dark-500 dark:hover:border-dark-400",
            )}
          >
            <ListBulletIcon className="mt-0.5 size-4 shrink-0 text-gray-400" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-700 dark:text-dark-50">
                {table.tableName}
              </p>
              {table.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-gray-500 dark:text-dark-300">
                  <span className="font-medium text-gray-400">({table.description})</span>
                </p>
              )}
              {table.category && (
                <Badge variant="soft" color="info" className="mt-1">
                  {table.category}
                </Badge>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
