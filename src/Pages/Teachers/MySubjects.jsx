import { useState, useEffect, useCallback, useMemo } from "react";
import {
  BookOpen,
  BookMarked,
  Search,
  Users,
  Clock,
  FileText,
  X,
  Save,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";

const MySubjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [hasAssignedFilter, setHasAssignedFilter] = useState(false);
  const [filterMode, setFilterMode] = useState("mine");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const [syllabusModal, setSyllabusModal] = useState(null);
  const [syllabusText, setSyllabusText] = useState("");
  const [savingSyllabus, setSavingSyllabus] = useState(false);

  const fetchSubjects = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getSubjects();
      if (res?.success) {
        setSubjects(res.data.subjects || []);
        const hasAssigned = Boolean(res.data.hasAssignedFilter);
        setHasAssignedFilter(hasAssigned);
        if (!hasAssigned) setFilterMode("all");
      }
    } catch (err) {
      console.error("Failed to load subjects:", err);
      toast.error("বিষয় তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  const filteredSubjects = useMemo(() => {
    let list = subjects;
    if (filterMode === "mine" && hasAssignedFilter) {
      list = list.filter((s) => s.isAssignedToMe);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          (s.name || "").toLowerCase().includes(q) ||
          (s.code || "").toLowerCase().includes(q) ||
          (s.className || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [subjects, filterMode, hasAssignedFilter, searchQuery]);

  const openSyllabusModal = (sub) => {
    setSyllabusModal(sub);
    setSyllabusText(sub.syllabus?.description || "");
  };

  const handleSaveSyllabus = async (e) => {
    e.preventDefault();
    if (!syllabusModal) return;
    try {
      setSavingSyllabus(true);
      const res = await teacherService.upsertSyllabus({
        class_id: syllabusModal.class_id,
        subject_id: syllabusModal.id,
        description: syllabusText,
      });
      if (res?.success) {
        toast.success(res.message || "সিলেবাস সংরক্ষণ করা হয়েছে");
        setSyllabusModal(null);
        fetchSubjects();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "সিলেবাস সংরক্ষণ ব্যর্থ হয়েছে");
    } finally {
      setSavingSyllabus(false);
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <BookMarked className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">আমার পাঠ্যবিষয়সমূহ</h1>
            <p className="text-xs text-fg-muted">
              শ্রেণিভিত্তিক নির্ধারিত বিষয়, সাপ্তাহিক পিরিয়ড ও সিলেবাস পরিচালনা
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasAssignedFilter && (
            <div className="flex bg-background p-1 rounded-xl border border-border">
              <button
                type="button"
                onClick={() => setFilterMode("mine")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filterMode === "mine"
                    ? "bg-[#1C7D5A] text-white"
                    : "text-fg-muted hover:text-fg-main"
                }`}
              >
                আমার বিষয়
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filterMode === "all"
                    ? "bg-[#1C7D5A] text-white"
                    : "text-fg-muted hover:text-fg-main"
                }`}
              >
                সকল বিষয়
              </button>
            </div>
          )}

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="বিষয় বা শ্রেণি খুঁজুন..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
            />
          </div>
        </div>
      </div>

      {/* Subjects Grid */}
      {loading ? (
        <div className="bg-surface border border-border rounded-2xl py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
          <span>বিষয় তালিকা লোড হচ্ছে...</span>
        </div>
      ) : filteredSubjects.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-14 text-center text-xs text-fg-muted">
          কোনো বিষয় পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSubjects.map((sub) => (
            <div
              key={sub.id}
              className="bg-surface border border-border rounded-2xl p-5 shadow-xs hover:border-[#1C7D5A]/40 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {sub.code && (
                      <span className="px-2 py-0.5 rounded-md bg-background border border-border text-[10px] font-bold text-fg-muted">
                        {sub.code}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] text-[10px] font-bold">
                      {sub.className}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-fg-main">{sub.name}</h3>
                  <p className="text-[11px] text-fg-muted mt-0.5">
                    {sub.type}
                    {sub.sectionName ? ` • শাখা: ${sub.sectionName}` : ""}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-background border border-border">
                    <p className="text-[10px] text-fg-muted font-semibold flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#1C7D5A]" />
                      শিক্ষার্থী
                    </p>
                    <p className="text-base font-bold text-fg-main mt-0.5">
                      {sub.enrolledStudents} জন
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-background border border-border">
                    <p className="text-[10px] text-fg-muted font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#EAB33C]" />
                      সাপ্তাহিক পিরিয়ড
                    </p>
                    <p className="text-base font-bold text-fg-main mt-0.5">
                      {sub.periodsPerWeek}টি
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openSyllabusModal(sub)}
                className="w-full py-2.5 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {sub.syllabus?.description ? "সিলেবাস দেখুন ও সম্পাদনা" : "সিলেবাস যুক্ত করুন"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Syllabus Modal */}
      {syllabusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveSyllabus}
            className="bg-surface border border-border rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in zoom-in-95 duration-200"
          >
            <div className="bg-gradient-to-r from-[#123628] to-[#1C7D5A] p-5 text-white flex items-start justify-between">
              <div>
                <p className="text-[11px] text-emerald-100/80">
                  {syllabusModal.className} • সিলেবাস ও পাঠপরিকল্পনা
                </p>
                <h2 className="text-lg font-bold mt-0.5">{syllabusModal.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSyllabusModal(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1.5">
                  সিলেবাসের বিবরণ / পাঠ্যসূচি
                </label>
                <textarea
                  rows={6}
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                  placeholder="অধ্যায়সমূহ, পরীক্ষার পাঠ্যসূচি ও শিক্ষণ পরিকল্পনা লিখুন..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSyllabusModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-bold text-fg-muted hover:text-fg-main cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingSyllabus}
                  className="px-5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingSyllabus ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default MySubjects;
