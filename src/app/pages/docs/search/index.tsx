import { MagnifyingGlassIcon, ClockIcon, SparklesIcon, BookOpenIcon } from "@heroicons/react/20/solid";
import { PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { useEffect, useRef, useState, useCallback } from "react";
import jalaliMoment from "jalali-moment";

import { Page } from "@/components/shared/Page";
import { Card, Input, Button } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import axios from "@/utils/axios";

interface ServerInfo {
  name: string;
  host: string;
}

interface SearchResult {
  server: string;
  host: string;
  database: string;
  schema: string;
  table: string;
  columns: string[];
  rows: any[];
  matchColumn: string;
  matchValue: string;
}

interface SearchResponse {
  results: SearchResult[];
  totalCount: number;
  durationMs: number;
  serversScanned: number;
  databasesScanned: number;
  tablesScanned: number;
  host: string;
  mode: string;
  cached?: boolean;
  cachedAt?: string;
  warning?: string;
}

interface KbEntry {
  id: number;
  topic: string;
  description: string;
  tags: string[];
  category: string;
  searchQuery?: string;
  serverName?: string;
  updatedAt: string;
}

interface Suggestion {
  serverName: string;
  queryText: string;
  totalCount: number;
}

const isoDateRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

function renderCellValue(val: unknown): string {
  if (val == null) return "";
  if (typeof val === "object") {
    try { return JSON.stringify(val); } catch { return String(val); }
  }
  const s = String(val);
  if (isoDateRe.test(s)) {
    try { return jalaliMoment(s).locale("fa").format("YYYY/MM/DD"); } catch { return s; }
  }
  return s;
}

export default function GlobalSearch() {
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [selectedServer, setSelectedServer] = useState<ServerInfo | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cacheOffer, setCacheOffer] = useState<SearchResponse | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const [aiMessages, setAiMessages] = useState<{ role: string; content: string }[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [kbEntries, setKbEntries] = useState<KbEntry[]>([]);
  const [kbLoading, setKbLoading] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashIndex, setSlashIndex] = useState(-1);
  const aiInputRef = useRef<HTMLInputElement>(null);

  const SLASH_COMMANDS = [
    { id: "knowledge", label: "/knowledge", desc: "ذخیره نتایج جستجو در پایگاه دانش", icon: "📚" },
  ];
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    axios.get("/servers").then((res) => {
      const data = Array.isArray(res.data) ? res.data : res.data?.value ?? [];
      setServers(data);
      if (data.length > 0) setSelectedServer(data[0]);
    });
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const fetchSuggestions = useCallback(async (prefix: string) => {
    if (prefix.length < 1 || loading || results || cacheOffer) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      const res = await axios.get("/search/suggestions", { params: { q: prefix } });
      const data: Suggestion[] = res.data;
      setSuggestions(data);
      setShowSuggestions(data.length > 0);
      setSuggestionIndex(-1);
    } catch {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [loading, results, cacheOffer]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(query), 250);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, fetchSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node) &&
          inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
      if (aiInputRef.current && !aiInputRef.current.contains(e.target as Node) &&
          !(e.target as Element)?.closest?.("[data-slash-menu]")) {
        setShowSlashMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const pickSuggestion = (s: Suggestion) => {
    setQuery(s.queryText);
    setShowSuggestions(false);
    setSuggestions([]);
    const match = servers.find(srv => srv.name === s.serverName);
    if (match) setSelectedServer(match);
    setTimeout(() => doSearch(s.queryText, false), 0);
  };

  const doSearch = async (q: string, refresh = false) => {
    if (!q || !selectedServer) { console.log("Search: missing params", {q: !!q, server: !!selectedServer}); return; }
    console.log("Search: starting", {q, server: selectedServer.name, refresh});
    setLoading(true);
    setError("");
    setResults(null);
    setCacheOffer(null);
    setShowSuggestions(false);
    setAiPanelOpen(false);
    setAiMessages([]);
    setKbEntries([]);
    try {
      const url = `/search/${encodeURIComponent(selectedServer.name)}`;
      console.log("Search: calling GET", url);
      const res = await axios.get(url, {
        params: { q, ...(refresh ? { refresh: "true" } : {}) },
      });
      console.log("Search: response status", res.status);
      const data: SearchResponse = res.data;
      console.log("Search: data received", {cached: !!data.cached, totalCount: data.totalCount, resultsCount: data.results?.length});
      if (data.cached) {
        setCacheOffer(data);
      } else {
        setResults(data);
        setKbLoading(true);
        axios.get(`/knowledge/search`, { params: { q } }).then((kbRes) => {
          console.log("Search: knowledge entries", {count: kbRes.data?.length});
          setKbEntries(Array.isArray(kbRes.data) ? kbRes.data : []);
        }).catch(() => {}).finally(() => setKbLoading(false));
      }
    } catch (err: any) {
      console.log("Search: error", {status: err?.response?.status, data: err?.response?.data, message: err?.message});
      const msg = err?.response?.data?.message || err?.message || "خطا در جستجو";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
    setLoading(false);
  };

  const handleSearch = () => doSearch(query.trim(), false);
  const handleRefreshSearch = () => doSearch(query.trim(), true);
  const handleUseCached = () => {
    if (cacheOffer) {
      setResults(cacheOffer);
      setCacheOffer(null);
    }
  };

  const runAiAnalysis = async (question: string) => {
    if (!question.trim() || !results || !selectedServer) { console.log("AI: missing params", {question: !!question, results: !!results, selectedServer: !!selectedServer}); return; }
    console.log("AI: starting analysis", {question, resultsCount: results.results?.length, query, server: selectedServer.name});
    setAiLoading(true);
    const updatedMessages = [...aiMessages, { role: "user" as const, content: question }];
    setAiMessages(updatedMessages);
    setAiInput("");

    const isKnowledgeCmd = question.startsWith("/knowledge");
    console.log("AI: isKnowledgeCmd", isKnowledgeCmd);

    try {
      if (isKnowledgeCmd) {
        const context = question.replace("/knowledge", "").trim() ||
          `نتایج جستجوی "${query}" در سرور ${selectedServer.name}: ${JSON.stringify(results.results).slice(0, 2000)}`;
        console.log("AI: calling /knowledge/generate", {contextLength: context.length});
        const kbRes = await axios.post("/knowledge/generate", {
          context,
          searchQuery: query,
          serverName: selectedServer.name,
        });
        console.log("AI: /knowledge/generate response", kbRes.data);
        if (kbRes.data?.error) {
          setAiMessages((prev) => [...prev, { role: "assistant", content: `**خطا:** ${kbRes.data.error}` }]);
        } else if (kbRes.data?.exists) {
          const existing = kbRes.data.entry || kbRes.data.generated;
          setAiMessages((prev) => [...prev, {
            role: "assistant",
            content: existing
              ? `مدخل "${existing.topic}" از قبل در پایگاه دانش وجود دارد:\n\n${existing.description}`
              : "این مدخل از قبل وجود دارد"
          }]);
        } else {
          const savedEntry = kbRes.data.entry || kbRes.data.generated;
          setAiMessages((prev) => [...prev, {
            role: "assistant",
            content: savedEntry
              ? `✅ مدخل جدید در پایگاه دانش ذخیره شد:\n\n**موضوع:** ${savedEntry.topic}\n**دسته:** ${savedEntry.category}\n**توضیحات:** ${savedEntry.description}`
              : "❌ خطا در ذخیره مدخل دانش"
          }]);
        }
        setAiLoading(false);
      } else {
        const maxResults = results.results.slice(0, 20);
        const payload = {
          question,
          resultsJson: JSON.stringify(maxResults),
          searchQuery: query,
          serverName: selectedServer.name,
          history: aiMessages,
        };
        console.log("AI: sending limited results", {originalCount: results.results.length, limitedCount: maxResults.length});

        const streamRes = await fetch("/api/ai/analyze-stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!streamRes.ok) {
          const errData = await streamRes.json().catch(() => null);
          throw new Error(errData?.message || `HTTP ${streamRes.status}`);
        }

        const assistantIndex = updatedMessages.length;
        setAiMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        const reader = streamRes.body!.getReader();
        const decoder = new TextDecoder();
        let fullAnswer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();

            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.text) {
                fullAnswer += parsed.text;
                setAiMessages((prev) => {
                  const next = [...prev];
                  next[assistantIndex] = { role: "assistant", content: fullAnswer };
                  return next;
                });
              }
              if (parsed.error) {
                throw new Error(parsed.error);
              }
            } catch (parseErr: any) {
              if (parseErr.message && parseErr.message !== "خطا") {
                console.warn("SSE parse warning:", parseErr.message);
              }
            }
          }
        }

        if (!fullAnswer) {
          setAiMessages((prev) => {
            const next = [...prev];
            next[assistantIndex] = { role: "assistant", content: "پاسخی دریافت نشد." };
            return next;
          });
        }
      }
    } catch (err: any) {
      console.log("AI: error caught", {hasResponse: !!err?.response, status: err?.response?.status, data: err?.response?.data, message: err?.message});
      const msg = err?.response?.data?.message || err?.message || "خطا در ارتباط با هوش مصنوعی";
      setAiMessages((prev) => [...prev, { role: "assistant", content: `**خطا:** ${msg}` }]);
    }
    setAiLoading(false);
  };

  const toggleAiPanel = () => {
    if (!aiPanelOpen) {
      setAiPanelOpen(true);
      if (aiMessages.length === 0) {
        runAiAnalysis(`نتایج جستجوی "${query}" در سرور ${selectedServer?.name} را تحلیل کن و خلاصه‌ای از آنچه پیدا شده ارائه بده.`);
      }
    } else {
      setAiPanelOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === "Enter") handleSearch();
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSuggestionIndex(i => Math.min(i + 1, suggestions.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSuggestionIndex(i => Math.max(i - 1, -1));
        break;
      case "Enter":
        e.preventDefault();
        if (suggestionIndex >= 0) {
          pickSuggestion(suggestions[suggestionIndex]);
        } else {
          handleSearch();
        }
        break;
      case "Escape":
        setShowSuggestions(false);
        setSuggestionIndex(-1);
        break;
    }
  };

  const grouped = results?.results
    ? groupBy(results.results, (r) => `${r.server} / ${r.database}`)
    : [];

  return (
    <Page title="جستجو">
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <div className="px-(--margin-x) py-4">
          <Card className="p-3">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-44 flex-1">
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-dark-300">
                  سرور
                </label>
                <Combobox
                  data={servers}
                  displayField="name"
                  value={selectedServer}
                  onChange={(val) => setSelectedServer(val as ServerInfo | null)}
                  placeholder="انتخاب سرور..."
                  searchFields={["name", "host"]}
                  highlight
                />
                {selectedServer && (
                  <div className="mt-1 text-xs text-gray-400">
                    {selectedServer.host}
                  </div>
                )}
              </div>
              <div className="flex-[3] min-w-60 relative" ref={suggestRef}>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-dark-300">
                  عبارت جستجو
                </label>
                <div className="flex -space-x-px rtl:space-x-reverse">
                  <Input
                    ref={inputRef}
                    placeholder="متن مورد نظر را وارد کنید..."
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setSuggestionIndex(-1); }}
                    onKeyDown={handleKeyDown}
                    onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                    prefix={<MagnifyingGlassIcon className="size-4.5" />}
                    classNames={{
                      root: "flex-1",
                      input: "relative hover:z-1 focus:z-1 ltr:rounded-r-none rtl:rounded-l-none",
                    }}
                  />
                  <Button
                    color="primary"
                    className="ltr:rounded-l-none rtl:rounded-r-none"
                    disabled={loading || !query.trim() || !selectedServer}
                    onClick={handleSearch}
                  >
                    {loading ? "در حال جستجو..." : "جستجو"}
                  </Button>
                </div>
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-gray-200 dark:border-dark-500 bg-white dark:bg-dark-750 shadow-lg shadow-gray-200/50 dark:shadow-none overflow-hidden">
                    {suggestions.map((s, i) => (
                      <div
                        key={`${s.serverName}-${s.queryText}`}
                        className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer text-xs transition-colors ${
                          i === suggestionIndex
                            ? "bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                            : "hover:bg-gray-50 dark:hover:bg-dark-600 text-gray-700 dark:text-dark-100"
                        }`}
                        onMouseDown={(e) => { e.preventDefault(); pickSuggestion(s); }}
                        onMouseEnter={() => setSuggestionIndex(i)}
                      >
                        <MagnifyingGlassIcon className="size-3.5 shrink-0 text-gray-400" />
                        <span className="font-medium flex-1 truncate">{s.queryText}</span>
                        <span className="shrink-0 text-gray-400">{s.serverName}</span>
                        <span className="shrink-0 bg-gray-100 dark:bg-dark-600 text-gray-500 dark:text-dark-200 px-1.5 py-0.5 rounded text-[10px]">
                          {s.totalCount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>

          {cacheOffer && (
            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 mb-2">
                <ClockIcon className="size-5 text-blue-500" />
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                  نتایج قبلی برای این عبارت در سرور {selectedServer?.name} وجود دارد
                </span>
              </div>
              <div className="text-xs text-blue-600 dark:text-blue-400 mb-3">
                {cacheOffer.totalCount} نتیجه در {cacheOffer.databasesScanned} دیتابیس —
                تاریخ: {new Date(cacheOffer.cachedAt || "").toLocaleDateString("fa-IR", {
                  year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
                })}
              </div>
              <div className="flex gap-2">
                <Button color="primary" size="sm" onClick={handleUseCached}>
                  استفاده از نتایج قبل
                </Button>
                <Button color="primary" variant="outlined" size="sm" onClick={handleRefreshSearch}>
                  جستجوی دوباره
                </Button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 text-sm">
              {error}
            </div>
          )}

          {loading && (
            <div className="mt-8 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-gray-500">
                <div className="size-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">در حال جستجو در سرور {selectedServer?.name}...</span>
              </div>
            </div>
          )}

          {results && !loading && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2 text-sm text-gray-500">
                <span>
                  {results.totalCount > 0
                    ? `${results.totalCount} نتیجه در ${results.databasesScanned} دیتابیس و ${results.tablesScanned} جدول`
                    : "نتیجه‌ای یافت نشد"}
                </span>
                <div className="flex items-center gap-2">
                  <span>مدت زمان: {(results.durationMs / 1000).toFixed(1)} ثانیه</span>
                  {results.totalCount > 0 && (
                    <button
                      onClick={toggleAiPanel}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700"
                    >
                      <SparklesIcon className="size-4" />
                      تحلیل با AI
                    </button>
                  )}
                </div>
              </div>
              {results.warning && (
                <div className="mb-4 p-2 text-amber-600 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800 text-xs">
                  {results.warning}
                </div>
              )}

              {kbEntries.length > 0 && (
                <div className="mb-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2 border-b border-emerald-200 dark:border-emerald-800 bg-white/50 dark:bg-dark-800/50">
                    <BookOpenIcon className="size-4 text-emerald-600" />
                    <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                      مدخل‌های مرتبط در پایگاه دانش
                    </span>
                  </div>
                  <div className="divide-y divide-emerald-100 dark:divide-emerald-900/30">
                    {kbEntries.map((entry) => (
                      <a
                        key={entry.id}
                        href="/docs/knowledge-base"
                        className="block px-4 py-2.5 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/20 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-800 dark:text-dark-100">{entry.topic}</span>
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded">{entry.category}</span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-dark-300 mt-0.5 line-clamp-1">{entry.description}</p>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {aiPanelOpen && (
                <div className="mb-4 rounded-xl border border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-purple-200 dark:border-purple-800 bg-white/50 dark:bg-dark-800/50">
                    <div className="flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300">
                      <SparklesIcon className="size-4" />
                      تحلیل هوش مصنوعی
                    </div>
                    <button onClick={() => setAiPanelOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-dark-200 text-xs">
                      بستن
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto p-4 space-y-4">
                    {aiMessages.length === 0 && aiLoading && (
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <div className="size-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                        در حال تحلیل...
                      </div>
                    )}
                    {aiMessages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                          msg.role === "user"
                            ? "bg-purple-600 text-white rounded-br-md"
                            : "bg-white dark:bg-dark-700 text-gray-800 dark:text-dark-100 border border-gray-200 dark:border-dark-600 rounded-bl-md"
                        }`}>
                          <div className="prose prose-sm dark:prose-invert max-w-none [&_pre]:bg-gray-100 dark:[&_pre]:bg-dark-800 [&_pre]:p-2 [&_pre]:rounded [&_pre]:text-xs [&_code]:text-xs"
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                          />
                        </div>
                      </div>
                    ))}
                    {aiLoading && aiMessages.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <div className="size-3 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                        در حال فکر کردن...
                      </div>
                    )}
                  </div>
                  <div className="border-t border-purple-200 dark:border-purple-800 p-3 bg-white/50 dark:bg-dark-800/50">
                    <div className="flex gap-2 relative">
                      <input
                        ref={aiInputRef}
                        type="text"
                        value={aiInput}
                        onChange={(e) => {
                          setAiInput(e.target.value);
                          if (e.target.value.startsWith("/")) {
                            setShowSlashMenu(true);
                            setSlashIndex(-1);
                          } else {
                            setShowSlashMenu(false);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (showSlashMenu) {
                            if (e.key === "ArrowDown") { e.preventDefault(); setSlashIndex(i => Math.min(i + 1, SLASH_COMMANDS.length - 1)); return; }
                            if (e.key === "ArrowUp") { e.preventDefault(); setSlashIndex(i => Math.max(i - 1, -1)); return; }
                            if (e.key === "Enter" && slashIndex >= 0) {
                              e.preventDefault();
                              setAiInput("/" + SLASH_COMMANDS[slashIndex].id);
                              setShowSlashMenu(false);
                              setSlashIndex(-1);
                              aiInputRef.current?.focus();
                              return;
                            }
                            if (e.key === "Escape") { setShowSlashMenu(false); setSlashIndex(-1); return; }
                          }
                          if (e.key === "Enter" && !aiLoading) runAiAnalysis(aiInput);
                        }}
                        placeholder='سوال خود را بپرسید (/ برای مشاهده دستورات)...'
                        className="flex-1 rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-800 px-3 py-2 text-sm dark:text-dark-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      {showSlashMenu && (
                        <div data-slash-menu className="absolute bottom-full left-0 right-0 mb-1 rounded-lg border border-gray-200 dark:border-dark-500 bg-white dark:bg-dark-750 shadow-lg shadow-gray-200/50 dark:shadow-none overflow-hidden z-50">
                          {SLASH_COMMANDS.map((cmd, i) => (
                            <div
                              key={cmd.id}
                              className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer text-xs transition-colors ${
                                i === slashIndex
                                  ? "bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                                  : "hover:bg-gray-50 dark:hover:bg-dark-600 text-gray-700 dark:text-dark-100"
                              }`}
                              onMouseDown={(e) => { e.preventDefault(); setAiInput("/" + cmd.id); setShowSlashMenu(false); setSlashIndex(-1); aiInputRef.current?.focus(); }}
                              onMouseEnter={() => setSlashIndex(i)}
                            >
                              <span className="text-base">{cmd.icon}</span>
                              <span className="font-medium">{cmd.label}</span>
                              <span className="text-gray-400">{cmd.desc}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <button
                        onClick={() => runAiAnalysis(aiInput)}
                        disabled={aiLoading || !aiInput.trim()}
                        className="rounded-lg bg-purple-600 px-3 py-2 text-white hover:bg-purple-700 disabled:opacity-50 transition-colors"
                      >
                        <PaperAirplaneIcon className="size-5 rotate-90" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {grouped.map(([key, entries]) => {
                const first = entries[0];
                return (
                  <Card key={key} className="mb-4 overflow-hidden">
                    <div className="border-b border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-800 px-4 py-2.5 flex items-center gap-2">
                      <span className="text-primary-600 dark:text-primary-400 font-semibold text-sm">{first.server}</span>
                      <span className="text-gray-400">/</span>
                      <span className="text-gray-700 dark:text-gray-300 text-sm">{first.database}</span>
                      <span className="text-xs text-gray-400 mr-auto">{first.host}</span>
                    </div>
                    <div className="divide-y divide-gray-100 dark:divide-dark-border">
                      {entries.map((entry, idx) => (
                        <div key={idx} className="p-4">
                          <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
                            <span className="bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded font-medium">
                              {entry.schema}.{entry.table}
                            </span>
                            <span className="text-gray-400">|</span>
                            <span>
                              ستون: <strong>{entry.matchColumn}</strong>
                            </span>
                            <span className="text-gray-400">|</span>
                            <span className="truncate max-w-[300px]">
                              مقدار: <strong className="text-primary-600 dark:text-primary-400">{entry.matchValue}</strong>
                            </span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr className="border-b border-gray-200 dark:border-dark-border">
                                  {entry.columns.map((col) => (
                                    <th key={col} className="text-center px-2 py-1.5 font-medium text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {entry.rows.slice(0, 3).map((row, ri) => (
                                  <tr key={ri} className="border-b border-gray-100 dark:border-dark-border last:border-0">
                                    {entry.columns.map((col) => (
                                      <td key={col} className="text-center px-2 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[200px] truncate">
                                        {renderCellValue(row[col])}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}

function renderMarkdown(text: string): string {
  let html = text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/### ([^\n]+)/g, '<h4 class="text-sm font-bold mt-2 mb-1">$1</h4>')
    .replace(/## ([^\n]+)/g, '<h3 class="text-base font-bold mt-3 mb-1">$1</h3>')
    .replace(/# ([^\n]+)/g, '<h2 class="text-lg font-bold mt-3 mb-2">$1</h2>')
    .replace(/- ([^\n]+)/g, '<li class="mr-4 list-disc">$1</li>')
    .replace(/\n{2,}/g, '</p><p class="mb-2">')
    .replace(/\n/g, '<br/>');
  html = '<p class="mb-2">' + html + '</p>';
  html = html.replace(/<li class="mr-4 list-disc">/g, '<li class="mr-4 list-disc list-inside">');
  return html;
}

function groupBy<T>(arr: T[], keyFn: (item: T) => string): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const item of arr) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return Array.from(map.entries());
}
