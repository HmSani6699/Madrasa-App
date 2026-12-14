import { useState, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Calendar,
  FileText,
  CheckCircle2,
  Trash2,
  Edit3,
  X,
  ClipboardCheck,
  Loader2,
  Save,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../api/axiosInstance";
import teacherService from "../../services/teacherService";
import {
  TeacherHeroHeader,
  TeacherSegmentedTabs,
} from "../../components/Teacher/TeacherHeader";

const EVAL_STATUSES = [
  { value: "Submitted", label: "জমা দিয়েছে", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "Checked", label: "মূল্যায়িত", cls: "bg-[#e8f5f0] text-[#1C7D5A] border-[#1C7D5A]/30" },
  { value: "Late", label: "বিলম্বে জমা", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "Incomplete", label: "অসম্পূর্ণ", cls: "bg-orange-50 text-orange-700 border-orange-200" },
  { value: "Pending", label: "বাকি আছে", cls: "bg-rose-50 text-rose-700 border-rose-200" },
];

const EMPTY_FORM = {
  title: "",
  class_id: "",
  section_id: "",
  subject_id: "",
  dueDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
  description: "",
};

const HomeworkManager = () => {
  const location = useLocation();
  const isEvaluationRoute = location.pathname.includes("evaluation");

  const [homeworks, setHomeworks] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterClass, setFilterClass] = useState("all");
  const [filterSubject, setFilterSubject] = useState("all");

  // Compose/Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Evaluation Modal
  const [evalTarget, setEvalTarget] = useState(null);
  const [evalRows, setEvalRows] = useState([]);
  const [evalLoading, setEvalLoading] = useState(false);
  const [savingEval, setSavingEval] = useState(false);

  const fetchMetaAndHomework = useCallback(async () => {
    try {
      setLoading(true);
      const [hwRes, classRes, sectionRes, subjectRes] = await Promise.all([
        teacherService.getHomework({ class_id: filterClass, subject_id: filterSubject }),
        axiosInstance.get("/v1/classes"),
        axiosInstance.get("/v1/sections"),
        axiosInstance.get("/v1/subjects"),
      ]);
      if (hwRes?.success) setHomeworks(hwRes.data || []);
      if (classRes.data?.success) setClasses(classRes.data.data || []);
      if (sectionRes.data?.success) setSections(sectionRes.data.data || []);
      if (subjectRes.data?.success) setSubjects(subjectRes.data.data || []);
    } catch (err) {
      console.error("Failed to fetch homework data:", err);
      toast.error("বাড়ির কাজের তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [filterClass, filterSubject]);

  useEffect(() => {
    fetchMetaAndHomework();
  }, [fetchMetaAndHomework]);

  const modalSections = useMemo(() => {
    if (!formData.class_id) return [];
    return sections.filter(
      (s) => String(s.class_id || s.classId?._id || s.classId || "") === String(formData.class_id)
    );
  }, [sections, formData.class_id]);

  const modalSubjects = useMemo(() => {
    if (!formData.class_id) return subjects;
    const filtered = subjects.filter((s) => String(s.class_id || "") === String(formData.class_id));
    return filtered.length > 0 ? filtered : subjects;
  }, [subjects, formData.class_id]);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      ...EMPTY_FORM,
      class_id: classes[0]?._id || "",
    });
    setShowModal(true);
  };

  const openEditModal = (hw) => {
    setEditingId(hw.id);
    setFormData({
      title: hw.title || "",
      class_id: String(hw.class_id || ""),
      section_id: String(hw.section_id || ""),
      subject_id: String(hw.subject_id || ""),
      dueDate: hw.dueDate ? new Date(hw.dueDate).toISOString().split("T")[0] : "",
      description: hw.description || "",
    });
    setShowModal(true);
  };

  const handleSaveHomework = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.class_id || !formData.subject_id || !formData.dueDate) {
      toast.error("অনুগ্রহ করে শিরোনাম, শ্রেণি, বিষয় এবং জমার তারিখ দিন");
      return;
    }
    try {
      setSaving(true);
      if (editingId) {
        const res = await teacherService.updateHomework(editingId, formData);
        if (res?.success) toast.success(res.message || "বাড়ির কাজ হালনাগাদ হয়েছে");
      } else {
        const res = await teacherService.createHomework(formData);
        if (res?.success) toast.success(res.message || "বাড়ির কাজ যুক্ত হয়েছে");
      }
      setShowModal(false);
      fetchMetaAndHomework();
    } catch (err) {
      toast.error(err?.response?.data?.message || "বাড়ির কাজ সংরক্ষণ ব্যর্থ হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHomework = async (id) => {
    if (!window.confirm("আপনি কি নিশ্চিতভাবে এই বাড়ির কাজটি মুছতে চান?")) return;
    try {
      const res = await teacherService.deleteHomework(id);
      if (res?.success) {
        toast.success(res.message || "মুছে ফেলা হয়েছে");
        fetchMetaAndHomework();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "মুছে ফেলা যায়নি");
    }
  };

  const openEvaluationModal = async (hw) => {
    setEvalTarget(hw);
    setEvalLoading(true);
    try {
      const res = await teacherService.getHomeworkEvaluation(hw.id);
      if (res?.success) {
        setEvalRows(res.data.students || []);
      }
    } catch (err) {
      toast.error("শিক্ষার্থীদের তালিকা লোড করা যায়নি");
    } finally {
      setEvalLoading(false);
    }
  };

  const handleEvalChange = (studentId, field, value) => {
    setEvalRows((prev) =>
      prev.map((row) => (row.student_id === studentId ? { ...row, [field]: value } : row))
    );
  };

  const handleSaveEvaluation = async () => {
    if (!evalTarget) return;
    try {
      setSavingEval(true);
      const payload = evalRows.map((r) => ({
        student_id: r.student_id,
        status: r.status,
        remarks: r.remarks || "",
      }));
      const res = await teacherService.saveHomeworkEvaluation(evalTarget.id, payload);
      if (res?.success) {
        toast.success(res.message || "মূল্যায়ন সংরক্ষণ হয়েছে");
        setEvalTarget(null);
        fetchMetaAndHomework();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "মূল্যায়ন সংরক্ষণ ব্যর্থ হয়েছে");
    } finally {
      setSavingEval(false);
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Figma Curved Hero Header */}
      <TeacherHeroHeader
        subtitle="স্বাগতম"
        title={isEvaluationRoute ? "বাড়ির কাজ মূল্যায়ন" : "বাড়ির কাজ"}
        description={
          isEvaluationRoute
            ? "শিক্ষার্থীদের বাড়ির কাজ জমা ও মূল্যায়নের অবস্থা হালনাগাদ করুন"
            : "শ্রেণি ও বিষয়ভিত্তিক নতুন বাড়ির কাজ প্রদান ও মূল্যায়ন করুন"
        }
        rightSlot={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন কাজ</span>
          </button>
        }
      />

      {/* Figma 3-Tab Switch: Homework | Create Homework | Review & Grade */}
      <TeacherSegmentedTabs
        activeTab={isEvaluationRoute ? "review" : "list"}
        onChange={(tabId) => {
          if (tabId === "create") {
            openAddModal();
          } else if (tabId === "review" && homeworks.length > 0) {
            openEvaluationModal(homeworks[0]);
          }
        }}
        tabs={[
          { id: "list", label: "বাড়ির কাজ", icon: BookOpen, count: homeworks.length },
          { id: "create", label: "নতুন কাজ তৈরি", icon: Plus },
          { id: "review", label: "মূল্যায়ন ও গ্রেড", icon: ClipboardCheck },
        ]}
      />

      {/* Filters */}
      <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">শ্রেণি ফিল্টার</label>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            <option value="all">সকল শ্রেণি</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">বিষয় ফিল্টার</label>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            <option value="all">সকল বিষয়</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Homework Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>বাড়ির কাজ লোড হচ্ছে...</span>
          </div>
        ) : homeworks.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <p className="text-sm font-bold text-fg-main">কোনো বাড়ির কাজ পাওয়া যায়নি</p>
            <p className="text-xs text-fg-muted">
              উপরের &ldquo;নতুন বাড়ির কাজ দিন&rdquo; বাটনে ক্লিক করে প্রথম অ্যাসাইনমেন্ট যুক্ত করুন।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">বাড়ির কাজের শিরোনাম</th>
                  <th className="px-4 py-3 text-left">শ্রেণি ও বিষয়</th>
                  <th className="px-4 py-3 text-center">প্রদান / শেষ তারিখ</th>
                  <th className="px-4 py-3 text-center">জমা ও মূল্যায়ন</th>
                  <th className="px-4 py-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {homeworks.map((hw) => {
                  const pct =
                    hw.totalStudents > 0
                      ? Math.round((hw.submittedCount / hw.totalStudents) * 100)
                      : 0;
                  return (
                    <tr key={hw.id} className="hover:bg-background/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-fg-main">{hw.title}</p>
                            {hw.description && (
                              <p className="text-xs text-fg-muted line-clamp-1 max-w-md">
                                {hw.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-bold text-fg-main">
                          {hw.className}
                          {hw.sectionName ? ` (${hw.sectionName})` : ""}
                        </p>
                        <p className="text-[11px] text-[#1C7D5A] font-semibold">{hw.subjectName}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs">
                        <p className="text-fg-muted">
                          দেওয়া: {hw.assignedDate ? new Date(hw.assignedDate).toLocaleDateString("bn-BD") : "—"}
                        </p>
                        <p className="font-bold text-rose-600">
                          শেষ: {hw.dueDate ? new Date(hw.dueDate).toLocaleDateString("bn-BD") : "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs font-bold text-fg-main">
                            {hw.submittedCount} / {hw.totalStudents} জন
                          </span>
                          <div className="w-24 h-1.5 rounded-full bg-border overflow-hidden">
                            <div
                              className="h-full bg-[#1C7D5A] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEvaluationModal(hw)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            মূল্যায়ন
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(hw)}
                            className="p-2 rounded-lg border border-border hover:border-[#1C7D5A] text-fg-muted hover:text-[#1C7D5A] cursor-pointer"
                            title="সম্পাদনা"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteHomework(hw.id)}
                            className="p-2 rounded-lg border border-border hover:border-rose-500 text-fg-muted hover:text-rose-600 cursor-pointer"
                            title="মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Homework Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveHomework}
            className="bg-surface border border-border rounded-2xl w-full max-w-xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto"
          >
            <div className="bg-gradient-to-r from-[#123628] to-[#1C7D5A] p-5 text-white flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingId ? "বাড়ির কাজ সম্পাদনা" : "নতুন বাড়ির কাজ প্রদান"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-fg-muted block mb-1">শ্রেণি *</label>
                  <select
                    required
                    value={formData.class_id}
                    onChange={(e) =>
                      setFormData({ ...formData, class_id: e.target.value, section_id: "", subject_id: "" })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-fg-muted block mb-1">শাখা</label>
                  <select
                    value={formData.section_id}
                    onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                  >
                    <option value="">সকল শাখা</option>
                    {modalSections.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-fg-muted block mb-1">বিষয় *</label>
                  <select
                    required
                    value={formData.subject_id}
                    onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {modalSubjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-fg-muted block mb-1">
                    বাড়ির কাজের শিরোনাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="যেমন: আরবি ব্যাকরণ অনুশীলন..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-fg-muted block mb-1">
                    জমা দেওয়ার শেষ তারিখ *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1">
                  বিস্তারিত নির্দেশনা
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="শিক্ষার্থীদের জন্য প্রয়োজনীয় নির্দেশনা লিখুন..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-bold text-fg-muted cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Student-wise Evaluation Modal */}
      {evalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-3xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-[#123628] to-[#1C7D5A] p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <p className="text-[11px] text-emerald-100/80">
                  {evalTarget.className} • {evalTarget.subjectName}
                </p>
                <h2 className="text-base font-bold">{evalTarget.title} — মূল্যায়ন</h2>
              </div>
              <button
                type="button"
                onClick={() => setEvalTarget(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {evalLoading ? (
                <div className="py-14 flex items-center justify-center gap-2 text-fg-muted text-sm">
                  <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
                  <span>শিক্ষার্থীদের তালিকা লোড হচ্ছে...</span>
                </div>
              ) : evalRows.length === 0 ? (
                <div className="py-12 text-center text-xs text-fg-muted">
                  এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি।
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex justify-end mb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEvalRows((prev) => prev.map((r) => ({ ...r, status: "Submitted" })))
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#e8f5f0] text-[#1C7D5A] text-xs font-bold cursor-pointer"
                    >
                      সবাই &ldquo;জমা দিয়েছে&rdquo; দিন
                    </button>
                  </div>

                  {evalRows.map((row) => (
                    <div
                      key={row.student_id}
                      className="p-3 rounded-xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-fg-main truncate">{row.name}</p>
                        <p className="text-[11px] text-fg-muted">রোল: {row.roll}</p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <select
                          value={row.status}
                          onChange={(e) => handleEvalChange(row.student_id, "status", e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                        >
                          {EVAL_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={row.remarks}
                          onChange={(e) => handleEvalChange(row.student_id, "remarks", e.target.value)}
                          placeholder="মন্তব্য (ঐচ্ছিক)..."
                          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs text-fg-main outline-none focus:border-[#1C7D5A] sm:w-44"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-border bg-surface flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEvalTarget(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-bold text-fg-muted cursor-pointer"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={handleSaveEvaluation}
                disabled={savingEval || evalRows.length === 0}
                className="px-5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {savingEval ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                মূল্যায়ন সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeworkManager;
