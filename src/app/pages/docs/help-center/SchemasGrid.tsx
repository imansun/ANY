import { TableCellsIcon } from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui";
import type { SchemaInfo } from "..";

interface SchemasGridProps {
  schemas: SchemaInfo[];
  onSelectSchema: (schema: SchemaInfo) => void;
}

export function SchemasGrid({ schemas, onSelectSchema }: SchemasGridProps) {
  const grouped: Record<string, SchemaInfo[]> = {};
  schemas.forEach((s) => {
    const m = s.module || "سایر";
    if (!grouped[m]) grouped[m] = [];
    grouped[m].push(s);
  });

  return (
    <div className="space-y-6 pt-5">
      {Object.entries(grouped).map(([module, items]) => (
        <section key={module}>
          <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-dark-50">
            {module}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((schema) => (
              <button
                key={schema.schema}
                onClick={() => onSelectSchema(schema)}
                className="flex items-start gap-3 rounded-lg border bg-white p-4 text-right shadow-xs transition-all hover:border-primary hover:shadow-sm dark:border-dark-500 dark:bg-dark-750 dark:hover:border-primary"
              >
                <div className="rounded-lg bg-primary/10 p-2 dark:bg-primary/15">
                  <TableCellsIcon className="size-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-700 dark:text-dark-50">
                    {schema.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-400 dark:text-dark-300">
                    {schema.nameEn}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-dark-300">
                    {schema.description}
                  </p>
                  <Badge variant="soft" color="primary" className="mt-2 gap-1">
                    <TableCellsIcon className="size-3" />
                    {schema.tableCount} جدول
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
