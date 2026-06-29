import { useState, useEffect, useCallback } from "react";
import { Page } from "@/components/shared/Page";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { SchemasGrid } from "./SchemasGrid";
import { TablesView } from "./TablesView";
import { TableDetail } from "./TableDetail";
import axios from "@/utils/axios";

interface Server {
  name: string;
  host: string;
}

export interface SchemaInfo {
  schema: string;
  name: string;
  nameEn: string;
  description: string;
  module: string;
  tableCount: number;
}

export interface SchemaTable {
  tableName: string;
  description: string;
  category: string;
}

export interface ColumnInfo {
  columnName: string;
  dataType: string;
  maxLen: number | null;
  nullable: string;
  description: string;
}

export type ViewMode = "schemas" | "tables" | "detail";

export default function HelpCenter() {
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServer, setSelectedServer] = useState<string>("");
  const [selectedDb, setSelectedDb] = useState<string>("");
  const [schemas, setSchemas] = useState<SchemaInfo[]>([]);
  const [selectedSchema, setSelectedSchema] = useState<SchemaInfo | null>(null);
  const [tables, setTables] = useState<SchemaTable[]>([]);
  const [selectedTable, setSelectedTable] = useState<SchemaTable | null>(null);
  const [tableDetail, setTableDetail] = useState<{ columns: ColumnInfo[] } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingSchemas, setLoadingSchemas] = useState(false);
  const [loadingTables, setLoadingTables] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("schemas");

  useEffect(() => {
    axios.get("/servers").then((res) => {
      const data = Array.isArray(res.data) ? res.data : res.data?.value ?? [];
      setServers(data);
      if (data.length > 0) setSelectedServer(data[0].name);
    });
  }, []);

  useEffect(() => {
    if (!selectedServer) return;
    axios.get(`/help-center/${encodeURIComponent(selectedServer)}`).then((res) => {
      const dbs = res.data?.databases ?? [];
      if (dbs.length > 0) setSelectedDb(dbs[0].name);
    });
  }, [selectedServer]);

  const fetchSchemas = useCallback(async () => {
    if (!selectedServer || !selectedDb) return;
    setLoadingSchemas(true);
    try {
      const res = await axios.get(`/help-center/${encodeURIComponent(selectedServer)}/${encodeURIComponent(selectedDb)}/schemas`);
      setSchemas(res.data?.value ?? res.data ?? []);
    } catch { setSchemas([]); }
    setLoadingSchemas(false);
  }, [selectedServer, selectedDb]);

  useEffect(() => { fetchSchemas(); }, [fetchSchemas]);

  const onSelectSchema = useCallback(async (schema: SchemaInfo) => {
    setSelectedSchema(schema);
    setSelectedTable(null);
    setTableDetail(null);
    setViewMode("tables");
    setLoadingTables(true);
    try {
      const res = await axios.get(`/help-center/${encodeURIComponent(selectedServer)}/${encodeURIComponent(selectedDb)}/schemas/${schema.schema}/tables`);
      setTables(res.data?.value ?? res.data ?? []);
    } catch { setTables([]); }
    setLoadingTables(false);
  }, [selectedServer, selectedDb]);

  const onSelectTable = useCallback(async (table: SchemaTable) => {
    setSelectedTable(table);
    setTableDetail(null);
    setViewMode("detail");
    try {
      const res = await axios.get(`/help-center/${encodeURIComponent(selectedServer)}/${encodeURIComponent(selectedDb)}/tables/${selectedSchema!.schema}/${table.tableName}`);
      setTableDetail(res.data);
    } catch { setTableDetail(null); }
  }, [selectedServer, selectedDb, selectedSchema]);

  const onBackToSchemas = useCallback(() => {
    setSelectedSchema(null);
    setSelectedTable(null);
    setTableDetail(null);
    setViewMode("schemas");
  }, []);

  const onBackToTables = useCallback(() => {
    setSelectedTable(null);
    setTableDetail(null);
    setViewMode("tables");
  }, []);

  const onSearch = useCallback(async (q: string) => {
    setSearchQuery(q);
    if (!q || q.length < 2) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    try {
      const res = await axios.get(`/help-center/${encodeURIComponent(selectedServer)}/search-all`, { params: { q } });
      setSearchResults(res.data?.value ?? res.data ?? []);
    } catch { setSearchResults([]); }
    setSearching(false);
  }, [selectedServer]);

  const onSearchResultSelect = useCallback(async (result: { database: string; schema: string; tableName: string; schemaName?: string; module?: string }) => {
    setSearchQuery("");
    setSearchResults([]);
    setViewMode("detail");

    const dbChanged = result.database !== selectedDb;
    if (dbChanged) setSelectedDb(result.database);

    const schemaInfo: SchemaInfo = {
      schema: result.schema,
      name: result.schemaName || result.schema,
      nameEn: result.schema,
      description: "",
      module: result.module || "",
      tableCount: 0,
    };
    setSelectedSchema(schemaInfo);

    const tableInfo: SchemaTable = {
      tableName: result.tableName,
      description: "",
      category: "",
    };
    setSelectedTable(tableInfo);

    if (dbChanged) {
      try {
        const schemasRes = await axios.get(`/help-center/${encodeURIComponent(selectedServer)}/${encodeURIComponent(result.database)}/schemas`);
        setSchemas(schemasRes.data?.value ?? schemasRes.data ?? []);
      } catch { setSchemas([]); }
    }

    try {
      const res = await axios.get(
        `/help-center/${encodeURIComponent(selectedServer)}/${encodeURIComponent(result.database)}/tables/${result.schema}/${result.tableName}`
      );
      setTableDetail(res.data);
    } catch {
      setTableDetail(null);
    }
  }, [selectedServer, selectedDb]);

  return (
    <Page title="راهنمای دیتابیس">
      <div className="flex h-[calc(100vh-4rem)]">
        <Sidebar
          schemas={schemas}
          selectedSchema={selectedSchema}
          onSelectSchema={onSelectSchema}
          loading={loadingSchemas}
        />
        <main className="flex flex-1 flex-col overflow-hidden">
          <Header
            servers={servers}
            selectedServer={selectedServer}
            onServerChange={setSelectedServer}
            selectedDb={selectedDb}
            schemas={schemas}
            selectedSchema={selectedSchema}
            selectedTable={selectedTable}
            viewMode={viewMode}
            onBackToSchemas={onBackToSchemas}
            onBackToTables={onBackToTables}
            searchQuery={searchQuery}
            onSearch={onSearch}
            onSearchResultSelect={onSearchResultSelect}
            searchResults={searchResults}
            searching={searching}
          />
          <div className="flex-1 overflow-y-auto px-(--margin-x) pb-6">
            {viewMode === "schemas" && (
              <SchemasGrid schemas={schemas} onSelectSchema={onSelectSchema} />
            )}
            {viewMode === "tables" && selectedSchema && (
              <TablesView
                tables={tables}
                loading={loadingTables}
                selectedTable={selectedTable}
                onSelectTable={onSelectTable}
              />
            )}
            {viewMode === "detail" && selectedTable && tableDetail && (
              <TableDetail
                table={selectedTable}
                detail={tableDetail}
                schema={selectedSchema!}
                serverName={selectedServer}
                dbName={selectedDb}
              />
            )}
          </div>
        </main>
      </div>
    </Page>
  );
}
