import { useState, useEffect, useMemo, forwardRef, useImperativeHandle } from "react";
import {
  Plus,
  BookOpen,
  Trash2,
  SquarePen,
  CheckCircle2,
  Hash,
  AlertTriangle,
  Loader2,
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

const SubjectTypeList = forwardRef(({ embedded = false }, ref) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("add"); // "add" | "edit"
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    status: "active",
  });

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: "",
  });

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (filters.status) params.append("status", filters.status);

      const response = await axiosInstance.get(
        `/subject-types/v1?${params.toString()}`
      );
      if (response.data.success) {
        setSubjects(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching subject types:", err);
      toast.error("বিষয়ের তালিকা লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, [searchTerm, filters]);

  const resetForm = () => {
    setFormData({
      name: "",
      code: "",
      status: "active",
    });
    setSelectedSubject(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalType("add");
    setIsModalOpen(true);
  };

  const openEditModal = (subject) => {
    setSelectedSubject(subject);
    setFormData({
      name: subject.name || "",
      code: subject.code || "",
      status: subject.status || "active",
    });
    setModalType("edit");
    setIsModalOpen(true);
  };

  const openDeleteModal = (subject) => {
    setSelectedSubject(subject);
    setIsDeleteModalOpen(true);
  };

  const handleAction = async (e) => {
    e?.preventDefault();
    if (!formData.name?.trim()) {
      toast.error("বিষয়ের নাম লিখুন");
      return;
    }
    setSaving(true);
    try {
      if (modalType === "add") {
        const response = await axiosInstance.post("/subject-types/v1", formData);
        if (response.data.success) {
          toast.success("নতুন বিষয় সফলভাবে যোগ করা হয়েছে!");
          fetchSubjects();
        }
      } else {
        const response = await axiosInstance.put(
          `/subject-types/v1/${selectedSubject._id}`,
          formData
        );
        if (response.data.success) {
          toast.success("বিষয়ের তথ্য আপডেট করা হয়েছে!");
          fetchSubjects();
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
    if (!selectedSubject) return;
    setDeleting(true);
    try {
      const response = await axiosInstance.delete(
        `/subject-types/v1/${selectedSubject._id}`
      );
      if (response.data.success) {
        toast.success("বিষয়টি সফলভাবে মুছে ফেলা হয়েছে!");
        fetchSubjects();
      }
      setIsDeleteModalOpen(false);
      setSelectedSubject(null);
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("বিষয়টি মুছে ফেলা যায়নি");
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const activeCount = subjects.filter((s) => s.status === "active").length;
    return {
      total: subjects.length,
      active: activeCount,
      inactive: subjects.length - activeCount,
    };
  }, [subjects]);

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
            label: "মোট বিষয়",
            value: toBanglaDigits(stats.total),
            icon: BookOpen,
            color: "text-[#1C7D5A] dark:text-emerald-300",
            bg: "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20",
          },
          {
            label: "সক্রিয় বিষয়",
            value: toBanglaDigits(stats.active),
            icon: CheckCircle2,
            color: "text-emerald-600 dark:text-emerald-300",
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
          },
          {
            label: "নিষ্ক্রিয়",
            value: toBanglaDigits(stats.inactive),
            icon: Hash,
            color: "text-rose-600 dark:text-rose-300",
            bg: "bg-rose-50 dark:bg-rose-950/40",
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
        placeholder="বিষয়ের নাম বা কোড দিয়ে খুঁজুন..."
        filterLabel={
          filters.status === "active"
            ? "সক্রিয়"
            : filters.status === "inactive"
              ? "নিষ্ক্রিয়"
              : "ফিল্টার"
        }
        isFiltered={Boolean(filters.status)}
        menuTitle="অবস্থা অনুযায়ী ফিল্টার"
        menuWidthClass="w-44"
        onReset={() => setFilters({ status: "" })}
        onAdd={openAddModal}
        addLabel="নতুন বিষয়"
      >
        {({ close }) => (
          <div className="space-y-0.5">
            {[
              { key: "", label: "সব বিষয়", dot: "bg-slate-400" },
              { key: "active", label: "সক্রিয়", dot: "bg-emerald-500" },
              { key: "inactive", label: "নিষ্ক্রিয়", dot: "bg-rose-500" },
            ].map((opt) => {
              const isSelected = filters.status === opt.key;
              return (
                <button
                  key={opt.key || "all"}
                  type="button"
                  onClick={() => {
                    setFilters({ status: opt.key });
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

      {/* Subject Grid / Empty State */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
            <BookOpen className="w-7 h-7" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-fg-main">
            কোনো বিষয় পাওয়া যায়নি
          </h3>
          <p className="text-xs text-fg-muted mt-1 max-w-xs">
            মাদ্রাসার কিতাব বা বিষয়ের মাস্টার তালিকা তৈরি করতে নতুন বিষয় যোগ করুন।
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 px-4 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            নতুন বিষয় যোগ করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {subjects.map((sub) => (
            <div
              key={sub._id}
              className="group bg-surface border border-border hover:border-[#1C7D5A]/35 rounded-[4px] p-4 flex items-center justify-between gap-3 transition-all shadow-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-fg-main truncate">
                    {sub.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-fg-muted text-[10px] font-mono font-bold">
                      {sub.code || "—"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${sub.status === "active"
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                        : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${sub.status === "active"
                          ? "bg-emerald-500"
                          : "bg-rose-500"
                          }`}
                      />
                      {sub.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(sub)}
                  className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                  title="সম্পাদনা"
                >
                  <SquarePen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openDeleteModal(sub)}
                  className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                  title="মুছুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          modalType === "add" ? "নতুন বিষয় যোগ করুন" : "বিষয়ের তথ্য আপডেট করুন"
        }
        width="sm:max-w-lg"
        centered
      >
        <form onSubmit={handleAction} className="space-y-4 font-bangla">
          <InputField
            title="বিষয়ের / কিতাবের নাম"
            required
            placeholder="যেমন: কুরআন মাজীদ, আরবি ব্যাকরণ, বাংলা"
            value={formData.name}
            setValue={(val) => setFormData({ ...formData, name: val })}
          />
          <InputField
            title="বিষয় কোড"
            placeholder="যেমন: ARB-101, QRN-01"
            value={formData.code}
            setValue={(val) => setFormData({ ...formData, code: val })}
          />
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
              className="px-4 py-2.5 rounded-[4px] bg-slate-100 dark:bg-slate-800 text-fg-muted hover:text-fg-main text-xs sm:text-sm font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-[4px] bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-95"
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
              আপনি কি{" "}
              <span className="font-bold text-fg-main">
                "{selectedSubject?.name}"
              </span>{" "}
              বিষয়টি মুছে ফেলতে চান?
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

SubjectTypeList.displayName = "SubjectTypeList";

export default SubjectTypeList;
