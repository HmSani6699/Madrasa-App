import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Printer,
  Loader2,
  CalendarRange,
  FileText,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Search,
  X,
  BookOpen,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../../api/axiosInstance";
import hifzService from "../../../services/hifzService";
import { useAuth } from "../../../context/AuthContext";
import HifzPageHeader from "./HifzPageHeader";
import {
  getCurrentMonthStr,
  getSectionsForClass,
  toBanglaDigits,
  formatBanglaMonthYear,
} from "./hifzUtils";
import { printStudentMonthKhata, printBlankKhataForm } from "./hifzPrintUtils";

const shiftMonth = (monthStr, delta) => {
  const [y, m] = String(monthStr || getCurrentMonthStr())
    .split("-")
    .map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
};

const BN_TO_EN_DIGITS = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

const parseHifzNum = (val) => {
  if (val === null || val === undefined || val === "") return 0;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const normalized = String(val).replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d]);
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return 0;
  const num = parseFloat(match[0]);
  return Number.isFinite(num) ? num : 0;
};

const round2 = (n) => Math.round((n || 0) * 100) / 100;

const formatParaPage = (para, page) => {
  const p = round2(para);
  const pg = round2(page);
  if (p <= 0 && pg <= 0) return "-";
  if (p > 0 && pg > 0) return `${toBanglaDigits(p)} পা. ${toBanglaDigits(pg)} পৃ.`;
  if (p > 0) return `${toBanglaDigits(p)} পারা`;
  return `${toBanglaDigits(pg)} পৃষ্ঠা`;
};

const EMPTY_MONTHLY_LESSONS = {
  sabakPara: 0,
  sabakPage: 0,
  satSabakPara: 0,
  satSabakPage: 0,
  amukhtaPara: 0,
  amukhtaPage: 0,
  totalTilawat: 0,
};

const aggregateStudentLessonsForMonth = (printData, monthStr) => {
  const byId = {};
  const byNameRoll = {};
  const students = printData?.students || [];

  students.forEach((st) => {
    const totals = { ...EMPTY_MONTHLY_LESSONS };
    const seenDates = new Set();

    (st.weeks || []).forEach((wk) => {
      (wk.days || []).forEach((d) => {
        if (d?.date) {
          const dateKey = String(d.date).slice(0, 10);
          if (monthStr && !dateKey.startsWith(monthStr)) return;
          if (seenDates.has(dateKey)) return;
          seenDates.add(dateKey);
        }
        totals.sabakPara += parseHifzNum(d?.sabak?.para);
        totals.sabakPage += parseHifzNum(d?.sabak?.page);
        totals.satSabakPara += parseHifzNum(d?.sat_sabak?.para);
        totals.satSabakPage += parseHifzNum(d?.sat_sabak?.page);
        totals.amukhtaPara += parseHifzNum(d?.amukhta?.para);
        totals.amukhtaPage += parseHifzNum(d?.amukhta?.page);
        totals.totalTilawat += parseHifzNum(d?.daily_tilawat);
      });
    });

    const sid = String(st.student_id || st._id || st.id || "");
    if (sid) byId[sid] = totals;
    const nrKey = `${(st.name || "").trim()}__${st.roll_number || ""}`;
    byNameRoll[nrKey] = totals;
  });

  return { byId, byNameRoll };
};

const StudentAvatar = ({ src, name, roll, size = "md" }) => {
  const [failedSrc, setFailedSrc] = useState("");
  const failed = Boolean(src) && failedSrc === src;

  const initial = String(name || "").trim().charAt(0) || "শ";
  const boxCls =
    size === "sm"
      ? "w-7 h-7 rounded-lg text-[11px]"
      : "w-10 h-10 rounded-xl text-xs";

  return (
    <div className="relative shrink-0">
      <div
        className={`${boxCls} bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 border border-[#1C7D5A]/15 text-[#123628] dark:text-emerald-300 font-extrabold flex items-center justify-center overflow-hidden select-none`}
      >
        {src && !failed ? (
          <img
            src={src}
            alt={name}
            onError={() => setFailedSrc(src)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initial}</span>
        )}
      </div>
      {roll !== undefined && roll !== null && roll !== "" && (
        <span className="absolute -bottom-1 -right-1 px-1 min-w-[16px] h-4 rounded-md bg-[#123628] dark:bg-emerald-700 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums shadow-xs ring-1 ring-surface">
          {toBanglaDigits(roll)}
        </span>
      )}
    </div>
  );
};

const HifzMonthlyReportPage = ({ basePath = "/admin/hifz" }) => {
  const { currentMadrasa } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(
    searchParams.get("class_id") || ""
  );
  const [selectedSectionId, setSelectedSectionId] = useState(
    searchParams.get("section_id") || "all"
  );
  const [selectedMonth, setSelectedMonth] = useState(
    searchParams.get("month") || getCurrentMonthStr()
  );

  const [searchQuery, setSearchQuery] = useState("");

  const [report, setReport] = useState(null);
  const [lessonTotals, setLessonTotals] = useState({ byId: {}, byNameRoll: {} });
  const [studentPhotos, setStudentPhotos] = useState({});
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [printingClass, setPrintingClass] = useState(false);
  const [printingStudentId, setPrintingStudentId] = useState("");

  useEffect(() => {
    const loadMeta = async () => {
      try {
        setLoadingInit(true);
        const [settingsRes, sectionsRes] = await Promise.all([
          hifzService.getSettings(),
          axiosInstance.get("/v1/sections"),
        ]);
        if (settingsRes.success) {
          const all =
            settingsRes.data.allClasses || settingsRes.data.classes || [];
          const hifzIds = settingsRes.data.hifzClassIds || [];
          const preferred =
            hifzIds.length > 0
              ? all.filter((c) => hifzIds.includes(c._id))
              : all;
          const list = preferred.length > 0 ? preferred : all;
          setClasses(list);
          const urlClass = searchParams.get("class_id");
          if (urlClass && list.some((c) => c._id === urlClass)) {
            setSelectedClassId(urlClass);
          } else if (list.length > 0 && !selectedClassId) {
            setSelectedClassId(list[0]._id);
          }
        }
        if (sectionsRes.data.success) {
          setSections(sectionsRes.data.data || []);
        }
      } catch (err) {
        console.error(err);
        toast.error("ক্লাস তালিকা লোড করতে সমস্যা হয়েছে");
      } finally {
        setLoadingInit(false);
      }
    };
    loadMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const classSections = useMemo(
    () => getSectionsForClass(sections, selectedClassId),
    [sections, selectedClassId]
  );

  const selectedClassName = useMemo(
    () => classes.find((c) => c._id === selectedClassId)?.name || "",
    [classes, selectedClassId]
  );

  const fetchReport = useCallback(async () => {
    if (!selectedClassId || !selectedMonth) return;
    try {
      setLoadingReport(true);
      const queryParams = {
        class_id: selectedClassId,
        section_id: selectedSectionId === "all" ? "" : selectedSectionId,
        month: selectedMonth,
      };
      const [reportResult, printResult] = await Promise.allSettled([
        hifzService.getMonthlyReport(queryParams),
        hifzService.getPrintData(queryParams),
      ]);

      if (reportResult.status === "rejected") {
        throw reportResult.reason;
      }
      if (reportResult.value?.success) {
        setReport(reportResult.value.data);
      }

      if (printResult.status === "fulfilled" && printResult.value?.success) {
        setLessonTotals(
          aggregateStudentLessonsForMonth(printResult.value.data, selectedMonth)
        );
      } else {
        setLessonTotals({ byId: {}, byNameRoll: {} });
      }
    } catch (err) {
      console.error(err);
      toast.error("মাসিক রিপোর্ট লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoadingReport(false);
    }
  }, [selectedClassId, selectedSectionId, selectedMonth]);

  useEffect(() => {
    if (selectedClassId) {
      fetchReport();
      const params = { class_id: selectedClassId, month: selectedMonth };
      if (selectedSectionId !== "all") params.section_id = selectedSectionId;
      setSearchParams(params, { replace: true });
    }
  }, [
    selectedClassId,
    selectedSectionId,
    selectedMonth,
    fetchReport,
    setSearchParams,
  ]);

  useEffect(() => {
    if (!selectedClassId) {
      setStudentPhotos({});
      return;
    }
    let cancelled = false;
    const fetchPhotos = async () => {
      try {
        const params = { class_id: selectedClassId, limit: 500 };
        if (selectedSectionId !== "all") params.section_id = selectedSectionId;
        const res = await axiosInstance.get("/v1/students", { params });
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        if (!cancelled) {
          const map = {};
          list.forEach((s) => {
            const id = String(s?._id || s?.id || "");
            if (id && s?.photo) map[id] = s.photo;
          });
          setStudentPhotos(map);
        }
      } catch {
        // Silent fallback when photo list isn't available
      }
    };
    fetchPhotos();
    return () => {
      cancelled = true;
    };
  }, [selectedClassId, selectedSectionId]);

  const handlePrintFullClass = async () => {
    if (!selectedClassId) return;
    try {
      setPrintingClass(true);
      const res = await hifzService.getPrintData({
        class_id: selectedClassId,
        section_id: selectedSectionId === "all" ? "" : selectedSectionId,
        month: selectedMonth,
      });
      if (res.success) {
        if ((res.data?.students || []).length === 0) {
          toast.error("প্রিন্ট করার জন্য কোনো শিক্ষার্থী নেই");
          return;
        }
        printStudentMonthKhata({
          madrasa: currentMadrasa,
          printData: res.data,
        });
      }
    } catch (err) {
      toast.error(err.message || "পুরো ক্লাসের খাতা প্রিন্ট করতে সমস্যা হয়েছে");
    } finally {
      setPrintingClass(false);
    }
  };

  const handlePrintOneStudent = async (studentId) => {
    try {
      setPrintingStudentId(studentId);
      const res = await hifzService.getPrintData({
        student_id: studentId,
        month: selectedMonth,
      });
      if (res.success) {
        printStudentMonthKhata({
          madrasa: currentMadrasa,
          printData: res.data,
        });
      }
    } catch (err) {
      toast.error(err.message || "খাতা প্রিন্ট করতে সমস্যা হয়েছে");
    } finally {
      setPrintingStudentId("");
    }
  };

  const handlePrintBlank = () => {
    try {
      printBlankKhataForm({
        madrasa: currentMadrasa,
        className: selectedClassName,
      });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const weeks = report?.weeks || [];
  const rawRows = useMemo(() => report?.rows || [], [report]);

  // Preserve original roll fallback before search
  const rows = useMemo(
    () =>
      rawRows.map((r, idx) => {
        const nrKey = `${(r.name || "").trim()}__${r.roll_number || ""}`;
        const lessons =
          lessonTotals.byId[String(r.student_id)] ||
          lessonTotals.byNameRoll[nrKey] ||
          EMPTY_MONTHLY_LESSONS;
        return {
          ...r,
          ...lessons,
          _displayRoll: r.roll_number || idx + 1,
          _photo:
            r.photo ||
            r.avatar ||
            r.image ||
            studentPhotos[String(r.student_id)] ||
            "",
        };
      }),
    [rawRows, lessonTotals, studentPhotos]
  );

  const summary = useMemo(() => {
    const count = rows.length;
    if (count === 0) {
      return {
        totalStudents: 0,
        totals: {
          presentDays: 0,
          absentDays: 0,
          leaveDays: 0,
          ...EMPTY_MONTHLY_LESSONS,
        },
      };
    }
    const totals = rows.reduce(
      (acc, r) => {
        acc.presentDays += r.presentDays || 0;
        acc.absentDays += r.absentDays || 0;
        acc.leaveDays += r.leaveDays || 0;
        acc.sabakPara += r.sabakPara || 0;
        acc.sabakPage += r.sabakPage || 0;
        acc.satSabakPara += r.satSabakPara || 0;
        acc.satSabakPage += r.satSabakPage || 0;
        acc.amukhtaPara += r.amukhtaPara || 0;
        acc.amukhtaPage += r.amukhtaPage || 0;
        acc.totalTilawat += r.totalTilawat || 0;
        return acc;
      },
      {
        presentDays: 0,
        absentDays: 0,
        leaveDays: 0,
        ...EMPTY_MONTHLY_LESSONS,
      }
    );
    return {
      totalStudents: count,
      totals,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const rollStr = String(r._displayRoll);
      const rollBn = toBanglaDigits(r._displayRoll);
      return (
        (r.name || "").toLowerCase().includes(q) ||
        rollStr.includes(q) ||
        rollBn.includes(q)
      );
    });
  }, [rows, searchQuery]);

  const zeroDash = (n) => (n > 0 ? toBanglaDigits(n) : "-");
  const isCurrentMonth = selectedMonth === getCurrentMonthStr();
  const isLoading = loadingInit || loadingReport;

  const goToStudentKhata = (studentId) => {
    navigate(
      `${basePath}/weekly-khata?class_id=${selectedClassId}&student_id=${studentId}&week_start=${weeks[0]?.weekStart || `${selectedMonth}-01`
      }`
    );
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 font-bangla animate-in fade-in duration-300">
      <HifzPageHeader basePath={basePath} />

      {/* App Control Dock: Month + Print Actions + Class/Section + Week Rail */}
      <section className="bg-surface border border-slate-200/80 dark:border-border rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
        {/* Top Row: Month Stepper & Print Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Native Month Stepper */}
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="inline-flex items-center bg-background border border-slate-200/80 dark:border-border rounded-xl p-0.5 flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => setSelectedMonth(shiftMonth(selectedMonth, -1))}
                aria-label="আগের মাস"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/8 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="relative flex-1 sm:min-w-[148px]">
                <div className="w-full h-8 px-2.5 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-fg-main pointer-events-none">
                  <Calendar className="w-3.5 h-3.5 text-[#1C7D5A] shrink-0" />
                  <span className="truncate">
                    {formatBanglaMonthYear(selectedMonth)}
                  </span>
                </div>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) =>
                    e.target.value && setSelectedMonth(e.target.value)
                  }
                  aria-label="মাস নির্বাচন করুন"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => setSelectedMonth(shiftMonth(selectedMonth, 1))}
                aria-label="পরের মাস"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/8 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {!isCurrentMonth && (
              <button
                type="button"
                onClick={() => setSelectedMonth(getCurrentMonthStr())}
                className="h-9 px-2.5 rounded-xl border border-[#1C7D5A]/25 bg-[#1C7D5A]/8 text-[#1C7D5A] dark:text-emerald-300 text-[11px] font-bold hover:bg-[#1C7D5A]/15 active:scale-95 transition-all whitespace-nowrap cursor-pointer shrink-0"
              >
                চলতি মাস
              </button>
            )}
          </div>

          {/* Print Action Buttons */}
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintFullClass}
              disabled={printingClass || rows.length === 0}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] disabled:opacity-55 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              {printingClass ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Printer className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>পুরো ক্লাস প্রিন্ট</span>
            </button>

            <button
              type="button"
              onClick={handlePrintBlank}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-200/90 dark:border-border bg-background hover:border-[#1C7D5A]/50 text-fg-main hover:text-[#1C7D5A] text-xs font-bold active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#1C7D5A] shrink-0" />
              <span>ফাঁকা ফর্ম</span>
            </button>
          </div>
        </div>

        {/* Class Chips & Conditional Section Select */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {classes.length <= 6 ? (
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
              role="tablist"
              aria-label="ক্লাস নির্বাচন"
            >
              {classes.map((c) => {
                const active = c._id === selectedClassId;
                return (
                  <button
                    key={c._id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedClassId(c._id);
                      setSelectedSectionId("all");
                    }}
                    className={`h-8 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${active
                      ? "bg-[#123628] dark:bg-[#1C7D5A] text-white border-transparent shadow-xs"
                      : "bg-background text-fg-muted border-slate-200/80 dark:border-border hover:border-[#1C7D5A]/40 hover:text-fg-main"
                      }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedSectionId("all");
              }}
              aria-label="ক্লাস"
              className="h-9 px-3 text-xs font-bold rounded-xl border border-slate-200/80 dark:border-border bg-background text-fg-main outline-none focus:border-[#1C7D5A]"
            >
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {classSections.length > 0 && (
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              aria-label="সেকশন"
              className="h-8 sm:w-auto px-2.5 text-xs font-bold rounded-xl border border-slate-200/80 dark:border-border bg-background text-fg-main outline-none focus:border-[#1C7D5A] shrink-0"
            >
              <option value="all">সব সেকশন</option>
              {classSections.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Weeks Horizontal Scroll Rail */}
        {weeks.length > 0 && (
          <div className="flex items-center gap-1.5 pt-2.5 border-t border-slate-200/70 dark:border-border overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-fg-muted whitespace-nowrap shrink-0 pr-1">
              সাপ্তাহিক খাতা:
            </span>
            {weeks.map((w) => (
              <button
                key={w.weekStart}
                type="button"
                onClick={() =>
                  navigate(
                    `${basePath}/weekly-khata?class_id=${selectedClassId}&week_start=${w.weekStart}`
                  )
                }
                title="এই সপ্তাহের খাতায় যান"
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-slate-200/80 dark:border-border bg-background hover:border-[#1C7D5A]/50 hover:text-[#1C7D5A] text-[11px] font-semibold text-fg-main whitespace-nowrap active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <span className="font-extrabold text-[#1C7D5A] dark:text-emerald-400">
                  {w.ordinalBn}
                </span>
                <span className="text-fg-muted">{w.shortRangeBn}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Student Search Bar */}
      {!isLoading && rows.length > 0 && (
        <section className=" dark:border-border rounded-full p-2.5 sm:px-4 sm:py-3">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা রোল দিয়ে শিক্ষার্থী খুঁজুন..."
              className="w-full h-9 pl-8 pr-8 text-xs font-semibold rounded-xl border border-slate-200/80 dark:border-border bg-background text-fg-main placeholder:text-fg-muted/60 outline-none focus:border-[#1C7D5A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="অনুসন্ধান মুছুন"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-fg-muted hover:text-fg-main cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* Report Content: Loading Skeleton / Empty / Mobile Cards + Desktop Table */}
      {isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-surface border border-slate-200/80 dark:border-border rounded-2xl p-3.5 animate-pulse space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-200/80 dark:bg-slate-700/60" />
                  <div className="space-y-1.5">
                    <div className="w-32 h-3.5 rounded bg-slate-200/80 dark:bg-slate-700/60" />
                    <div className="w-24 h-2.5 rounded bg-slate-200/60 dark:bg-slate-700/40" />
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-200/70 dark:bg-slate-700/50" />
                  <div className="w-8 h-8 rounded-xl bg-slate-200/70 dark:bg-slate-700/50" />
                </div>
              </div>
              <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/50" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-surface border border-slate-200/80 dark:border-border rounded-2xl py-14 px-4 text-center">
          <p className="text-sm font-bold text-fg-main">
            কোনো শিক্ষার্থী পাওয়া যায়নি
          </p>
          <p className="text-xs text-fg-muted mt-1">
            এই ক্লাস বা সেকশনে কোনো সক্রিয় শিক্ষার্থী নেই।
          </p>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="bg-surface border border-slate-200/80 dark:border-border rounded-2xl py-12 px-4 text-center space-y-2.5">
          <p className="text-sm font-bold text-fg-main">
            খোঁজা তথ্যের সাথে কোনো শিক্ষার্থী মেলেনি
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="px-3.5 py-1.5 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] text-xs font-bold hover:bg-[#1C7D5A]/15 cursor-pointer"
          >
            সব শিক্ষার্থী দেখুন
          </button>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet App Card List (< lg) */}
          <div className="lg:hidden space-y-2.5">
            {filteredRows.map((r) => (
              <article
                key={r.student_id}
                className="bg-surface border border-slate-200/80 dark:border-border rounded-2xl p-3 shadow-xs space-y-2.5"
              >
                {/* Card Header: Photo + Roll + Name + Latest Sabak + Quick Actions */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <StudentAvatar
                      src={r._photo}
                      name={r.name}
                      roll={r._displayRoll}
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-fg-main leading-snug truncate">
                        {r.name}
                      </h3>
                      <p className="text-[11px] font-medium text-fg-muted flex items-center gap-1 mt-0.5 truncate">
                        <BookOpen className="w-3 h-3 text-[#1C7D5A] shrink-0" />
                        <span>
                          সর্বশেষ সবক:{" "}
                          {r.latestSabak
                            ? `পারা ${r.latestSabak.para || "-"}, পৃষ্ঠা ${r.latestSabak.page || "-"
                            }`
                            : "তথ্য নেই"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => goToStudentKhata(r.student_id)}
                      className="w-9 h-9 rounded-xl border border-slate-200/80 dark:border-border bg-background flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/50 active:scale-95 transition-all cursor-pointer"
                      title="সাপ্তাহিক খাতা দেখুন"
                      aria-label={`${r.name} এর সাপ্তাহিক খাতা`}
                    >
                      <CalendarRange className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintOneStudent(r.student_id)}
                      disabled={printingStudentId === r.student_id}
                      className="w-9 h-9 rounded-xl border border-slate-200/80 dark:border-border bg-background flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/50 disabled:opacity-50 active:scale-95 transition-all cursor-pointer"
                      title="মাসিক খাতা প্রিন্ট"
                      aria-label={`${r.name} এর মাসিক খাতা প্রিন্ট`}
                    >
                      {printingStudentId === r.student_id ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#1C7D5A]" />
                      ) : (
                        <Printer className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Card Data Grid: Attendance & Sabak (4 cols) + Monthly Totals (3 cols) */}
                <div className="rounded-xl border border-slate-200/70 dark:border-border bg-background/60 overflow-hidden divide-y divide-slate-200/70 dark:divide-border">
                  <div className="grid grid-cols-4 divide-x divide-slate-200/70 dark:divide-border py-1.5">
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        উপস্থিত
                      </span>
                      <span className="text-xs font-extrabold text-emerald-600 tabular-nums">
                        {zeroDash(r.presentDays)}
                      </span>
                    </div>
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        অনুপস্থিত
                      </span>
                      <span
                        className={`text-xs font-extrabold tabular-nums ${r.absentDays > 0 ? "text-rose-600" : "text-fg-muted"
                          }`}
                      >
                        {zeroDash(r.absentDays)}
                      </span>
                    </div>
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        ছুটি
                      </span>
                      <span
                        className={`text-xs font-extrabold tabular-nums ${r.leaveDays > 0 ? "text-amber-600" : "text-fg-muted"
                          }`}
                      >
                        {zeroDash(r.leaveDays)}
                      </span>
                    </div>
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        মোট সবক
                      </span>
                      <span className="text-xs font-extrabold text-[#1C7D5A] dark:text-emerald-400 tabular-nums">
                        {formatParaPage(r.sabakPara, r.sabakPage)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-slate-200/70 dark:divide-border py-1.5 bg-slate-50/60 dark:bg-slate-900/30">
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        সাত সবক
                      </span>
                      <span className="text-xs font-extrabold text-fg-main tabular-nums">
                        {formatParaPage(r.satSabakPara, r.satSabakPage)}
                      </span>
                    </div>
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        আমুখতা
                      </span>
                      <span className="text-xs font-extrabold text-fg-main tabular-nums">
                        {formatParaPage(r.amukhtaPara, r.amukhtaPage)}
                      </span>
                    </div>
                    <div className="px-1.5 text-center">
                      <span className="block text-[10px] font-semibold text-fg-muted">
                        মোট তিলাওয়াত
                      </span>
                      <span className="text-xs font-extrabold text-[#1C7D5A] dark:text-emerald-400 tabular-nums">
                        {r.totalTilawat > 0
                          ? `${toBanglaDigits(round2(r.totalTilawat))} পারা`
                          : "-"}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop High-Density Table (lg+) */}
          <div className="hidden lg:block bg-surface border border-slate-200/80 dark:border-border rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#e8f5f0] dark:bg-[#123628] text-[#123628] dark:text-emerald-100 border-b border-[#1C7D5A]/20">
                    <th
                      rowSpan={2}
                      className="px-3 py-2.5 text-center w-14 font-bold border-r border-[#1C7D5A]/15"
                    >
                      রোল
                    </th>
                    <th
                      rowSpan={2}
                      className="px-3 py-2.5 text-left font-bold border-r border-[#1C7D5A]/15 min-w-[170px]"
                    >
                      শিক্ষার্থী
                    </th>
                    <th
                      colSpan={4}
                      className="px-2 py-1.5 text-center font-bold border-r border-b border-[#1C7D5A]/15 text-[11px]"
                    >
                      হাজিরা ও সবক
                    </th>
                    <th
                      colSpan={3}
                      className="px-2 py-1.5 text-center font-bold border-r border-b border-[#1C7D5A]/15 text-[11px]"
                    >
                      মাসিক পড়া ও তিলাওয়াত
                    </th>
                    <th
                      rowSpan={2}
                      className="px-3 py-2.5 text-left font-bold border-r border-[#1C7D5A]/15"
                    >
                      সর্বশেষ সবক
                    </th>
                    <th
                      rowSpan={2}
                      className="px-3 py-2.5 text-center w-24 font-bold"
                    >
                      একশন
                    </th>
                  </tr>
                  <tr className="bg-[#f3faf7] dark:bg-[#123628]/70 text-[#123628] dark:text-emerald-200 border-b border-slate-200/80 dark:border-border text-[11px]">
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/10">
                      উপস্থিত
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/10">
                      অনুপস্থিত
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/10">
                      ছুটি
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/15">
                      মোট সবক
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/10">
                      সাত সবক
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/10">
                      আমুখতা
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold border-r border-[#1C7D5A]/15">
                      মোট তিলাওয়াত
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-border">
                  {filteredRows.map((r) => (
                    <tr
                      key={r.student_id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-3 py-2.5 text-center font-bold text-fg-muted tabular-nums">
                        {toBanglaDigits(r._displayRoll)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-fg-main">
                        <div className="flex items-center gap-2">
                          <StudentAvatar
                            src={r._photo}
                            name={r.name}
                            size="sm"
                          />
                          <span>{r.name}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-center font-semibold text-emerald-600 tabular-nums">
                        {zeroDash(r.presentDays)}
                      </td>
                      <td
                        className={`px-2 py-2.5 text-center font-semibold tabular-nums ${r.absentDays > 0 ? "text-rose-600" : "text-fg-muted"
                          }`}
                      >
                        {zeroDash(r.absentDays)}
                      </td>
                      <td
                        className={`px-2 py-2.5 text-center font-semibold tabular-nums ${r.leaveDays > 0 ? "text-amber-600" : "text-fg-muted"
                          }`}
                      >
                        {zeroDash(r.leaveDays)}
                      </td>
                      <td className="px-2 py-2.5 text-center font-semibold text-[#1C7D5A] dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {formatParaPage(r.sabakPara, r.sabakPage)}
                      </td>
                      <td className="px-2 py-2.5 text-center font-semibold text-fg-main tabular-nums whitespace-nowrap">
                        {formatParaPage(r.satSabakPara, r.satSabakPage)}
                      </td>
                      <td className="px-2 py-2.5 text-center font-semibold text-fg-main tabular-nums whitespace-nowrap">
                        {formatParaPage(r.amukhtaPara, r.amukhtaPage)}
                      </td>
                      <td className="px-2 py-2.5 text-center font-bold text-[#1C7D5A] dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {r.totalTilawat > 0
                          ? `${toBanglaDigits(round2(r.totalTilawat))} পারা`
                          : "-"}
                      </td>
                      <td className="px-3 py-2.5 text-fg-main font-medium">
                        {r.latestSabak
                          ? `পারা ${r.latestSabak.para || "-"}, পৃষ্ঠা ${r.latestSabak.page || "-"
                          }`
                          : "-"}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => goToStudentKhata(r.student_id)}
                            className="p-1.5 rounded-lg border border-slate-200/80 dark:border-border hover:border-[#1C7D5A] text-fg-muted hover:text-[#1C7D5A] transition-colors cursor-pointer"
                            title="সাপ্তাহিক খাতা দেখুন"
                          >
                            <CalendarRange className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintOneStudent(r.student_id)}
                            disabled={printingStudentId === r.student_id}
                            className="p-1.5 rounded-lg border border-slate-200/80 dark:border-border hover:border-[#1C7D5A] text-fg-muted hover:text-[#1C7D5A] transition-colors cursor-pointer"
                            title="মাসিক খাতা প্রিন্ট"
                          >
                            {printingStudentId === r.student_id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Printer className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {!searchQuery.trim() && (
                  <tfoot>
                    <tr className="bg-slate-50/90 dark:bg-slate-900/40 border-t border-slate-200/90 dark:border-border font-extrabold text-fg-main">
                      <td colSpan={2} className="px-3 py-2.5 text-left">
                        সর্বমোট ({toBanglaDigits(summary.totalStudents)} জন)
                      </td>
                      <td className="px-2 py-2.5 text-center text-emerald-600 tabular-nums">
                        {zeroDash(summary.totals.presentDays)}
                      </td>
                      <td className="px-2 py-2.5 text-center text-rose-600 tabular-nums">
                        {zeroDash(summary.totals.absentDays)}
                      </td>
                      <td className="px-2 py-2.5 text-center text-amber-600 tabular-nums">
                        {zeroDash(summary.totals.leaveDays)}
                      </td>
                      <td className="px-2 py-2.5 text-center text-[#1C7D5A] dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {formatParaPage(
                          summary.totals.sabakPara,
                          summary.totals.sabakPage
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums whitespace-nowrap">
                        {formatParaPage(
                          summary.totals.satSabakPara,
                          summary.totals.satSabakPage
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-center tabular-nums whitespace-nowrap">
                        {formatParaPage(
                          summary.totals.amukhtaPara,
                          summary.totals.amukhtaPage
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-center text-[#1C7D5A] dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        {summary.totals.totalTilawat > 0
                          ? `${toBanglaDigits(round2(summary.totals.totalTilawat))} পারা`
                          : "-"}
                      </td>
                      <td colSpan={2} className="px-3 py-2.5" />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default HifzMonthlyReportPage;
