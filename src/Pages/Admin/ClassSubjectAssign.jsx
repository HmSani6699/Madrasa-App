import { useState, useEffect, useMemo, forwardRef, useImperativeHandle } from "react";
import {
  Plus,
  Search,
  BookMarked,
  X,
  SquarePen,
  LayoutGrid,
  Shapes,
  BookOpen,
  Check,
  Loader2,
} from "lucide-react";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import SelectInputField from "../../components/SelectInputField";
import Modal from "../../components/Modal";
import AcademicPageHeader from "./Academic/AcademicPageHeader";
import AcademicSearchFilterBar from "./Academic/AcademicSearchFilterBar";
import { toBanglaDigits } from "./Academic/academicConstants";

const ClassSubjectAssign = forwardRef(({ embedded = false }, ref) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [subjectSearch, setSubjectSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectTypes, setSubjectTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState([]);

  const fetchInitialData = async () => {
    try {
      const [classesRes, sectionsRes, subjectTypesRes] = await Promise.all([
        axiosInstance.get("/v1/classes"),
        axiosInstance.get("/v1/sections"),
        axiosInstance.get("/subject-types/v1"),
      ]);
      if (classesRes.data.success) setClasses(classesRes.data.data || []);
      if (sectionsRes.data.success) setSections(sectionsRes.data.data || []);
      if (subjectTypesRes.data.success)
        setSubjectTypes(subjectTypesRes.data.data || []);
    } catch (err) {
      console.error("Error fetching initial data:", err);
    }
  };

  const fetchAssignedSubjects = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get(`/v1/subjects`);
      if (response.data.success) {
        setSubjects(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching subjects:", err);
      toast.error("নির্ধারিত বিষয়ের তথ্য লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
    fetchAssignedSubjects();
  }, []);

  const groupedData = useMemo(() => {
    const groups = {};
    subjects.forEach((sub) => {
      const key = `${sub.class_id}_${sub.section_id || "none"}`;
      if (!groups[key]) {
        groups[key] = {
          class_id: sub.class_id,
          className: sub.className,
          section_id: sub.section_id,
          sectionName: sub.sectionName,
          subjects: [],
        };
      }
      groups[key].subjects.push(sub);
    });
    return Object.values(groups);
  }, [subjects]);

  const filteredData = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return groupedData;
    return groupedData.filter(
      (g) =>
        g.className?.toLowerCase().includes(q) ||
        g.sectionName?.toLowerCase().includes(q) ||
        g.subjects.some((s) => s.name?.toLowerCase().includes(q))
    );
  }, [groupedData, searchTerm]);

  const filteredSubjectTypes = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return subjectTypes;
    return subjectTypes.filter(
      (st) =>
        st.name?.toLowerCase().includes(q) ||
        st.code?.toLowerCase().includes(q)
    );
  }, [subjectTypes, subjectSearch]);

  const openAssignModal = (group = null) => {
    setSubjectSearch("");
    if (group) {
      setSelectedClassId(group.class_id);
      setSelectedSectionId(group.section_id || "");
      setSelectedSubjects(group.subjects.map((s) => s.code));
    } else {
      setSelectedClassId("");
      setSelectedSectionId("");
      setSelectedSubjects([]);
    }
    setIsModalOpen(true);
  };

  const handleSubjectToggle = (code) => {
    setSelectedSubjects((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  useEffect(() => {
    if (isModalOpen && selectedClassId) {
      const existing = subjects.filter(
        (s) =>
          s.class_id === selectedClassId &&
          (s.section_id || "") === selectedSectionId
      );
      setSelectedSubjects(existing.map((s) => s.code));
    }
  }, [selectedClassId, selectedSectionId, isModalOpen]);

  const handleAssign = async () => {
    if (!selectedClassId) {
      toast.error("অনুগ্রহ করে একটি ক্লাস নির্বাচন করুন");
      return;
    }

    setSaving(true);
    try {
      const subjectsPayload = selectedSubjects
        .map((code) => {
          const st = subjectTypes.find((t) => t.code === code);
          return st ? { name: st.name, code: st.code } : null;
        })
        .filter(Boolean);

      const response = await axiosInstance.post("/v1/subjects/bulk-assign", {
        class_id: selectedClassId,
        section_id: selectedSectionId,
        subjects: subjectsPayload,
      });

      if (response.data.success) {
        toast.success("বিষয়সমূহ সফলভাবে নির্ধারণ করা হয়েছে!");
        fetchAssignedSubjects();
        setIsModalOpen(false);
      }
    } catch (err) {
      console.error("Assign error:", err);
      toast.error(err.response?.data?.message || "কাজটি সম্পন্ন করা যায়নি");
    } finally {
      setSaving(false);
    }
  };

  const modalSections = useMemo(
    () =>
      sections.filter((s) => {
        const cls = classes.find((c) => c._id === selectedClassId);
        return (
          (s.class_id?._id || s.class_id) === selectedClassId ||
          (cls && cls.section_id === s._id)
        );
      }),
    [sections, classes, selectedClassId]
  );

  useImperativeHandle(ref, () => ({
    openAdd: () => openAssignModal(),
  }));

  return (
    <div
      className={
        embedded
          ? "space-y-4 font-bangla animate-in fade-in duration-300"
          : "animate-in fade-in duration-500 space-y-4 min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 rounded-none md:rounded-3xl overflow-x-hidden px-4 sm:px-6 pb-8 font-bangla"
      }
    >
      {!embedded && <AcademicPageHeader />}

      {/* Compact KPI Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1">
        {[
          {
            label: "নির্ধারিত গ্রুপ",
            value: toBanglaDigits(groupedData.length),
            icon: BookMarked,
            color: "text-[#1C7D5A] dark:text-emerald-300",
            bg: "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20",
          },
          {
            label: "মোট বিষয় বরাদ্দ",
            value: toBanglaDigits(subjects.length),
            icon: BookOpen,
            color: "text-emerald-600 dark:text-emerald-300",
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
          },
          {
            label: "উপলব্ধ বিষয়",
            value: toBanglaDigits(subjectTypes.length),
            icon: LayoutGrid,
            color: "text-amber-600 dark:text-amber-300",
            bg: "bg-amber-50 dark:bg-amber-950/40",
          },
        ].map((stat, idx) => (
          <div
            key={idx}
            className="bg-surface border border-border rounded-[4px] p-3 sm:p-4 flex items-center justify-between gap-2 shadow-xs"
          >
            <div className="min-w-0">
              <p className="text-lg sm:text-2xl font-black text-fg-main leading-tight">
                {stat.value}
              </p>
              <p className="text-[10px] sm:text-xs font-bold text-fg-muted truncate mt-0.5">
                {stat.label}
              </p>
            </div>
            <div
              className={`w-9 h-9 sm:w-11 sm:h-11 ${stat.bg} rounded-xl flex items-center justify-center shrink-0`}
            >
              <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Search & Add */}
      <AcademicSearchFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="ক্লাস, সেকশন বা বিষয়ের নাম দিয়ে খুঁজুন..."
        onAdd={() => openAssignModal()}
        addLabel="বিষয় নির্ধারণ"
      />

      {/* Grouped Assignment Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
      ) : filteredData.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
            <BookMarked className="w-7 h-7" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-fg-main">
            কোনো বিষয় নির্ধারণ পাওয়া যায়নি
          </h3>
          <p className="text-xs text-fg-muted mt-1 max-w-xs">
            ক্লাস ও সেকশনের সাথে বিষয় যুক্ত করতে উপরের বাটনে ক্লিক করুন।
          </p>
          <button
            type="button"
            onClick={() => openAssignModal()}
            className="mt-4 px-4 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            বিষয় নির্ধারণ করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredData.map((group, idx) => (
            <div
              key={`${group.class_id}_${group.section_id || idx}`}
              className="bg-surface border border-border hover:border-[#1C7D5A]/35 rounded-2xl p-4 space-y-3 shadow-xs transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <BookMarked className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-extrabold text-fg-main truncate">
                      {group.className || "অনির্ধারিত ক্লাস"}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] font-bold text-fg-muted flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                        <Shapes className="w-3 h-3" />
                        {group.sectionName || "সকল সেকশন"}
                      </span>
                      <span className="text-[#1C7D5A] dark:text-emerald-300">
                        {toBanglaDigits(group.subjects.length)} টি বিষয়
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openAssignModal(group)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer active:scale-95 shrink-0 transition-all"
                >
                  <SquarePen className="w-3.5 h-3.5" />
                  <span>পরিবর্তন</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/70">
                {group.subjects.map((s) => (
                  <span
                    key={s._id}
                    className="inline-flex items-center gap-1 text-xs font-bold bg-[#1C7D5A]/[0.06] dark:bg-[#1C7D5A]/15 text-[#123628] dark:text-emerald-200 px-2.5 py-1 rounded-lg border border-[#1C7D5A]/15"
                  >
                    <BookOpen className="w-3 h-3 text-[#1C7D5A] dark:text-emerald-400" />
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="ক্লাস ও বিষয় নির্ধারণ"
        width="sm:max-w-2xl"
        centered
      >
        <div className="space-y-4 font-bangla">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectInputField
              title="ক্লাস"
              required
              options={classes.map((c) => ({ value: c._id, label: c.name }))}
              value={selectedClassId}
              setValue={(val) => {
                setSelectedClassId(val);
                setSelectedSectionId("");
              }}
            />
            <SelectInputField
              title="সেকশন"
              options={modalSections.map((s) => ({
                value: s._id,
                label: s.name,
              }))}
              value={selectedSectionId}
              setValue={(val) => setSelectedSectionId(val)}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-fg-main">
                  বিষয় নির্বাচন করুন
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold">
                  {toBanglaDigits(selectedSubjects.length)} টি নির্বাচিত
                </span>
              </div>
              {subjectTypes.length > 0 && (
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSubjects(subjectTypes.map((st) => st.code))
                    }
                    className="text-[#1C7D5A] dark:text-emerald-300 hover:underline cursor-pointer"
                  >
                    সব সিলেক্ট
                  </button>
                  <span className="text-border">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubjects([])}
                    className="text-rose-500 hover:underline cursor-pointer"
                  >
                    ক্লিয়ার
                  </button>
                </div>
              )}
            </div>

            {subjectTypes.length > 6 && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="বিষয় খুঁজুন..."
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-border text-xs text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>
            )}

            {subjectTypes.length === 0 ? (
              <p className="text-xs text-fg-muted italic py-6 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                কোনো বিষয় পাওয়া যায়নি। প্রথমে "বিষয় / কিতাব" মেনু থেকে বিষয় যোগ করুন।
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                {filteredSubjectTypes.map((st) => {
                  const checked = selectedSubjects.includes(st.code);
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => handleSubjectToggle(st.code)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] ${checked
                        ? "border-[#1C7D5A] bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20"
                        : "border-border bg-surface hover:border-[#1C7D5A]/40"
                        }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${checked
                          ? "bg-[#1C7D5A] border-[#1C7D5A] text-white"
                          : "border-slate-300 dark:border-slate-600"
                          }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-fg-main truncate">
                          {st.name}
                        </p>
                        <p className="text-[10px] font-mono text-fg-muted truncate">
                          {st.code}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-[4px] bg-slate-100 dark:bg-slate-800 text-fg-muted hover:text-fg-main text-xs sm:text-sm font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleAssign}
              className="px-5 py-2.5 rounded-[4px] bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-95"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
});

ClassSubjectAssign.displayName = "ClassSubjectAssign";

export default ClassSubjectAssign;
