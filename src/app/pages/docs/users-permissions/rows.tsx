import { Getter } from "@tanstack/react-table";

function renderValue(val: any): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "بله" : "خیر";
  return String(val);
}

export function DefaultCell({ getValue }: { getValue: Getter<any> }) {
  const val = getValue();
  return (
    <span
      className="text-sm text-gray-700 dark:text-dark-200 max-w-[200px] truncate block"
      title={renderValue(val)}
    >
      {renderValue(val)}
    </span>
  );
}
