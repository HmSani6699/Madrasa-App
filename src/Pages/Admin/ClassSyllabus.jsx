import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Trash2,
  BookOpen,
  SquarePen,
  ClipboardList,
  Download,
  Eye,
  LayoutGrid,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import SelectInputField from "../../components/SelectInputField";
import RichTextEditor from "../../components/RichTextEditor";
import Modal from "../../components/Modal";
import AcademicPageHeader from "./Academic/AcademicPageHeader";
import AcademicSearchFilterBar from "./Academic/AcademicSearchFilterBar";
import { toBanglaDigits } from "./Academic/academicConstants";

const stripHtml = (html = "") =>
  String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const ClassSyllabus = () => {
  const { currentMadrasa } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [syllabuses, setSyllabuses] = useState([]);
  const [filterClassId, setFilterClassId] = useState("");
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("add"); // "add" | "edit"
  const [selectedSyllabus, setSelectedSyllabus] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    class_id: "",
    subject_id: "",
    description: "",
    status: "active",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [classRes, subjectRes, syllabusRes] = await Promise.all([
        axiosInstance.get("/v1/classes"),
        axiosInstance.get("/v1/subjects"),
        axiosInstance.get("/v1/syllabuses"),
      ]);

      if (classRes.data.success) setClasses(classRes.data.data || []);
      if (subjectRes.data.success) setSubjects(subjectRes.data.data || []);
      if (syllabusRes.data.success) setSyllabuses(syllabusRes.data.data || []);
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("সিলেবাস তথ্য লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setFormData({
      class_id: "",
      subject_id: "",
      description: "",
      status: "active",
    });
    setSelectedSyllabus(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalType("add");
    setIsModalOpen(true);
  };

  const openEditModal = (syllabus) => {
    setSelectedSyllabus(syllabus);
    setFormData({
      class_id: syllabus.class_id || "",
      subject_id: syllabus.subject_id || "",
      description: syllabus.description || "",
      status: syllabus.status || "active",
    });
    setModalType("edit");
    setIsModalOpen(true);
  };

  const openDeleteModal = (syllabus) => {
    setSelectedSyllabus(syllabus);
    setIsDeleteModalOpen(true);
  };

  const openViewModal = (syllabus) => {
    setSelectedSyllabus(syllabus);
    setIsViewModalOpen(true);
  };

  const handleAction = async (e) => {
    e?.preventDefault();
    if (!formData.class_id) {
      toast.error("অনুগ্রহ করে ক্লাস নির্বাচন করুন");
      return;
    }
    if (!formData.subject_id) {
      toast.error("অনুগ্রহ করে বিষয় নির্বাচন করুন");
      return;
    }
    if (!["active", "inactive"].includes(formData.status)) {
      toast.error("সঠিক স্ট্যাটাস নির্বাচন করুন");
      return;
    }

    setSaving(true);
    try {
      if (modalType === "add") {
        const res = await axiosInstance.post("/v1/syllabuses", formData);
        if (res.data.success) {
          toast.success("নতুন সিলেবাস সফলভাবে যোগ করা হয়েছে!");
          fetchData();
        }
      } else {
        const res = await axiosInstance.put(
          `/v1/syllabuses/${selectedSyllabus._id}`,
          formData
        );
        if (res.data.success) {
          toast.success("সিলেবাস সফলভাবে আপডেট করা হয়েছে!");
          fetchData();
        }
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      console.error("Error saving syllabus:", err);
      toast.error(err.response?.data?.message || "সিলেবাস সংরক্ষণ করা যায়নি");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedSyllabus) return;
    setDeleting(true);
    try {
      const res = await axiosInstance.delete(
        `/v1/syllabuses/${selectedSyllabus._id}`
      );
      if (res.data.success) {
        toast.success("সিলেবাস সফলভাবে মুছে ফেলা হয়েছে!");
        fetchData();
      }
      setIsDeleteModalOpen(false);
      setSelectedSyllabus(null);
    } catch (err) {
      console.error("Error deleting syllabus:", err);
      toast.error("সিলেবাস মুছে ফেলা যায়নি");
    } finally {
      setDeleting(false);
    }
  };

  const getClassName = (id) => classes.find((c) => c._id === id)?.name || "—";
  const getSubjectName = (id) =>
    subjects.find((s) => s._id === id)?.name || "—";

  const handleDownload = (syllabus) => {
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("পপ-আপ ব্লকার বন্ধ করুন");
      return;
    }
    const className = getClassName(syllabus.class_id);
    const subjectName = getSubjectName(syllabus.subject_id);
    const madrasaName =
      currentMadrasa?.name || "পাকুন্ডা ইসলামিয়া মাদ্রাসা ও এতিমখানা";
    const madrasaAddress =
      currentMadrasa?.address || "পাকুন্ডা, সোনামুড়ী, নারায়ণগঞ্জ";
    const madrasaLogo = currentMadrasa?.logo || "/mlogo.jpg";

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>সিলেবাস - ${className} - ${subjectName}</title>
          <link href="https://fonts.googleapis.com/css2?family=Baloo+Da+2:wght@400;600;700;800&family=Amiri:wght@700&display=swap" rel="stylesheet">
          <style>
            @page { size: A4; margin: 18mm; }
            html { background-color: #f1f5f9; }
            body {
              font-family: 'Baloo Da 2', sans-serif;
              line-height: 1.75;
              color: #0f172a;
              width: 210mm;
              min-height: 297mm;
              margin: 24px auto;
              padding: 12mm;
              box-sizing: border-box;
              background: #fff;
              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
            }
            .header {
              border-bottom: 3px solid #1C7D5A;
              padding-bottom: 14px;
              margin-bottom: 24px;
              text-align: center;
            }
            .header img {
              width: 64px;
              height: 64px;
              object-fit: cover;
              border-radius: 50%;
              margin-bottom: 6px;
            }
            .header h2 {
              font-size: 28px;
              font-weight: 800;
              color: #123628;
              margin: 4px 0;
            }
            .header p { font-size: 13px; color: #475569; margin: 0; font-weight: 600; }
            .badge {
              display: inline-block;
              background: #1C7D5A;
              color: #fff;
              padding: 4px 18px;
              border-radius: 999px;
              font-size: 15px;
              font-weight: 700;
              margin: 12px 0;
            }
            .meta {
              display: flex;
              justify-content: center;
              gap: 28px;
              font-size: 15px;
              font-weight: 700;
              background: #f0fdf4;
              border: 1px solid #bbf7d0;
              border-radius: 10px;
              padding: 10px 18px;
              margin-bottom: 24px;
            }
            .meta span { color: #1C7D5A; }
            .content { font-size: 15px; color: #1e293b; }
            .content img { max-width: 100%; border-radius: 8px; margin: 16px 0; }
            .content ul, .content ol { padding-left: 20px; }
            .footer {
              margin-top: 56px;
              text-align: center;
              font-size: 12px;
              color: #64748b;
              border-top: 1px solid #e2e8f0;
              padding-top: 14px;
            }
            @media print {
              html { background: #fff; }
              body { margin: 0; padding: 0; box-shadow: none; width: auto; min-height: auto; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <img src="${madrasaLogo}" alt="Logo" onerror="this.style.display='none'" />
            <h2>${madrasaName}</h2>
            <p>${madrasaAddress}</p>
            <div class="badge">ক্লাস সিলেবাস</div>
          </div>
          <div class="meta">
            <div>ক্লাস: <span>${className}</span></div>
            <div>বিষয়: <span>${subjectName}</span></div>
          </div>
          <div class="content">${syllabus.description || ""}</div>
          <div class="footer">প্রস্তুতির তারিখ: ${new Date().toLocaleDateString("bn-BD")}</div>
          <script>window.onload = function() { setTimeout(function() { window.print(); }, 400); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const stats = useMemo(() => {
    const activeCount = syllabuses.filter((s) => s.status === "active").length;
    const uniqueClasses = new Set(syllabuses.map((s) => s.class_id)).size;
    return {
      total: syllabuses.length,
      active: activeCount,
      classes: uniqueClasses,
    };
  }, [syllabuses]);

  const filteredSyllabuses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return syllabuses.filter((s) => {
      const className = getClassName(s.class_id).toLowerCase();
      const subjectName = getSubjectName(s.subject_id).toLowerCase();
      const preview = stripHtml(s.description).toLowerCase();
      const matchesSearch =
        !q || className.includes(q) || subjectName.includes(q) || preview.includes(q);
      const matchesClass = filterClassId ? s.class_id === filterClassId : true;
      const matchesSubject = filterSubjectId
        ? s.subject_id === filterSubjectId
        : true;
      return matchesSearch && matchesClass && matchesSubject;
    });
  }, [syllabuses, classes, subjects, searchTerm, filterClassId, filterSubjectId]);

  return (
    <div className="animate-in fade-in duration-500 space-y-4 min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 rounded-none md:rounded-3xl overflow-x-hidden px-4 sm:px-6 pb-8 font-bangla">
      <AcademicPageHeader
        rightAction={
          <button
            type="button"
            onClick={openAddModal}
            className="px-3.5 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#1C7D5A]/20 active:scale-95 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">নতুন সিলেবাস</span>
            <span className="sm:hidden">যোগ করুন</span>
          </button>
        }
      />

      {/* Compact KPI Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1">
        {[
          {
            label: "মোট সিলেবাস",
            value: toBanglaDigits(stats.total),
            icon: ClipboardList,
            color: "text-[#1C7D5A] dark:text-emerald-300",
            bg: "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20",
          },
          {
            label: "সক্রিয় সিলেবাস",
            value: toBanglaDigits(stats.active),
            icon: CheckCircle2,
            color: "text-emerald-600 dark:text-emerald-300",
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
          },
          {
            label: "ক্লাস কভার",
            value: toBanglaDigits(stats.classes),
            icon: LayoutGrid,
            color: "text-amber-600 dark:text-amber-300",
            bg: "bg-amber-50 dark:bg-amber-950/40",
          },
        ].map((stat, idx) => (
          <div
            key={idx}
            className="bg-surface border border-border rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-2 shadow-xs"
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

      {/* Search & Filter Bar */}
      <AcademicSearchFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="ক্লাস, বিষয় বা বিবরণ দিয়ে খুঁজুন..."
        filterLabel="ফিল্টার"
        isFiltered={Boolean(filterClassId || filterSubjectId)}
        activeCount={
          (filterClassId ? 1 : 0) + (filterSubjectId ? 1 : 0)
        }
        menuTitle="ক্লাস ও বিষয় ফিল্টার"
        menuWidthClass="w-72"
        onReset={() => {
          setFilterClassId("");
          setFilterSubjectId("");
        }}
      >
        {({ close }) => (
          <div className="p-1 space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-fg-muted block">
                ক্লাস
              </label>
              <select
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl text-xs sm:text-sm font-bold outline-none focus:border-[#1C7D5A] cursor-pointer"
              >
                <option value="">সকল ক্লাস</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-fg-muted block">
                বিষয়
              </label>
              <select
                value={filterSubjectId}
                onChange={(e) => setFilterSubjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl text-xs sm:text-sm font-bold outline-none focus:border-[#1C7D5A] cursor-pointer"
              >
                <option value="">সকল বিষয়</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={close}
              className="w-full py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold cursor-pointer active:scale-95 transition-all"
            >
              প্রয়োগ করুন
            </button>
          </div>
        )}
      </AcademicSearchFilterBar>

      {/* Syllabus Card Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
      ) : filteredSyllabuses.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
            <ClipboardList className="w-7 h-7" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-fg-main">
            কোনো সিলেবাস পাওয়া যায়নি
          </h3>
          <p className="text-xs text-fg-muted mt-1 max-w-xs">
            ক্লাস ও বিষয়ভিত্তিক সিলেবাস তৈরি করতে উপরের বাটনে ক্লিক করুন।
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 px-4 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            নতুন সিলেবাস যোগ করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredSyllabuses.map((syllabus) => {
            const preview = stripHtml(syllabus.description);
            return (
              <div
                key={syllabus._id}
                className="bg-surface border border-border hover:border-[#1C7D5A]/35 rounded-2xl p-4 flex flex-col gap-3 shadow-xs transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-fg-main truncate">
                        {getSubjectName(syllabus.subject_id)}
                      </h3>
                      <p className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 truncate">
                        {getClassName(syllabus.class_id)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      syllabus.status === "active"
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                        : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {syllabus.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                  </span>
                </div>

                <p className="text-xs text-fg-muted line-clamp-2 min-h-[2rem] leading-relaxed">
                  {preview || "কোনো সংক্ষিপ্ত বিবরণ দেওয়া হয়নি।"}
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-border/70 mt-auto">
                  <button
                    type="button"
                    onClick={() => openViewModal(syllabus)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>বিস্তারিত দেখুন</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownload(syllabus)}
                      className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#1C7D5A]/15 text-fg-muted hover:text-[#1C7D5A] flex items-center justify-center cursor-pointer transition-colors"
                      title="প্রিন্ট / ডাউনলোড"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(syllabus)}
                      className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center cursor-pointer transition-colors"
                      title="সম্পাদনা"
                    >
                      <SquarePen className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteModal(syllabus)}
                      className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer transition-colors"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          modalType === "add" ? "নতুন সিলেবাস যোগ করুন" : "সিলেবাস আপডেট করুন"
        }
        width="sm:max-w-2xl"
        centered
      >
        <form onSubmit={handleAction} className="space-y-4 font-bangla">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectInputField
              title="ক্লাস"
              required
              options={classes.map((c) => ({ value: c._id, label: c.name }))}
              value={formData.class_id}
              setValue={(val) => setFormData({ ...formData, class_id: val })}
            />
            <SelectInputField
              title="বিষয়"
              required
              options={subjects.map((s) => ({ value: s._id, label: s.name }))}
              value={formData.subject_id}
              setValue={(val) => setFormData({ ...formData, subject_id: val })}
            />
          </div>

          <RichTextEditor
            title="সিলেবাসের বিবরণ"
            value={formData.description}
            setValue={(val) => setFormData({ ...formData, description: val })}
            placeholder="সিলেবাসের বিস্তারিত লিখুন..."
          />

          <SelectInputField
            title="অবস্থা (Status)"
            required
            options={[
              { value: "active", label: "সক্রিয় (Active)" },
              { value: "inactive", label: "নিষ্ক্রিয় (Inactive)" },
            ]}
            value={formData.status}
            setValue={(val) => setFormData({ ...formData, status: val })}
          />

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-fg-muted hover:text-fg-main text-xs sm:text-sm font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-95"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{modalType === "add" ? "যোগ করুন" : "আপডেট করুন"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={isViewModalOpen && Boolean(selectedSyllabus)}
        onClose={() => setIsViewModalOpen(false)}
        title="সিলেবাসের বিস্তারিত"
        width="sm:max-w-3xl"
        centered
      >
        {selectedSyllabus && (
          <div className="space-y-4 font-bangla">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#1C7D5A]/[0.07] dark:bg-[#1C7D5A]/15 border border-[#1C7D5A]/15">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold text-[#123628] dark:text-emerald-200">
                  {getSubjectName(selectedSyllabus.subject_id)}
                </h4>
                <p className="text-xs font-bold text-[#1C7D5A] dark:text-emerald-300">
                  ক্লাস: {getClassName(selectedSyllabus.class_id)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownload(selectedSyllabus)}
                className="px-3.5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                প্রিন্ট / ডাউনলোড
              </button>
            </div>

            <div
              className="prose prose-sm dark:prose-invert max-w-none text-fg-main leading-relaxed p-1"
              dangerouslySetInnerHTML={{
                __html: selectedSyllabus.description || "<p>কোনো বিবরণ নেই।</p>",
              }}
            />
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        width="sm:max-w-md"
        centered
      >
        <div className="text-center space-y-4 font-bangla py-2">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-extrabold text-fg-main">
              মুছে ফেলার নিশ্চিতকরণ
            </h3>
            <p className="text-sm text-fg-muted">
              আপনি কি নিশ্চিতভাবে এই সিলেবাসটি মুছে ফেলতে চান?
            </p>
          </div>
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-fg-muted font-bold text-sm cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
              মুছে ফেলুন
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ClassSyllabus;
