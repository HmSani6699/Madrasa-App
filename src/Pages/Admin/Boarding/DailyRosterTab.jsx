import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  CheckCircle2,
  UserPlus,
  Trash2,
  CheckCheck,
  Loader2,
  Download,
  SlidersHorizontal,
  ChevronDown,
  FileSpreadsheet,
  X,
  Sunrise,
  Sun,
  Moon,
  UtensilsCrossed,
  Users,
  Clock,
} from "lucide-react";
import { toast } from "react-hot-toast";
import boardingService from "../../../services/boardingService";
import axiosInstance from "../../../api/axiosInstance";
import endpoints from "../../../api/endpoints";
import {
  RESIDENTIAL_BADGE,
  WEEKDAYS_BN,
  toBanglaDigits,
  formatBanglaFullDate,
} from "./boardingConstants";
import {
  MEAL_COLUMNS,
  computeRosterMetrics,
  buildRosterCsv,
  exportStyledExcel,
} from "./rosterExportUtils";

const MEAL_META = {
  breakfast: {
    icon: Sunrise,
    iconCls: "text-amber-500",
    pillCls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  lunch: {
    icon: Sun,
    iconCls: "text-sky-500",
    pillCls: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
  },
  dinner: {
    icon: Moon,
    iconCls: "text-indigo-500",
    pillCls: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
  },
};

const FILTER_CHIPS = [
  { key: "all", label: "সব ধরন" },
  { key: "meal:breakfast", label: "সকাল" },
  { key: "meal:lunch", label: "দুপুর" },
  { key: "meal:dinner", label: "রাত" },
  { key: "res:Residential", label: "আবাসিক" },
  { key: "res:Non-Residential", label: "অনাবাসিক" },
  { key: "res:Lillah", label: "লিল্লাহ / ফ্রি" },
];

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name || "ছ").slice(0, 2).toUpperCase();
};

const MealSwitch = ({ checked, onChange, disabled, ariaLabel }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onChange}
    aria-label={ariaLabel}
    aria-pressed={checked}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
      checked ? "bg-[#1C7D5A]" : "bg-slate-300 dark:bg-slate-700"
    } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
        checked ? "translate-x-6" : "translate-x-1"
      }`}
    />
  </button>
);

const DailyRosterTab = ({
  selectedDate,
  mealTypeFilter: controlledMealFilter,
  onMealTypeFilterChange,
  onTodayMenuLoaded,
  refreshTick = 0,
  onRefreshDashboard,
  isGuestModalOpen = false,
  onOpenGuestModal,
  onCloseGuestModal,
}) => {
  const [loading, setLoading] = useState(true);
  const [rosterData, setRosterData] = useState({
    roster: [],
    guestMeals: [],
    summary: {},
    todayMenu: [],
    weekday: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [internalMealFilter, setInternalMealFilter] = useState("all");
  const [apiClasses, setApiClasses] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [togglingKey, setTogglingKey] = useState(null);
  const [deliveringKey, setDeliveringKey] = useState(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);

  const mealTypeFilter =
    controlledMealFilter !== undefined ? controlledMealFilter : internalMealFilter;
  const setMealTypeFilter = onMealTypeFilterChange || setInternalMealFilter;

  const [guestForm, setGuestForm] = useState({
    guest_name: "",
    guest_type: "Guest",
    breakfast: 0,
    lunch: 1,
    dinner: 0,
    count: 1,
    note: "",
  });
  const [addingGuest, setAddingGuest] = useState(false);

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
        // Fallback to classes present in roster rows
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchRoster = useCallback(async () => {
    try {
      setLoading(true);
      const res = await boardingService.getDailyRoster({
        date: selectedDate,
      });
      if (res.success) {
        setRosterData(res.data);
        onTodayMenuLoaded?.(res.data?.todayMenu || []);
      }
    } catch (err) {
      toast.error("ডেইলি মিল রোস্টার লোড করতে সমস্যা হয়েছে");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate, onTodayMenuLoaded]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster, refreshTick]);

  useEffect(() => {
    if (!isGuestModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseGuestModal?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isGuestModalOpen, onCloseGuestModal]);

  const handleToggle = async (studentId, meal, currentVal) => {
    const nextVal = currentVal ? 0 : 1;
    const key = `${studentId}-${meal}`;
    setTogglingKey(key);

    setRosterData((prev) => ({
      ...prev,
      roster: prev.roster.map((row) =>
        row.student_id === studentId
          ? {
              ...row,
              [meal]: nextVal,
              ...(nextVal === 0 ? { [`${meal}_delivered`]: false } : {}),
            }
          : row
      ),
    }));

    try {
      await boardingService.toggleMeal({
        date: selectedDate,
        student_id: studentId,
        meal,
        value: nextVal,
      });
      fetchRoster();
      onRefreshDashboard?.();
    } catch {
      toast.error("মিল স্ট্যাটাস পরিবর্তন করা যায়নি");
      fetchRoster();
    } finally {
      setTogglingKey(null);
    }
  };

  const handleDeliverSingle = async (studentId, meal, currentDelivered) => {
    const key = `${studentId}-${meal}`;
    setDeliveringKey(key);
    try {
      await boardingService.deliverMeals({
        date: selectedDate,
        meal,
        student_id: studentId,
        delivered: !currentDelivered,
        mark_all: false,
      });
      fetchRoster();
      onRefreshDashboard?.();
    } catch {
      toast.error("ডেলিভারি মার্ক করতে সমস্যা হয়েছে");
    } finally {
      setDeliveringKey(null);
    }
  };

  const classOptions = useMemo(() => {
    const names = new Set(apiClasses);
    for (const row of rosterData.roster) {
      names.add(row.class_name || "N/A");
    }
    return Array.from(names).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [apiClasses, rosterData.roster]);

  const activeMeal = useMemo(
    () => (mealTypeFilter.startsWith("meal:") ? mealTypeFilter.slice(5) : null),
    [mealTypeFilter]
  );

  const visibleMeals = useMemo(
    () => (activeMeal ? MEAL_COLUMNS.filter((m) => m.key === activeMeal) : MEAL_COLUMNS),
    [activeMeal]
  );

  const filteredRoster = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rosterData.roster.filter((row) => {
      if (classFilter !== "all" && (row.class_name || "N/A") !== classFilter) {
        return false;
      }
      if (mealTypeFilter.startsWith("res:")) {
        const resType = mealTypeFilter.slice(4);
        if (row.residential_type !== resType) return false;
      } else if (activeMeal) {
        const hasMeal =
          Number(row[activeMeal] || 0) === 1 || Boolean(row.allowed_meals?.[activeMeal]);
        if (!hasMeal) return false;
      }
      if (q) {
        const haystack = [row.student_name, row.student_code, row.roll_number, row.class_name]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [rosterData.roster, classFilter, mealTypeFilter, activeMeal, searchTerm]);

  const metrics = useMemo(
    () => computeRosterMetrics(filteredRoster, visibleMeals),
    [filteredRoster, visibleMeals]
  );

  const handleDeliverAll = async (meal, delivered = true) => {
    const targetIds = filteredRoster.map((r) => r.student_id);
    if (targetIds.length === 0) return;

    try {
      await boardingService.deliverMeals({
        date: selectedDate,
        meal,
        delivered,
        mark_all: true,
        student_ids: targetIds,
      });
      toast.success(
        delivered
          ? "ফিল্টারকৃত সকল চালু মিল উপস্থিত হিসেবে চিহ্নিত হয়েছে"
          : "ফিল্টারকৃত মিলের উপস্থিতি বাতিল করা হয়েছে"
      );
      fetchRoster();
      onRefreshDashboard?.();
    } catch {
      toast.error("বাল্ক অ্যাটেনডেন্স আপডেট ব্যর্থ হয়েছে");
    }
  };

  const getExportBaseFilename = () => {
    const safeClass =
      classFilter === "all" ? "" : `-${classFilter.replace(/[^\w\u0980-\u09FF-]+/g, "_")}`;
    return `meal-attendance-${selectedDate}${safeClass}`;
  };

  useEffect(() => {
    if (!isExportMenuOpen) return;
    const handleOutsideClick = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [isExportMenuOpen]);

  const handleExportExcel = () => {
    if (filteredRoster.length === 0 && (rosterData.guestMeals?.length || 0) === 0) {
      toast.error("এক্সপোর্ট করার মতো কোনো তথ্য পাওয়া যায়নি");
      return;
    }
    setIsExportMenuOpen(false);
    exportStyledExcel({
      selectedDate,
      weekday: rosterData.weekday,
      classFilter,
      mealTypeFilter,
      searchTerm,
      rows: filteredRoster,
      guestMeals: rosterData.guestMeals || [],
      visibleMeals,
      metrics,
      filename: `${getExportBaseFilename()}.xlsx`,
    });
    toast.success("ডিজাইন করা Excel রিপোর্ট ডাউনলোড হয়েছে");
  };

  const handleExportCSV = () => {
    if (filteredRoster.length === 0 && (rosterData.guestMeals?.length || 0) === 0) {
      toast.error("এক্সপোর্ট করার মতো কোনো তথ্য পাওয়া যায়নি");
      return;
    }
    setIsExportMenuOpen(false);
    const csvContent = buildRosterCsv({
      selectedDate,
      weekday: rosterData.weekday,
      classFilter,
      mealTypeFilter,
      searchTerm,
      rows: filteredRoster,
      guestMeals: rosterData.guestMeals || [],
      visibleMeals,
      metrics,
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${getExportBaseFilename()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV রিপোর্ট ডাউনলোড হয়েছে");
  };

  const handleAddGuestMeal = async (e) => {
    e.preventDefault();
    if (!guestForm.guest_name.trim()) {
      return toast.error("মেহমান বা শিক্ষকের নাম লিখুন");
    }
    if (!guestForm.breakfast && !guestForm.lunch && !guestForm.dinner) {
      return toast.error("কমপক্ষে এক বেলার মিল নির্বাচন করুন");
    }

    try {
      setAddingGuest(true);
      await boardingService.addGuestMeal({
        ...guestForm,
        date: selectedDate,
        count: Number(guestForm.count) || 1,
      });
      toast.success("অতিথি মিল যুক্ত করা হয়েছে");
      setGuestForm({
        guest_name: "",
        guest_type: "Guest",
        breakfast: 0,
        lunch: 1,
        dinner: 0,
        count: 1,
        note: "",
      });
      fetchRoster();
      onRefreshDashboard?.();
      onCloseGuestModal?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "অতিথি মিল যোগ করতে সমস্যা হয়েছে");
    } finally {
      setAddingGuest(false);
    }
  };

  const handleDeleteGuest = async (id) => {
    try {
      await boardingService.deleteGuestMeal(id);
      toast.success("অতিথি মিল মুছে ফেলা হয়েছে");
      fetchRoster();
      onRefreshDashboard?.();
    } catch {
      toast.error("মুছতে সমস্যা হয়েছে");
    }
  };

  const hasNonDefaultFilter = classFilter !== "all" || mealTypeFilter !== "all";

  const hasActiveFilters = hasNonDefaultFilter || searchTerm.trim() !== "";

  const resetAllFilters = () => {
    setClassFilter("all");
    setMealTypeFilter("all");
    setSearchTerm("");
  };

  const exportDisabled =
    loading || (filteredRoster.length === 0 && (rosterData.guestMeals?.length || 0) === 0);

  return (
    <div className="space-y-4 sm:space-y-5 font-bangla">
      {/* Today's Menu Strip */}
      {rosterData.todayMenu?.length > 0 && (
        <section className="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-[#1C7D5A]" />
              <h2 className="text-xs sm:text-sm font-extrabold text-fg-main">
                আজকের নির্ধারিত মেনু
              </h2>
              {rosterData.weekday && (
                <span className="px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold">
                  {WEEKDAYS_BN[rosterData.weekday] || rosterData.weekday}
                </span>
              )}
            </div>
            <Link
              to="/admin/boarding/schedule"
              className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 hover:underline shrink-0"
            >
              মেনু পরিবর্তন
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {rosterData.todayMenu.map((item, idx) => {
              const mealKey =
                item.meal_name === "Breakfast"
                  ? "breakfast"
                  : item.meal_name === "Lunch"
                    ? "lunch"
                    : "dinner";
              const meta = MEAL_META[mealKey] || MEAL_META.lunch;
              const MealIcon = meta.icon;
              return (
                <div
                  key={item.meal_name || idx}
                  className="rounded-xl border border-border bg-background/70 px-3 py-2 flex items-start gap-2.5"
                >
                  <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${meta.pillCls}`}>
                    <MealIcon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-fg-main">
                        {item.meal_name_bn || item.meal_name}
                      </span>
                      {(item.start_time || item.end_time) && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-fg-muted">
                          <Clock className="w-2.5 h-2.5" />
                          {item.start_time} - {item.end_time}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-fg-muted truncate mt-0.5">
                      {item.menu || "মেনু নির্ধারিত নেই"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
              placeholder="ছাত্রের নাম, আইডি বা রোল দিয়ে খুঁজুন..."
              className="w-full h-11 pl-10 pr-8 bg-surface border border-border focus:border-[#1C7D5A] rounded-full shadow-xs text-xs sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/60 outline-none transition-colors"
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
            className={`relative h-11 px-3 sm:px-4 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0 shadow-xs ${
              showFilters || hasNonDefaultFilter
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

          {/* Export Dropdown Split Button */}
          <div className="relative shrink-0" ref={exportMenuRef}>
            <div className="inline-flex rounded-2xl shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={exportDisabled}
                aria-label="Export Excel"
                className="h-11 px-3 sm:px-3.5 text-xs font-bold bg-[#1C7D5A] hover:bg-[#123628] text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">এক্সপোর্ট</span>
                <span className="hidden sm:inline">Export Excel</span>
              </button>
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                disabled={exportDisabled}
                aria-label="এক্সপোর্ট ফরম্যাট নির্বাচন করুন"
                className="h-11 px-2 sm:px-2.5 bg-[#166649] hover:bg-[#123628] text-white border-l border-white/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {isExportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-surface border border-border rounded-2xl shadow-xl z-30 p-1.5 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold text-fg-main hover:bg-[#1C7D5A]/10 hover:text-[#1C7D5A] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#1C7D5A] shrink-0" />
                  <span>Excel (.xlsx) — ডিজাইনসহ</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold text-fg-main hover:bg-[#1C7D5A]/10 hover:text-[#1C7D5A] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4 text-fg-muted shrink-0" />
                  <span>CSV (.csv) — ক্লিন ফরম্যাট</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-fg-muted flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#1C7D5A]" />
                  শ্রেণি নির্বাচন করুন
                </span>
                <div className="flex items-center gap-2.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:underline cursor-pointer"
                    >
                      ফিল্টার রিসেট
                    </button>
                  )}
                  <span className="text-[11px] font-semibold text-fg-muted tabular-nums">
                    {toBanglaDigits(filteredRoster.length)} / {toBanglaDigits(rosterData.roster.length)} জন ছাত্র
                  </span>
                </div>
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                role="tablist"
                aria-label="ক্লাস ফিল্টার"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={classFilter === "all"}
                  onClick={() => setClassFilter("all")}
                  className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${
                    classFilter === "all"
                      ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                      : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/40"
                  }`}
                >
                  সকল ক্লাস
                </button>
                {classOptions.map((cls) => {
                  const active = classFilter === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setClassFilter(cls)}
                      className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${
                        active
                          ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                          : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/40"
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meal / Residential Type Filter Chips */}
            <div className="pt-2.5 border-t border-border flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FILTER_CHIPS.map((chip) => {
                const active = mealTypeFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setMealTypeFilter(chip.key)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${
                      active
                        ? "bg-[#123628] dark:bg-emerald-500/25 text-white dark:text-emerald-200 border-[#123628] dark:border-emerald-500/40"
                        : "bg-background text-fg-muted border-border hover:text-fg-main hover:border-[#1C7D5A]/40"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Bulk Meal Attendance Strip */}
        {!loading && filteredRoster.length > 0 && (
          <div className="bg-surface border border-border rounded-2xl px-3 py-2.5 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-fg-muted mr-1 whitespace-nowrap shrink-0">
              সবাই উপস্থিত মার্ক:
            </span>
            {visibleMeals.map((meal) => {
              const totalOn = metrics.totals[meal.key] || 0;
              const totalDelivered = metrics.totals[`${meal.key}Delivered`] || 0;
              const allVisibleDelivered = totalOn > 0 && totalDelivered === totalOn;
              const meta = MEAL_META[meal.key] || MEAL_META.lunch;
              const MealIcon = meta.icon;

              return (
                <button
                  key={meal.key}
                  type="button"
                  disabled={totalOn === 0}
                  onClick={() => handleDeliverAll(meal.key, !allVisibleDelivered)}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    allVisibleDelivered
                      ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                      : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/50 hover:text-[#1C7D5A]"
                  }`}
                >
                  <MealIcon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      allVisibleDelivered ? "text-[#EAB33C]" : meta.iconCls
                    }`}
                  />
                  <span>{meal.label}</span>
                  <span className="opacity-85 tabular-nums">
                    ({toBanglaDigits(totalDelivered)}/{toBanglaDigits(totalOn)})
                  </span>
                  <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Roster Content: Loading Skeleton / Empty / Mobile Cards + Desktop Table */}
      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-surface border border-border rounded-2xl p-4 animate-pulse space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-200/80 dark:bg-slate-700/60" />
                  <div className="space-y-1.5">
                    <div className="w-36 h-3.5 rounded bg-slate-200/80 dark:bg-slate-700/60" />
                    <div className="w-24 h-2.5 rounded bg-slate-200/60 dark:bg-slate-700/40" />
                  </div>
                </div>
                <div className="w-16 h-6 rounded-lg bg-slate-200/70 dark:bg-slate-700/50" />
              </div>
              <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/50" />
            </div>
          ))}
        </div>
      ) : rosterData.roster.length === 0 ? (
        <div className="bg-surface border border-border rounded-3xl py-14 px-6 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
            <UtensilsCrossed className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-fg-main">
            কোনো সক্রিয় বোর্ডিং ছাত্র পাওয়া যায়নি
          </h3>
          <p className="text-xs sm:text-sm text-fg-muted max-w-sm mx-auto">
            দৈনিক মিল রোস্টার ব্যবহার করতে আগে বোর্ডিং ছাত্র তালিকা থেকে ছাত্র যুক্ত করুন।
          </p>
          <div className="pt-1">
            <Link
              to="/admin/boarding/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Users className="w-4 h-4" />
              <span>বোর্ডিং ছাত্র তালিকায় যান</span>
            </Link>
          </div>
        </div>
      ) : filteredRoster.length === 0 ? (
        <div className="bg-surface border border-border rounded-3xl py-12 px-6 text-center space-y-2.5 shadow-xs">
          <Search className="w-8 h-8 mx-auto text-fg-muted/60" />
          <p className="text-sm font-bold text-fg-main">
            নির্বাচিত ফিল্টার অনুযায়ী কোনো ছাত্র পাওয়া যায়নি
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
          >
            ফিল্টার রিসেট করুন
          </button>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet App Card List (< lg) */}
          <div className="lg:hidden space-y-2.5">
            {filteredRoster.map((row) => {
              const badge =
                RESIDENTIAL_BADGE[row.residential_type] || RESIDENTIAL_BADGE.Residential;
              const totalForRow = visibleMeals.reduce(
                (sum, m) => sum + (Number(row[m.key] || 0) === 1 ? 1 : 0),
                0
              );

              return (
                <article
                  key={row.student_id}
                  className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-extrabold text-xs shrink-0 select-none">
                        {getInitials(row.student_name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-extrabold text-fg-main leading-snug truncate">
                            {row.student_name}
                          </h3>
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-fg-muted mt-0.5 truncate">
                          {row.class_name || "N/A"}
                          {row.roll_number ? ` • রোল: ${toBanglaDigits(row.roll_number)}` : ""}
                          {row.student_code ? ` • ${row.student_code}` : ""}
                        </p>
                        {row.meal_plan_name && (
                          <p className="text-[10px] font-semibold text-[#1C7D5A] dark:text-emerald-400 mt-0.5 truncate">
                            {row.meal_plan_name}
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-extrabold shrink-0 tabular-nums">
                      {toBanglaDigits(totalForRow)} বেলা
                    </span>
                  </div>

                  <div
                    className={`grid gap-2 ${
                      visibleMeals.length === 1
                        ? "grid-cols-1"
                        : visibleMeals.length === 2
                          ? "grid-cols-2"
                          : "grid-cols-3"
                    }`}
                  >
                    {visibleMeals.map(({ key, label }) => {
                      const isOn = Number(row[key]) === 1;
                      const isDelivered = Boolean(row[`${key}_delivered`]);
                      const meta = MEAL_META[key] || MEAL_META.lunch;
                      const MealIcon = meta.icon;
                      const isToggling = togglingKey === `${row.student_id}-${key}`;
                      const isDelivering = deliveringKey === `${row.student_id}-${key}`;

                      return (
                        <div
                          key={key}
                          className={`rounded-xl border p-2.5 flex flex-col gap-2 transition-colors ${
                            isOn
                              ? isDelivered
                                ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60"
                                : "bg-background border-border"
                              : "bg-slate-50/60 dark:bg-slate-900/30 border-border opacity-80"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-fg-main">
                              <MealIcon className={`w-3.5 h-3.5 ${meta.iconCls}`} />
                              {label}
                            </span>
                            <MealSwitch
                              checked={isOn}
                              disabled={isToggling}
                              ariaLabel={`${row.student_name} - ${label}`}
                              onChange={() => handleToggle(row.student_id, key, isOn)}
                            />
                          </div>

                          {isOn ? (
                            <button
                              type="button"
                              disabled={isDelivering}
                              onClick={() => handleDeliverSingle(row.student_id, key, isDelivered)}
                              className={`w-full h-8 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
                                isDelivered
                                  ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                                  : "bg-surface border-border text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/50"
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{isDelivered ? "উপস্থিত" : "বাকি"}</span>
                            </button>
                          ) : (
                            <div className="h-8 rounded-lg border border-dashed border-border flex items-center justify-center text-[11px] font-semibold text-fg-muted">
                              বন্ধ
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop High-Density Table (lg+) */}
          <div className="hidden lg:block bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-[#e8f5f0] dark:bg-[#123628] text-[#123628] dark:text-emerald-100 border-b border-[#1C7D5A]/20">
                    <th className="py-3 px-4 font-bold">ছাত্রের তথ্য</th>
                    <th className="py-3 px-3 font-bold">ধরন / প্যাকেজ</th>
                    {visibleMeals.map((meal) => {
                      const totalOn = metrics.totals[meal.key] || 0;
                      const totalDelivered = metrics.totals[`${meal.key}Delivered`] || 0;
                      const allVisibleDelivered = totalOn > 0 && totalDelivered === totalOn;

                      return (
                        <th key={meal.key} className="py-3 px-3 font-bold text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <span>
                              {meal.label} ({toBanglaDigits(totalOn)})
                            </span>
                            {totalOn > 0 && (
                              <button
                                type="button"
                                onClick={() => handleDeliverAll(meal.key, !allVisibleDelivered)}
                                title={
                                  allVisibleDelivered
                                    ? `${meal.label} এর সবার উপস্থিতি বাতিল করুন`
                                    : `${meal.label} এর ফিল্টারকৃত সবার উপস্থিতি মার্ক করুন`
                                }
                                className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                                  allVisibleDelivered
                                    ? "bg-[#1C7D5A] border-[#1C7D5A] text-white"
                                    : "bg-surface border-border text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/50"
                                }`}
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </th>
                      );
                    })}
                    <th className="py-3 px-3 font-bold text-center">মোট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRoster.map((row) => {
                    const badge =
                      RESIDENTIAL_BADGE[row.residential_type] || RESIDENTIAL_BADGE.Residential;
                    const totalForRow = visibleMeals.reduce(
                      (sum, m) => sum + (Number(row[m.key] || 0) === 1 ? 1 : 0),
                      0
                    );

                    return (
                      <tr
                        key={row.student_id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-extrabold text-xs shrink-0 select-none">
                              {getInitials(row.student_name)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-fg-main truncate">
                                {row.student_name}
                              </div>
                              <div className="text-xs text-fg-muted">
                                {row.class_name || "N/A"}
                                {row.roll_number
                                  ? ` | রোল: ${toBanglaDigits(row.roll_number)}`
                                  : ""}
                                {row.student_code ? ` | ${row.student_code}` : ""}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <div className="text-[11px] text-fg-muted mt-0.5">
                            {row.meal_plan_name}
                          </div>
                        </td>

                        {visibleMeals.map(({ key, label }) => {
                          const isOn = Number(row[key]) === 1;
                          const isDelivered = Boolean(row[`${key}_delivered`]);
                          return (
                            <td key={key} className="py-3 px-3 text-center">
                              <div className="inline-flex items-center gap-2">
                                <MealSwitch
                                  checked={isOn}
                                  disabled={togglingKey === `${row.student_id}-${key}`}
                                  ariaLabel={`${row.student_name} - ${label}`}
                                  onChange={() => handleToggle(row.student_id, key, isOn)}
                                />
                                {isOn ? (
                                  <button
                                    type="button"
                                    disabled={deliveringKey === `${row.student_id}-${key}`}
                                    onClick={() =>
                                      handleDeliverSingle(row.student_id, key, isDelivered)
                                    }
                                    title={
                                      isDelivered
                                        ? "উপস্থিতি সম্পন্ন (ডেলিভার্ড)"
                                        : "উপস্থিতি মার্ক করুন"
                                    }
                                    className={`inline-flex items-center gap-1 h-7 px-2 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                                      isDelivered
                                        ? "bg-[#1C7D5A] border-[#1C7D5A] text-white"
                                        : "bg-background border-border text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/50"
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>{isDelivered ? "উপস্থিত" : "বাকি"}</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-semibold text-fg-muted/60 w-14 text-center">
                                    বন্ধ
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}

                        <td className="py-3 px-3 text-center">
                          <span className="font-extrabold text-[#1C7D5A] dark:text-emerald-300 bg-[#1C7D5A]/10 px-2.5 py-1 rounded-lg text-xs tabular-nums">
                            {toBanglaDigits(totalForRow)} বেলা
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-[#f3faf7] dark:bg-[#123628]/50 border-t border-border text-xs font-bold text-fg-main">
                  <tr>
                    <td className="py-3 px-4" colSpan={2}>
                      মোট ({toBanglaDigits(metrics.totals.students)} জন ছাত্র)
                    </td>
                    {visibleMeals.map((meal) => (
                      <td key={meal.key} className="py-3 px-3 text-center tabular-nums">
                        <span>{toBanglaDigits(metrics.totals[meal.key])} মিল</span>
                        <span className="text-[#1C7D5A] dark:text-emerald-300 ml-1">
                          ({toBanglaDigits(metrics.totals[`${meal.key}Delivered`])} উপস্থিত)
                        </span>
                      </td>
                    ))}
                    <td className="py-3 px-3 text-center text-[#123628] dark:text-emerald-200 tabular-nums">
                      {toBanglaDigits(metrics.totals.totalMeals)} বেলা
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Guest / Teacher Meal Section */}
      {rosterData.guestMeals?.length > 0 && (
        <section className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-fg-main text-sm sm:text-base">
                  অতিথি, শিক্ষক ও অভিভাবক মিল
                </h3>
                <p className="text-[11px] text-fg-muted">
                  মোট {toBanglaDigits(rosterData.guestMeals.length)}টি এন্ট্রি
                </p>
              </div>
            </div>

            {onOpenGuestModal && (
              <button
                type="button"
                onClick={onOpenGuestModal}
                className="h-9 px-3 rounded-xl border border-[#1C7D5A]/30 bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold hover:bg-[#1C7D5A] hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>যোগ করুন</span>
              </button>
            )}
          </div>

          <div className="lg:hidden space-y-2">
            {rosterData.guestMeals.map((g) => {
              const typeLabel =
                g.guest_type === "Teacher"
                  ? "শিক্ষক"
                  : g.guest_type === "Guardian"
                    ? "অভিভাবক"
                    : "মেহমান";
              const mealLabel = [
                g.breakfast ? "সকাল" : null,
                g.lunch ? "দুপুর" : null,
                g.dinner ? "রাত" : null,
              ]
                .filter(Boolean)
                .join(" + ");

              return (
                <div
                  key={g._id}
                  className="rounded-xl border border-border bg-background/70 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-fg-main truncate">
                        {g.guest_name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-fg-muted">
                        {typeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-fg-muted mt-0.5">
                      {toBanglaDigits(g.count || 1)} জন • {mealLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteGuest(g._id)}
                    aria-label={`${g.guest_name} মুছুন`}
                    className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="hidden lg:block overflow-x-auto border border-border rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f3faf7] dark:bg-[#123628]/60 border-b border-border text-fg-main">
                <tr>
                  <th className="py-2.5 px-4 font-bold">নাম</th>
                  <th className="py-2.5 px-3 font-bold">ধরন</th>
                  <th className="py-2.5 px-3 font-bold text-center">জন</th>
                  <th className="py-2.5 px-3 font-bold text-center">বেলা সমূহ</th>
                  <th className="py-2.5 px-3 font-bold text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rosterData.guestMeals.map((g) => (
                  <tr
                    key={g._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-bold text-fg-main">{g.guest_name}</td>
                    <td className="py-2.5 px-3 text-xs font-semibold text-fg-muted">
                      {g.guest_type === "Teacher"
                        ? "শিক্ষক"
                        : g.guest_type === "Guardian"
                          ? "অভিভাবক"
                          : "মেহমান"}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-fg-main tabular-nums">
                      {toBanglaDigits(g.count || 1)}
                    </td>
                    <td className="py-2.5 px-3 text-center text-xs font-semibold text-[#1C7D5A] dark:text-emerald-300">
                      {[
                        g.breakfast ? "সকাল" : null,
                        g.lunch ? "দুপুর" : null,
                        g.dinner ? "রাত" : null,
                      ]
                        .filter(Boolean)
                        .join(" + ")}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteGuest(g._id)}
                        aria-label={`${g.guest_name} মুছুন`}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Guest / Teacher Meal Modal */}
      {isGuestModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => onCloseGuestModal?.()}
        >
          <form
            onSubmit={handleAddGuestMeal}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-border rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-[#EAB33C] shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-base truncate">
                    অতিথি, শিক্ষক ও অভিভাবক মিল
                  </h3>
                  <p className="text-xs text-emerald-100/80 truncate">
                    তারিখ: {formatBanglaFullDate(selectedDate)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCloseGuestModal?.()}
                className="p-2 hover:bg-white/15 rounded-xl cursor-pointer transition-colors shrink-0"
                aria-label="মডাল বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                  নাম / বিবরণ *
                </label>
                <input
                  type="text"
                  value={guestForm.guest_name}
                  onChange={(e) => setGuestForm({ ...guestForm, guest_name: e.target.value })}
                  placeholder="যেমন: মাওলানা করিম / মেহমান"
                  className="w-full h-10 px-3.5 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">ধরন</label>
                  <select
                    value={guestForm.guest_type}
                    onChange={(e) => setGuestForm({ ...guestForm, guest_type: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main focus:outline-none focus:border-[#1C7D5A]"
                  >
                    <option value="Teacher">শিক্ষক / স্টাফ</option>
                    <option value="Guest">মেহমান</option>
                    <option value="Guardian">অভিভাবক</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">জনসংখ্যা</label>
                  <input
                    type="number"
                    min={1}
                    value={guestForm.count}
                    onChange={(e) => setGuestForm({ ...guestForm, count: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-muted mb-2 block">
                  বেলা নির্বাচন করুন *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: "breakfast", label: "সকাল", icon: Sunrise },
                    { key: "lunch", label: "দুপুর", icon: Sun },
                    { key: "dinner", label: "রাত", icon: Moon },
                  ].map((meal) => {
                    const checked = guestForm[meal.key] === 1;
                    const MealIcon = meal.icon;
                    return (
                      <button
                        key={meal.key}
                        type="button"
                        onClick={() =>
                          setGuestForm({ ...guestForm, [meal.key]: checked ? 0 : 1 })
                        }
                        aria-pressed={checked}
                        className={`h-11 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                          checked
                            ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                            : "bg-background text-fg-muted border-border hover:border-[#1C7D5A]/50 hover:text-fg-main"
                        }`}
                      >
                        <MealIcon
                          className={`w-4 h-4 shrink-0 ${checked ? "text-[#EAB33C]" : ""}`}
                        />
                        <span>{meal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-background/60 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => onCloseGuestModal?.()}
                className="h-10 px-4 text-xs sm:text-sm font-bold text-fg-muted hover:text-fg-main hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={addingGuest}
                className="h-10 px-5 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {addingGuest ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>যোগ করুন</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default DailyRosterTab;
