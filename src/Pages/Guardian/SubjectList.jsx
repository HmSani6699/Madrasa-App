import { useState, useEffect, useCallback, useMemo } from "react";
import { BookOpen, Search, User, X, Eye } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const hasSyllabusContent = (html) => {
  if (!html || typeof html !== "string") return false;
  if (/<img\b/i.test(html)) return true;
  const plain = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim();
  return plain.length > 0;
};

const GuardianSubjectList = () => {
  const { activeChild } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(null);

  const fetchSubjects = useCallback(async () => {
    if (!activeChild?.id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getSubjects(activeChild.id);
      if (res?.success) {
        setSubjects(res.data.subjects || []);
      }
    } catch (err) {
      console.error("Failed to load subjects:", err);
      toast.error("বিষয় তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  const filteredSubjects = useMemo(() => {
    if (!searchQuery.trim()) return subjects;
    const q = searchQuery.toLowerCase();
    return subjects.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        (s.code || "").toLowerCase().includes(q) ||
        (s.teacher || "").toLowerCase().includes(q)
    );
  }, [subjects, searchQuery]);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-black text-slate-800 dark:text-fg-main flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-[#1C7D5A]" />
            পাঠ্যবিষয় তালিকা
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-fg-muted font-bold mt-1">
            {activeChild
              ? `${activeChild.name} • ${activeChild.class || "শ্রেণি"} (${subjects.length}টি বিষয়)`
              : "নির্ধারিত একাডেমিক বিষয়সমূহ"}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="বিষয়, কোড বা শিক্ষক খুঁজুন..."
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-surface border border-slate-200 dark:border-border text-slate-900 dark:text-fg-main rounded-[8px] text-sm outline-none focus:border-[#1C7D5A] transition-all"
          />
        </div>
      </div>

      {/* Multi-Child Selector */}
      <ChildSelectorBar compact />

      {/* Table */}
      <div className="bg-white dark:bg-surface rounded-[8px] shadow-xl shadow-slate-100/50 dark:shadow-none overflow-hidden relative">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-[#1C7D5A] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-slate-500 dark:text-fg-muted font-bold text-sm">
              বিষয় তালিকা লোড হচ্ছে...
            </p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 bg-slate-50 dark:bg-background text-slate-400 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8" />
            </div>
            <p className="text-slate-500 dark:text-fg-muted font-bold text-sm">
              {searchQuery.trim()
                ? "খুঁজে পাওয়া যায়নি — অন্য নাম বা কোড দিয়ে চেষ্টা করুন।"
                : "এই শ্রেণির জন্য এখনো কোনো বিষয় যুক্ত করা হয়নি।"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-200 dark:border-border rounded-[8px]">
            <table className="w-full">
              <thead className="bg-[#1C7D5A18] dark:bg-[#1C7D5A]/20">
                <tr className="whitespace-nowrap">
                  <th className="px-6 md:px-10 py-3.5 text-left text-[12px] font-black text-slate-800 dark:text-fg-main">
                    ক্রমিক
                  </th>
                  <th className="px-6 md:px-10 py-3.5 text-left text-[12px] font-black text-slate-800 dark:text-fg-main">
                    বিষয়ের নাম
                  </th>
                  <th className="px-6 md:px-10 py-3.5 text-center text-[12px] font-black text-slate-800 dark:text-fg-main">
                    কোড
                  </th>
                  <th className="px-6 md:px-10 py-3.5 text-left text-[12px] font-black text-slate-800 dark:text-fg-main">
                    শিক্ষক
                  </th>
                  <th className="px-6 md:px-10 py-3.5 text-center text-[12px] font-black text-slate-800 dark:text-fg-main">
                    ধরন
                  </th>
                  <th className="px-6 md:px-10 py-3.5 text-center text-[12px] font-black text-slate-800 dark:text-fg-main">
                    বিস্তারিত
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-50 dark:divide-border">
                {filteredSubjects.map((sub, i) => (
                  <tr
                    key={sub.id}
                    className="group hover:bg-amber-50/10 dark:hover:bg-background/40 transition-all duration-300"
                  >
                    <td className="px-6 md:px-10 py-3.5 text-left text-sm font-bold text-slate-500 dark:text-fg-muted whitespace-nowrap">
                      {i + 1}
                    </td>
                    <td className="px-6 md:px-10 py-3.5 whitespace-nowrap">
                      <span
                        onClick={() => setSelectedSubject(sub)}
                        className="text-sm font-black text-slate-800 dark:text-fg-main tracking-tight cursor-pointer group-hover:text-[#1C7D5A] transition-colors"
                      >
                        {sub.name}
                      </span>
                    </td>
                    <td className="px-6 md:px-10 py-3.5 text-center whitespace-nowrap">
                      <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-background text-slate-500 dark:text-fg-muted text-xs font-bold">
                        {sub.code || "—"}
                      </span>
                    </td>
                    <td className="px-6 md:px-10 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 dark:text-fg-main">
                        <User className="w-3.5 h-3.5 text-[#1C7D5A]" />
                        {sub.teacher || "নির্ধারিত নয়"}
                      </span>
                    </td>
                    <td className="px-6 md:px-10 py-3.5 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border bg-[#1C7D5A]/10 border-[#1C7D5A]/20 text-[#1C7D5A] text-[11px] font-black">
                        {sub.type || "সাধারণ"}
                      </span>
                    </td>
                    <td className="px-6 md:px-10 py-3.5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => setSelectedSubject(sub)}
                          title="সিলেবাস দেখুন"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C7D5A]/10 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          সিলেবাস দেখুন
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Syllabus Modal */}
      {selectedSubject && (
        <div
          className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedSubject(null)}
        >
          <div
            className="bg-surface rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#123628] to-[#1C7D5A] p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <p className="text-[11px] text-emerald-100/80">
                  {selectedSubject.className || "শ্রেণি"} • বিষয় সিলেবাস
                </p>
                <h3 className="text-base md:text-lg font-bold">{selectedSubject.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubject(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-background border border-border">
                  <p className="text-xs text-fg-muted">বিষয় কোড</p>
                  <p className="font-bold text-fg-main mt-0.5">{selectedSubject.code || "—"}</p>
                </div>
                <div className="p-3 rounded-xl bg-background border border-border">
                  <p className="text-xs text-fg-muted">দায়িত্বপ্রাপ্ত শিক্ষক</p>
                  <p className="font-bold text-fg-main mt-0.5">{selectedSubject.teacher}</p>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-background border border-border">
                <p className="text-xs font-semibold text-fg-muted mb-2">সিলেবাস / বিবরণ</p>
                {hasSyllabusContent(selectedSubject.description) ? (
                  <div
                    className="text-fg-main text-xs md:text-sm leading-relaxed break-words [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2"
                    dangerouslySetInnerHTML={{ __html: selectedSubject.description }}
                  />
                ) : (
                  <p className="text-fg-muted text-xs leading-relaxed">
                    কোনো বিস্তারিত সিলেবাস যুক্ত করা হয়নি।
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuardianSubjectList;
