import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Clock,
  Utensils,
  Save,
  Loader2,
  Sunrise,
  Sun,
  Moon,
  Coffee,
  Cookie,
  Sparkles,
  CopyCheck,
  Printer,
  Plus,
  Trash2,
  CalendarDays,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import boardingService from "../../../services/boardingService";
import { useAuth } from "../../../context/AuthContext";
import {
  WEEKDAYS_BN,
  WEEKDAY_KEYS,
  getTodayDateStr,
  getWeekdayKey,
  toBanglaDigits,
} from "./boardingConstants";
import BoardingPageHeader from "./BoardingPageHeader";

const CORE_MEAL_META = {
  Breakfast: {
    icon: Sunrise,
    order: 2,
    badgeCls: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    dotCls: "bg-amber-500",
    presets: ["খিচুড়ি ও ডিম", "রুটি ও সবজি", "পরোটা ও ডাল", "ভাত ও ভর্তা"],
  },
  Lunch: {
    icon: Sun,
    order: 3,
    badgeCls: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
    dotCls: "bg-sky-500",
    presets: ["ভাত, মাছ ও ডাল", "ভাত, মুরগি ও ডাল", "বিরিয়ানি / পোলাও", "ভাত, গরুর মাংস ও সবজি"],
  },
  Dinner: {
    icon: Moon,
    order: 5,
    badgeCls: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    dotCls: "bg-indigo-500",
    presets: ["ভাত, ডাল ও ভাজি", "ভাত, ডিম ও ডাল", "ভাত, মাছ ও সবজি", "রুটি ও মুরগির ঝোল"],
  },
};

const DEFAULT_EXTRA_SLOTS = [
  {
    id: "morning_half",
    meal_name_bn: "সকালের হাফ নাস্তা (টিফিন)",
    shortLabel: "হাফ নাস্তা",
    enabled: false,
    order: 1,
    start_time: "06:30",
    end_time: "07:00",
    default_menu: "রুটি ও ডিম / চা",
    weekly_menu: {},
    iconKey: "coffee",
    presets: ["রুটি ও ডিম", "চা ও বিস্কুট", "কলা ও পাউরুটি", "চিড়া ও দই"],
  },
  {
    id: "afternoon_snack",
    meal_name_bn: "বিকেলের নাস্তা",
    shortLabel: "বিকেলের নাস্তা",
    enabled: false,
    order: 4,
    start_time: "17:00",
    end_time: "17:30",
    default_menu: "চা ও বিস্কুট / মুড়ি",
    weekly_menu: {},
    iconKey: "cookie",
    presets: ["চা ও বিস্কুট", "মুড়ি ও ছোলা", "সিঙ্গারা / সমুচা", "মৌসুমি ফল"],
  },
];

const EXTRA_ICON_MAP = {
  coffee: Coffee,
  cookie: Cookie,
};

const WEEKDAY_SHORT_BN = {
  Saturday: "শনি",
  Sunday: "রবি",
  Monday: "সোম",
  Tuesday: "মঙ্গল",
  Wednesday: "বুধ",
  Thursday: "বৃহঃ",
  Friday: "শুক্র",
};

const getExtraStorageKey = (madrasaId) =>
  `madrasa_boarding_extra_meals_v1_${madrasaId || "default"}`;

const loadExtraSlots = (madrasaId) => {
  try {
    const raw = localStorage.getItem(getExtraStorageKey(madrasaId));
    if (!raw) return DEFAULT_EXTRA_SLOTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_EXTRA_SLOTS;
    return parsed.map((slot) => ({
      ...slot,
      weekly_menu: { ...(slot.weekly_menu || {}) },
    }));
  } catch {
    return DEFAULT_EXTRA_SLOTS;
  }
};

const formatTime12Bn = (timeStr) => {
  if (!timeStr || !timeStr.includes(":")) return timeStr || "--:--";
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const h12 = h % 12 || 12;
  const period = h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 17 ? "দুপুর" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${period} ${toBanglaDigits(h12)}:${toBanglaDigits(String(m).padStart(2, "0"))}`;
};

const MealSchedulePage = () => {
  const { currentMadrasa } = useAuth();
  const madrasaId = currentMadrasa?._id || currentMadrasa?.id || "default";

  const [loading, setLoading] = useState(true);
  const [schedules, setSchedules] = useState([]);
  const [extraSlots, setExtraSlots] = useState(() => loadExtraSlots(madrasaId));
  const [viewMode, setViewMode] = useState("week"); // "week" | "slots"
  const [dayFilter, setDayFilter] = useState("all"); // "all" | weekday key
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Add Custom Extra Meal Modal
  const [isAddSlotOpen, setIsAddSlotOpen] = useState(false);
  const [newSlotForm, setNewSlotForm] = useState({
    meal_name_bn: "",
    start_time: "11:00",
    end_time: "11:30",
    default_menu: "",
  });

  const todayWeekday = getWeekdayKey(getTodayDateStr());

  const fetchSchedules = useCallback(async () => {
    try {
      setLoading(true);
      const res = await boardingService.getSchedules();
      if (res.success) {
        setSchedules(
          (res.data || []).map((s) => ({
            ...s,
            weekly_menu: { ...(s.weekly_menu || {}) },
          }))
        );
        setDirty(false);
      }
    } catch {
      toast.error("মিল শিডিউল লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  useEffect(() => {
    setExtraSlots(loadExtraSlots(madrasaId));
  }, [madrasaId]);

  // Unified chronological slots (Core 3 meals + Enabled Extra/Snack slots)
  const unifiedActiveSlots = useMemo(() => {
    const core = schedules.map((s) => {
      const meta = CORE_MEAL_META[s.meal_name] || CORE_MEAL_META.Lunch;
      return {
        uid: `core:${s._id || s.meal_name}`,
        kind: "core",
        id: s._id,
        meal_name: s.meal_name,
        meal_name_bn: s.meal_name_bn || s.meal_name,
        start_time: s.start_time || "",
        end_time: s.end_time || "",
        default_menu: s.default_menu || "",
        weekly_menu: s.weekly_menu || {},
        icon: meta.icon,
        badgeCls: meta.badgeCls,
        dotCls: meta.dotCls,
        order: meta.order,
        presets: meta.presets || [],
      };
    });

    const extras = extraSlots
      .filter((e) => e.enabled)
      .map((e, idx) => ({
        uid: `extra:${e.id}`,
        kind: "extra",
        id: e.id,
        meal_name_bn: e.meal_name_bn,
        start_time: e.start_time || "",
        end_time: e.end_time || "",
        default_menu: e.default_menu || "",
        weekly_menu: e.weekly_menu || {},
        icon: EXTRA_ICON_MAP[e.iconKey] || Coffee,
        badgeCls:
          "bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-300 border-emerald-500/25",
        dotCls: "bg-[#EAB33C]",
        order: e.order ?? 4.5 + idx * 0.1,
        presets: e.presets || [],
      }));

    return [...core, ...extras].sort(
      (a, b) =>
        (a.start_time || "99:99").localeCompare(b.start_time || "99:99") || a.order - b.order
    );
  }, [schedules, extraSlots]);

  const updateCoreField = (coreId, field, value) => {
    setDirty(true);
    setSchedules((prev) =>
      prev.map((item) => (item._id === coreId ? { ...item, [field]: value } : item))
    );
  };

  const updateCoreWeeklyMenu = (coreId, day, value) => {
    setDirty(true);
    setSchedules((prev) =>
      prev.map((item) =>
        item._id === coreId
          ? { ...item, weekly_menu: { ...(item.weekly_menu || {}), [day]: value } }
          : item
      )
    );
  };

  const updateExtraField = (extraId, field, value) => {
    setDirty(true);
    setExtraSlots((prev) =>
      prev.map((item) => (item.id === extraId ? { ...item, [field]: value } : item))
    );
  };

  const updateExtraWeeklyMenu = (extraId, day, value) => {
    setDirty(true);
    setExtraSlots((prev) =>
      prev.map((item) =>
        item.id === extraId
          ? { ...item, weekly_menu: { ...(item.weekly_menu || {}), [day]: value } }
          : item
      )
    );
  };

  const toggleExtraSlot = (extraId) => {
    setDirty(true);
    setExtraSlots((prev) =>
      prev.map((item) => (item.id === extraId ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleFillSlotEmptyDays = (slot) => {
    if (!slot.default_menu?.trim()) {
      return toast.error("প্রথমে ডিফল্ট মেনু লিখুন");
    }
    const def = slot.default_menu.trim();
    if (slot.kind === "core") {
      setSchedules((prev) =>
        prev.map((item) => {
          if (item._id !== slot.id) return item;
          const nextMenu = { ...(item.weekly_menu || {}) };
          for (const day of WEEKDAY_KEYS) {
            if (!String(nextMenu[day] || "").trim()) nextMenu[day] = def;
          }
          return { ...item, weekly_menu: nextMenu };
        })
      );
    } else {
      setExtraSlots((prev) =>
        prev.map((item) => {
          if (item.id !== slot.id) return item;
          const nextMenu = { ...(item.weekly_menu || {}) };
          for (const day of WEEKDAY_KEYS) {
            if (!String(nextMenu[day] || "").trim()) nextMenu[day] = def;
          }
          return { ...item, weekly_menu: nextMenu };
        })
      );
    }
    setDirty(true);
    toast.success(`${slot.meal_name_bn} এর ফাঁকা দিনগুলোতে ডিফল্ট মেনু বসানো হয়েছে`);
  };

  const handleAddCustomSlot = (e) => {
    e.preventDefault();
    if (!newSlotForm.meal_name_bn.trim()) {
      return toast.error("খাবারের বেলার নাম লিখুন (যেমন: মধ্যসকাল নাস্তা)");
    }
    const customSlot = {
      id: `custom_${Date.now()}`,
      meal_name_bn: newSlotForm.meal_name_bn.trim(),
      shortLabel: newSlotForm.meal_name_bn.trim(),
      enabled: true,
      isCustom: true,
      order: 6,
      start_time: newSlotForm.start_time || "11:00",
      end_time: newSlotForm.end_time || "11:30",
      default_menu: newSlotForm.default_menu.trim(),
      weekly_menu: {},
      iconKey: "cookie",
      presets: [],
    };
    setExtraSlots((prev) => [...prev, customSlot]);
    setDirty(true);
    setNewSlotForm({
      meal_name_bn: "",
      start_time: "11:00",
      end_time: "11:30",
      default_menu: "",
    });
    setIsAddSlotOpen(false);
    toast.success("নতুন খাবার বেলা যোগ করা হয়েছে — সংরক্ষণ করতে ভুলবেন না");
  };

  const handleRemoveCustomSlot = (extraId) => {
    setExtraSlots((prev) => prev.filter((item) => item.id !== extraId));
    setDirty(true);
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      await Promise.all(
        schedules.map((s) =>
          boardingService.updateSchedule(s._id, {
            start_time: s.start_time,
            end_time: s.end_time,
            default_menu: s.default_menu,
            weekly_menu: s.weekly_menu,
          })
        )
      );
      localStorage.setItem(getExtraStorageKey(madrasaId), JSON.stringify(extraSlots));
      setDirty(false);
      toast.success("সকল বেলার সময়সূচি ও সাপ্তাহিক মেনু সংরক্ষিত হয়েছে");
      fetchSchedules();
    } catch (err) {
      toast.error(err.response?.data?.message || "শিডিউল আপডেট ব্যর্থ হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  const handlePrintWeeklyChart = () => {
    const printWin = window.open("", "_blank", "width=1100,height=780");
    if (!printWin) return toast.error("পপ-আপ ব্লক করা আছে, অনুগ্রহ করে অনুমোদন দিন");

    const colsHtml = unifiedActiveSlots
      .map(
        (slot) =>
          `<th>${slot.meal_name_bn}<br/><span style="font-weight:normal;font-size:11px;color:#d1fae5;">${formatTime12Bn(
            slot.start_time
          )} - ${formatTime12Bn(slot.end_time)}</span></th>`
      )
      .join("");

    const rowsHtml = WEEKDAY_KEYS.map((day) => {
      const cells = unifiedActiveSlots
        .map((slot) => {
          const val = slot.weekly_menu?.[day]?.trim() || slot.default_menu || "-";
          return `<td>${val}</td>`;
        })
        .join("");
      const isFriday = day === "Friday";
      return `<tr class="${isFriday ? "friday" : ""}">
        <td class="day-col">${WEEKDAYS_BN[day]}${isFriday ? " (জুমা)" : ""}</td>
        ${cells}
      </tr>`;
    }).join("");

    const html = `<!DOCTYPE html>
      <html lang="bn">
      <head>
        <meta charset="UTF-8" />
        <title>সাপ্তাহিক মিল ও মেনু চার্ট</title>
        <style>
          @page { size: landscape; margin: 12mm; }
          body { font-family: 'Baloo Da 2', 'Hind Siliguri', Arial, sans-serif; color: #0f172a; margin: 0; }
          .header { text-align: center; border-bottom: 2px solid #123628; padding-bottom: 10px; margin-bottom: 14px; }
          .header h1 { margin: 0; font-size: 20px; color: #123628; }
          .header p { margin: 3px 0 0; font-size: 12px; color: #475569; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th { background: #123628; color: #fff; padding: 9px 10px; border: 1px solid #123628; text-align: center; }
          td { padding: 9px 10px; border: 1px solid #cbd5e1; text-align: center; }
          .day-col { font-weight: 700; background: #f8fafc; text-align: left; white-space: nowrap; }
          tr.friday td { background: #fffbeb; }
          tr.friday .day-col { background: #fef3c7; color: #92400e; }
          .footer { margin-top: 20px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${currentMadrasa?.name || "মাদ্রাসা বোর্ডিং বিভাগ"} — সাপ্তাহিক খাবার ও মেনু চার্ট</h1>
          <p>${currentMadrasa?.address || "সকাল, দুপুর, নাস্তা ও রাতের খাবারের সময়সূচি"}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th style="text-align:left;">বার</th>
              ${colsHtml}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="footer">
          <span>প্রস্তুতকারক: বোর্ডিং সুপারভাইজার</span>
          <span>অনুমোদন: মুহতামিম / অধ্যক্ষ</span>
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>`;

    printWin.document.write(html);
    printWin.document.close();
  };

  const visibleDays = dayFilter === "all" ? WEEKDAY_KEYS : [dayFilter];
  const enabledExtrasCount = extraSlots.filter((e) => e.enabled).length;

  return (
    <div className="space-y-4 sm:space-y-5 font-bangla animate-in fade-in duration-300 pb-10">
      <BoardingPageHeader
        title="মিল শিডিউল ও সাপ্তাহিক মেনু চার্ট"
        subtitle="সকাল, দুপুর, রাত ছাড়াও হাফ নাস্তা বা বিকেলের নাস্তাসহ পূর্ণ সপ্তাহের মেনু সহজে সাজান"
        icon={Utensils}
        rightActions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintWeeklyChart}
              disabled={loading || unifiedActiveSlots.length === 0}
              className="h-10 px-3 rounded-2xl bg-surface border border-border text-xs font-bold text-fg-main hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Printer className="w-4 h-4 text-[#1C7D5A] shrink-0" />
              <span className="hidden sm:inline">চার্ট প্রিন্ট</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || loading}
              className="h-10 px-3.5 sm:px-4 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-2xl shadow-xs flex items-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Save className="w-4 h-4 shrink-0" />
              )}
              <span>সব সংরক্ষণ</span>
              {dirty && (
                <span className="w-2 h-2 rounded-full bg-[#EAB33C] shrink-0" />
              )}
            </button>
          </div>
        }
      />



      {/* Mode Switcher & Day Filter Dock */}
      <section className="bg-surface border border-border rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* 2 Intuitive Modes */}
          <div className="grid grid-cols-2 gap-1.5 bg-background border border-border rounded-xl p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${viewMode === "week"
                ? "bg-[#1C7D5A] text-white shadow-xs"
                : "text-fg-muted hover:text-fg-main"
                }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span>সাপ্তাহিক মেনু চার্ট</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("slots")}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${viewMode === "slots"
                ? "bg-[#1C7D5A] text-white shadow-xs"
                : "text-fg-muted hover:text-fg-main"
                }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>
                বেলা ও সময়
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsAddSlotOpen(true)}
            className="h-9 px-3.5 rounded-xl border border-[#1C7D5A]/30 bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>নতুন নাস্তা / বেলা যোগ করুন</span>
          </button>
        </div>

        {/* Day Quick Filter Pills (shown in Week View) */}
        {viewMode === "week" && (
          <div className="pt-2.5 border-t border-border flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setDayFilter("all")}
              className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${dayFilter === "all"
                ? "bg-[#123628] dark:bg-[#1C7D5A] text-white border-transparent"
                : "bg-background text-fg-muted border-border hover:text-fg-main"
                }`}
            >
              পুরো সপ্তাহ (৭ দিন)
            </button>
            {WEEKDAY_KEYS.map((day) => {
              const active = dayFilter === day;
              const isToday = day === todayWeekday;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDayFilter(day)}
                  className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border inline-flex items-center gap-1 ${active
                    ? "bg-[#123628] dark:bg-[#1C7D5A] text-white border-transparent"
                    : isToday
                      ? "bg-emerald-500/10 text-[#1C7D5A] dark:text-emerald-300 border-[#1C7D5A]/35"
                      : "bg-background text-fg-muted border-border hover:text-fg-main"
                    }`}
                >
                  <span>{WEEKDAY_SHORT_BN[day]}</span>
                  {isToday && <span className="w-1.5 h-1.5 rounded-full bg-[#EAB33C]" />}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-surface border border-border animate-pulse"
            />
          ))}
        </div>
      ) : viewMode === "week" ? (
        /* VIEW 1: Day-by-Day Unified Weekly Menu Cards */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          {visibleDays.map((day) => {
            const isFriday = day === "Friday";
            const isToday = day === todayWeekday;

            return (
              <section
                key={day}
                className={`bg-surface rounded-2xl border p-4 shadow-xs space-y-3 transition-colors ${isFriday
                  ? "border-amber-300/90 dark:border-amber-700/60"
                  : isToday
                    ? "border-[#1C7D5A]/60 ring-1 ring-[#1C7D5A]/20"
                    : "border-border"
                  }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${isFriday ? "bg-amber-500" : isToday ? "bg-[#1C7D5A]" : "bg-slate-400"
                        }`}
                    />
                    <h3 className="text-sm sm:text-base font-black text-fg-main">
                      {WEEKDAYS_BN[day]}
                    </h3>
                    {isToday && (
                      <span className="px-2 py-0.5 rounded-full bg-[#1C7D5A] text-white text-[10px] font-bold">
                        আজ
                      </span>
                    )}
                    {isFriday && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25 text-[10px] font-bold">
                        <Sparkles className="w-2.5 h-2.5" />
                        জুমা স্পেশাল
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-semibold text-fg-muted">
                    {toBanglaDigits(unifiedActiveSlots.length)} বেলা
                  </span>
                </div>

                {/* All Active Meals for this Day */}
                <div className="space-y-2.5">
                  {unifiedActiveSlots.map((slot) => {
                    const IconComp = slot.icon;
                    const value = slot.weekly_menu?.[day] || "";

                    return (
                      <div key={slot.uid} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-fg-main">
                            <span
                              className={`inline-flex items-center justify-center w-6 h-6 rounded-lg border ${slot.badgeCls}`}
                            >
                              <IconComp className="w-3.5 h-3.5" />
                            </span>
                            <span>{slot.meal_name_bn}</span>
                          </label>
                          <span className="text-[10px] font-semibold text-fg-muted tabular-nums">
                            {formatTime12Bn(slot.start_time)} - {formatTime12Bn(slot.end_time)}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={value}
                          onChange={(e) =>
                            slot.kind === "core"
                              ? updateCoreWeeklyMenu(slot.id, day, e.target.value)
                              : updateExtraWeeklyMenu(slot.id, day, e.target.value)
                          }
                          placeholder={
                            slot.default_menu
                              ? `ডিফল্ট: ${slot.default_menu}`
                              : "মেনু লিখুন (যেমন: ভাত, মাছ ও ডাল)..."
                          }
                          className="w-full h-10 px-3 bg-background border border-border rounded-xl text-xs sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/55 focus:outline-none focus:border-[#1C7D5A] transition-colors"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* VIEW 2: Meal Slots, Timings, Extra Half-Nasta / Afternoon Snack Toggles & Default Menus */
        <div className="space-y-4">
          {/* Optional Snack / Extra Slots Toggle Cards */}
          <section className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-fg-main">
                  অতিরিক্ত নাস্তা ও টিফিন বেলা (ঐচ্ছিক)
                </h3>

              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {extraSlots.map((slot) => {
                const IconComp = EXTRA_ICON_MAP[slot.iconKey] || Coffee;
                return (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border p-4 space-y-3 transition-colors ${slot.enabled
                      ? "bg-emerald-50/40 dark:bg-emerald-950/15 border-[#1C7D5A]/45"
                      : "bg-background/70 border-border opacity-85"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold text-fg-main truncate">
                            {slot.meal_name_bn}
                          </h4>
                          <p className="text-[11px] text-fg-muted">
                            {slot.enabled ? "মেনু চার্টে সক্রিয় আছে" : "বর্তমানে বন্ধ আছে"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {slot.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomSlot(slot.id)}
                            aria-label="কাস্টম বেলা মুছুন"
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={slot.enabled}
                          onClick={() => toggleExtraSlot(slot.id)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${slot.enabled ? "bg-[#1C7D5A]" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${slot.enabled ? "translate-x-6" : "translate-x-1"
                              }`}
                          />
                        </button>
                      </div>
                    </div>

                    {slot.enabled && (
                      <div className="space-y-3 pt-2 border-t border-border">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                              শুরুর সময়
                            </label>
                            <input
                              type="time"
                              value={slot.start_time || ""}
                              onChange={(e) =>
                                updateExtraField(slot.id, "start_time", e.target.value)
                              }
                              className="w-full h-9 px-2.5 bg-surface border border-border rounded-xl text-xs font-semibold text-fg-main"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                              শেষ সময়
                            </label>
                            <input
                              type="time"
                              value={slot.end_time || ""}
                              onChange={(e) =>
                                updateExtraField(slot.id, "end_time", e.target.value)
                              }
                              className="w-full h-9 px-2.5 bg-surface border border-border rounded-xl text-xs font-semibold text-fg-main"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <label className="text-[11px] font-bold text-fg-muted">
                              ডিফল্ট নাস্তা মেনু
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                handleFillSlotEmptyDays({ ...slot, kind: "extra" })
                              }
                              className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CopyCheck className="w-3 h-3" />
                              ফাঁকা দিনে বসাও
                            </button>
                          </div>
                          <input
                            type="text"
                            value={slot.default_menu || ""}
                            onChange={(e) =>
                              updateExtraField(slot.id, "default_menu", e.target.value)
                            }
                            placeholder="যেমন: রুটি, ডিম ও চা"
                            className="w-full h-9 px-3 bg-surface border border-border rounded-xl text-xs font-semibold text-fg-main"
                          />
                        </div>

                        {slot.presets?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {slot.presets.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() =>
                                  updateExtraField(slot.id, "default_menu", preset)
                                }
                                className="px-2.5 py-1 rounded-lg bg-surface border border-border text-[10px] font-bold text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/40 cursor-pointer"
                              >
                                + {preset}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Core 3 Meals Timing & Default Menu Setup */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {schedules.map((s) => {
              const meta = CORE_MEAL_META[s.meal_name] || CORE_MEAL_META.Lunch;
              const IconComp = meta.icon;

              return (
                <div
                  key={s._id || s.meal_name}
                  className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl border ${meta.badgeCls}`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-fg-main">
                          {s.meal_name_bn || s.meal_name}
                        </h4>
                        <p className="text-[11px] font-semibold text-fg-muted tabular-nums">
                          {formatTime12Bn(s.start_time)} - {formatTime12Bn(s.end_time)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-fg-muted mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#1C7D5A]" /> শুরু
                      </label>
                      <input
                        type="time"
                        value={s.start_time || ""}
                        onChange={(e) => updateCoreField(s._id, "start_time", e.target.value)}
                        className="w-full h-9 px-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-fg-main"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-fg-muted mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#1C7D5A]" /> শেষ
                      </label>
                      <input
                        type="time"
                        value={s.end_time || ""}
                        onChange={(e) => updateCoreField(s._id, "end_time", e.target.value)}
                        className="w-full h-9 px-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-fg-main"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-bold text-fg-muted">ডিফল্ট মেনু</label>
                      <button
                        type="button"
                        onClick={() =>
                          handleFillSlotEmptyDays({
                            kind: "core",
                            id: s._id,
                            meal_name_bn: s.meal_name_bn || s.meal_name,
                            default_menu: s.default_menu,
                          })
                        }
                        className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CopyCheck className="w-3 h-3" />
                        ফাঁকা দিনে বসাও
                      </button>
                    </div>
                    <input
                      type="text"
                      value={s.default_menu || ""}
                      onChange={(e) => updateCoreField(s._id, "default_menu", e.target.value)}
                      placeholder="যেমন: ভাত, ডাল ও মাছ"
                      className="w-full h-9 px-3 bg-background border border-border rounded-xl text-xs font-semibold text-fg-main"
                    />
                  </div>

                  {meta.presets?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {meta.presets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => updateCoreField(s._id, "default_menu", preset)}
                          className="px-2.5 py-1 rounded-lg bg-background border border-border text-[10px] font-bold text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/40 cursor-pointer"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* Floating / Bottom Save Bar */}
      {!loading && schedules.length > 0 && (
        <div className="bg-surface border border-border rounded-2xl p-3.5 sm:px-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs font-semibold text-fg-muted flex items-center gap-2">
            {dirty ? (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 font-bold">
                অসংরক্ষিত পরিবর্তন রয়েছে
              </span>
            ) : (
              <span>সাপ্তাহিক মেনু ও সময়সূচি সর্বশেষ অবস্থায় সংরক্ষিত আছে।</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="h-10 px-5 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>সব পরিবর্তন সংরক্ষণ করুন</span>
          </button>
        </div>
      )}

      {/* Add Custom Meal Slot Modal */}
      {isAddSlotOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddSlotOpen(false)}
        >
          <form
            onSubmit={handleAddCustomSlot}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-border rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">নতুন নাস্তা / খাবার বেলা</h3>
                <p className="text-xs text-emerald-100/80">
                  যেমন: হাফ নাস্তা, দুপুরের টিফিন, বা আসরের নাস্তা
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddSlotOpen(false)}
                className="p-2 hover:bg-white/15 rounded-xl cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                  বেলার নাম *
                </label>
                <input
                  type="text"
                  required
                  value={newSlotForm.meal_name_bn}
                  onChange={(e) =>
                    setNewSlotForm({ ...newSlotForm, meal_name_bn: e.target.value })
                  }
                  placeholder="যেমন: সকালের হাফ নাস্তা / মধ্যসকাল টিফিন"
                  className="w-full h-10 px-3.5 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                    শুরুর সময়
                  </label>
                  <input
                    type="time"
                    value={newSlotForm.start_time}
                    onChange={(e) =>
                      setNewSlotForm({ ...newSlotForm, start_time: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                    শেষ হওয়ার সময়
                  </label>
                  <input
                    type="time"
                    value={newSlotForm.end_time}
                    onChange={(e) =>
                      setNewSlotForm({ ...newSlotForm, end_time: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                  ডিফল্ট মেনু (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={newSlotForm.default_menu}
                  onChange={(e) =>
                    setNewSlotForm({ ...newSlotForm, default_menu: e.target.value })
                  }
                  placeholder="যেমন: ডিম, রুটি ও চা"
                  className="w-full h-10 px-3.5 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-background/60 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddSlotOpen(false)}
                className="h-10 px-4 text-xs font-bold text-fg-muted hover:text-fg-main rounded-xl cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="h-10 px-5 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>যোগ করুন</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default MealSchedulePage;
