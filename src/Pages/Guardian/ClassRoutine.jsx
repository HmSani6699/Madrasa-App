import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  User,
  Loader2,
  Printer,
  BookOpen,
  LayoutGrid,
  List,
  Download,
  X,
  GraduationCap,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const DAYS_ORDER = [
  { key: "Saturday", bn: "শনিবার" },
  { key: "Sunday", bn: "রবিবার" },
  { key: "Monday", bn: "সোমবার" },
  { key: "Tuesday", bn: "মঙ্গলবার" },
  { key: "Wednesday", bn: "বুধবার" },
  { key: "Thursday", bn: "বৃহস্পতিবার" },
  { key: "Friday", bn: "শুক্রবার" },
];

const JS_WEEKDAY_KEYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const PERIOD_ACCENTS = [
  "bg-[#e8f5f0]/80 dark:bg-[#1C7D5A]/15 border-[#1C7D5A]/20 text-[#123628] dark:text-emerald-100",
  "bg-[#fef8eb]/90 dark:bg-[#EAB33C]/10 border-[#EAB33C]/30 text-[#123628] dark:text-amber-100",
  "bg-slate-50 dark:bg-slate-800/70 border-border text-fg-main",
];

const normalizeDayKey = (day) => {
  const cleaned = String(day || "").trim();
  if (!cleaned) return "";
  if (cleaned.toLowerCase() === "saturdy") return "Saturday";
  const matched = DAYS_ORDER.find(
    (d) => d.key.toLowerCase() === cleaned.toLowerCase()
  );
  return matched ? matched.key : cleaned;
};

const GuardianClassRoutine = () => {
  const { activeChild, currentMadrasa } = useAuth();
  const [routines, setRoutines] = useState([]);
  const [childInfo, setChildInfo] = useState(null);
  const [madrasaInfo, setMadrasaInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [viewMode, setViewMode] = useState("list"); // "list" | "grid"
  const [selectedDay, setSelectedDay] = useState("all");
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const pdfCaptureRef = useRef(null);

  const todayKey = JS_WEEKDAY_KEYS[new Date().getDay()];
  const todayLabelBn =
    DAYS_ORDER.find((d) => d.key === todayKey)?.bn || todayKey;

  const fetchRoutine = useCallback(async () => {
    if (!activeChild?.id) {
      setRoutines([]);
      setChildInfo(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getRoutine(activeChild.id);
      if (res?.success) {
        setRoutines(res.data?.routines || []);
        setChildInfo(res.data?.child || null);
        setMadrasaInfo(res.data?.madrasa || null);
      }
    } catch (err) {
      console.error("Failed to fetch routine:", err);
      toast.error("ক্লাস রুটিন লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchRoutine();
  }, [fetchRoutine]);

  // Merge multiple routine documents for the same day safely and sort periods by startTime
  const routineMap = useMemo(() => {
    const map = new Map();
    DAYS_ORDER.forEach((d) => map.set(d.key, []));

    routines.forEach((r) => {
      const dayKey = normalizeDayKey(r.day);
      if (!dayKey) return;
      if (!map.has(dayKey)) map.set(dayKey, []);
      const existing = map.get(dayKey);
      const merged = [...existing, ...(r.periods || [])];
      const unique = [];
      const seen = new Set();

      merged.forEach((p) => {
        const sig = `${p.startTime || ""}|${p.endTime || ""}|${p.subject || ""}|${p.teacher || ""}`;
        if (!seen.has(sig)) {
          seen.add(sig);
          unique.push(p);
        }
      });

      unique.sort((a, b) =>
        String(a.startTime || "").localeCompare(String(b.startTime || ""))
      );
      map.set(dayKey, unique);
    });

    return map;
  }, [routines]);

  const stats = useMemo(() => {
    let totalPeriods = 0;
    const subjectsSet = new Set();

    routineMap.forEach((periods) => {
      totalPeriods += periods.length;
      periods.forEach((p) => {
        if (p.subject) subjectsSet.add(p.subject);
      });
    });

    const todayPeriods = routineMap.get(todayKey)?.length || 0;
    return {
      totalPeriods,
      todayPeriods,
      uniqueSubjects: subjectsSet.size,
    };
  }, [routineMap, todayKey]);

  const visibleDays = useMemo(() => {
    if (selectedDay === "all") return DAYS_ORDER;
    return DAYS_ORDER.filter((d) => d.key === selectedDay);
  }, [selectedDay]);

  const effectiveChild = childInfo || activeChild;
  const effectiveMadrasa = madrasaInfo || currentMadrasa;

  const handleDownloadPDF = async () => {
    if (stats.totalPeriods === 0 || !pdfCaptureRef.current) {
      toast.error("ডাউনলোড করার মতো কোনো রুটিন পাওয়া যায়নি");
      return;
    }

    try {
      setExporting(true);
      const node = pdfCaptureRef.current;
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(dataUrl);
      const ratio = Math.min(
        pageWidth / imgProps.width,
        pageHeight / imgProps.height
      );
      const renderWidth = imgProps.width * ratio;
      const renderHeight = imgProps.height * ratio;

      pdf.addImage(dataUrl, "PNG", 0, 0, renderWidth, renderHeight);
      const fileName = `${(effectiveChild?.name || "Student").replace(/\s+/g, "_")}_Class_Routine.pdf`;
      pdf.save(fileName);
      toast.success("রুটিন PDF ডাউনলোড সম্পন্ন হয়েছে");
    } catch (err) {
      console.error("PDF export error:", err);
      toast.error("PDF তৈরি করতে সমস্যা হয়েছে, অনুগ্রহ করে প্রিন্ট ব্যবহার করুন");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Print-Only Institutional Header (100% Dynamic from DB) */}
      <div className="hidden print:block border-b-2 border-[#123628] pb-4 mb-4">
        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold text-[#123628]">
            {effectiveMadrasa?.name || "মাদ্রাসা"}
          </h1>
          {effectiveMadrasa?.address && (
            <p className="text-xs text-slate-600">{effectiveMadrasa.address}</p>
          )}
          {effectiveMadrasa?.phone && (
            <p className="text-xs text-slate-600">ফোন: {effectiveMadrasa.phone}</p>
          )}
          <div className="pt-2">
            <span className="inline-block px-4 py-1 rounded-full bg-[#e8f5f0] text-[#123628] text-xs font-bold border border-[#1C7D5A]/30">
              সাপ্তাহিক ক্লাস রুটিন
            </span>
          </div>
        </div>
        {effectiveChild && (
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
            <span>শিক্ষার্থী: {effectiveChild.name}</span>
            <span>শ্রেণি: {effectiveChild.class || "—"}</span>
            {effectiveChild.section && <span>শাখা: {effectiveChild.section}</span>}
            {effectiveChild.roll && <span>রোল: {effectiveChild.roll}</span>}
          </div>
        )}
      </div>

      {/* Main Site Branded Header Banner */}
      <div className="print:hidden bg-gradient-to-r from-[#123628] via-[#175740] to-[#1C7D5A] rounded-2xl p-5 md:p-6 text-white shadow-sm relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6 text-[#EAB33C]" />
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-100/80">
                {effectiveMadrasa?.name || "অভিভাবক পোর্টাল"} • সাপ্তাহিক সময়সূচী
              </p>
              <h1 className="text-lg md:text-xl font-bold tracking-tight">
                সাপ্তাহিক ক্লাস রুটিন
              </h1>
              {effectiveChild && (
                <p className="text-xs text-emerald-100/90 mt-0.5 flex flex-wrap items-center gap-x-2">
                  <span className="font-semibold text-white">{effectiveChild.name}</span>
                  {effectiveChild.class && <span>• {effectiveChild.class}</span>}
                  {effectiveChild.section && <span>({effectiveChild.section})</span>}
                  {effectiveChild.roll && <span>• রোল {effectiveChild.roll}</span>}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Switcher (Matching Main Site ClassSchedule) */}
            <div className="flex bg-white/10 p-1 rounded-xl border border-white/15">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === "list"
                    ? "bg-white text-[#123628]"
                    : "text-white/80 hover:text-white"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                তালিকা
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white text-[#123628]"
                    : "text-white/80 hover:text-white"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                গ্রিড
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#EAB33C]" />
              প্রিন্ট
            </button>

            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={exporting || loading || stats.totalPeriods === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] disabled:opacity-50 text-[#123628] text-xs font-bold transition-colors cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {exporting ? "ডাউনলোড হচ্ছে..." : "PDF ডাউনলোড"}
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Child Selector */}
      <div className="print:hidden">
        <ChildSelectorBar compact />
      </div>

      {/* Dynamic Summary Stats */}
      {!loading && stats.totalPeriods > 0 && (
        <div className="print:hidden grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-fg-muted">
                আজকের ক্লাস ({todayLabelBn})
              </p>
              <h3 className="text-2xl font-bold text-[#1C7D5A] mt-0.5">
                {stats.todayPeriods}টি
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A]">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-fg-muted">সাপ্তাহিক মোট পিরিয়ড</p>
              <h3 className="text-2xl font-bold text-fg-main mt-0.5">
                {stats.totalPeriods}টি
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-[#fef8eb] dark:bg-[#EAB33C]/15 text-[#c99327]">
              <Calendar className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-fg-muted">নির্ধারিত বিষয়</p>
              <h3 className="text-2xl font-bold text-fg-main mt-0.5">
                {stats.uniqueSubjects}টি
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A]">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Day Filter Tabs */}
      {!loading && stats.totalPeriods > 0 && (
        <div className="print:hidden bg-surface border border-border rounded-2xl p-2 shadow-xs flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedDay("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              selectedDay === "all"
                ? "bg-[#1C7D5A] text-white"
                : "text-fg-muted hover:bg-background hover:text-fg-main"
            }`}
          >
            সকল দিন ({stats.totalPeriods})
          </button>

          {DAYS_ORDER.map((day) => {
            const count = routineMap.get(day.key)?.length || 0;
            if (count === 0) return null;
            const isToday = day.key === todayKey;
            const active = selectedDay === day.key;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedDay(day.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-[#1C7D5A] text-white"
                    : isToday
                    ? "bg-[#e8f5f0] dark:bg-[#1C7D5A]/15 text-[#123628] dark:text-emerald-200 border border-[#1C7D5A]/30"
                    : "text-fg-muted hover:bg-background hover:text-fg-main"
                }`}
              >
                <span>{day.bn}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-background text-fg-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Routine Content */}
      {loading ? (
        <div className="bg-surface border border-border rounded-2xl py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
          <span>ক্লাস রুটিন লোড হচ্ছে...</span>
        </div>
      ) : stats.totalPeriods === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-16 px-4 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center mx-auto">
            <Calendar className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-fg-main">
            কোনো ক্লাস রুটিন পাওয়া যায়নি
          </p>
          <p className="text-xs text-fg-muted max-w-md mx-auto">
            {effectiveChild?.class
              ? `${effectiveChild.class} শ্রেণির জন্য অ্যাডমিন প্যানেল থেকে ক্লাস রুটিন যুক্ত করা হলে এখানে স্বয়ংক্রিয়ভাবে দেখাবে।`
              : "এই শিক্ষার্থীর শ্রেণির জন্য এখনো কোনো ক্লাস রুটিন তৈরি করা হয়নি।"}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        /* Weekly Grid View (Matched with Admin ClassSchedule) */
        <div className="bg-surface border border-border rounded-2xl p-4 md:p-5 shadow-xs overflow-x-auto">
          <div className="flex gap-4 min-w-max">
            {visibleDays.map((day) => {
              const periods = routineMap.get(day.key) || [];
              const isToday = day.key === todayKey;
              return (
                <div key={day.key} className="w-56 shrink-0 flex flex-col gap-3">
                  <div
                    className={`px-4 py-2.5 rounded-xl text-center border flex items-center justify-center gap-2 ${
                      isToday
                        ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                        : "bg-[#1C7D5A]/10 text-[#123628] dark:text-emerald-200 border-[#1C7D5A]/15"
                    }`}
                  >
                    <span className="text-sm font-bold">{day.bn}</span>
                    {isToday && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#EAB33C] text-[#123628] text-[10px] font-bold">
                        আজ
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    {periods.length > 0 ? (
                      periods.map((p, idx) => (
                        <button
                          key={`${day.key}-${idx}`}
                          type="button"
                          onClick={() =>
                            setSelectedPeriod({ ...p, dayBn: day.bn, dayEn: day.key })
                          }
                          className={`w-full text-left p-3.5 rounded-xl border shadow-2xs hover:shadow-md transition-all flex flex-col gap-2.5 cursor-pointer ${
                            PERIOD_ACCENTS[idx % PERIOD_ACCENTS.length]
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px] font-bold opacity-85">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#1C7D5A]" />
                              {p.startTime} - {p.endTime}
                            </span>
                            {p.roomNumber && (
                              <span className="inline-flex items-center gap-0.5 text-[10px]">
                                <MapPin className="w-3 h-3" />
                                {p.roomNumber}
                              </span>
                            )}
                          </div>

                          <div>
                            <p className="text-sm font-bold leading-snug line-clamp-2">
                              {p.subject}
                            </p>
                            {p.subjectCode && (
                              <span className="text-[10px] font-semibold opacity-70">
                                কোড: {p.subjectCode}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 bg-white/75 dark:bg-slate-900/50 p-1.5 rounded-lg border border-black/5">
                            <div className="w-6 h-6 rounded-md overflow-hidden bg-[#e8f5f0] text-[#1C7D5A] flex items-center justify-center shrink-0">
                              {p.teacherPhoto ? (
                                <img
                                  src={p.teacherPhoto}
                                  alt={p.teacher}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <User className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                              {p.teacher}
                            </span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="h-28 rounded-xl border-2 border-dashed border-border flex items-center justify-center text-[11px] font-semibold text-fg-muted">
                        ক্লাস নেই
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* List / Day-Cards View (Matched with Guardian & Teacher Portal) */
        <div className="space-y-3">
          {visibleDays.map((day) => {
            const periods = routineMap.get(day.key) || [];
            if (periods.length === 0) return null;
            const isToday = day.key === todayKey;

            return (
              <div
                key={day.key}
                className={`bg-surface border rounded-2xl p-4 md:p-5 shadow-xs break-inside-avoid ${
                  isToday
                    ? "border-[#1C7D5A]/60 ring-1 ring-[#1C7D5A]/20"
                    : "border-border"
                }`}
              >
                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#123628] dark:text-emerald-200">
                      {day.bn} ({day.key})
                    </h3>
                    {isToday && (
                      <span className="px-2 py-0.5 rounded-full bg-[#1C7D5A] text-white text-[10px] font-bold">
                        আজ
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-fg-muted">
                    {periods.length}টি পিরিয়ড
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {periods.map((p, idx) => (
                    <button
                      key={`${day.key}-${idx}`}
                      type="button"
                      onClick={() =>
                        setSelectedPeriod({ ...p, dayBn: day.bn, dayEn: day.key })
                      }
                      className="p-3.5 rounded-xl bg-background border border-border hover:border-[#1C7D5A]/50 text-left space-y-2.5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-fg-main group-hover:text-[#1C7D5A] truncate transition-colors">
                          {p.subject}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] text-[10px] font-bold shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {p.startTime} - {p.endTime}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-fg-muted">
                        <span className="flex items-center gap-1.5 truncate font-medium text-fg-main">
                          <span className="w-5 h-5 rounded-full overflow-hidden bg-[#e8f5f0] text-[#1C7D5A] flex items-center justify-center shrink-0">
                            {p.teacherPhoto ? (
                              <img
                                src={p.teacherPhoto}
                                alt={p.teacher}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-3 h-3" />
                            )}
                          </span>
                          <span className="truncate">{p.teacher}</span>
                        </span>
                        {p.roomNumber && (
                          <span className="flex items-center gap-1 shrink-0">
                            <MapPin className="w-3 h-3 text-[#EAB33C]" />
                            কক্ষ {p.roomNumber}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Period Details Modal */}
      {selectedPeriod && (
        <div
          className="print:hidden fixed inset-0 z-[200] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedPeriod(null)}
        >
          <div
            className="bg-surface border border-border rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#123628] to-[#1C7D5A] p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-[#EAB33C]" />
                </div>
                <div>
                  <p className="text-[11px] text-emerald-100/80">
                    {selectedPeriod.dayBn} ({selectedPeriod.dayEn})
                  </p>
                  <h3 className="text-base font-bold">{selectedPeriod.subject}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPeriod(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-background border border-border">
                  <p className="text-fg-muted mb-0.5">সময়</p>
                  <p className="font-bold text-fg-main flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#1C7D5A]" />
                    {selectedPeriod.startTime} - {selectedPeriod.endTime}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background border border-border">
                  <p className="text-fg-muted mb-0.5">কক্ষ নম্বর</p>
                  <p className="font-bold text-fg-main flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#EAB33C]" />
                    {selectedPeriod.roomNumber
                      ? `কক্ষ ${selectedPeriod.roomNumber}`
                      : "নির্ধারিত নয়"}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-background border border-border flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-[#e8f5f0] text-[#1C7D5A] flex items-center justify-center shrink-0">
                  {selectedPeriod.teacherPhoto ? (
                    <img
                      src={selectedPeriod.teacherPhoto}
                      alt={selectedPeriod.teacher}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-fg-muted">দায়িত্বপ্রাপ্ত শিক্ষক</p>
                  <p className="text-sm font-bold text-fg-main">
                    {selectedPeriod.teacher}
                  </p>
                  {selectedPeriod.teacherDesignation && (
                    <p className="text-[11px] text-[#1C7D5A] font-medium">
                      {selectedPeriod.teacherDesignation}
                    </p>
                  )}
                </div>
              </div>

              {selectedPeriod.subjectCode && (
                <div className="p-3 rounded-xl bg-background border border-border flex items-center justify-between">
                  <span className="text-fg-muted">বিষয় কোড</span>
                  <span className="font-bold text-fg-main">
                    {selectedPeriod.subjectCode}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Offscreen Dynamic Printable Sheet for Crisp PDF Export */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={pdfCaptureRef}
          className="w-[794px] bg-white text-slate-800 p-8 font-sans"
        >
          <div className="border-b-2 border-[#123628] pb-4 mb-5 text-center">
            <h2 className="text-2xl font-bold text-[#123628]">
              {effectiveMadrasa?.name || "মাদ্রাসা"}
            </h2>
            {effectiveMadrasa?.address && (
              <p className="text-xs text-slate-600 mt-0.5">
                {effectiveMadrasa.address}
              </p>
            )}
            {effectiveMadrasa?.phone && (
              <p className="text-xs text-slate-600">ফোন: {effectiveMadrasa.phone}</p>
            )}
            <div className="mt-3">
              <span className="inline-block px-4 py-1 rounded-full bg-[#e8f5f0] text-[#123628] text-xs font-bold border border-[#1C7D5A]/30">
                সাপ্তাহিক ক্লাস রুটিন
              </span>
            </div>
          </div>

          {effectiveChild && (
            <div className="mb-4 flex justify-between items-center text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
              <span>শিক্ষার্থী: {effectiveChild.name}</span>
              <span>শ্রেণি: {effectiveChild.class || "—"}</span>
              {effectiveChild.section && <span>শাখা: {effectiveChild.section}</span>}
              {effectiveChild.roll && <span>রোল: {effectiveChild.roll}</span>}
            </div>
          )}

          <table className="w-full border-collapse border border-[#123628] text-xs">
            <thead>
              <tr className="bg-[#123628] text-white">
                <th className="p-2.5 border border-[#123628] text-left w-28">বার</th>
                <th className="p-2.5 border border-[#123628] text-center w-32">সময়</th>
                <th className="p-2.5 border border-[#123628] text-left">বিষয়</th>
                <th className="p-2.5 border border-[#123628] text-left">শিক্ষক</th>
                <th className="p-2.5 border border-[#123628] text-center w-20">কক্ষ</th>
              </tr>
            </thead>
            <tbody>
              {DAYS_ORDER.map((day) => {
                const periods = routineMap.get(day.key) || [];
                if (periods.length === 0) return null;
                return periods.map((p, idx) => (
                  <tr key={`${day.key}-pdf-${idx}`} className="border-b border-slate-200">
                    {idx === 0 && (
                      <td
                        rowSpan={periods.length}
                        className="p-2.5 border border-slate-300 font-bold text-[#123628] bg-[#e8f5f0]/40 align-middle"
                      >
                        {day.bn}
                      </td>
                    )}
                    <td className="p-2 border border-slate-300 text-center font-semibold">
                      {p.startTime} - {p.endTime}
                    </td>
                    <td className="p-2 border border-slate-300 font-bold">
                      {p.subject}
                    </td>
                    <td className="p-2 border border-slate-300">{p.teacher}</td>
                    <td className="p-2 border border-slate-300 text-center">
                      {p.roomNumber || "—"}
                    </td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GuardianClassRoutine;
