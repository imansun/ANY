import { useState } from "react";
import { Row } from "@tanstack/react-table";
import { XMarkIcon } from "@heroicons/react/20/solid";

import { Badge } from "@/components/ui/Badge";

export function SubRowComponent({ row }: { row: Row<any> }) {
  const user = row.original;
  const groups = user._groups ?? [];
  const policies = user._policySummary ?? [];
  const roles = user._roles ?? [];
  const allPolicies = user._policies ?? [];

  const [detailPolicy, setDetailPolicy] = useState<any>(null);
  const [detailFilter, setDetailFilter] = useState<"all" | "allowed" | "denied">("all");

  const detailItems = detailPolicy
    ? allPolicies.filter((p: any) => {
        const match =
          p._entityTypeFa === detailPolicy.entityTypeName &&
          p._operationTypeFa === detailPolicy.operationType;
        if (!match) return false;
        if (detailFilter === "allowed") return p.AccessType === 1 || p.AccessType === "1";
        if (detailFilter === "denied") return p.AccessType === 0 || p.AccessType === "0";
        return true;
      })
    : [];

  return (
    <div className="dark:bg-dark-750 sticky bg-gray-50 p-4 ltr:left-0 rtl:right-0">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-dark-200 mb-2">
            گروه‌ها ({groups.length})
          </h4>
          {groups.length === 0 && (
            <p className="text-xs text-gray-400">هیچ گروهی یافت نشد</p>
          )}
          {groups.map((g: any, gi: number) => (
            <div
              key={gi}
              className="text-xs text-gray-600 dark:text-dark-300 py-1 px-2 bg-white dark:bg-dark-700 rounded mb-1 border border-gray-200 dark:border-dark-border"
            >
              <span className="font-medium">
                {g._groupName || g.GroupRef || g.GroupID || `گروه ${gi + 1}`}
              </span>
            </div>
          ))}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-dark-200 mb-2">
            خط مشی‌های دسترسی ({user._policyTotal ?? 0})
            <span className="text-[10px] font-normal text-gray-400 mr-2">
              ({user._userPolicyCount ?? 0} مستقیم /{" "}
              {user._groupPolicyCount ?? 0} گروهی)
            </span>
          </h4>
          {(!policies || policies.length === 0) && (
            <p className="text-xs text-gray-400">
              هیچ خط مشی دسترسی یافت نشد
            </p>
          )}
          {policies.slice(0, 20).map((pg: any, pgi: number) => (
            <div
              key={pgi}
              className="text-xs text-gray-600 dark:text-dark-300 py-1.5 px-2 bg-white dark:bg-dark-700 rounded mb-1 border border-gray-200 dark:border-dark-border cursor-pointer hover:border-info/40 transition-colors"
              onClick={() => { setDetailPolicy(pg); setDetailFilter("all"); }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-medium truncate max-w-[160px]"
                  title={pg.entityTypeName}
                >
                  {pg.entityTypeName || "سایر"}
                </span>
                <Badge variant="soft" color="info" className="text-[10px] shrink-0">
                  {pg.totalCount}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-gray-400">
                  {pg.operationType}
                </span>
                <span className="text-[10px] text-green-600">
                  {pg.allowedCount} مجاز
                </span>
                {pg.deniedCount > 0 && (
                  <span className="text-[10px] text-red-500">
                    {pg.deniedCount} ممنوع
                  </span>
                )}
              </div>
            </div>
          ))}
          {policies.length > 20 && (
            <p className="text-[10px] text-gray-400 mt-1">
              ... و {policies.length - 20} گروه دیگر
            </p>
          )}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-dark-200 mb-2">
            نقش‌ها ({roles.length})
          </h4>
          {roles.length === 0 && (
            <p className="text-xs text-gray-400">هیچ نقشی یافت نشد</p>
          )}
          {roles.map((r: any, ri: number) => (
            <div
              key={ri}
              className="text-xs text-gray-600 dark:text-dark-300 py-1 px-2 bg-white dark:bg-dark-700 rounded mb-1 border border-gray-200 dark:border-dark-border"
            >
              <span className="font-medium">
                {r.RoleName || r.Name || r._roleName || `نقش ${ri + 1}`}
              </span>
            </div>
          ))}
        </div>
      </div>

      {detailPolicy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
          onClick={() => setDetailPolicy(null)}
        >
          <div
            className="w-full max-w-lg mx-4 rounded-xl bg-white p-4 shadow-xl dark:bg-dark-700 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-dark-100">
                جزئیات خط مشی دسترسی
              </h3>
              <XMarkIcon
                className="size-4 cursor-pointer text-gray-400 hover:text-gray-600"
                onClick={() => setDetailPolicy(null)}
              />
            </div>

            <div className="mb-3 text-xs text-gray-500 dark:text-dark-300 flex items-center gap-2 flex-wrap">
              <span className="font-medium text-gray-700 dark:text-dark-100">
                {detailPolicy.entityTypeName}
              </span>
              <span className="text-gray-400">/</span>
              <span>{detailPolicy.operationType}</span>
              <Badge variant="soft" color="info" className="text-[10px]">
                {detailItems.length}
              </Badge>
            </div>

            <div className="flex items-center gap-1.5 mb-3">
              {(["all", "allowed", "denied"] as const).map((f) => {
                const label =
                  f === "all"
                    ? "همه"
                    : f === "allowed"
                      ? "مجاز"
                      : "ممنوع";
                const count =
                  f === "all"
                    ? detailPolicy.totalCount
                    : f === "allowed"
                      ? detailPolicy.allowedCount
                      : detailPolicy.deniedCount;
                return (
                  <button
                    key={f}
                    onClick={() => setDetailFilter(f)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      detailFilter === f
                        ? "bg-info text-white shadow-xs"
                        : "text-gray-500 hover:bg-gray-100 dark:text-dark-300 dark:hover:bg-dark-600"
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 -mx-4 px-4">
              {detailItems.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">
                 موردی یافت نشد
                </p>
              ) : (
                <div className="space-y-1">
                  {detailItems.map((item: any, ii: number) => (
                    <div
                      key={ii}
                      className="flex items-center justify-between gap-2 rounded-md bg-gray-50 dark:bg-dark-600 px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex flex-col min-w-0 flex-1">
                        <span
                          className="font-medium text-gray-700 dark:text-dark-100 truncate"
                          title={item._resourceName || item._resourceKey}
                        >
                          {item._resourceName || item._resourceKey || "(بدون نام)"}
                        </span>
                        <span className="text-[10px] text-gray-400 truncate">
                          {item._resourceKey}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item._operationType && (
                          <span className="text-[10px] text-gray-400 bg-white dark:bg-dark-700 px-1.5 py-0.5 rounded">
                            {item._operationTypeFa}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            item.AccessType === 1 || item.AccessType === "1"
                              ? "text-green-600 bg-green-50 dark:bg-green-900/20"
                              : "text-red-500 bg-red-50 dark:bg-red-900/20"
                          }`}
                        >
                          {item._accessTypeFa}
                        </span>
                        <span className="text-[10px] text-gray-400 bg-white dark:bg-dark-700 px-1.5 py-0.5 rounded">
                          {item._typeFa}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
