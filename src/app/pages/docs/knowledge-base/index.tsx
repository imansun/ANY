import { useState, useEffect, useRef } from "react";
import { MagnifyingGlassIcon, PlusIcon, TrashIcon, BookOpenIcon, SparklesIcon } from "@heroicons/react/20/solid";
import { Page } from "@/components/shared/Page";
import { Card, Input, Button } from "@/components/ui";
import axios from "@/utils/axios";

interface KnowledgeEntry {
  id: number;
  topic: string;
  description: string;
  tags: string[];
  category: string;
  searchQuery?: string;
  serverName?: string;
  createdAt: string;
  updatedAt: string;
}

export default function KnowledgeBase() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTopic, setNewTopic] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newCategory, setNewCategory] = useState("عمومی");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiContext, setAiContext] = useState("");
  const [error, setError] = useState("");

  const fetchEntries = async (q = "") => {
    setLoading(true);
    try {
      const url = q ? `/knowledge/search?q=${encodeURIComponent(q)}` : "/knowledge";
      const res = await axios.get(url);
      setEntries(Array.isArray(res.data) ? res.data : []);
    } catch {
      setEntries([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchEntries(); }, []);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchEntries(search); };

  const handleAdd = async () => {
    if (!newTopic.trim() || !newDesc.trim()) return;
    setError("");
    try {
      const tagsArr = newTags.split(",").map(t => t.trim()).filter(Boolean);
      const res = await axios.post("/knowledge", {
        topic: newTopic.trim(),
        description: newDesc.trim(),
        tags: tagsArr,
        category: newCategory,
      });
      if (res.data?.error) { setError(res.data.error); return; }
      setShowAddModal(false);
      setNewTopic(""); setNewDesc(""); setNewTags(""); setNewCategory("عمومی");
      fetchEntries(search);
    } catch (err: any) {
      setError(err?.response?.data?.message || "خطا در ذخیره");
    }
  };

  const handleGenerateWithAI = async () => {
    if (!aiContext.trim()) return;
    setAiGenerating(true);
    setError("");
    try {
      const res = await axios.post("/knowledge/generate", { context: aiContext });
      if (res.data?.error) { setError(res.data.error); setAiGenerating(false); return; }
      if (res.data?.exists) {
        setError(`موضوع "${res.data.generated?.topic || res.data.entry?.topic}" قبلاً وجود دارد`);
        setAiGenerating(false);
        return;
      }
      setNewTopic(res.data.generated?.topic || "");
      setNewDesc(res.data.generated?.description || "");
      setNewTags((res.data.generated?.tags || []).join(", "));
      setNewCategory(res.data.generated?.category || "عمومی");
      setAiContext("");
    } catch (err: any) {
      setError(err?.response?.data?.message || "خطا در تولید محتوا");
    }
    setAiGenerating(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این مدخل اطمینان دارید؟")) return;
    try {
      await axios.delete(`/knowledge/${id}`);
      fetchEntries(search);
    } catch {}
  };

  return (
    <Page title="پایگاه دانش">
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <div className="px-(--margin-x) py-4">
          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="flex-1 min-w-60">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <Input
                    placeholder="جستجو در پایگاه دانش..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    prefix={<MagnifyingGlassIcon className="size-4.5" />}
                    classNames={{ root: "flex-1" }}
                  />
                  <Button color="primary" type="submit">جستجو</Button>
                </form>
              </div>
              <Button color="primary" onClick={() => setShowAddModal(true)}>
                <PlusIcon className="size-4.5 ml-1" />
                مدخل جدید
              </Button>
            </div>

            {loading && (
              <div className="flex justify-center py-8">
                <div className="size-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {!loading && entries.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <BookOpenIcon className="size-12 mx-auto mb-3 opacity-40" />
                <p>هیچ مدخلی یافت نشد</p>
              </div>
            )}

            <div className="space-y-3">
              {entries.map((entry) => (
                <Card key={entry.id} className="p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800 dark:text-dark-100 mb-1">
                        {entry.topic}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-dark-300 whitespace-pre-wrap line-clamp-3">
                        {entry.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="text-[10px] bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded">
                          {entry.category}
                        </span>
                        {entry.tags?.map((tag) => (
                          <span key={tag} className="text-[10px] bg-gray-100 dark:bg-dark-600 text-gray-500 dark:text-dark-200 px-2 py-0.5 rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-2">
                        <span>{new Date(entry.updatedAt).toLocaleDateString("fa-IR")}</span>
                        {entry.searchQuery && (
                          <span className="truncate max-w-[200px]" title={entry.searchQuery}>
                            جستجو: "{entry.searchQuery}"
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {entry.searchQuery && (
                        <a
                          href={`/docs/search?q=${encodeURIComponent(entry.searchQuery)}`}
                          className="p-1.5 text-gray-400 hover:text-primary-500 transition-colors rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20"
                          title="جستجوی مرتبط"
                        >
                          <MagnifyingGlassIcon className="size-4" />
                        </a>
                      )}
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="shrink-0 p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-dark-750 rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-dark-500">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-dark-100">مدخل دانش جدید</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-dark-300 mb-1">تولید با AI</label>
                <div className="flex gap-2">
                  <textarea
                    value={aiContext}
                    onChange={(e) => setAiContext(e.target.value)}
                    placeholder="متن زمینه را وارد کنید تا AI موضوع و توضیح تولید کند..."
                    rows={2}
                    className="flex-1 rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-800 px-3 py-2 text-xs dark:text-dark-100 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                  <Button color="secondary" size="sm" onClick={handleGenerateWithAI} disabled={aiGenerating || !aiContext.trim()}>
                    <SparklesIcon className="size-4 ml-1" />
                    {aiGenerating ? "..." : "تولید"}
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-dark-300 mb-1">موضوع</label>
                <Input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="موضوع مدخل دانش" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-dark-300 mb-1">توضیحات</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-800 px-3 py-2 text-sm dark:text-dark-100 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  placeholder="توضیحات کامل..."
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 dark:text-dark-300 mb-1">دسته‌بندی</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-dark-600 bg-white dark:bg-dark-800 px-3 py-2 text-sm dark:text-dark-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option>عمومی</option>
                    <option>SQL</option>
                    <option>دیتابیس</option>
                    <option>سرور</option>
                    <option>عیب‌یابی</option>
                    <option>تنظیمات</option>
                    <option>امنیت</option>
                  </select>
                </div>
                <div className="flex-[2]">
                  <label className="block text-xs font-medium text-gray-600 dark:text-dark-300 mb-1">تگ‌ها (با کامما جدا)</label>
                  <Input value={newTags} onChange={(e) => setNewTags(e.target.value)} placeholder="SQL, dbo, search" />
                </div>
              </div>

              {error && <div className="text-sm text-red-500 bg-red-50 dark:bg-red-900/20 p-2 rounded">{error}</div>}

              <div className="flex gap-2 pt-2">
                <Button color="primary" onClick={handleAdd} disabled={!newTopic.trim() || !newDesc.trim()}>
                  ذخیره
                </Button>
                <Button variant="outlined" color="primary" onClick={() => setShowAddModal(false)}>
                  انصراف
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Page>
  );
}
