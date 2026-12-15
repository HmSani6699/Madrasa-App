import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck,
  Upload,
  RefreshCw,
  Fingerprint,
  ChevronLeft,
  ChevronRight,
  Save,
  Info,
  MessageSquare,
  BarChart3,
  RotateCcw,
  Loader2,
  X,
  UserCheck,
  AlertTriangle,
  Sparkles,
  Check,
  ExternalLink,
  Download,
  MoreVertical,
} from "lucide-react";
import axiosInstance from "../../api/axiosInstance";
import portalService from "../../services/portalService";
import { toast } from "react-hot-toast";

const toLocalISO = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const shiftLocalDate = (isoDate, deltaDays) => {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  if (!y || !m || !d) return toLocalISO();
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalISO(dt);
};

const formatBanglaDate = (isoDate) => {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("bn-BD", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getStudentName = (s) =>
  `${s?.firstName || ""} ${s?.lastName || ""}`.trim() || s?.name || "শিক্ষার্থী";

const getStudentInitials = (name) => {
  const parts = String(name || "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name || "ST").slice(0, 2).toUpperCase();
};

const getStudentRoll = (s) => s?.roll_number ?? s?.rollNo ?? s?.roll ?? "";

const getStudentCode = (s) => s?.student_id || s?.studentId || "";

const STATUS_OPTIONS = [
  {
    key: "present",
    label: "উপস্থিত",
    shortLabel: "উপস্থিত",
    icon: CheckCircle2,
    activeCls:
      "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/25",
    idleCls:
      "bg-background text-fg-muted border-border hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-400",
    cardCls:
      "bg-surface border-border border-l-4 border-l-emerald-500",
    badgeCls:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  {
    key: "absent",
    label: "অনুপস্থিত",
    shortLabel: "অনুপস্থিত",
    icon: XCircle,
    activeCls:
      "bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/25",
    idleCls:
      "bg-background text-fg-muted border-border hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400",
    cardCls:
      "bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50 border-l-4 border-l-rose-500",
    badgeCls:
      "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
  },
  {
    key: "late",
    label: "বিলম্বিত",
    shortLabel: "বিলম্বিত",
    icon: Clock,
    activeCls:
      "bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/25",
    idleCls:
      "bg-background text-fg-muted border-border hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-400",
    cardCls:
      "bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50 border-l-4 border-l-amber-500",
    badgeCls:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
  {
    key: "leave",
    label: "ছুটি",
    shortLabel: "ছুটি",
    icon: FileCheck,
    activeCls:
      "bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-600/25",
    idleCls:
      "bg-background text-fg-muted border-border hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-400",
    cardCls:
      "bg-sky-50/60 dark:bg-sky-950/20 border-sky-200 dark:border-sky-800/50 border-l-4 border-l-sky-500",
    badgeCls:
      "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
  },
];

const STATUS_MAP = Object.fromEntries(STATUS_OPTIONS.map((o) => [o.key, o]));

const StudentAvatar = ({ src, name }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-11 h-11 rounded-2xl bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-extrabold text-sm shrink-0 select-none">
        {getStudentInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-2xl object-cover bg-slate-100 dark:bg-slate-800 shrink-0 border border-border"
    />
  );
};

const StudentAttendance = () => {
  const navigate = useNavigate();
  const todayISO = useMemo(() => toLocalISO(), []);
  const dateInputRef = useRef(null);
  const csvInputRef = useRef(null);
  const actionsMenuRef = useRef(null);

  const [showActionsMenu, setShowActionsMenu] = useState(false);

  const [attendanceMode, setAttendanceMode] = useState("manual"); // "manual" | "biometric"
  const [selectedClassId, setSelectedClassId] = useState("all");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "present" | "absent" | "late" | "leave"

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [students, setStudents] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const [attendanceData, setAttendanceData] = useState({});
  const [savedAttendanceData, setSavedAttendanceData] = useState({});
  const [hasExistingRecord, setHasExistingRecord] = useState(false);

  const [smsSettings, setSmsSettings] = useState(null);
  const [smsBalance, setSmsBalance] = useState(0);
  const [sendAutoSms, setSendAutoSms] = useState(true);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target)) {
        setShowActionsMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getSectionsForClass = useCallback(
    (classId, classList = classes, sectionList = sections) => {
      if (!classId || classId === "all") return [];
      const cls = classList.find((c) => String(c._id) === String(classId));
      return sectionList.filter((s) => {
        const sClassId = String(
          s.class_id?._id || s.class_id || s.classId?._id || s.classId || ""
        );
        return (
          sClassId === String(classId) ||
          (cls?.section_id && String(cls.section_id) === String(s._id))
        );
      });
    },
    [classes, sections]
  );

  const filteredSections = useMemo(
    () => getSectionsForClass(selectedClassId),
    [getSectionsForClass, selectedClassId]
  );

  // Fetch Classes, Sections, and SMS settings on mount
  useEffect(() => {
    const fetchInitialData = async () => {
      setInitialLoading(true);
      try {
        const [classesResult, sectionsResult, smsResult] = await Promise.allSettled([
          axiosInstance.get("/v1/classes"),
          axiosInstance.get("/v1/sections"),
          portalService.getSmsSettings(),
        ]);

        const classesData =
          classesResult.status === "fulfilled" ? classesResult.value?.data : null;
        const sectionsData =
          sectionsResult.status === "fulfilled" ? sectionsResult.value?.data : null;
        const smsRes = smsResult.status === "fulfilled" ? smsResult.value : null;

        const classList = Array.isArray(classesData?.data)
          ? classesData.data
          : Array.isArray(classesData)
            ? classesData
            : [];
        const sectionList = Array.isArray(sectionsData?.data)
          ? sectionsData.data
          : Array.isArray(sectionsData)
            ? sectionsData
            : [];

        setClasses(classList);
        setSections(sectionList);

        if (smsRes?.success && smsRes?.data?.settings) {
          setSmsSettings(smsRes.data.settings);
          setSmsBalance(Number(smsRes.data.balance || 0));
        }
      } catch (err) {
        console.error("Error fetching initial data:", err);
        toast.error("শ্রেণি ও শাখার তথ্য লোড করতে সমস্যা হয়েছে");
      } finally {
        setInitialLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const handleSelectClass = (classId) => {
    setSelectedClassId(classId);
    setSelectedSectionId("");
    setStatusFilter("all");
  };

  const fetchStudentsAndAttendance = useCallback(async () => {
    if (!selectedDate) return;

    setLoadingStudents(true);
    try {
      const studentParams = { limit: 500 };
      if (selectedClassId && selectedClassId !== "all") {
        studentParams.class_id = selectedClassId;
      }
      if (selectedClassId && selectedClassId !== "all" && selectedSectionId) {
        studentParams.section_id = selectedSectionId;
      }

      const attendanceParams = {
        date: selectedDate,
        type: "student",
      };
      if (selectedClassId && selectedClassId !== "all") {
        attendanceParams.class_id = selectedClassId;
      }
      if (selectedClassId && selectedClassId !== "all" && selectedSectionId) {
        attendanceParams.section_id = selectedSectionId;
      }

      const [studentsResult, attendanceResult] = await Promise.allSettled([
        axiosInstance.get("/v1/students", { params: studentParams }),
        axiosInstance.get("/v1/attendance/report", { params: attendanceParams }),
      ]);

      if (studentsResult.status === "rejected") {
        throw studentsResult.reason;
      }

      const studentsPayload = studentsResult.value?.data;
      const rawList = Array.isArray(studentsPayload?.data)
        ? studentsPayload.data
        : Array.isArray(studentsPayload)
          ? studentsPayload
          : Array.isArray(studentsPayload?.data?.students)
            ? studentsPayload.data.students
            : [];

      const sortedList = [...rawList].sort((a, b) => {
        const rA = Number(getStudentRoll(a));
        const rB = Number(getStudentRoll(b));
        if (!Number.isNaN(rA) && !Number.isNaN(rB) && rA !== rB) return rA - rB;
        return getStudentName(a).localeCompare(getStudentName(b));
      });
      setStudents(sortedList);

      const attPayload =
        attendanceResult.status === "fulfilled" ? attendanceResult.value?.data : null;
      const records =
        attPayload?.success && Array.isArray(attPayload.data)
          ? attPayload.data
          : Array.isArray(attPayload?.data)
            ? attPayload.data
            : [];

      const statusMap = {};
      records.forEach((r) => {
        const sid = String(r.student_id?._id || r.student_id || "");
        if (sid && r.status) {
          statusMap[sid] = String(r.status).toLowerCase();
        }
      });

      const hasSaved = records.length > 0;
      setHasExistingRecord(hasSaved);

      const initialMap = {};
      sortedList.forEach((s) => {
        initialMap[s._id] = statusMap[s._id] || "present";
      });

      setAttendanceData(initialMap);
      setSavedAttendanceData(initialMap);
    } catch (err) {
      console.error("Error fetching attendance data:", err);
      toast.error(err?.response?.data?.message || "হাজিরার তথ্য লোড করতে সমস্যা হয়েছে");
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [selectedClassId, selectedSectionId, selectedDate]);

  useEffect(() => {
    if (!initialLoading) {
      fetchStudentsAndAttendance();
    }
  }, [initialLoading, selectedClassId, selectedSectionId, selectedDate, fetchStudentsAndAttendance]);

  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;

    students.forEach((s) => {
      const st = attendanceData[s._id] || "present";
      if (st === "present") present += 1;
      else if (st === "absent") absent += 1;
      else if (st === "late") late += 1;
      else if (st === "leave") leave += 1;
    });

    const total = students.length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

    return { total, present, absent, late, leave, rate };
  }, [students, attendanceData]);

  const hasUnsavedChanges = useMemo(() => {
    if (students.length === 0) return false;
    return students.some((s) => attendanceData[s._id] !== savedAttendanceData[s._id]);
  }, [students, attendanceData, savedAttendanceData]);

  const estimatedSmsCount = useMemo(() => {
    if (!smsSettings?.attendance || !sendAutoSms) return 0;
    const trigger = smsSettings.attendanceTrigger;
    if (trigger === "all") return stats.total;
    if (trigger === "absent_late") return stats.absent + stats.late;
    return stats.absent;
  }, [smsSettings, sendAutoSms, stats]);

  const handleStatusChange = (studentId, status) => {
    setAttendanceData((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAllAs = (status) => {
    if (students.length === 0) return;
    const next = {};
    students.forEach((s) => {
      next[s._id] = status;
    });
    setAttendanceData(next);
    const label = STATUS_MAP[status]?.label || status;
    toast.success(`সকল শিক্ষার্থীকে "${label}" হিসেবে চিহ্নিত করা হয়েছে`);
  };

  const resetChanges = () => {
    setAttendanceData({ ...savedAttendanceData });
    toast("পূর্বের অবস্থায় ফিরিয়ে আনা হয়েছে", { icon: "↩️" });
  };

  const handleSave = async () => {
    if (students.length === 0) {
      toast.error("সংরক্ষণ করার জন্য কোনো শিক্ষার্থী পাওয়া যায়নি");
      return;
    }

    setSaving(true);
    try {
      const sendSmsFlag = smsSettings?.attendance ? sendAutoSms : false;

      if (selectedClassId && selectedClassId !== "all") {
        const formattedData = students.map((s) => {
          const st = attendanceData[s._id] || "present";
          return {
            student_id: s._id,
            status: st.charAt(0).toUpperCase() + st.slice(1),
          };
        });

        const payload = {
          date: selectedDate,
          class_id: selectedClassId,
          records: formattedData,
          sendSms: sendSmsFlag,
        };
        if (selectedSectionId) {
          payload.section_id = selectedSectionId;
        }

        const response = await axiosInstance.post("/v1/attendance/student", payload);

        if (response.data?.success) {
          const smsSummary = response.data.smsSummary;
          if (smsSummary?.sentCount > 0) {
            toast.success(
              `হাজিরা সেভ হয়েছে এবং ${smsSummary.sentCount} জন অভিভাবককে SMS পাঠানো হয়েছে!`
            );
            if (typeof smsSummary.remainingBalance === "number") {
              setSmsBalance(smsSummary.remainingBalance);
            }
          } else if (smsSummary?.skippedReason === "insufficient_balance") {
            toast("হাজিরা সেভ হয়েছে! (অপর্যাপ্ত SMS ব্যালেন্সের কারণে SMS পাঠানো যায়নি)", {
              icon: "⚠️",
            });
          } else {
            toast.success("হাজিরা সফলভাবে সংরক্ষণ করা হয়েছে!");
          }
          await fetchStudentsAndAttendance();
        }
      } else {
        // Group students by class_id when "all" classes are displayed
        const groupedByClass = {};
        students.forEach((s) => {
          const cid = String(
            s.class_id?._id || s.class_id || s.classInfo?._id || ""
          );
          if (!groupedByClass[cid]) groupedByClass[cid] = [];
          const st = attendanceData[s._id] || "present";
          groupedByClass[cid].push({
            student_id: s._id,
            status: st.charAt(0).toUpperCase() + st.slice(1),
          });
        });

        const entries = Object.entries(groupedByClass).filter(([cid]) => Boolean(cid));
        if (entries.length === 0) {
          toast.error("শিক্ষার্থীদের শ্রেণি তথ্য পাওয়া যায়নি। নির্দিষ্ট শ্রেণি নির্বাচন করে সেভ করুন।");
          return;
        }

        let totalSentSms = 0;
        let insufficientBalance = false;
        let latestBalance = null;

        for (const [cid, records] of entries) {
          const res = await axiosInstance.post("/v1/attendance/student", {
            date: selectedDate,
            class_id: cid,
            records,
            sendSms: sendSmsFlag,
          });
          const smsSummary = res.data?.smsSummary;
          if (smsSummary?.sentCount > 0) totalSentSms += smsSummary.sentCount;
          if (smsSummary?.skippedReason === "insufficient_balance") insufficientBalance = true;
          if (typeof smsSummary?.remainingBalance === "number") {
            latestBalance = smsSummary.remainingBalance;
          }
        }

        if (latestBalance !== null) setSmsBalance(latestBalance);
        if (totalSentSms > 0) {
          toast.success(
            `সকল শ্রেণির হাজিরা সেভ হয়েছে এবং ${totalSentSms} জন অভিভাবককে SMS পাঠানো হয়েছে!`
          );
        } else if (insufficientBalance) {
          toast("হাজিরা সেভ হয়েছে! (অপর্যাপ্ত SMS ব্যালেন্সের কারণে SMS পাঠানো যায়নি)", {
            icon: "⚠️",
          });
        } else {
          toast.success("সকল শিক্ষার্থীর হাজিরা সফলভাবে সংরক্ষণ করা হয়েছে!");
        }
        await fetchStudentsAndAttendance();
      }
    } catch (err) {
      console.error("Error saving attendance:", err);
      toast.error(err?.response?.data?.message || "হাজিরা সংরক্ষণ করতে সমস্যা হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  const handleCsvImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (students.length === 0) {
      toast.error("প্রথমে একটি শ্রেণি নির্বাচন করুন যেখানে শিক্ষার্থী আছে");
      return;
    }

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        toast.error("ফাইলটি খালি পাওয়া গেছে");
        return;
      }

      const validStatuses = new Set(["present", "absent", "late", "leave"]);
      let matchedCount = 0;
      const updated = { ...attendanceData };

      lines.forEach((line, idx) => {
        const cols = line.split(",").map((c) => c.trim().replace(/^["']|["']$/g, ""));
        if (cols.length < 2) return;
        const identifier = cols[0].toLowerCase();
        const rawStatus = cols[1].toLowerCase();

        if (idx === 0 && (identifier.includes("id") || identifier.includes("roll")) && !validStatuses.has(rawStatus)) {
          return;
        }

        const normalizedStatus =
          rawStatus === "p" || rawStatus === "present" || rawStatus === "উপস্থিত"
            ? "present"
            : rawStatus === "a" || rawStatus === "absent" || rawStatus === "অনুপস্থিত"
              ? "absent"
              : rawStatus === "l" || rawStatus === "late" || rawStatus === "বিলম্বিত"
                ? "late"
                : rawStatus === "leave" || rawStatus === "skip" || rawStatus === "ছুটি"
                  ? "leave"
                  : null;

        if (!normalizedStatus) return;

        const matchedStudent = students.find((s) => {
          const code = String(getStudentCode(s)).toLowerCase();
          const roll = String(getStudentRoll(s)).toLowerCase();
          return code === identifier || roll === identifier || String(s._id).toLowerCase() === identifier;
        });

        if (matchedStudent) {
          updated[matchedStudent._id] = normalizedStatus;
          matchedCount += 1;
        }
      });

      if (matchedCount === 0) {
        toast.error("CSV ফাইল থেকে কোনো শিক্ষার্থীর তথ্য মেলানো যায়নি");
        return;
      }

      setAttendanceData(updated);
      setAttendanceMode("manual");
      toast.success(`${matchedCount} জন শিক্ষার্থীর হাজিরা ইমপোর্ট হয়েছে! যাচাই করে সেভ করুন।`);
    } catch (err) {
      console.error("CSV import error:", err);
      toast.error("ফাইল পড়তে সমস্যা হয়েছে");
    }
  };

  const handleDownloadSampleCsv = () => {
    const header = "student_id,status\n";
    const rows =
      students.length > 0
        ? students
          .slice(0, 10)
          .map((s) => `${getStudentCode(s) || getStudentRoll(s) || s._id},${attendanceData[s._id] || "present"}`)
          .join("\n")
        : "TS1001,present\nTS1002,absent";
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `attendance-template-${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      const currentStatus = attendanceData[s._id] || "present";
      if (statusFilter !== "all" && currentStatus !== statusFilter) return false;
      if (!q) return true;
      const fullName = getStudentName(s).toLowerCase();
      const sId = String(getStudentCode(s)).toLowerCase();
      const roll = String(getStudentRoll(s)).toLowerCase();
      return fullName.includes(q) || sId.includes(q) || roll.includes(q);
    });
  }, [students, attendanceData, statusFilter, searchTerm]);

  const selectedClassName = useMemo(
    () =>
      selectedClassId === "all"
        ? "সকল শ্রেণি"
        : classes.find((c) => String(c._id) === String(selectedClassId))?.name || "শ্রেণি",
    [classes, selectedClassId]
  );

  const selectedSectionName = useMemo(
    () => sections.find((s) => String(s._id) === String(selectedSectionId))?.name || "",
    [sections, selectedSectionId]
  );

  const isToday = selectedDate === todayISO;
  const isFutureDate = selectedDate > todayISO;

  return (
    <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5 pb-40 md:pb-28 animate-in fade-in duration-300 font-bangla">
      {/* 1. Native App Top Bar */}
      <header className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="পেছনে যান"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:border-[#1C7D5A]/40 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black text-fg-main truncate leading-tight">
              শিক্ষার্থী হাজিরা
            </h1>
            <p className="text-[11px] sm:text-xs font-medium text-fg-muted truncate">
              {selectedClassId
                ? `${selectedClassName}${selectedSectionName ? ` • ${selectedSectionName}` : ""}`
                : "দৈনিক উপস্থিতি খাতা"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/admin/attendance/report/student"
            className="inline-flex items-center gap-1.5 h-10 px-3 sm:px-3.5 rounded-2xl bg-surface border border-border text-xs font-bold text-fg-main hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] active:scale-95 transition-all shadow-xs"
          >
            <BarChart3 className="w-4 h-4 text-[#1C7D5A]" />
            <span className="hidden sm:inline">রিপোর্ট</span>
          </Link>

          <button
            type="button"
            onClick={fetchStudentsAndAttendance}
            disabled={loadingStudents || !selectedClassId}
            aria-label="তথ্য রিফ্রেশ করুন"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/40 active:scale-95 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${loadingStudents ? "animate-spin text-[#1C7D5A]" : ""}`} />
          </button>
        </div>
      </header>


      {/* Mode Switcher */}
      <div className="bg-surface border border-border rounded-2xl p-1.5 shadow-xs grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setAttendanceMode("manual")}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
            attendanceMode === "manual"
              ? "bg-[#1C7D5A] text-white shadow-sm shadow-[#1C7D5A]/20"
              : "text-fg-muted hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/5"
          }`}
        >
          <UserCheck
            className={`w-4 h-4 shrink-0 ${
              attendanceMode === "manual" ? "text-[#EAB33C]" : ""
            }`}
          />
          <span>ম্যানুয়াল</span>
        </button>
        <button
          type="button"
          onClick={() => setAttendanceMode("biometric")}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
            attendanceMode === "biometric"
              ? "bg-[#1C7D5A] text-white shadow-sm shadow-[#1C7D5A]/20"
              : "text-fg-muted hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/5"
          }`}
        >
          <Fingerprint
            className={`w-4 h-4 shrink-0 ${
              attendanceMode === "biometric" ? "text-[#EAB33C]" : ""
            }`}
          />
          <span>বায়োমেট্রিক / CSV</span>
        </button>
      </div>

      {/* 2. Emerald Hero Command Card */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] text-white p-4 sm:p-6 shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-14 -top-14 w-48 h-48 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-16 w-44 h-44 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />

        {/* Date Stepper Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-1.5 sm:p-2 mb-4">
          <button
            type="button"
            onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, -1))}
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
                {formatBanglaDate(selectedDate)}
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
              max={todayISO}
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
                onClick={() => setSelectedDate(todayISO)}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold text-[#FDE68A] transition-colors cursor-pointer shrink-0"
              >
                আজকে যান
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={selectedDate >= todayISO}
            onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, 1))}
            aria-label="পরের দিন"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Interactive Glass KPI Pills */}
        <div className="relative z-10 grid grid-cols-4 gap-2 sm:gap-3">
          {[
            {
              key: "present",
              label: "উপস্থিত",
              value: stats.present,
              dot: "bg-emerald-300",
              textCls: "text-emerald-200",
            },
            {
              key: "absent",
              label: "অনুপস্থিত",
              value: stats.absent,
              dot: "bg-rose-400",
              textCls: "text-rose-200",
            },
            {
              key: "late",
              label: "বিলম্বিত",
              value: stats.late,
              dot: "bg-amber-300",
              textCls: "text-amber-200",
            },
            {
              key: "leave",
              label: "ছুটি",
              value: stats.leave,
              dot: "bg-sky-300",
              textCls: "text-sky-200",
            },
          ].map((item) => {
            const isActiveFilter = statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === item.key ? "all" : item.key))
                }
                className={`rounded-2xl p-2.5 sm:p-3 text-left transition-all cursor-pointer active:scale-95 border ${isActiveFilter
                  ? "bg-white/25 border-white/50 ring-2 ring-[#EAB33C]/70"
                  : "bg-white/10 hover:bg-white/15 border-white/10"
                  }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${item.dot} shrink-0`} />
                  <span className="text-[10px] sm:text-xs font-semibold text-emerald-50/90 truncate">
                    {item.label}
                  </span>
                </div>
                <p className={`text-lg sm:text-2xl font-black mt-0.5 tabular-nums ${item.textCls}`}>
                  {item.value}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Attendance Rate Progress Strip */}
        {students.length > 0 && (
          <div className="relative z-10 mt-3.5 pt-3 border-t border-white/12 flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-[#EAB33C] transition-all duration-500"
                style={{ width: `${stats.rate}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-emerald-100 shrink-0 tabular-nums">
              মোট {stats.total} জন • উপস্থিতি {stats.rate}%
            </span>
          </div>
        )}
      </section>

      {/* 3. Class & Section Quick Selector Strip */}
      <section className="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-fg-muted uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1C7D5A]" />
            শ্রেণি নির্বাচন করুন
          </span>
          {classes.length > 0 && (
            <span className="text-[11px] font-semibold text-fg-muted">
              {classes.length}টি শ্রেণি
            </span>
          )}
        </div>

        {initialLoading ? (
          <div className="flex gap-2 overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0" />
            ))}
          </div>
        ) : classes.length === 0 ? (
          <div className="text-xs text-fg-muted py-2">
            কোনো শ্রেণি পাওয়া যায়নি। আগে একাডেমিক সেটআপ থেকে শ্রেণি যোগ করুন।
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => handleSelectClass("all")}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 border ${selectedClassId === "all"
                ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm shadow-[#1C7D5A]/20"
                : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/40"
                }`}
            >
              সব শ্রেণি
            </button>
            {classes.map((c) => {
              const active = String(c._id) === String(selectedClassId);
              return (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => handleSelectClass(c._id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 border ${active
                    ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm shadow-[#1C7D5A]/20"
                    : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/40"
                    }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Section Pills (only shown if class has sections) */}
        {filteredSections.length > 0 && (
          <div className="pt-2.5 border-t border-border flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-fg-muted shrink-0 mr-1">শাখা:</span>
            <button
              type="button"
              onClick={() => setSelectedSectionId("")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 border ${selectedSectionId === ""
                ? "bg-[#123628] text-white border-[#123628] dark:bg-emerald-500/25 dark:text-emerald-200 dark:border-emerald-500/40"
                : "bg-background text-fg-muted border-border hover:text-fg-main"
                }`}
            >
              সব শাখা
            </button>
            {filteredSections.map((s) => {
              const active = String(s._id) === String(selectedSectionId);
              return (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => setSelectedSectionId(s._id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 border ${active
                    ? "bg-[#123628] text-white border-[#123628] dark:bg-emerald-500/25 dark:text-emerald-200 dark:border-emerald-500/40"
                    : "bg-background text-fg-muted border-border hover:text-fg-main"
                    }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {attendanceMode === "manual" ? (
        <>
          {/* 4. Clean Search, Quick Actions & SMS Control */}
          {students.length > 0 && (
            <section className="space-y-2.5">
              <div className="bg-surface border border-border rounded-2xl p-2 sm:p-2.5 shadow-xs flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted pointer-events-none" />
                  <input
                    type="text"
                    placeholder="নাম, রোল বা আইডি খুঁজুন..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-10 pl-9 pr-8 bg-background/70 border border-transparent focus:border-[#1C7D5A]/40 focus:bg-background rounded-xl text-xs sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/70 outline-none transition-all"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      aria-label="অনুসন্ধান মুছুন"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center text-fg-muted cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => markAllAs("present")}
                  className="h-10 px-3 sm:px-3.5 rounded-xl bg-[#1C7D5A]/10 hover:bg-[#1C7D5A] text-[#1C7D5A] dark:text-emerald-300 hover:text-white text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>সবাই উপস্থিত</span>
                </button>

                <div className="relative shrink-0" ref={actionsMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowActionsMenu((prev) => !prev)}
                    aria-label="আরও অপশন"
                    className="w-10 h-10 rounded-xl bg-background border border-border hover:border-[#1C7D5A]/40 flex items-center justify-center text-fg-muted hover:text-fg-main active:scale-95 transition-all cursor-pointer"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {showActionsMenu && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-surface border border-border rounded-2xl shadow-xl p-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                      <button
                        type="button"
                        onClick={() => {
                          markAllAs("absent");
                          setShowActionsMenu(false);
                        }}
                        className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 cursor-pointer transition-colors"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>সবাই অনুপস্থিত করুন</span>
                      </button>

                      {hasUnsavedChanges && (
                        <button
                          type="button"
                          onClick={() => {
                            resetChanges();
                            setShowActionsMenu(false);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold text-fg-main hover:bg-background flex items-center gap-2.5 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-4 h-4 text-[#1C7D5A] shrink-0" />
                          <span>পরিবর্তন রিসেট করুন</span>
                        </button>
                      )}

                      {smsSettings && !smsSettings.attendance && (
                        <Link
                          to="/admin/sms-portal"
                          onClick={() => setShowActionsMenu(false)}
                          className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold text-fg-muted hover:text-[#1C7D5A] hover:bg-background flex items-center gap-2.5 transition-colors"
                        >
                          <MessageSquare className="w-4 h-4 shrink-0" />
                          <span>অটো SMS চালু করুন</span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Minimal Native Auto-SMS Row (only when enabled) + Active KPI Filter Chip */}
              {(smsSettings?.attendance || statusFilter !== "all") && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  {statusFilter !== "all" ? (
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
                    >
                      <span>
                        ফিল্টার: {STATUS_MAP[statusFilter]?.label} ({stats[statusFilter] ?? 0})
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-fg-muted">
                      মোট {filteredStudents.length} জন শিক্ষার্থী
                    </span>
                  )}

                  {smsSettings?.attendance && (
                    <div className="flex items-center gap-2.5 ml-auto">
                      {sendAutoSms && smsBalance <= 0 && (
                        <Link
                          to="/admin/sms-portal"
                          className="text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 hover:underline"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          রিচার্জ করুন
                        </Link>
                      )}

                      <button
                        type="button"
                        role="switch"
                        aria-checked={sendAutoSms}
                        onClick={() => setSendAutoSms((prev) => !prev)}
                        className="inline-flex items-center gap-2.5 cursor-pointer select-none group"
                      >
                        <span className="text-[11px] font-semibold text-fg-muted group-hover:text-fg-main transition-colors">
                          অটো SMS
                          {sendAutoSms && estimatedSmsCount > 0 ? ` (${estimatedSmsCount}টি)` : ""} •{" "}
                          <span className="font-bold text-fg-main tabular-nums">
                            ৳{smsBalance.toFixed(0)}
                          </span>
                        </span>
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                            sendAutoSms ? "bg-[#1C7D5A]" : "bg-slate-300 dark:bg-slate-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                              sendAutoSms ? "translate-x-4.5" : "translate-x-1"
                            }`}
                          />
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 5. Student Attendance Roster */}
          {loadingStudents ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="bg-surface border border-border rounded-2xl p-4 flex items-center justify-between gap-4 animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-2.5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="hidden sm:flex gap-2">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="h-9 w-20 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : students.length === 0 ? (
            <div className="bg-surface border border-border rounded-3xl py-14 px-6 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-fg-main">
                এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি
              </h3>
              <p className="text-xs sm:text-sm text-fg-muted max-w-sm mx-auto">
                উপরের তালিকা থেকে অন্য শ্রেণি বা শাখা নির্বাচন করুন অথবা নতুন শিক্ষার্থী ভর্তি করুন।
              </p>
              <div className="pt-1">
                <Link
                  to="/admin/admission/create"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold shadow-sm hover:bg-[#156347] transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  নতুন ভর্তি করুন
                </Link>
              </div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="bg-surface border border-border rounded-3xl py-12 px-6 text-center space-y-2.5 shadow-xs">
              <Search className="w-8 h-8 mx-auto text-fg-muted/60" />
              <p className="text-sm font-bold text-fg-main">
                খোঁজার সাথে মিলে এমন কোনো শিক্ষার্থী নেই
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="px-4 py-2 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] text-xs font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
              >
                ফিল্টার রিসেট করুন
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredStudents.map((student) => {
                const fullName = getStudentName(student);
                const roll = getStudentRoll(student);
                const code = getStudentCode(student);
                const currentStatus = attendanceData[student._id] || "present";
                const statusMeta = STATUS_MAP[currentStatus] || STATUS_OPTIONS[0];

                return (
                  <div
                    key={student._id}
                    className={`rounded-2xl border p-3.5 sm:p-4 shadow-xs transition-all duration-200 ${statusMeta.cardCls}`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      {/* Student Identity */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <StudentAvatar src={student.photo} name={fullName} />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            {roll !== "" && (
                              <span className="px-2 py-0.5 rounded-lg bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 text-[11px] font-black tabular-nums shrink-0">
                                রোল {roll}
                              </span>
                            )}
                            <h3 className="text-sm sm:text-base font-extrabold text-fg-main truncate">
                              {fullName}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-[11px] font-medium text-fg-muted">
                            {code && <span className="tabular-nums">আইডি: {code}</span>}
                            {(selectedClassId === "all" && (student.classInfo?.name || student.class_id?.name)) && (
                              <span>• {student.classInfo?.name || student.class_id?.name}</span>
                            )}
                            {(student.sectionInfo?.name || student.section_id?.name) && (
                              <span>• {student.sectionInfo?.name || student.section_id?.name}</span>
                            )}
                            <Link
                              to={`/admin/student/profile/${student._id}`}
                              className="inline-flex items-center gap-0.5 text-[#1C7D5A] dark:text-emerald-400 font-bold hover:underline"
                            >
                              <span>প্রোফাইল</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* 4 Thumb-Friendly Segmented Status Buttons */}
                      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 lg:w-[400px] shrink-0">
                        {STATUS_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const isSelected = currentStatus === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => handleStatusChange(student._id, opt.key)}
                              aria-pressed={isSelected}
                              className={`min-h-[42px] px-1.5 sm:px-2.5 py-2 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer select-none ${isSelected ? opt.activeCls : opt.idleCls
                                }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{opt.shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 6. Sticky App Save Bar (Positioned safely above MobileBottomNav) */}
          {students.length > 0 && (
            <div className="fixed left-3 right-3 md:left-[calc(18rem+2rem)] md:right-8 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] md:bottom-5 z-25 pointer-events-none">
              <div className="max-w-5xl mx-auto pointer-events-auto rounded-2xl bg-surface/95 backdrop-blur-lg border border-border shadow-2xl shadow-slate-950/15 px-3.5 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-fg-main">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 tabular-nums">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {stats.present}
                    </span>
                    <span className="text-fg-muted/40">•</span>
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 tabular-nums">
                      <XCircle className="w-4 h-4 shrink-0" />
                      {stats.absent}
                    </span>
                    <span className="text-fg-muted/40 hidden sm:inline">•</span>
                    <span className="items-center gap-1 text-amber-600 dark:text-amber-400 tabular-nums hidden sm:inline-flex">
                      <Clock className="w-4 h-4 shrink-0" />
                      {stats.late}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-xs font-medium text-fg-muted truncate mt-0.5">
                    {hasUnsavedChanges
                      ? "হাজিরায় পরিবর্তন করা হয়েছে — সেভ করুন"
                      : hasExistingRecord
                        ? "আজকের হাজিরা সংরক্ষিত রয়েছে"
                        : "সংরক্ষণ করতে বাটনে চাপ দিন"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || loadingStudents}
                  className={`px-4 sm:px-6 h-11 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 cursor-pointer disabled:opacity-50 shrink-0 ${hasUnsavedChanges || !hasExistingRecord
                    ? "bg-[#1C7D5A] hover:bg-[#156347] text-white shadow-[#1C7D5A]/25"
                    : "bg-[#123628] hover:bg-[#0b241a] text-white shadow-slate-900/20"
                    }`}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : hasExistingRecord && !hasUnsavedChanges ? (
                    <Check className="w-4 h-4 text-[#EAB33C]" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>
                    {saving
                      ? "সেভ হচ্ছে..."
                      : hasUnsavedChanges
                        ? "পরিবর্তন সেভ করুন"
                        : hasExistingRecord
                          ? "আপডেট সেভ করুন"
                          : "হাজিরা সেভ করুন"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Biometric & CSV Import View */
        <section className="bg-surface border border-border rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-xs">
          <div className="w-20 h-20 mx-auto bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 rounded-3xl flex items-center justify-center">
            <Fingerprint className="w-10 h-10 text-[#1C7D5A] dark:text-emerald-400" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[11px] font-bold">
              <Info className="w-3.5 h-3.5" />
              অফলাইন বায়োমেট্রিক CSV ইমপোর্ট চালু আছে
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-fg-main">
              বায়োমেট্রিক ও CSV হাজিরা সিঙ্ক
            </h2>
            <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
              আপনার মাদ্রাসার ফিঙ্গারপ্রিন্ট বা ফেস মেশিন থেকে ডাউনলোড করা CSV ফাইল এখানে আপলোড করলে স্বয়ংক্রিয়ভাবে{" "}
              <span className="font-bold text-fg-main">{selectedClassName}</span>-এর শিক্ষার্থীদের হাজিরা বসে যাবে।
            </p>
          </div>

          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvImport}
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="flex-1 px-5 py-3.5 rounded-2xl bg-[#1C7D5A] hover:bg-[#156347] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-lg shadow-[#1C7D5A]/20 active:scale-95 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>CSV ফাইল আপলোড করুন</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="flex-1 px-5 py-3.5 rounded-2xl bg-background border border-border hover:border-[#1C7D5A]/40 text-fg-main text-xs sm:text-sm font-bold flex items-center justify-center gap-2.5 active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#1C7D5A]" />
              <span>নমুনা CSV ডাউনলোড</span>
            </button>
          </div>

          <div className="max-w-lg mx-auto rounded-2xl bg-background border border-border p-4 text-left space-y-1.5">
            <p className="text-xs font-extrabold text-fg-main">CSV ফরম্যাট নির্দেশিকা:</p>
            <p className="text-[11px] text-fg-muted leading-relaxed">
              প্রতি লাইনে <code className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono">student_id,status</code> অথবা{" "}
              <code className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono">roll,status</code> ব্যবহার করুন। গ্রহণযোগ্য স্ট্যাটাস:{" "}
              <span className="font-semibold text-fg-main">present (p), absent (a), late (l), leave</span>।
            </p>
          </div>

          {isFutureDate && (
            <p className="text-xs font-bold text-amber-600">
              সতর্কতা: ভবিষ্যতের তারিখে হাজিরা সংরক্ষণ করা উচিত নয়।
            </p>
          )}
        </section>
      )}
    </div>
  );
};

export default StudentAttendance;
