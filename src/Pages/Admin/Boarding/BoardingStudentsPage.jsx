import { useState, useEffect, useCallback, useMemo } from "react";
import {
  UserPlus,
  Search,
  Edit2,
  Trash2,
  X,
  Check,
  Loader2,
  Users,
  UtensilsCrossed,
  ShoppingBag,
  Wallet,
  Download,
  SlidersHorizontal,
  Sunrise,
  Sun,
  Moon,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../../api/axiosInstance";
import endpoints from "../../../api/endpoints";
import boardingService from "../../../services/boardingService";
import {
  MEAL_PLANS,
  RESIDENTIAL_BADGE,
  formatCurrency,
  getTodayDateStr,
  toBanglaDigits,
} from "./boardingConstants";
import BoardingPageHeader from "./BoardingPageHeader";
import BoardingKpiCards from "./BoardingKpiCards";

const csvEscape = (value) => {
  const str = String(value ?? "");
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name || "ছ").slice(0, 2).toUpperCase();
};

const StudentAvatar = ({ src, name, size = "md" }) => {
  const [failedSrc, setFailedSrc] = useState("");
  const failed = Boolean(src) && failedSrc === src;
  const boxCls = size === "sm" ? "w-9 h-9" : "w-10 h-10";

  return (
    <div
      className={`${boxCls} rounded-xl bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 border border-[#1C7D5A]/15 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-extrabold text-xs shrink-0 overflow-hidden select-none`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name || "ছাত্র"}
          onError={() => setFailedSrc(src)}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};

const resolveStudentPhoto = (st, photoMap) => {
  const sid = String(st?.student_id?._id || st?.student_id || "");
  return (
    st?.photo ||
    st?.student_photo ||
    st?.avatar ||
    st?.image ||
    st?.student?.photo ||
    st?.student_id?.photo ||
    (sid ? photoMap[sid] : "") ||
    (st?.student_code ? photoMap[`code:${st.student_code}`] : "") ||
    ""
  );
};

const RESIDENTIAL_PILLS = [
  { key: "all", label: "সব ধরন" },
  { key: "Residential", label: "আবাসিক" },
  { key: "Non-Residential", label: "অনাবাসিক" },
  { key: "Lillah", label: "লিল্লাহ / ফ্রি" },
];

const BoardingStudentsPage = () => {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [residentialFilter, setResidentialFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [apiClasses, setApiClasses] = useState([]);
  const [seenClasses, setSeenClasses] = useState([]);
  const [studentPhotos, setStudentPhotos] = useState({});
  const [showFilters, setShowFilters] = useState(false);

  // Add Student Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [admissionStudents, setAdmissionStudents] = useState([]);
  const [loadingAdmission, setLoadingAdmission] = useState(false);
  const [admissionFilter, setAdmissionFilter] = useState("not-enrolled");
  const [admissionSearch, setAdmissionSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [enrollForm, setEnrollForm] = useState({
    residential_type: "Residential",
    meal_plan_id: "full_3_meals",
    monthly_fee: 3500,
    waiver_percent: 0,
    billing_mode: "Fixed",
  });
  const [submittingEnroll, setSubmittingEnroll] = useState(false);

  // Edit Modal
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(endpoints.common.classes)
      .then((res) => {
        if (active && res.data?.success && Array.isArray(res.data.data)) {
          setApiClasses(res.data.data.map((c) => c.name).filter(Boolean));
        }
      })
      .catch(() => {
        // Fallback to classes present in boarding student rows
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(endpoints.teacher.students, { params: { limit: 1000 } })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        const map = {};
        list.forEach((s) => {
          const photo = s?.photo || s?.avatar || s?.image;
          if (!photo) return;
          const id = String(s?._id || s?.id || "");
          if (id) map[id] = photo;
          if (s?.student_code) map[`code:${s.student_code}`] = photo;
        });
        setStudentPhotos(map);
      })
      .catch(() => {
        // Silent fallback to initials when student photo list isn't available
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchBoardingStudents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await boardingService.getBoardingStudents({
        residential_type: residentialFilter,
        status: statusFilter,
        class_name: classFilter,
        search: searchTerm,
      });
      if (res.success) {
        const list = res.data || [];
        setStudents(list);
        const fetchedClasses = list.map((s) => s.class_name).filter(Boolean);
        if (fetchedClasses.length > 0) {
          setSeenClasses((prev) => Array.from(new Set([...prev, ...fetchedClasses])));
        }
      }
    } catch {
      toast.error("বোর্ডিং ছাত্র তালিকা লোড ব্যর্থ হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [residentialFilter, statusFilter, classFilter, searchTerm]);

  const classOptions = useMemo(() => {
    const names = new Set([...apiClasses, ...seenClasses]);
    return Array.from(names).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [apiClasses, seenClasses]);

  const handleExportCSV = () => {
    if (students.length === 0) {
      toast.error("ডাউনলোড করার মতো কোনো রেকর্ড পাওয়া যায়নি");
      return;
    }

    const headers = [
      "ক্রম",
      "আইডি",
      "ছাত্রের নাম",
      "শ্রেণি",
      "শাখা",
      "রোল",
      "অভিভাবকের মোবাইল",
      "আবাসিক ধরন",
      "মিল প্যাকেজ",
      "বরাদ্দকৃত বেলা",
      "বিলিং মোড",
      "মাসিক ফি",
      "ছাড় (%)",
      "নিট প্রদেয়",
      "স্ট্যাটাস",
    ];

    const rows = students.map((st, idx) => {
      const badgeLabel = RESIDENTIAL_BADGE[st.residential_type]?.label || st.residential_type || "";
      const mealsLabel = [
        st.allowed_meals?.breakfast ? "সকাল" : null,
        st.allowed_meals?.lunch ? "দুপুর" : null,
        st.allowed_meals?.dinner ? "রাত" : null,
      ]
        .filter(Boolean)
        .join(" • ");
      const billingLabel = st.billing_mode === "MealRate" ? "মিল-রেট" : "ফিক্সড";
      const statusLabel = st.status === "Active" ? "সক্রিয়" : "নিষ্ক্রিয়";

      return [
        idx + 1,
        st.student_code || "",
        st.student_name || "",
        st.class_name || "N/A",
        st.section_name || "",
        st.roll_number || "",
        st.guardian_contact || "",
        badgeLabel,
        st.meal_plan_name || "",
        mealsLabel,
        billingLabel,
        st.monthly_fee ?? 0,
        st.waiver_percent ?? 0,
        st.net_monthly_fee ?? 0,
        statusLabel,
      ];
    });

    const csvContent =
      "\uFEFF" +
      [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeClass =
      classFilter === "all" ? "" : `-${classFilter.replace(/[^\w\u0980-\u09FF-]+/g, "_")}`;
    link.href = url;
    link.setAttribute("download", `boarding-students-${getTodayDateStr()}${safeClass}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV রেকর্ড ডাউনলোড হয়েছে");
  };

  const fetchAdmissionStudents = useCallback(async () => {
    if (!isAddModalOpen) return;
    try {
      setLoadingAdmission(true);
      const res = await boardingService.getAdmissionStudents({
        residential_filter: admissionFilter,
        search: admissionSearch,
      });
      if (res.success) setAdmissionStudents(res.data || []);
    } catch {
      toast.error("অ্যাডমিশন ছাত্র তালিকা আনতে সমস্যা হয়েছে");
    } finally {
      setLoadingAdmission(false);
    }
  }, [isAddModalOpen, admissionFilter, admissionSearch]);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await boardingService.getDashboard(getTodayDateStr());
      if (res.success) setDashboard(res.data);
    } catch {
      // Non-blocking KPI refresh
    }
  }, []);

  useEffect(() => {
    fetchBoardingStudents();
  }, [fetchBoardingStudents]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchAdmissionStudents();
  }, [fetchAdmissionStudents]);

  const handlePlanChange = (planId, isEdit = false) => {
    const plan = MEAL_PLANS.find((p) => p.id === planId) || MEAL_PLANS[0];
    if (isEdit) {
      setEditForm((prev) => ({
        ...prev,
        meal_plan_id: planId,
        meal_plan_name: plan.name,
        allowed_meals: { ...plan.allowed_meals },
        monthly_fee: planId === "lillah_free" ? 0 : prev.monthly_fee || plan.default_fee,
        waiver_percent: planId === "lillah_free" ? 100 : prev.waiver_percent,
        residential_type: planId === "lillah_free" ? "Lillah" : prev.residential_type,
      }));
    } else {
      setEnrollForm((prev) => ({
        ...prev,
        meal_plan_id: planId,
        monthly_fee: plan.default_fee,
        waiver_percent: planId === "lillah_free" ? 100 : 0,
        residential_type: planId === "lillah_free" ? "Lillah" : prev.residential_type,
      }));
    }
  };

  const handleResidentialChange = (type, isEdit = false) => {
    if (isEdit) {
      setEditForm((prev) => ({
        ...prev,
        residential_type: type,
        ...(type === "Lillah"
          ? { meal_plan_id: "lillah_free", monthly_fee: 0, waiver_percent: 100 }
          : {}),
      }));
    } else {
      setEnrollForm((prev) => ({
        ...prev,
        residential_type: type,
        ...(type === "Lillah"
          ? { meal_plan_id: "lillah_free", monthly_fee: 0, waiver_percent: 100 }
          : type === "Non-Residential"
            ? { meal_plan_id: "daycare_lunch", monthly_fee: 1500, waiver_percent: 0 }
            : { meal_plan_id: "full_3_meals", monthly_fee: 3500, waiver_percent: 0 }),
      }));
    }
  };

  const toggleSelectStudent = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkEnroll = async () => {
    if (selectedIds.length === 0) return toast.error("কমপক্ষে একজন ছাত্র নির্বাচন করুন");
    try {
      setSubmittingEnroll(true);
      await boardingService.bulkEnrollStudents({
        student_ids: selectedIds,
        residential_type: enrollForm.residential_type,
        meal_plan_id: enrollForm.meal_plan_id,
        monthly_fee: Number(enrollForm.monthly_fee) || 0,
        waiver_percent: Number(enrollForm.waiver_percent) || 0,
        billing_mode: enrollForm.billing_mode,
      });
      toast.success(`${toBanglaDigits(selectedIds.length)} জন ছাত্র বোর্ডিংয়ে যুক্ত হয়েছে`);
      setSelectedIds([]);
      setIsAddModalOpen(false);
      fetchBoardingStudents();
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || "ছাত্র যুক্ত করতে সমস্যা হয়েছে");
    } finally {
      setSubmittingEnroll(false);
    }
  };

  const openEditModal = (st) => {
    setEditingStudent(st);
    setEditForm({
      residential_type: st.residential_type,
      meal_plan_id: st.meal_plan_id,
      meal_plan_name: st.meal_plan_name,
      allowed_meals: { ...(st.allowed_meals || { breakfast: true, lunch: true, dinner: true }) },
      monthly_fee: st.monthly_fee ?? 0,
      waiver_percent: st.waiver_percent ?? 0,
      billing_mode: st.billing_mode || "Fixed",
      status: st.status || "Active",
      note: st.note || "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent || !editForm) return;
    try {
      setSavingEdit(true);
      await boardingService.updateBoardingStudent(editingStudent._id, editForm);
      toast.success("ছাত্রের বোর্ডিং প্যাকেজ আপডেট হয়েছে");
      setEditingStudent(null);
      fetchBoardingStudents();
      fetchDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || "আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteStudent = async (st) => {
    if (!window.confirm(`আপনি কি "${st.student_name}" কে বোর্ডিং তালিকা থেকে সরাতে চান?`)) return;
    try {
      await boardingService.deleteBoardingStudent(st._id);
      toast.success("বোর্ডিং তালিকা থেকে সরানো হয়েছে");
      fetchBoardingStudents();
      fetchDashboard();
    } catch {
      toast.error("মুছতে সমস্যা হয়েছে");
    }
  };

  const previewNetFee =
    enrollForm.residential_type === "Lillah" || enrollForm.meal_plan_id === "lillah_free"
      ? 0
      : Math.max(
        0,
        Math.round(
          (Number(enrollForm.monthly_fee) || 0) *
          (1 - (Number(enrollForm.waiver_percent) || 0) / 100)
        )
      );

  const editPreviewNetFee =
    editForm?.residential_type === "Lillah" || editForm?.meal_plan_id === "lillah_free"
      ? 0
      : Math.max(
        0,
        Math.round(
          (Number(editForm?.monthly_fee) || 0) *
          (1 - (Number(editForm?.waiver_percent) || 0) / 100)
        )
      );

  const mealsToday = dashboard?.mealsToday || { breakfast: 0, lunch: 0, dinner: 0, total: 0 };
  const studentsSummary = dashboard?.studentsSummary || {
    total: 0,
    residential: 0,
    nonResidential: 0,
    lillah: 0,
  };
  const monthlyFinance = dashboard?.monthlyFinance || {
    collected: 0,
    bazarExpense: 0,
    balance: 0,
    mealRate: 0,
  };

  const kpiCards = [
    {
      title: "মোট বোর্ডিং ছাত্র",
      value: `${toBanglaDigits(studentsSummary.total)} জন`,

      icon: Users,
      color: "text-sky-600 dark:text-sky-300",
      bg: "bg-sky-500/10",
    },
    {
      title: "আজকের মোট মিল",
      value: `${toBanglaDigits(mealsToday.total)} বেলা`,

      icon: UtensilsCrossed,
      color: "text-[#1C7D5A] dark:text-emerald-300",
      bg: "bg-[#1C7D5A]/10",
    },
    {
      title: "আজকের বাজার ও মিল রেট",
      value: formatCurrency(dashboard?.todayBazarCost || 0),
      icon: ShoppingBag,
      color: "text-amber-600 dark:text-amber-300",
      bg: "bg-amber-500/10",
    },
    {
      title: "চলতি মাসের ব্যালেন্স",
      value: formatCurrency(monthlyFinance.balance),

      icon: Wallet,
      color:
        monthlyFinance.balance >= 0
          ? "text-emerald-600 dark:text-emerald-300"
          : "text-rose-600 dark:text-rose-300",
      bg: monthlyFinance.balance >= 0 ? "bg-emerald-500/10" : "bg-rose-500/10",
    },
  ];

  const hasNonDefaultFilter =
    classFilter !== "all" ||
    residentialFilter !== "all" ||
    statusFilter !== "all";

  const hasFilters = searchTerm.trim() !== "" || hasNonDefaultFilter;

  const resetFilters = () => {
    setSearchTerm("");
    setClassFilter("all");
    setResidentialFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="space-y-4 sm:space-y-5 font-bangla animate-in fade-in duration-300 pb-10">
      <BoardingPageHeader
        title="বোর্ডিং ছাত্র ও মিল প্যাকেজ"
        subtitle="অ্যাডমিশন ডাটাবেস থেকে আবাসিক/অনাবাসিক ফিল্টার, মিল প্যাকেজ এবং ওয়েভার সেটআপ"
        icon={Users}
        rightActions={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-3.5 sm:px-4 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>নতুন ছাত্র যুক্ত করুন</span>
          </button>
        }
      />

      {/* 4 Top KPI Summary Cards */}
      <BoardingKpiCards cards={kpiCards} />

      {/* Inline Search + Filter + Export Bar */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          {/* Pill Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ছাত্রের নাম, রোল বা আইডি দিয়ে খুঁজুন..."
              className="w-full h-11 pl-10 pr-8 text-xs sm:text-sm font-semibold border border-border bg-surface text-fg-main placeholder:text-fg-muted/60 rounded-full shadow-xs focus:outline-none focus:border-[#1C7D5A] transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="অনুসন্ধান মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center text-fg-muted cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Toggle Button */}
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
            className={`relative h-11 px-3 sm:px-4 rounded-[4px] border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0 shadow-xs ${showFilters || hasNonDefaultFilter
              ? "bg-[#123628] dark:bg-[#1C7D5A] text-white border-transparent"
              : "bg-surface border-border text-fg-main hover:border-[#1C7D5A]/45"
              }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>ফিল্টার</span>
            {hasNonDefaultFilter && (
              <span className="w-2 h-2 rounded-full bg-[#EAB33C] shrink-0" />
            )}
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={loading || students.length === 0}
            aria-label="CSV ডাউনলোড"
            className="h-11 px-3 sm:px-4 rounded-[4px] bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">এক্সপোর্ট</span>
            <span className="hidden sm:inline">CSV ডাউনলোড</span>
          </button>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-1 duration-150">
            {/* Residential Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {RESIDENTIAL_PILLS.map((pill) => {
                const active = residentialFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setResidentialFilter(pill.key)}
                    className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${active
                      ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                      : "bg-background text-fg-muted border-border hover:text-fg-main hover:border-[#1C7D5A]/40"
                      }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* Class + Status Selects + Reset & Count */}
            <div className="pt-2.5 border-t border-border flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  aria-label="শ্রেণি ফিল্টার"
                  className="h-9 px-3 text-xs font-bold border border-border rounded-xl bg-background text-fg-main focus:outline-none focus:border-[#1C7D5A] cursor-pointer"
                >
                  <option value="all">সকল শ্রেণি</option>
                  {classOptions.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="স্ট্যাটাস ফিল্টার"
                  className="h-9 px-3 text-xs font-bold border border-border rounded-xl bg-background text-fg-main focus:outline-none focus:border-[#1C7D5A] cursor-pointer"
                >
                  <option value="all">সকল স্ট্যাটাস</option>
                  <option value="Active">সক্রিয়</option>
                  <option value="Inactive">নিষ্ক্রিয়</option>
                </select>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-8 px-2.5 rounded-lg text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A]/10 cursor-pointer"
                  >
                    ফিল্টার রিসেট
                  </button>
                )}
                <span className="text-xs font-bold text-fg-muted tabular-nums">
                  মোট {toBanglaDigits(students.length)} জন ছাত্র
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Content: Skeleton / Empty / Mobile Cards / Desktop Table */}
      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-surface border border-border rounded-2xl p-4 animate-pulse flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200/80 dark:bg-slate-700/60" />
                <div className="space-y-1.5">
                  <div className="w-36 h-3.5 rounded bg-slate-200/80 dark:bg-slate-700/60" />
                  <div className="w-28 h-2.5 rounded bg-slate-200/60 dark:bg-slate-700/40" />
                </div>
              </div>
              <div className="w-20 h-7 rounded-lg bg-slate-200/70 dark:bg-slate-700/50" />
            </div>
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-14 px-6 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-fg-main">
            {hasFilters
              ? "ফিল্টার অনুযায়ী কোনো ছাত্র পাওয়া যায়নি"
              : "এখনো কোনো ছাত্র বোর্ডিংয়ে যুক্ত করা হয়নি"}
          </h3>
          <p className="text-xs sm:text-sm text-fg-muted max-w-sm mx-auto">
            {hasFilters
              ? "অন্য ফিল্টার চেষ্টা করুন অথবা ফিল্টার রিসেট করুন।"
              : "অ্যাডমিশন ডাটাবেস থেকে আবাসিক বা অনাবাসিক ছাত্র যুক্ত করে মিল প্যাকেজ সেট করুন।"}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>নতুন ছাত্র যুক্ত করুন</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Cards (< lg) */}
          <div className="lg:hidden space-y-2.5">
            {students.map((st) => {
              const badge =
                RESIDENTIAL_BADGE[st.residential_type] || RESIDENTIAL_BADGE.Residential;
              const activeMeals = [
                st.allowed_meals?.breakfast ? "সকাল" : null,
                st.allowed_meals?.lunch ? "দুপুর" : null,
                st.allowed_meals?.dinner ? "রাত" : null,
              ]
                .filter(Boolean)
                .join(" • ");

              return (
                <article
                  key={st._id}
                  className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <StudentAvatar
                        src={resolveStudentPhoto(st, studentPhotos)}
                        name={st.student_name}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-extrabold text-fg-main truncate">
                            {st.student_name}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-fg-muted mt-0.5">
                          {st.class_name}
                          {st.roll_number ? ` • রোল: ${toBanglaDigits(st.roll_number)}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(st)}
                        aria-label={`${st.student_name} এডিট`}
                        className="w-8 h-8 rounded-lg border border-border bg-background text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/50 flex items-center justify-center cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(st)}
                        aria-label={`${st.student_name} মুছুন`}
                        className="w-8 h-8 rounded-lg border border-border bg-background text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-background/60 p-2.5 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <span className="block text-[10px] font-semibold text-fg-muted">মিল প্যাকেজ</span>
                      <span className="block text-[11px] font-bold text-fg-main truncate mt-0.5">
                        {activeMeals || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        মাসিক ফি / ছাড়
                      </span>
                      <span className="block text-[11px] font-bold text-fg-main mt-0.5 tabular-nums">
                        {formatCurrency(st.monthly_fee)}{" "}
                        {st.waiver_percent > 0 ? `(-${toBanglaDigits(st.waiver_percent)}%)` : ""}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold text-fg-muted">নিট প্রদেয়</span>
                      <span className="block text-xs font-extrabold text-[#1C7D5A] dark:text-emerald-300 mt-0.5 tabular-nums">
                        {formatCurrency(st.net_monthly_fee)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-fg-muted truncate">
                      {st.meal_plan_name} ({st.billing_mode === "MealRate" ? "মিল-রেট" : "ফিক্সড"})
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${st.status === "Active"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-slate-200/70 dark:bg-slate-800 text-fg-muted"
                        }`}
                    >
                      {st.status === "Active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (lg+) */}
          <div className="hidden lg:block bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-background border-b border-border text-fg-muted text-xs">
                    <th className="py-3.5 px-4 font-extrabold">ছাত্রের নাম</th>
                    <th className="py-3.5 px-3 font-extrabold">আবাসিক ধরন</th>
                    <th className="py-3.5 px-3 font-extrabold">মিল প্যাকেজ</th>
                    <th className="py-3.5 px-3 font-extrabold text-right">মাসিক ফি</th>
                    <th className="py-3.5 px-3 font-extrabold text-center">ছাড়</th>
                    <th className="py-3.5 px-3 font-extrabold text-right">নিট প্রদেয়</th>
                    <th className="py-3.5 px-3 font-extrabold text-center">স্ট্যাটাস</th>
                    <th className="py-3.5 px-4 font-extrabold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {students.map((st) => {
                    const badge =
                      RESIDENTIAL_BADGE[st.residential_type] || RESIDENTIAL_BADGE.Residential;
                    return (
                      <tr key={st._id} className="hover:bg-background/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <StudentAvatar
                              src={resolveStudentPhoto(st, studentPhotos)}
                              name={st.student_name}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-fg-main truncate">
                                {st.student_name}
                              </div>
                              <div className="text-xs text-fg-muted">
                                {st.class_name}
                                {st.roll_number
                                  ? ` • রোল: ${toBanglaDigits(st.roll_number)}`
                                  : ""}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-fg-main text-xs">{st.meal_plan_name}</div>
                          <div className="text-[11px] text-fg-muted mt-0.5">
                            {[
                              st.allowed_meals?.breakfast ? "সকাল" : null,
                              st.allowed_meals?.lunch ? "দুপুর" : null,
                              st.allowed_meals?.dinner ? "রাত" : null,
                            ]
                              .filter(Boolean)
                              .join(" • ")}{" "}
                            ({st.billing_mode === "MealRate" ? "মিল-রেট" : "ফিক্সড"})
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-fg-main tabular-nums">
                          {formatCurrency(st.monthly_fee)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {st.waiver_percent > 0 ? (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 tabular-nums">
                              {toBanglaDigits(st.waiver_percent)}%
                            </span>
                          ) : (
                            <span className="text-xs text-fg-muted">০%</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                          {formatCurrency(st.net_monthly_fee)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${st.status === "Active"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-200/70 dark:bg-slate-800 text-fg-muted"
                              }`}
                          >
                            {st.status === "Active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(st)}
                              className="p-1.5 text-fg-muted hover:text-[#1C7D5A] hover:bg-background rounded-lg cursor-pointer transition-colors"
                              title="প্যাকেজ এডিট"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(st)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer transition-colors"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Add Student Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">
                  অ্যাডমিশন ডাটাবেস থেকে ছাত্র বোর্ডিংয়ে যুক্ত করুন
                </h3>
                <p className="text-xs text-emerald-100/80">
                  আবাসিক ও অনাবাসিক ফিল্টার করে মিল প্যাকেজ অ্যাসাইন করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white/15 rounded-xl cursor-pointer transition-colors"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div className="p-4 rounded-2xl bg-background border border-border grid grid-cols-1 md:grid-cols-5 gap-3">
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">বোর্ডিং ধরন</label>
                  <select
                    value={enrollForm.residential_type}
                    onChange={(e) => handleResidentialChange(e.target.value, false)}
                    className="w-full h-10 px-3 text-xs sm:text-sm font-semibold border border-border rounded-xl bg-surface text-fg-main"
                  >
                    <option value="Residential">আবাসিক (Residential)</option>
                    <option value="Non-Residential">অনাবাসিক (Non-Residential)</option>
                    <option value="Lillah">লিল্লাহ / ফ্রি (Lillah)</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-fg-muted mb-1 block">মিল প্যাকেজ</label>
                  <select
                    value={enrollForm.meal_plan_id}
                    onChange={(e) => handlePlanChange(e.target.value, false)}
                    className="w-full h-10 px-3 text-xs sm:text-sm font-semibold border border-border rounded-xl bg-surface text-fg-main"
                  >
                    {MEAL_PLANS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">মাসিক ফি (৳)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={enrollForm.residential_type === "Lillah"}
                    value={enrollForm.monthly_fee}
                    onChange={(e) => setEnrollForm({ ...enrollForm, monthly_fee: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-surface text-fg-main disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">
                    ছাড় (%) • নিট: {formatCurrency(previewNetFee)}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={enrollForm.residential_type === "Lillah"}
                    value={enrollForm.waiver_percent}
                    onChange={(e) =>
                      setEnrollForm({ ...enrollForm, waiver_percent: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-surface text-fg-main disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 justify-between items-stretch sm:items-center">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "not-enrolled", label: "যুক্ত নয়" },
                    { key: "residential", label: "আবাসিক" },
                    { key: "non-residential", label: "অনাবাসিক" },
                    { key: "all", label: "সকল ছাত্র" },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setAdmissionFilter(f.key)}
                      className={`h-8 px-3 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${admissionFilter === f.key
                        ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                        : "bg-background text-fg-muted border-border hover:text-fg-main"
                        }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={admissionSearch}
                    onChange={(e) => setAdmissionSearch(e.target.value)}
                    placeholder="নাম বা আইডি খুঁজুন..."
                    className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                  />
                </div>
              </div>

              <div className="border border-border rounded-xl overflow-hidden max-h-72 overflow-y-auto bg-background/40">
                <table className="w-full text-sm text-left">
                  <thead className="bg-background border-b border-border sticky top-0 text-xs text-fg-muted">
                    <tr>
                      <th className="py-2.5 px-3 w-10"></th>
                      <th className="py-2.5 px-3 font-extrabold">নাম ও শ্রেণি</th>
                      <th className="py-2.5 px-3 font-extrabold">অ্যাডমিশন স্ট্যাটাস</th>
                      <th className="py-2.5 px-3 font-extrabold">বোর্ডিং অবস্থা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loadingAdmission ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-fg-muted">
                          <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#1C7D5A]" />
                        </td>
                      </tr>
                    ) : admissionStudents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-fg-muted">
                          কোনো ছাত্র পাওয়া যায়নি
                        </td>
                      </tr>
                    ) : (
                      admissionStudents.map((st) => {
                        const checked = selectedIds.includes(st._id);
                        return (
                          <tr
                            key={st._id}
                            onClick={() => toggleSelectStudent(st._id)}
                            className={`cursor-pointer transition-colors ${checked
                              ? "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20"
                              : "hover:bg-background/80"
                              }`}
                          >
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => { }}
                                className="accent-[#1C7D5A] w-4 h-4"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-fg-main">{st.name}</div>
                              <div className="text-xs text-fg-muted">
                                {st.class_name}
                                {st.roll_number ? ` • রোল: ${toBanglaDigits(st.roll_number)}` : ""}
                                {st.student_code ? ` • ${st.student_code}` : ""}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${st.hostel_required
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                                  : "bg-surface text-fg-muted border-border"
                                  }`}
                              >
                                {st.hostel_required ? "আবাসিক" : "অনাবাসিক"}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-xs">
                              {st.is_enrolled ? (
                                <span className="text-[#1C7D5A] dark:text-emerald-300 font-bold">
                                  যুক্ত আছে
                                </span>
                              ) : (
                                <span className="text-fg-muted">যুক্ত নয়</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-background/60 flex items-center justify-between gap-3">
              <span className="text-xs font-extrabold text-fg-muted tabular-nums">
                নির্বাচিত ছাত্র: {toBanglaDigits(selectedIds.length)} জন
              </span>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-10 px-4 text-xs sm:text-sm font-bold text-fg-muted hover:text-fg-main hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleBulkEnroll}
                  disabled={submittingEnroll || selectedIds.length === 0}
                  className="h-10 px-5 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl flex items-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {submittingEnroll ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>বোর্ডিংয়ে যুক্ত করুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && editForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingStudent(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">বোর্ডিং প্যাকেজ এডিট</h3>
                <p className="text-xs text-emerald-100/80">{editingStudent.student_name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-2 hover:bg-white/15 rounded-xl cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">আবাসিক ধরন</label>
                  <select
                    value={editForm.residential_type}
                    onChange={(e) => handleResidentialChange(e.target.value, true)}
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main"
                  >
                    <option value="Residential">আবাসিক</option>
                    <option value="Non-Residential">অনাবাসিক</option>
                    <option value="Lillah">লিল্লাহ / ফ্রি</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">স্ট্যাটাস</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main"
                  >
                    <option value="Active">সক্রিয় (Active)</option>
                    <option value="Inactive">নিষ্ক্রিয় (Inactive)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-muted mb-1 block">মিল প্যাকেজ</label>
                <select
                  value={editForm.meal_plan_id}
                  onChange={(e) => handlePlanChange(e.target.value, true)}
                  className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main"
                >
                  {MEAL_PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-muted mb-2 block">
                  বরাদ্দকৃত বেলা
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: "breakfast", label: "সকাল", icon: Sunrise },
                    { key: "lunch", label: "দুপুর", icon: Sun },
                    { key: "dinner", label: "রাত", icon: Moon },
                  ].map((meal) => {
                    const checked = Boolean(editForm.allowed_meals?.[meal.key]);
                    const MealIcon = meal.icon;
                    return (
                      <button
                        key={meal.key}
                        type="button"
                        onClick={() =>
                          setEditForm({
                            ...editForm,
                            allowed_meals: {
                              ...editForm.allowed_meals,
                              [meal.key]: !checked,
                            },
                          })
                        }
                        aria-pressed={checked}
                        className={`h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${checked
                          ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                          : "bg-background text-fg-muted border-border"
                          }`}
                      >
                        <MealIcon className={`w-4 h-4 ${checked ? "text-[#EAB33C]" : ""}`} />
                        <span>{meal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">মাসিক ফি (৳)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={editForm.residential_type === "Lillah"}
                    value={editForm.monthly_fee}
                    onChange={(e) =>
                      setEditForm({ ...editForm, monthly_fee: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">ছাড় (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={editForm.residential_type === "Lillah"}
                    value={editForm.waiver_percent}
                    onChange={(e) =>
                      setEditForm({ ...editForm, waiver_percent: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1 block">বিলিং মোড</label>
                  <select
                    value={editForm.billing_mode}
                    onChange={(e) => setEditForm({ ...editForm, billing_mode: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main"
                  >
                    <option value="Fixed">ফিক্সড</option>
                    <option value="MealRate">মিল-রেট</option>
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#1C7D5A]/10 border border-[#1C7D5A]/20 flex items-center justify-between text-xs font-bold">
                <span className="text-fg-main">নিট মাসিক প্রদেয়</span>
                <span className="text-base font-black text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                  {formatCurrency(editPreviewNetFee)}
                </span>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-background/60 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="h-10 px-4 text-xs sm:text-sm font-bold text-fg-muted hover:text-fg-main hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="h-10 px-5 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {savingEdit ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>আপডেট করুন</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default BoardingStudentsPage;
