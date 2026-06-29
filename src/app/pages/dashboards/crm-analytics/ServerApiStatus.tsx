import { useEffect, useState } from "react";
import {
  ServerStackIcon,
  CheckCircleIcon,
  XCircleIcon,
  CircleStackIcon,
} from "@heroicons/react/24/outline";
import { Card } from "@/components/ui";
import axios from "@/utils/axios";

interface ServerInfo {
  name: string;
  host: string;
  appUrl: string;
}

interface ServerTestResult {
  name: string;
  success: boolean;
}

export function ServerApiStatus() {
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [testResults, setTestResults] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [serversRes, testRes] = await Promise.all([
          axios.get("/servers"),
          axios.get("/servers/test-all").catch(() => null),
        ]);
        const list: ServerInfo[] = serversRes.data?.value ?? serversRes.data ?? [];
        setServers(list);

        if (testRes?.data?.value) {
          const map = new Map<string, boolean>();
          for (const t of testRes.data.value) {
            map.set(t.name, t.success);
          }
          setTestResults(map);
        }
      } catch {}
      setLoading(false);
    })();
  }, []);

  const online = servers.filter((s) => testResults.get(s.name) !== false).length;
  const offline = servers.filter((s) => testResults.get(s.name) === false).length;
  const unknown = servers.length - online - offline;

  return (
    <div className="mt-4 px-(--margin-x) sm:mt-5 lg:mt-6">
      <h2 className="mb-4 text-sm font-semibold text-gray-800 dark:text-dark-100">
        مدیریت سرورهای دیتابیس
      </h2>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
        <Card className="p-3 lg:p-4">
          <div className="flex justify-between gap-1">
            <p className="text-xl font-semibold text-gray-800 dark:text-dark-100">
              {loading ? "..." : servers.length}
            </p>
            <ServerStackIcon className="this:primary size-5 text-this dark:text-this-light" />
          </div>
          <p className="mt-1 text-xs-plus">کل سرورها</p>
        </Card>
        <Card className="p-3 lg:p-4">
          <div className="flex justify-between gap-1">
            <p className="text-xl font-semibold text-gray-800 dark:text-dark-100">
              {loading ? "..." : online}
            </p>
            <CheckCircleIcon className="this:success size-5 text-this dark:text-this-light" />
          </div>
          <p className="mt-1 text-xs-plus">آنلاین</p>
        </Card>
        <Card className="p-3 lg:p-4">
          <div className="flex justify-between gap-1">
            <p className="text-xl font-semibold text-gray-800 dark:text-dark-100">
              {loading ? "..." : offline}
            </p>
            <XCircleIcon className="this:error size-5 text-this dark:text-this-light" />
          </div>
          <p className="mt-1 text-xs-plus">آفلاین</p>
        </Card>
        <Card className="p-3 lg:p-4">
          <div className="flex justify-between gap-1">
            <p className="text-xl font-semibold text-gray-800 dark:text-dark-100">
              {loading ? "..." : unknown}
            </p>
            <CircleStackIcon className="this:warning size-5 text-this dark:text-this-light" />
          </div>
          <p className="mt-1 text-xs-plus">نامشخص</p>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {servers.map((s) => {
          const ok = testResults.get(s.name);
          const isOk = ok === undefined || ok === true;
          return (
            <div
              key={s.name}
              className="flex items-center gap-3 rounded-lg border bg-white p-3 dark:border-dark-500 dark:bg-dark-750"
            >
              <div
                className={`size-2 shrink-0 rounded-full ${
                  isOk ? "bg-success" : "bg-error"
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-gray-700 dark:text-dark-100 truncate">
                  {s.name}
                </p>
                <p className="text-[10px] text-gray-400 dark:text-dark-400 truncate" dir="ltr">
                  {s.host}
                </p>
              </div>
              {ok !== undefined && (
                <span
                  className={`shrink-0 text-[10px] font-medium ${
                    isOk ? "text-success" : "text-error"
                  }`}
                >
                  {isOk ? "فعال" : "قطع"}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
