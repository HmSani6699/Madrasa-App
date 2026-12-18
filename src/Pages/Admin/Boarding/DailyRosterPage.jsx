import { useState, useEffect, useCallback, useRef } from "react";
import {
  UtensilsCrossed,
  Sunrise,
  Sun,
  Moon,
  ClipboardList,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-hot-toast";
import boardingService from "../../../services/boardingService";
import {
  getTodayDateStr,
  addDays,
  toBanglaDigits,
  formatBanglaFullDate,
} from "./boardingConstants";
import BoardingPageHeader from "./BoardingPageHeader";
import DailyRosterTab from "./DailyRosterTab";

const DailyRosterPage = () => {
  const todayStr = getTodayDateStr();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [dashboard, setDashboard] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [mealTypeFilter, setMealTypeFilter] = useState("all");
  const [todayMenu, setTodayMenu] = useState([]);
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const dateInputRef = useRef(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoadingDashboard(true);
      const res = await boardingService.getDashboard(selectedDate);
      if (res.success) {
        setDashboard(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch boarding dashboard:", err);
      toast.error("বোর্ডিং ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoadingDashboard(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    let active = true;
    setLoadingDashboard(true);
    boardingService
      .getDashboard(selectedDate)
      .then((res) => {
        if (active && res.success) setDashboard(res.data);
      })
      .catch(() => {
        if (active) toast.error("বোর্ডিং ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে");
      })
      .finally(() => {
        if (active) setLoadingDashboard(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const handleFullRefresh = () => {
    fetchDashboard();
    setRefreshTick((t) => t + 1);
  };

  const mealsToday = dashboard?.mealsToday || {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    total: 0,
    studentBreakfast: 0,
    studentLunch: 0,
    studentDinner: 0,
    guestBreakfast: 0,
    guestLunch: 0,
    guestDinner: 0,
    deliveredBreakfast: 0,
    deliveredLunch: 0,
    deliveredDinner: 0,
    deliveredTotal: 0,
  };

  const guestTotal =
    (mealsToday.guestBreakfast || 0) +
    (mealsToday.guestLunch || 0) +
    (mealsToday.guestDinner || 0);
  const studentTotal = Math.max(0, (mealsToday.total || 0) - guestTotal);
  const deliveryRate =
    mealsToday.total > 0
      ? Math.min(100, Math.round(((mealsToday.deliveredTotal || 0) / mealsToday.total) * 100))
      : 0;

  const isToday = selectedDate === todayStr;

  const menuByKey = {
    breakfast: todayMenu.find((m) => m.meal_name === "Breakfast")?.menu,
    lunch: todayMenu.find((m) => m.meal_name === "Lunch")?.menu,
    dinner: todayMenu.find((m) => m.meal_name === "Dinner")?.menu,
  };

  const heroCards = [
    {
      filterKey: "all",
      label: "সর্বমোট মিল",
      value: mealsToday.total || 0,
      studentCount: studentTotal,
      deliveredCount: mealsToday.deliveredTotal || 0,
      guestCount: guestTotal,
      menuHint: null,
      icon: UtensilsCrossed,
      dotCls: "bg-emerald-300",
      valueCls: "text-white",
      iconCls: "text-emerald-200",
    },
    {
      filterKey: "meal:breakfast",
      label: "সকালের নাস্তা",
      value: mealsToday.breakfast || 0,
      studentCount: mealsToday.studentBreakfast ?? mealsToday.breakfast ?? 0,
      deliveredCount: mealsToday.deliveredBreakfast || 0,
      guestCount: mealsToday.guestBreakfast || 0,
      menuHint: menuByKey.breakfast || null,
      icon: Sunrise,
      dotCls: "bg-amber-300",
      valueCls: "text-amber-200",
      iconCls: "text-amber-300",
    },
    {
      filterKey: "meal:lunch",
      label: "দুপুরের খাবার",
      value: mealsToday.lunch || 0,
      studentCount: mealsToday.studentLunch ?? mealsToday.lunch ?? 0,
      deliveredCount: mealsToday.deliveredLunch || 0,
      guestCount: mealsToday.guestLunch || 0,
      menuHint: menuByKey.lunch || null,
      icon: Sun,
      dotCls: "bg-sky-300",
      valueCls: "text-sky-200",
      iconCls: "text-sky-300",
    },
    {
      filterKey: "meal:dinner",
      label: "রাতের খাবার",
      value: mealsToday.dinner || 0,
      studentCount: mealsToday.studentDinner ?? mealsToday.dinner ?? 0,
      deliveredCount: mealsToday.deliveredDinner || 0,
      guestCount: mealsToday.guestDinner || 0,
      menuHint: menuByKey.dinner || null,
      icon: Moon,
      dotCls: "bg-indigo-300",
      valueCls: "text-indigo-200",
      iconCls: "text-indigo-300",
    },
  ];

  const handleHeroCardClick = (filterKey) => {
    if (filterKey === "all") {
      setMealTypeFilter("all");
      return;
    }
    setMealTypeFilter((prev) => (prev === filterKey ? "all" : filterKey));
  };

  return (
    <div className="space-y-4 sm:space-y-5 font-bangla animate-in fade-in duration-300 pb-10 mx-4">
      <BoardingPageHeader
        title="দৈনিক মিল ও রোস্টার"
        subtitle="তারিখ অনুযায়ী মিলের সারসংক্ষেপ, ছাত্রদের মিল রোস্টার ও অতিথি মিল পরিচালনা করুন"
        icon={ClipboardList}
        rightActions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFullRefresh}
              disabled={loadingDashboard}
              aria-label="তথ্য রিফ্রেশ করুন"
              className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/40 active:scale-95 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingDashboard ? "animate-spin text-[#1C7D5A]" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setIsGuestModalOpen(true)}
              className="h-10 px-3 sm:px-4 rounded-2xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">অতিথি মিল যোগ করুন</span>
              <span className="sm:hidden">অতিথি মিল</span>
            </button>
          </div>
        }
      />

      {/* Emerald Hero Command Card */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] text-white p-4 sm:p-6 shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-14 -top-14 w-48 h-48 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-16 w-44 h-44 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />

        {/* Date Stepper Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-1.5 sm:p-2 mb-4">
          <button
            type="button"
            onClick={() => setSelectedDate((prev) => addDays(prev, -1))}
            aria-label="আগের দিন"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center justify-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (dateInputRef.current?.showPicker) {
                  dateInputRef.current.showPicker();
                } else {
                  dateInputRef.current?.click();
                }
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer min-w-0"
            >
              <Calendar className="w-4 h-4 text-[#EAB33C] shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold truncate">
                {formatBanglaFullDate(selectedDate)}
              </span>
              {isToday && (
                <span className="px-2 py-0.5 rounded-full bg-[#EAB33C] text-[#123628] text-[10px] font-black shrink-0">
                  আজ
                </span>
              )}
            </button>

            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="sr-only"
              aria-label="তারিখ নির্বাচন করুন"
            />

            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold text-[#FDE68A] transition-colors cursor-pointer shrink-0"
              >
                আজকে যান
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate((prev) => addDays(prev, 1))}
            aria-label="পরের দিন"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Interactive Glass Meal KPI Cards */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          {heroCards.map((card) => {
            const IconComp = card.icon;
            const isActive =
              card.filterKey === "all"
                ? mealTypeFilter === "all"
                : mealTypeFilter === card.filterKey;

            return (
              <button
                key={card.filterKey}
                type="button"
                onClick={() => handleHeroCardClick(card.filterKey)}
                className={`rounded-2xl p-3 sm:p-3.5 text-left transition-all cursor-pointer active:scale-95 border flex flex-col justify-between ${isActive
                  ? "bg-white/22 border-white/45 ring-2 ring-[#EAB33C]/70"
                  : "bg-white/10 hover:bg-white/16 border-white/10"
                  }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full ${card.dotCls} shrink-0`} />
                      <span className="text-[11px] sm:text-xs font-bold text-emerald-50/90 truncate">
                        {card.label}
                      </span>
                    </div>
                    <IconComp className={`w-4 h-4 shrink-0 ${card.iconCls}`} />
                  </div>

                  <p className={`text-xl sm:text-2xl font-black mt-1 tabular-nums ${card.valueCls}`}>
                    {toBanglaDigits(card.value)}
                  </p>
                </div>

                <div className="mt-1.5 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-100/80 tabular-nums">
                    <span>ছাত্র: {toBanglaDigits(card.studentCount)}</span>
                    <span>• উপস্থিত: {toBanglaDigits(card.deliveredCount)}</span>
                    {card.guestCount > 0 && (
                      <span className="text-[#FDE68A]">
                        • অতিথি: {toBanglaDigits(card.guestCount)}
                      </span>
                    )}
                  </div>
                  {/* {card.menuHint && (
                    <p className="text-[10px] text-emerald-100/70 truncate">
                      মেনু: {card.menuHint}
                    </p>
                  )} */}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Meal Delivery Progress Strip */}
        <div className="relative z-10 mt-3.5 pt-3 border-t border-white/12 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-[#EAB33C] transition-all duration-500"
              style={{ width: `${deliveryRate}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-emerald-100 shrink-0 tabular-nums">
            ছাত্র {toBanglaDigits(studentTotal)}
            {guestTotal > 0 ? ` • অতিথি ${toBanglaDigits(guestTotal)}` : ""} • উপস্থিত{" "}
            {toBanglaDigits(mealsToday.deliveredTotal || 0)} / {toBanglaDigits(mealsToday.total || 0)}{" "}
            ({toBanglaDigits(deliveryRate)}%)
          </span>
        </div>
      </section>

      <DailyRosterTab
        selectedDate={selectedDate}
        mealTypeFilter={mealTypeFilter}
        onMealTypeFilterChange={setMealTypeFilter}
        onTodayMenuLoaded={setTodayMenu}
        refreshTick={refreshTick}
        onRefreshDashboard={fetchDashboard}
        isGuestModalOpen={isGuestModalOpen}
        onOpenGuestModal={() => setIsGuestModalOpen(true)}
        onCloseGuestModal={() => setIsGuestModalOpen(false)}
      />
    </div>
  );
};

export default DailyRosterPage;
