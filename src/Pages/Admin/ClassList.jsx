import { useState, useEffect, useMemo, forwardRef, useImperativeHandle } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Trash2,
  SquarePen,
  LayoutGrid,
  CheckCircle2,
  Users,
  BookOpen,
  Clock,
  AlertTriangle,
  Loader2,
  Shapes,
  Check,
} from "lucide-react";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import InputField from "../../components/InputField";
import SelectInputField from "../../components/SelectInputField";
import Modal from "../../components/Modal";
import AcademicPageHeader from "./Academic/AcademicPageHeader";
import AcademicSearchFilterBar from "./Academic/AcademicSearchFilterBar";
import { toBanglaDigits } from "./Academic/academicConstants";

const ClassList = forwardRef(({ embedded = false }, ref) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "inactive"
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sections, setSections] = useState([]);
  const [classes, setClasses] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("add"); // "add" | "edit"
  const [selectedClass, setSelectedClass] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    section_id: "",
    students: "",
    subjects: "",
    status: "active",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [classRes, sectionRes] = await Promise.all([
        axiosInstance.get("/v1/classes"),
        axiosInstance.get("/v1/sections"),
      ]);

      if (classRes.data.success) {
        setClasses(classRes.data.data || []);
      }
      if (sectionRes.data.success) {
        setSections(sectionRes.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("তথ্য লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      level: "Primary",
      section_id: "",
      students: "",
      subjects: "",
      status: "active",
    });
    setSelectedClass(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalType("add");
    setIsModalOpen(true);
  };

  const openEditModal = (cls) => {
    setSelectedClass(cls);
    setFormData({
      name: cls.name || "",
      section_id: cls.section_id || "",
      students: cls.students || "",
      subjects: cls.subjects || "",
      status: cls.status || "active",
    });
    setModalType("edit");
    setIsModalOpen(true);
  };

  const openDeleteModal = (cls) => {
    setSelectedClass(cls);
    setIsDeleteModalOpen(true);
  };

  const handleAction = async (e) => {
    e?.preventDefault();
    if (!formData.name?.trim()) {
      toast.error("ক্লাসের নাম লিখুন");
      return;
    }
    setSaving(true);
    try {
      if (modalType === "add") {
        const response = await axiosInstance.post("/v1/classes", formData);
        if (response.data.success) {
          toast.success("নতুন ক্লাস সফলভাবে যোগ করা হয়েছে!");
          fetchData();
        }
      } else {
        const response = await axiosInstance.put(
          `/v1/classes/${selectedClass._id}`,
          formData
        );
        if (response.data.success) {
          toast.success("ক্লাসের তথ্য আপডেট করা হয়েছে!");
          fetchData();
        }
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      console.error("Action error:", err);
      toast.error(err.response?.data?.message || "কাজটি সম্পন্ন করা যায়নি");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedClass) return;
    setDeleting(true);
    try {
      const response = await axiosInstance.delete(
        `/v1/classes/${selectedClass._id}`
      );
      if (response.data.success) {
        toast.success("ক্লাস সফলভাবে মুছে ফেলা হয়েছে!");
        fetchData();
      }
      setIsDeleteModalOpen(false);
      setSelectedClass(null);
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("ক্লাস মুছে ফেলা যায়নি");
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const activeCount = classes.filter((c) => c.status === "active").length;
    const totalStudents = classes.reduce(
      (sum, c) => sum + (Number(c.students) || 0),
      0
    );
    return {
      total: classes.length,
      active: activeCount,
      students: totalStudents,
    };
  }, [classes]);

  const filteredClasses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (Array.isArray(classes) ? classes : []).filter((c) => {
      const matchesSearch = !q || c.name?.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [classes, searchTerm, statusFilter]);

  const getSectionName = (sectionId) =>
    sections.find((s) => s._id === sectionId)?.name || "—";

  useImperativeHandle(ref, () => ({
    openAdd: () => openAddModal(),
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
            label: "মোট ক্লাস",
            value: toBanglaDigits(stats.total),
            icon: LayoutGrid,
            color: "text-[#1C7D5A] dark:text-emerald-300",
            bg: "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20",
          },
          {
            label: "সক্রিয় ক্লাস",
            value: toBanglaDigits(stats.active),
            icon: CheckCircle2,
            color: "text-emerald-600 dark:text-emerald-300",
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
          },
          {
            label: "মোট শিক্ষার্থী",
            value: toBanglaDigits(stats.students),
            icon: Users,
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

      {/* Search & Status Filter */}
      <AcademicSearchFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="ক্লাসের নাম দিয়ে খুঁজুন..."
        filterLabel={
          statusFilter === "active"
            ? "সক্রিয়"
            : statusFilter === "inactive"
              ? "নিষ্ক্রিয়"
              : "ফিল্টার"
        }
        isFiltered={statusFilter !== "all"}
        menuTitle="অবস্থা অনুযায়ী ফিল্টার"
        menuWidthClass="w-44"
        onReset={() => setStatusFilter("all")}
        onAdd={openAddModal}
        addLabel="নতুন ক্লাস"
      >
        {({ close }) => (
          <div className="space-y-0.5">
            {[
              { key: "all", label: "সব ক্লাস", dot: "bg-slate-400" },
              { key: "active", label: "সক্রিয়", dot: "bg-emerald-500" },
              { key: "inactive", label: "নিষ্ক্রিয়", dot: "bg-rose-500" },
            ].map((opt) => {
              const isSelected = statusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.key);
                    close();
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${isSelected
                    ? "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300"
                    : "text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                    {opt.label}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </AcademicSearchFilterBar>

      {/* Content Card */}
      <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-4 sm:p-6 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
              />
            ))}
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
              <LayoutGrid className="w-7 h-7" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-fg-main">
              কোনো ক্লাস পাওয়া যায়নি
            </h3>
            <p className="text-xs text-fg-muted mt-1 max-w-xs">
              নতুন ক্লাস/জামাত যোগ করতে উপরের "নতুন ক্লাস" বাটনে ক্লিক করুন।
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 px-4 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              নতুন ক্লাস যোগ করুন
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-border">
              {filteredClasses.map((cls) => (
                <div key={cls._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <LayoutGrid className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(cls)}
                          className="text-sm font-extrabold text-fg-main hover:text-[#1C7D5A] truncate block cursor-pointer text-left"
                        >
                          {cls.name}
                        </button>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] font-medium text-fg-muted">
                          <span className="inline-flex items-center gap-1">
                            <Shapes className="w-3 h-3" />
                            {getSectionName(cls.section_id)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${cls.status === "active"
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60"
                        : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60"
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${cls.status === "active"
                          ? "bg-emerald-500"
                          : "bg-rose-500"
                          }`}
                      />
                      {cls.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-border/70">
                    <div className="flex items-center gap-3 text-xs font-bold text-fg-muted">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#1C7D5A]" />
                        {toBanglaDigits(cls.students || 0)} জন
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                        {toBanglaDigits(cls.subjects || 0)} টি বিষয়
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        to="/admin/academic/schedule/class"
                        className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-fg-muted hover:text-[#1C7D5A] flex items-center justify-center"
                        title="ক্লাস রুটিন"
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditModal(cls)}
                        className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center cursor-pointer active:scale-95"
                        title="সম্পাদনা"
                      >
                        <SquarePen className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(cls)}
                        className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer active:scale-95"
                        title="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#1C7D5A]/[0.07] dark:bg-[#1C7D5A]/15 border-b border-border">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      ক্লাসের নাম
                    </th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      সেকশন
                    </th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      শিক্ষার্থী
                    </th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      বিষয়
                    </th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      অবস্থা
                    </th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      অ্যাকশন
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredClasses.map((cls) => (
                    <tr
                      key={cls._id}
                      className="group hover:bg-[#1C7D5A]/[0.03] dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                            <LayoutGrid className="w-4 h-4" />
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditModal(cls)}
                            className="text-sm font-extrabold text-fg-main hover:text-[#1C7D5A] transition-colors cursor-pointer text-left"
                          >
                            {cls.name}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-fg-muted text-xs font-bold">
                          {getSectionName(cls.section_id)}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className="text-sm font-bold text-fg-main">
                          {toBanglaDigits(cls.students || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className="text-sm font-bold text-fg-main">
                          {toBanglaDigits(cls.subjects || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${cls.status === "active"
                            ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60"
                            : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${cls.status === "active"
                              ? "bg-emerald-500"
                              : "bg-rose-500"
                              }`}
                          />
                          {cls.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            to="/admin/academic/schedule/class"
                            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#1C7D5A]/10 text-fg-muted hover:text-[#1C7D5A] flex items-center justify-center transition-colors"
                            title="ক্লাস রুটিন দেখুন"
                          >
                            <Clock className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(cls)}
                            className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center transition-colors cursor-pointer"
                            title="সম্পাদনা"
                          >
                            <SquarePen className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(cls)}
                            className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                            title="মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Modal (native bottom-sheet on mobile) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalType === "add" ? "নতুন ক্লাস যোগ করুন" : "ক্লাসের তথ্য আপডেট করুন"}
        width="sm:max-w-lg"
        centered
      >
        <form onSubmit={handleAction} className="space-y-4 font-bangla">
          <InputField
            title="ক্লাসের নাম"
            required
            placeholder="যেমন: হিফজ, নাজেরা, ইবতেদায়ী ১ম শ্রেণি"
            value={formData.name}
            setValue={(val) => setFormData({ ...formData, name: val })}
          />

          <SelectInputField
            title="সেকশন"
            options={sections.map((s) => ({ value: s._id, label: s.name }))}
            value={formData.section_id}
            setValue={(val) => setFormData({ ...formData, section_id: val })}
          />

          <div className="grid grid-cols-2 gap-3">
            <InputField
              title="শিক্ষার্থী সংখ্যা"
              placeholder="0"
              type="number"
              value={formData.students}
              setValue={(val) =>
                setFormData({ ...formData, students: parseInt(val) || 0 })
              }
            />
            <InputField
              title="বিষয় সংখ্যা"
              placeholder="0"
              type="number"
              value={formData.subjects}
              setValue={(val) =>
                setFormData({ ...formData, subjects: parseInt(val) || 0 })
              }
            />
          </div>

          <SelectInputField
            title="অবস্থা (Status)"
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
              className="px-4 py-2.5 rounded-[4px] bg-slate-100 dark:bg-slate-800 text-fg-muted hover:text-fg-main text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-[4px] bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-all active:scale-95"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{modalType === "add" ? "যোগ করুন" : "আপডেট করুন"}</span>
            </button>
          </div>
        </form>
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
              আপনি কি নিশ্চিতভাবে{" "}
              <span className="font-bold text-fg-main">
                "{selectedClass?.name}"
              </span>{" "}
              ক্লাসটি মুছে ফেলতে চান?
            </p>
          </div>
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              className="flex-1 py-2.5 rounded-[4px] bg-slate-100 dark:bg-slate-800 text-fg-muted font-bold text-sm cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="flex-1 py-2.5 rounded-[4px] bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
              মুছে ফেলুন
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
});

ClassList.displayName = "ClassList";

export default ClassList;
