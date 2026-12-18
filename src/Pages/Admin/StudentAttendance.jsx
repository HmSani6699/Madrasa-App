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
  ArrowLeft,
  Save,
  Info,
  MessageSquare,
  BarChart3,
  RotateCcw,
  Loader2,
  X,
  UserCheck,
  AlertTriangle,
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
      "bg-emerald-600 text-white shadow-xs",
    idleCls:
      "text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-white/70 dark:hover:bg-slate-700/60",
    rowCls:
      "bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/30",
    dotCls: "bg-emerald-500",
    countCls: "text-emerald-700 dark:text-emerald-400",
    activeFilterCls: "bg-emerald-50/90 dark:bg-emerald-500/15 ring-1 ring-inset ring-emerald-500/30",
  },
  {
    key: "absent",
    label: "অনুপস্থিত",
    shortLabel: "অনুপস্থিত",
    icon: XCircle,
    activeCls:
      "bg-rose-600 text-white shadow-xs",
    idleCls:
      "text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-white/70 dark:hover:bg-slate-700/60",
    rowCls:
      "bg-rose-50/35 dark:bg-rose-950/15 hover:bg-rose-50/55 dark:hover:bg-rose-950/25",
    dotCls: "bg-rose-500",
    countCls: "text-rose-600 dark:text-rose-400",
    activeFilterCls: "bg-rose-50/90 dark:bg-rose-500/15 ring-1 ring-inset ring-rose-500/30",
  },
  {
    key: "late",
    label: "বিলম্বিত",
    shortLabel: "বিলম্বিত",
    icon: Clock,
    activeCls:
      "bg-amber-500 text-white shadow-xs",
    idleCls:
      "text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-white/70 dark:hover:bg-slate-700/60",
    rowCls:
      "bg-amber-50/35 dark:bg-amber-950/15 hover:bg-amber-50/55 dark:hover:bg-amber-950/25",
    dotCls: "bg-amber-500",
    countCls: "text-amber-600 dark:text-amber-400",
    activeFilterCls: "bg-amber-50/90 dark:bg-amber-500/15 ring-1 ring-inset ring-amber-500/30",
  },
  {
    key: "leave",
    label: "ছুটি",
    shortLabel: "ছুটি",
    icon: FileCheck,
    activeCls:
      "bg-sky-600 text-white shadow-xs",
    idleCls:
      "text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-white/70 dark:hover:bg-slate-700/60",
    rowCls:
      "bg-sky-50/35 dark:bg-sky-950/15 hover:bg-sky-50/55 dark:hover:bg-sky-950/25",
    dotCls: "bg-sky-500",
    countCls: "text-sky-600 dark:text-sky-400",
    activeFilterCls: "bg-sky-50/90 dark:bg-sky-500/15 ring-1 ring-inset ring-sky-500/30",
  },
];

const STATUS_MAP = Object.fromEntries(STATUS_OPTIONS.map((o) => [o.key, o]));

const StudentAvatar = ({ src, name }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-10 h-10 rounded-full bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0 select-none">
        {getStudentInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className="w-10 h-10 rounded-full object-cover bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/80 dark:border-slate-700"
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

  const isToday = selectedDate === todayISO;
  const isFutureDate = selectedDate > todayISO;

  return (
    <div className="max-w-5xl mx-auto bg-white dark:bg-slate-900 md:rounded-2xl md:border md:border-slate-200/80 md:dark:border-slate-800 md:shadow-xs min-h-[calc(100vh-5rem)] animate-in fade-in duration-300 font-bangla pb-28 md:pb-24">
      {/* 1. Clean White App Header with Overlapping Brand Waves */}
      <header className="sticky top-0 z-20 bg-white dark:bg-slate-900 md:rounded-t-2xl border-b border-slate-100 dark:border-slate-800/80 overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 375 84"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
        >
          <path
            d="M0,0 L375,0 L375,54 C320,30 265,30 205,58 C145,82 70,22 0,44 Z"
            className="fill-[#1C7D5A]/[0.07] dark:fill-[#1C7D5A]/20"
          />
          <path
            d="M0,0 L375,0 L375,44 C315,72 250,24 170,56 C95,84 40,28 0,58 Z"
            className="fill-[#1C7D5A]/[0.07] dark:fill-[#1C7D5A]/15"
          />
        </svg>

        <div className="relative z-10 px-4 sm:px-6 pt-7 pb-3.5 md:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="পেছনে যান"
              className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#123628] dark:text-white hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[#123628] dark:text-white tracking-tight truncate leading-tight">
                শিক্ষার্থী হাজিরা
              </h1>

            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Mode Toggle */}
            <div
              role="tablist"
              aria-label="হাজিরার মাধ্যম"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={attendanceMode === "manual"}
                onClick={() => setAttendanceMode("manual")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap ${attendanceMode === "manual"
                  ? "bg-[#1C7D5A] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#123628] dark:hover:text-white"
                  }`}
              >
                <UserCheck className="hidden sm:block w-3.5 h-3.5 shrink-0" />
                <span>ম্যানুয়াল</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={attendanceMode === "biometric"}
                onClick={() => setAttendanceMode("biometric")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap ${attendanceMode === "biometric"
                  ? "bg-[#1C7D5A] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#123628] dark:hover:text-white"
                  }`}
              >
                <Fingerprint className="hidden sm:block w-3.5 h-3.5 shrink-0" />
                <span>বায়োমেট্রিক</span>
              </button>
            </div>

            <button
              type="button"
              onClick={fetchStudentsAndAttendance}
              disabled={loadingStudents || !selectedClassId}
              aria-label="তথ্য রিফ্রেশ করুন"
              title="তথ্য রিফ্রেশ করুন"
              className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-[#123628]/80 dark:text-slate-200 hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingStudents ? "animate-spin text-[#1C7D5A]" : ""}`}
              />
            </button>

            <Link
              to="/admin/attendance/report/student"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-xs sm:text-sm font-bold text-[#123628] dark:text-slate-100 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] active:scale-95 transition-all"
            >
              <BarChart3 className="w-4 h-4 text-[#1C7D5A]" />
              <span>রিপোর্ট</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Date Stepper & Clean KPI Summary */}
      <section className="px-4 sm:px-6 pt-4 pb-3 space-y-3">
        {/* Flat Date Stepper */}
        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setSelectedDate((prev) => shiftLocalDate(prev, -1))}
            aria-label="আগের দিন"
            className="w-9 h-9 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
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
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer min-w-0"
            >
              <Calendar className="w-4 h-4 text-[#1C7D5A] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[#123628] dark:text-white truncate">
                {formatBanglaDate(selectedDate)}
              </span>
              {isToday && (
                <span className="px-2 py-0.5 rounded-full bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold shrink-0">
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
                className="px-2.5 py-1 rounded-lg bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/20 text-[10px] font-bold text-[#1C7D5A] dark:text-emerald-300 transition-colors cursor-pointer shrink-0"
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
            className="w-9 h-9 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Divided KPI Strip */}
        <div className=" overflow-hidden">
          <div className="grid grid-cols-4 gap-2  divide-slate-200/80 dark:divide-slate-800">
            {STATUS_OPTIONS.map((item) => {
              const isActiveFilter = statusFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) => (prev === item.key ? "all" : item.key))
                  }
                  className={` shadow-sm rounded-[4px] px-2 py-2.5 sm:px-3.5 sm:py-3 text-left transition-colors cursor-pointer ${isActiveFilter
                    ? item.activeFilterCls
                    : "hover:bg-white/80 dark:hover:bg-slate-800/70"
                    }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${item.dotCls} shrink-0`} />
                    <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                      {item.label}
                    </span>
                  </div>
                  <p className={`text-lg sm:text-xl font-extrabold mt-0.5 tabular-nums ${item.countCls}`}>
                    {stats[item.key]}
                  </p>
                </button>
              );
            })}
          </div>


        </div>
      </section>

      {/* 4. Lightweight Class & Section Pill Strip */}
      <section className="px-4 sm:px-6 pb-3.5 space-y-2 mt-3 border-b border-slate-100 dark:border-slate-800/80">
        {initialLoading ? (
          <div className="flex gap-2 overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-8 w-20 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse shrink-0"
              />
            ))}
          </div>
        ) : classes.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
            কোনো শ্রেণি পাওয়া যায়নি। আগে একাডেমিক সেটআপ থেকে শ্রেণি যোগ করুন।
          </p>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => handleSelectClass("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 ${selectedClassId === "all"
                ? "bg-[#1C7D5A] text-white"
                : "bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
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
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 ${active
                    ? "bg-[#1C7D5A] text-white"
                    : "bg-slate-100/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                    }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        )}

        {filteredSections.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            <span className="text-[11px] font-semibold text-slate-400 shrink-0 mr-1">
              শাখা:
            </span>
            <button
              type="button"
              onClick={() => setSelectedSectionId("")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 border ${selectedSectionId === ""
                ? "bg-[#123628] text-white border-[#123628] dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40"
                : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-800 dark:hover:text-slate-200"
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
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 shrink-0 border ${active
                    ? "bg-[#123628] text-white border-[#123628] dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40"
                    : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-800 dark:hover:text-slate-200"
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
          {/* 5. Clean Search, Bulk Action & SMS Control */}
          {students.length > 0 && (
            <section className="px-4 sm:px-6 pt-3.5 pb-3 space-y-2.5">


              {(smsSettings?.attendance || statusFilter !== "all") && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {statusFilter !== "all" ? (
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-[11px] font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
                    >
                      <span>
                        ফিল্টার: {STATUS_MAP[statusFilter]?.label} ({stats[statusFilter] ?? 0})
                      </span>
                      <X className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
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
                        className="inline-flex items-center gap-2 cursor-pointer select-none group"
                      >
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 group-hover:text-fg-main transition-colors">
                          অটো SMS
                          {sendAutoSms && estimatedSmsCount > 0 ? ` (${estimatedSmsCount}টি)` : ""} •{" "}
                          <span className="font-bold text-[#123628] dark:text-slate-200 tabular-nums">
                            ৳{smsBalance.toFixed(0)}
                          </span>
                        </span>
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${sendAutoSms ? "bg-[#1C7D5A]" : "bg-slate-300 dark:bg-slate-700"
                            }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${sendAutoSms ? "translate-x-4.5" : "translate-x-1"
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

          {/* 6. Clean Divided Student Attendance List */}
          {loadingStudents ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 animate-pulse"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-36 rounded bg-slate-100 dark:bg-slate-800" />
                      <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="hidden sm:block h-9 w-[340px] rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          ) : students.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3 border-t border-slate-100 dark:border-slate-800/80">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-[#123628] dark:text-white">
                এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                উপরের তালিকা থেকে অন্য শ্রেণি বা শাখা নির্বাচন করুন অথবা নতুন শিক্ষার্থী ভর্তি করুন।
              </p>
              <div className="pt-1">
                <Link
                  to="/admin/admission/create"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C7D5A] text-white text-xs sm:text-sm font-bold hover:bg-[#123628] transition-colors"
                >
                  নতুন ভর্তি করুন
                </Link>
              </div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2.5 border-t border-slate-100 dark:border-slate-800/80">
              <Search className="w-7 h-7 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-bold text-[#123628] dark:text-white">
                খোঁজার সাথে মিলে এমন কোনো শিক্ষার্থী নেই
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="px-4 py-2 rounded-lg bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
              >
                ফিল্টার রিসেট করুন
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-y border-slate-100 dark:border-slate-800/80">
              {filteredStudents.map((student) => {
                const fullName = getStudentName(student);
                const roll = getStudentRoll(student);
                const code = getStudentCode(student);
                const currentStatus = attendanceData[student._id] || "present";
                const statusMeta = STATUS_MAP[currentStatus] || STATUS_OPTIONS[0];

                return (
                  <div
                    key={student._id}
                    className={`px-4 sm:px-6 py-3.5 transition-colors duration-150 ${statusMeta.rowCls}`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      {/* Student Identity */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <StudentAvatar src={student.photo} name={fullName} />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            {roll !== "" && (
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] sm:text-[11px] font-bold tabular-nums shrink-0">
                                #{roll}
                              </span>
                            )}
                            <h3 className="text-sm sm:text-[15px] font-bold text-[#123628] dark:text-white truncate">
                              {fullName}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {code && <span className="tabular-nums">ID: {code}</span>}
                            {selectedClassId === "all" &&
                              (student.classInfo?.name || student.class_id?.name) && (
                                <span>• {student.classInfo?.name || student.class_id?.name}</span>
                              )}
                            {(student.sectionInfo?.name || student.section_id?.name) && (
                              <span>• {student.sectionInfo?.name || student.section_id?.name}</span>
                            )}
                            <Link
                              to={`/admin/student/profile/${student._id}`}
                              className="inline-flex items-center gap-0.5 text-[#1C7D5A] dark:text-emerald-400 font-semibold hover:underline"
                            >
                              <span>প্রোফাইল</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* Clean Segmented Status Control */}
                      <div className="grid grid-cols-4 gap-0.5 p-1 rounded-[4px] bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 lg:w-[368px] shrink-0">
                        {STATUS_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const isSelected = currentStatus === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => handleStatusChange(student._id, opt.key)}
                              aria-pressed={isSelected}
                              className={`min-h-[36px] px-1.5 sm:px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer select-none ${isSelected ? opt.activeCls : opt.idleCls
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

          {/* 7. Clean Sticky Save Bar */}
          {students.length > 0 && (
            <div className="fixed left-0 right-0 md:left-[calc(18rem+2rem)] md:right-8 bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-4 z-25 pointer-events-none">
              <div className="max-w-5xl mx-auto pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t md:border border-slate-200/90 dark:border-slate-800 md:rounded-2xl md:shadow-lg md:shadow-slate-900/10 px-4 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#123628] dark:text-white">
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 tabular-nums">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      {stats.present}
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 tabular-nums">
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      {stats.absent}
                    </span>
                    <span className="items-center gap-1 text-amber-600 dark:text-amber-400 tabular-nums hidden sm:inline-flex">
                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      {stats.late}
                    </span>
                    <span className="items-center gap-1 text-sky-600 dark:text-sky-400 tabular-nums hidden sm:inline-flex">
                      <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                      {stats.leave}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {hasUnsavedChanges
                      ? "হাজিরায় পরিবর্তন হয়েছে — সেভ করুন"
                      : hasExistingRecord
                        ? "আজকের হাজিরা সংরক্ষিত রয়েছে"
                        : "সংরক্ষণ করতে বাটনে চাপ দিন"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || loadingStudents}
                  className={`px-4 sm:px-5 h-10 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50 shrink-0 ${hasUnsavedChanges || !hasExistingRecord
                    ? "bg-[#1C7D5A] hover:bg-[#123628] text-white"
                    : "bg-[#123628] hover:bg-[#0b241a] text-white"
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
        /* Clean Biometric & CSV Import View */
        <section className="px-4 sm:px-6 py-10 sm:py-14 text-center space-y-6">
          <div className="w-16 h-16 mx-auto bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 rounded-2xl flex items-center justify-center">
            <Fingerprint className="w-8 h-8 text-[#1C7D5A] dark:text-emerald-400" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/20 text-[11px] font-bold">
              <Info className="w-3.5 h-3.5" />
              অফলাইন বায়োমেট্রিক CSV ইমপোর্ট চালু আছে
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#123628] dark:text-white">
              বায়োমেট্রিক ও CSV হাজিরা সিঙ্ক
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              আপনার মাদ্রাসার ফিঙ্গারপ্রিন্ট বা ফেস মেশিন থেকে ডাউনলোড করা CSV ফাইল এখানে আপলোড করলে স্বয়ংক্রিয়ভাবে{" "}
              <span className="font-bold text-[#123628] dark:text-white">{selectedClassName}</span>-এর শিক্ষার্থীদের হাজিরা বসে যাবে।
            </p>
          </div>

          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvImport}
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="flex-1 h-11 px-5 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>CSV ফাইল আপলোড</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="flex-1 h-11 px-5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#1C7D5A]/40 text-[#123628] dark:text-slate-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#1C7D5A]" />
              <span>নমুনা CSV ডাউনলোড</span>
            </button>
          </div>

          <div className="max-w-md mx-auto rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-4 text-left space-y-1.5">
            <p className="text-xs font-bold text-[#123628] dark:text-white">CSV ফরম্যাট নির্দেশিকা:</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              প্রতি লাইনে{" "}
              <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[10px]">
                student_id,status
              </code>{" "}
              অথবা{" "}
              <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[10px]">
                roll,status
              </code>{" "}
              ব্যবহার করুন। গ্রহণযোগ্য স্ট্যাটাস:{" "}
              <span className="font-semibold text-[#123628] dark:text-slate-200">
                present (p), absent (a), late (l), leave
              </span>
              ।
            </p>
          </div>

          {isFutureDate && (
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
              সতর্কতা: ভবিষ্যতের তারিখে হাজিরা সংরক্ষণ করা উচিত নয়।
            </p>
          )}
        </section>
      )}
    </div>
  );
};

export default StudentAttendance;
