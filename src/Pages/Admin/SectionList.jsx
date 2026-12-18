import { useState, useEffect, useMemo, forwardRef, useImperativeHandle } from "react";
import {
  Plus,
  Trash2,
  Shapes,
  SquarePen,
  CheckCircle2,
  LayoutGrid,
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

const SectionList = forwardRef(({ embedded = false }, ref) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sections, setSections] = useState([]);
  const [classes, setClasses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("add"); // "add" | "edit"
  const [selectedSection, setSelectedSection] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    class_id: "",
    status: "active",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sectionRes, classRes] = await Promise.all([
        axiosInstance.get("/v1/sections"),
        axiosInstance.get("/v1/classes"),
      ]);
      if (sectionRes.data.success) {
        setSections(sectionRes.data.data || []);
      }
      if (classRes?.data?.success) {
        setClasses(classRes.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching sections:", err);
      toast.error("সেকশন তথ্য লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setFormData({ name: "", class_id: "", status: "active" });
    setSelectedSection(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalType("add");
    setIsModalOpen(true);
  };

  const openEditModal = (sec) => {
    setSelectedSection(sec);
    setFormData({
      name: sec.name || "",
      class_id: sec.class_id?._id || sec.class_id || "",
      status: sec.status || "active",
    });
    setModalType("edit");
    setIsModalOpen(true);
  };

  const openDeleteModal = (sec) => {
    setSelectedSection(sec);
    setIsDeleteModalOpen(true);
  };

  const handleAction = async (e) => {
    e?.preventDefault();
    if (!formData.name?.trim()) {
      toast.error("সেকশনের নাম লিখুন");
      return;
    }
    setSaving(true);
    try {
      if (modalType === "add") {
        const response = await axiosInstance.post("/v1/sections", formData);
        if (response.data.success) {
          toast.success("নতুন সেকশন সফলভাবে যোগ করা হয়েছে!");
          fetchData();
        }
      } else {
        const response = await axiosInstance.put(
          `/v1/sections/${selectedSection._id}`,
          formData
        );
        if (response.data.success) {
          toast.success("সেকশনের তথ্য আপডেট করা হয়েছে!");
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
    if (!selectedSection) return;
    setDeleting(true);
    try {
      const response = await axiosInstance.delete(
        `/v1/sections/${selectedSection._id}`
      );
      if (response.data.success) {
        toast.success("সেকশন সফলভাবে মুছে ফেলা হয়েছে!");
        fetchData();
      }
      setIsDeleteModalOpen(false);
      setSelectedSection(null);
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("সেকশন মুছে ফেলা যায়নি");
    } finally {
      setDeleting(false);
    }
  };

  const getClassName = (sec) => {
    const classId = sec.class_id?._id || sec.class_id;
    return (
      sec.class_id?.name ||
      classes.find((c) => c._id === classId)?.name ||
      "—"
    );
  };

  const stats = useMemo(() => {
    const activeCount = sections.filter((s) => s.status === "active").length;
    const uniqueClassIds = new Set(
      sections.map((s) => s.class_id?._id || s.class_id).filter(Boolean)
    );
    return {
      total: sections.length,
      active: activeCount,
      linkedClasses: uniqueClassIds.size,
    };
  }, [sections]);

  const filteredSections = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sections.filter((sec) => {
      const matchesSearch = !q || sec.name?.toLowerCase().includes(q);
      const secClassId = sec.class_id?._id || sec.class_id || "";
      const matchesClass =
        classFilter === "all" || secClassId === classFilter;
      return matchesSearch && matchesClass;
    });
  }, [sections, searchTerm, classFilter]);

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
            label: "মোট সেকশন",
            value: toBanglaDigits(stats.total),
            icon: Shapes,
            color: "text-[#1C7D5A] dark:text-emerald-300",
            bg: "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20",
          },
          {
            label: "সক্রিয় সেকশন",
            value: toBanglaDigits(stats.active),
            icon: CheckCircle2,
            color: "text-emerald-600 dark:text-emerald-300",
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
          },
          {
            label: "সংযুক্ত ক্লাস",
            value: toBanglaDigits(stats.linkedClasses),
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

      {/* Search & Class Filter */}
      <AcademicSearchFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="সেকশনের নাম দিয়ে খুঁজুন..."
        filterLabel={
          classFilter === "all"
            ? "ফিল্টার"
            : classes.find((c) => c._id === classFilter)?.name || "ফিল্টার"
        }
        isFiltered={classFilter !== "all"}
        menuTitle="ক্লাস অনুযায়ী ফিল্টার"
        menuWidthClass="w-56"
        onReset={() => setClassFilter("all")}
        onAdd={openAddModal}
        addLabel="নতুন সেকশন"
      >
        {({ close }) => (
          <div className="space-y-0.5 max-h-60 overflow-y-auto pr-0.5">
            <button
              type="button"
              onClick={() => {
                setClassFilter("all");
                close();
              }}
              className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${classFilter === "all"
                ? "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300"
                : "text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
            >
              <span>সকল ক্লাস</span>
              {classFilter === "all" && <Check className="w-3.5 h-3.5 shrink-0" />}
            </button>
            {classes.map((c) => {
              const isSelected = classFilter === c._id;
              return (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => {
                    setClassFilter(c._id);
                    close();
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${isSelected
                    ? "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300"
                    : "text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                >
                  <span className="truncate">{c.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </AcademicSearchFilterBar>

      {/* Content */}
      <div className="bg-surface border border-border rounded-[4px] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-4 sm:p-6 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse"
              />
            ))}
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
              <Shapes className="w-7 h-7" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-fg-main">
              কোনো সেকশন পাওয়া যায়নি
            </h3>
            <p className="text-xs text-fg-muted mt-1 max-w-xs">
              নতুন সেকশন/শাখা তৈরি করতে উপরের বাটনে ক্লিক করুন।
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 px-4 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              নতুন সেকশন যোগ করুন
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-border">
              {filteredSections.map((sec, idx) => (
                <div
                  key={sec._id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center text-xs font-black shrink-0">
                      {toBanglaDigits(idx + 1)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-fg-main truncate">
                        {sec.name}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-[11px] font-medium text-fg-muted truncate">
                          ক্লাস: {getClassName(sec)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${sec.status === "active"
                            ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                            }`}
                        >
                          {sec.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(sec)}
                      className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center cursor-pointer active:scale-95"
                      title="সম্পাদনা"
                    >
                      <SquarePen className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteModal(sec)}
                      className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer active:scale-95"
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#1C7D5A]/[0.07] dark:bg-[#1C7D5A]/15 border-b border-border">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-extrabold text-[#123628] dark:text-emerald-200 w-20">
                      ক্রম
                    </th>
                    <th className="px-6 py-3.5 text-left text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      সেকশনের নাম
                    </th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-[#123628] dark:text-emerald-200">
                      ক্লাস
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
                  {filteredSections.map((sec, i) => (
                    <tr
                      key={sec._id}
                      className="hover:bg-[#1C7D5A]/[0.03] dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-6 py-3.5 text-sm font-bold text-fg-muted">
                        {toBanglaDigits(i + 1)}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                            <Shapes className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-extrabold text-fg-main">
                            {sec.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-fg-muted text-xs font-bold">
                          {getClassName(sec)}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${sec.status === "active"
                            ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60"
                            : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${sec.status === "active"
                              ? "bg-emerald-500"
                              : "bg-rose-500"
                              }`}
                          />
                          {sec.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(sec)}
                            className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center transition-colors cursor-pointer"
                            title="সম্পাদনা"
                          >
                            <SquarePen className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(sec)}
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          modalType === "add" ? "নতুন সেকশন যোগ করুন" : "সেকশনের তথ্য আপডেট করুন"
        }
        width="sm:max-w-lg"
        centered
      >
        <form onSubmit={handleAction} className="space-y-4 font-bangla">
          <InputField
            title="সেকশনের নাম"
            required
            placeholder="যেমন: ক শাখা, খ শাখা, Section A"
            value={formData.name}
            setValue={(val) => setFormData({ ...formData, name: val })}
          />
          <SelectInputField
            title="ক্লাস (ঐচ্ছিক)"
            value={formData.class_id}
            setValue={(val) => setFormData({ ...formData, class_id: val })}
            options={classes.map((c) => ({ value: c._id, label: c.name }))}
          />
          <SelectInputField
            title="অবস্থা (Status)"
            value={formData.status}
            setValue={(val) => setFormData({ ...formData, status: val })}
            options={[
              { value: "active", label: "সক্রিয় (Active)" },
              { value: "inactive", label: "নিষ্ক্রিয় (Inactive)" },
            ]}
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
              আপনি কি নিশ্চিতভাবে{" "}
              <span className="font-bold text-fg-main">
                "{selectedSection?.name}"
              </span>{" "}
              সেকশনটি মুছে ফেলতে চান?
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

SectionList.displayName = "SectionList";

export default SectionList;
