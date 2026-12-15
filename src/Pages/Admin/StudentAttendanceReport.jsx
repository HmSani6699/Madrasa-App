import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Printer,
  FileSpreadsheet,
  Users,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
  UserCheck,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck,
  LayoutGrid,
  Table2,
  ExternalLink,
  Phone,
  TrendingUp,
  Info,
  Sparkles,
} from "lucide-react";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";

const BANGLA_WEEKDAYS_SHORT = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];

const getCurrentMonthISO = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const shiftMonthISO = (monthStr, deltaMonths) => {
  const [y, m] = String(monthStr || "").split("-").map(Number);
  if (!y || !m) return getCurrentMonthISO();
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  return getCurrentMonthISO(dt);
};

const formatBanglaMonth = (monthStr) => {
  const [y, m] = String(monthStr || "").split("-").map(Number);
  if (!y || !m) return monthStr;
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString("bn-BD", {
    month: "long",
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
const getStudentPhone = (s) =>
  s?.guardian?.father?.phone ||
  s?.guardian?.contact ||
  s?.guardian?.mother?.phone ||
  s?.phone ||
  "";

const STATUS_META = {
  P: {
    code: "P",
    short: "উ",
    label: "উপস্থিত",
    badgeCls:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    dotCls: "bg-emerald-500",
    printBg: "#dcfce7",
    printFg: "#15803d",
  },
  A: {
    code: "A",
    short: "অ",
    label: "অনুপস্থিত",
    badgeCls:
      "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30",
    dotCls: "bg-rose-500",
    printBg: "#ffe4e6",
    printFg: "#be123c",
  },
  L: {
    code: "L",
    short: "বি",
    label: "বিলম্বিত",
    badgeCls:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    dotCls: "bg-amber-500",
    printBg: "#fef3c7",
    printFg: "#b45309",
  },
  LV: {
    code: "LV",
    short: "ছু",
    label: "ছুটি",
    badgeCls:
      "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30",
    dotCls: "bg-sky-500",
    printBg: "#e0f2fe",
    printFg: "#0369a1",
  },
  HD: {
    code: "HD",
    short: "অর্ধ",
    label: "অর্ধ-দিবস",
    badgeCls:
      "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
    dotCls: "bg-indigo-500",
    printBg: "#e0e7ff",
    printFg: "#4338ca",
  },
  H: {
    code: "H",
    short: "ব",
    label: "বন্ধ",
    badgeCls:
      "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
    dotCls: "bg-cyan-500",
    printBg: "#cffafe",
    printFg: "#0e7490",
  },
  W: {
    code: "W",
    short: "শু",
    label: "শুক্রবার",
    badgeCls:
      "bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300/60 dark:border-slate-700",
    dotCls: "bg-slate-300 dark:bg-slate-600",
    printBg: "#f1f5f9",
    printFg: "#64748b",
  },
};

const LEGEND_ORDER = ["P", "A", "L", "LV", "W"];

const getRateBadgeStyle = (percNum) => {
  if (percNum === null || percNum === undefined) {
    return {
      pillCls: "bg-slate-100 dark:bg-slate-800 text-fg-muted border-border",
      barCls: "bg-slate-300 dark:bg-slate-700",
      textCls: "text-fg-muted",
      label: "হাজিরা নেই",
    };
  }
  if (percNum >= 75) {
    return {
      pillCls:
        "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      barCls: "bg-emerald-500",
      textCls: "text-emerald-600 dark:text-emerald-400",
      label: "নিয়মিত",
    };
  }
  if (percNum >= 50) {
    return {
      pillCls:
        "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
      barCls: "bg-amber-500",
      textCls: "text-amber-600 dark:text-amber-400",
      label: "মোটামুটি",
    };
  }
  return {
    pillCls:
      "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    barCls: "bg-rose-500",
    textCls: "text-rose-600 dark:text-rose-400",
    label: "কম উপস্থিতি",
  };
};

const StudentAvatar = ({ src, name, size = "md" }) => {
  const [failed, setFailed] = useState(false);
  const sizeCls =
    size === "lg"
      ? "w-14 h-14 rounded-2xl text-base"
      : size === "sm"
        ? "w-9 h-9 rounded-xl text-xs"
        : "w-11 h-11 rounded-2xl text-sm";

  if (!src || failed) {
    return (
      <div
        className={`${sizeCls} bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-extrabold shrink-0 select-none`}
      >
        {getStudentInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`${sizeCls} object-cover bg-slate-100 dark:bg-slate-800 shrink-0 border border-border`}
    />
  );
};

const StudentAttendanceReport = () => {
  const navigate = useNavigate();
  const currentMonthISO = useMemo(() => getCurrentMonthISO(), []);
  const monthInputRef = useRef(null);

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(currentMonthISO);

  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportData, setReportData] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [healthFilter, setHealthFilter] = useState("all"); // "all" | "regular" | "low" | "has_absent"
  const [viewMode, setViewMode] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 768 ? "cards" : "table"
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const itemsPerPage = 15;

  // Fetch classes & sections once on mount, then auto-select the first class
  useEffect(() => {
    const fetchInitial = async () => {
      setInitialLoading(true);
      try {
        const [classesResult, sectionsResult] = await Promise.allSettled([
          axiosInstance.get("/v1/classes"),
          axiosInstance.get("/v1/sections"),
        ]);

        const classesPayload =
          classesResult.status === "fulfilled" ? classesResult.value?.data : null;
        const sectionsPayload =
          sectionsResult.status === "fulfilled"
            ? sectionsResult.value?.data
            : null;

        const classList = Array.isArray(classesPayload?.data)
          ? classesPayload.data
          : Array.isArray(classesPayload)
            ? classesPayload
            : [];
        const sectionList = Array.isArray(sectionsPayload?.data)
          ? sectionsPayload.data
          : Array.isArray(sectionsPayload)
            ? sectionsPayload
            : [];

        setClasses(classList);
        setSections(sectionList);

        if (classList.length > 0) {
          setSelectedClassId(classList[0]._id);
        }
      } catch (err) {
        console.error("Error fetching classes/sections:", err);
        toast.error("শ্রেণি ও শাখার তথ্য লোড করতে সমস্যা হয়েছে");
      } finally {
        setInitialLoading(false);
      }
    };

    fetchInitial();
  }, []);

  const filteredSections = useMemo(() => {
    if (!selectedClassId) return [];
    const cls = classes.find((c) => String(c._id) === String(selectedClassId));
    return sections.filter((s) => {
      const sClassId = String(
        s.class_id?._id || s.class_id || s.classId?._id || s.classId || ""
      );
      return (
        sClassId === String(selectedClassId) ||
        (cls?.section_id && String(cls.section_id) === String(s._id))
      );
    });
  }, [classes, sections, selectedClassId]);

  const handleSelectClass = (classId) => {
    setSelectedClassId(classId);
    setSelectedSectionId("");
    setHealthFilter("all");
    setCurrentPage(1);
  };

  // Auto-generate monthly report whenever class, section, or month changes
  const fetchReport = useCallback(async () => {
    if (!selectedClassId || !selectedMonth) return;

    setLoadingReport(true);
    try {
      const [yearStr, monthStr] = selectedMonth.split("-");
      const y = parseInt(yearStr, 10);
      const m = parseInt(monthStr, 10);
      if (!y || !m) return;

      const daysInMonth = new Date(y, m, 0).getDate();
      const startDateStr = `${y}-${String(m).padStart(2, "0")}-01`;
      const endDateStr = `${y}-${String(m).padStart(2, "0")}-${String(
        daysInMonth
      ).padStart(2, "0")}`;

      const generatedDays = Array.from({ length: daysInMonth }, (_, i) => {
        const d = new Date(y, m - 1, i + 1);
        const weekdayIdx = d.getDay();
        const num = String(i + 1).padStart(2, "0");
        return {
          dayNum: i + 1,
          num,
          weekdayIdx,
          dayEn: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekdayIdx],
          dayBn: BANGLA_WEEKDAYS_SHORT[weekdayIdx],
          isFriday: weekdayIdx === 5,
          isoDate: `${y}-${String(m).padStart(2, "0")}-${num}`,
        };
      });

      const studentParams = {
        class_id: selectedClassId,
        limit: 500,
      };
      if (selectedSectionId) {
        studentParams.section_id = selectedSectionId;
      }

      const attendanceParams = {
        start_date: startDateStr,
        end_date: endDateStr,
        class_id: selectedClassId,
        type: "student",
      };
      if (selectedSectionId) {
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
      const rawStudents = Array.isArray(studentsPayload?.data)
        ? studentsPayload.data
        : Array.isArray(studentsPayload)
          ? studentsPayload
          : Array.isArray(studentsPayload?.data?.students)
            ? studentsPayload.data.students
            : [];

      const sortedStudents = [...rawStudents].sort((a, b) => {
        const rA = Number(getStudentRoll(a));
        const rB = Number(getStudentRoll(b));
        if (!Number.isNaN(rA) && !Number.isNaN(rB) && rA !== rB) return rA - rB;
        return getStudentName(a).localeCompare(getStudentName(b));
      });

      const attPayload =
        attendanceResult.status === "fulfilled"
          ? attendanceResult.value?.data
          : null;
      const attendanceRecords =
        attPayload?.success && Array.isArray(attPayload.data)
          ? attPayload.data
          : Array.isArray(attPayload?.data)
            ? attPayload.data
            : [];

      const totals = { w: 0, p: 0, a: 0, lv: 0, h: 0, l: 0, hd: 0 };
      let sumPerc = 0;
      let countedStudents = 0;
      let regularCount = 0;
      let lowCount = 0;
      let hasAbsentCount = 0;

      const mappedStudents = sortedStudents.map((student) => {
        const stuAttendance = {};
        const stats = { w: 0, p: 0, a: 0, lv: 0, h: 0, l: 0, hd: 0 };

        generatedDays.forEach((d) => {
          if (d.isFriday) {
            stuAttendance[d.dayNum] = "W";
            stats.w += 1;
            totals.w += 1;
          }
        });

        const studentRecords = attendanceRecords.filter(
          (r) =>
            String(r.student_id?._id || r.student_id || "") ===
            String(student._id)
        );

        studentRecords.forEach((r) => {
          let dayNum;
          if (typeof r.date === "string" && r.date.includes("-")) {
            const parts = r.date.split("T")[0].split("-");
            dayNum = parseInt(parts[2], 10);
          } else {
            dayNum = new Date(r.date).getDate();
          }
          if (!dayNum || stuAttendance[dayNum] === "W") return;

          const statusStr = String(r.status || "").toUpperCase();
          let code = "P";
          if (statusStr === "PRESENT") code = "P";
          else if (statusStr === "ABSENT") code = "A";
          else if (statusStr === "LATE") code = "L";
          else if (statusStr === "LEAVE") code = "LV";
          else if (statusStr === "HOLIDAY") code = "H";
          else if (statusStr === "HALF_DAY") code = "HD";

          stuAttendance[dayNum] = code;
        });

        // Count from deduplicated daily map so duplicate logs for a day don't skew stats
        let presentScore = 0;
        let recordedWorkingDays = 0;

        Object.values(stuAttendance).forEach((code) => {
          if (code === "P") {
            stats.p += 1;
            totals.p += 1;
            presentScore += 1;
            recordedWorkingDays += 1;
          } else if (code === "A") {
            stats.a += 1;
            totals.a += 1;
            recordedWorkingDays += 1;
          } else if (code === "L") {
            stats.l += 1;
            totals.l += 1;
            presentScore += 1;
            recordedWorkingDays += 1;
          } else if (code === "LV") {
            stats.lv += 1;
            totals.lv += 1;
            recordedWorkingDays += 1;
          } else if (code === "HD") {
            stats.hd += 1;
            totals.hd += 1;
            presentScore += 0.5;
            recordedWorkingDays += 1;
          } else if (code === "H") {
            stats.h += 1;
            totals.h += 1;
          }
        });

        const percNum =
          recordedWorkingDays > 0
            ? Math.round((presentScore / recordedWorkingDays) * 100)
            : null;

        if (percNum !== null) {
          sumPerc += percNum;
          countedStudents += 1;
          if (percNum >= 75) regularCount += 1;
          else lowCount += 1;
        }
        if (stats.a > 0) hasAbsentCount += 1;

        return {
          id: student._id,
          name: getStudentName(student),
          roll: getStudentRoll(student),
          code: getStudentCode(student),
          photo: student.photo,
          phone: getStudentPhone(student),
          sectionName:
            student.sectionInfo?.name || student.section_id?.name || "",
          attendance: stuAttendance,
          stats: {
            ...stats,
            recordedWorkingDays,
            percNum,
            perc: percNum !== null ? `${percNum}%` : "-",
          },
        };
      });

      const avgRate =
        countedStudents > 0 ? Math.round(sumPerc / countedStudents) : null;

      setReportData({
        days: generatedDays,
        firstWeekdayIdx: generatedDays[0]?.weekdayIdx ?? 0,
        students: mappedStudents,
        totals,
        avgRate,
        regularCount,
        lowCount,
        hasAbsentCount,
        hasRecords: attendanceRecords.length > 0,
      });
      setCurrentPage(1);
    } catch (err) {
      console.error("Error generating report:", err);
      toast.error(
        err?.response?.data?.message || "মাসিক রিপোর্ট লোড করতে সমস্যা হয়েছে"
      );
      setReportData(null);
    } finally {
      setLoadingReport(false);
    }
  }, [selectedClassId, selectedSectionId, selectedMonth]);

  useEffect(() => {
    if (!initialLoading && selectedClassId) {
      fetchReport();
    }
  }, [initialLoading, selectedClassId, selectedSectionId, selectedMonth, fetchReport]);

  // Close student detail modal on Escape
  useEffect(() => {
    if (!selectedStudent) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedStudent(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedStudent]);

  const selectedClassName = useMemo(
    () =>
      classes.find((c) => String(c._id) === String(selectedClassId))?.name ||
      "শ্রেণি",
    [classes, selectedClassId]
  );

  const selectedSectionName = useMemo(
    () =>
      sections.find((s) => String(s._id) === String(selectedSectionId))?.name ||
      "",
    [sections, selectedSectionId]
  );

  const filteredStudents = useMemo(() => {
    if (!reportData?.students) return [];
    const q = searchTerm.trim().toLowerCase();
    return reportData.students.filter((stu) => {
      if (
        healthFilter === "regular" &&
        (stu.stats.percNum === null || stu.stats.percNum < 75)
      ) {
        return false;
      }
      if (
        healthFilter === "low" &&
        (stu.stats.percNum === null || stu.stats.percNum >= 75)
      ) {
        return false;
      }
      if (healthFilter === "has_absent" && stu.stats.a === 0) {
        return false;
      }
      if (!q) return true;
      return (
        stu.name.toLowerCase().includes(q) ||
        String(stu.roll).toLowerCase().includes(q) ||
        String(stu.code).toLowerCase().includes(q)
      );
    });
  }, [reportData, searchTerm, healthFilter]);

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredStudents.slice(start, start + itemsPerPage);
  }, [filteredStudents, currentPage, itemsPerPage]);

  const visiblePageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = new Set([1, totalPages, currentPage]);
    if (currentPage > 1) pages.add(currentPage - 1);
    if (currentPage < totalPages) pages.add(currentPage + 1);
    return Array.from(pages).sort((a, b) => a - b);
  }, [totalPages, currentPage]);

  const handleExportCSV = () => {
    if (!reportData || !filteredStudents.length) {
      toast.error("এক্সপোর্ট করার মতো কোনো তথ্য নেই");
      return;
    }

    const daysHeader = reportData.days.map((d) => `${d.num} (${d.dayBn})`);
    const headers = [
      "ক্রমিক",
      "রোল",
      "শিক্ষার্থীর নাম",
      ...daysHeader,
      "উপস্থিতি (%)",
      "উপস্থিত",
      "অনুপস্থিত",
      "বিলম্বিত",
      "ছুটি",
      "অর্ধ-দিবস",
      "শুক্রবার",
    ];

    const rows = filteredStudents.map((stu, i) => [
      i + 1,
      `"${String(stu.roll || "-").replace(/"/g, '""')}"`,
      `"${stu.name.replace(/"/g, '""')}"`,
      ...reportData.days.map((d) => {
        const code = stu.attendance[d.dayNum];
        return code ? STATUS_META[code]?.short || code : "-";
      }),
      `"${stu.stats.perc}"`,
      stu.stats.p,
      stu.stats.a,
      stu.stats.l,
      stu.stats.lv,
      stu.stats.hd,
      stu.stats.w,
    ]);

    // UTF-8 BOM ensures Bangla characters display cleanly in Microsoft Excel
    const csvString =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `হাজিরা-রিপোর্ট-${selectedClassName}-${selectedMonth}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("এক্সেল (CSV) ফাইল ডাউনলোড হয়েছে");
  };

  const handlePrint = () => {
    if (!reportData || !filteredStudents.length) {
      toast.error("প্রিন্ট করার মতো কোনো তথ্য নেই");
      return;
    }

    const escapeHtml = (val) =>
      String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const dayHeadersHtml = reportData.days
      .map(
        (d) =>
          `<th style="background:${d.isFriday ? "#ffe4e6" : "#f1f5f9"
          };color:${d.isFriday ? "#be123c" : "#0f172a"};">
            <div style="font-size:8px;font-weight:600;">${escapeHtml(d.dayBn)}</div>
            <div style="font-size:10px;font-weight:800;">${escapeHtml(d.num)}</div>
          </th>`
      )
      .join("");

    const bodyRowsHtml = filteredStudents
      .map((stu, idx) => {
        const cells = reportData.days
          .map((d) => {
            const code = stu.attendance[d.dayNum];
            const meta = code ? STATUS_META[code] : null;
            if (!meta) {
              return `<td style="background:${d.isFriday ? "#fff1f2" : "#ffffff"
                };color:#cbd5e1;">·</td>`;
            }
            return `<td style="background:${meta.printBg};color:${meta.printFg};font-weight:700;">${escapeHtml(
              meta.short
            )}</td>`;
          })
          .join("");

        return `<tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td style="text-align:center;font-weight:700;">${escapeHtml(
          stu.roll || "-"
        )}</td>
          <td style="text-align:left;font-weight:700;white-space:nowrap;">${escapeHtml(
          stu.name
        )}</td>
          ${cells}
          <td style="text-align:center;font-weight:800;background:#f8fafc;">${escapeHtml(
          stu.stats.perc
        )}</td>
          <td style="text-align:center;color:#15803d;font-weight:700;">${stu.stats.p
          }</td>
          <td style="text-align:center;color:#be123c;font-weight:700;">${stu.stats.a
          }</td>
          <td style="text-align:center;color:#b45309;font-weight:700;">${stu.stats.l
          }</td>
          <td style="text-align:center;color:#0369a1;font-weight:700;">${stu.stats.lv
          }</td>
        </tr>`;
      })
      .join("");

    const printHtml = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>মাসিক হাজিরা খাতা - ${escapeHtml(selectedClassName)}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Hind Siliguri', 'Baloo Da 2', 'Segoe UI', sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      text-align: center;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 2px solid #1C7D5A;
    }
    .header h1 {
      margin: 0;
      font-size: 18px;
      color: #123628;
    }
    .meta {
      margin-top: 4px;
      font-size: 11px;
      color: #334155;
      font-weight: 600;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 3px 2px;
      text-align: center;
    }
    th {
      background: #e8f5f0;
      color: #123628;
      font-weight: 800;
    }
    .legend {
      margin-top: 8px;
      font-size: 10px;
      color: #475569;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .signatures {
      margin-top: 26px;
      display: flex;
      justify-content: space-between;
      padding: 0 24px;
      font-size: 11px;
      font-weight: 700;
    }
    .sig-line {
      border-top: 1px solid #475569;
      padding-top: 4px;
      min-width: 160px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>মাসিক শিক্ষার্থী হাজিরা খাতা</h1>
    <div class="meta">
      শ্রেণি: ${escapeHtml(selectedClassName)} &nbsp;|&nbsp;
      শাখা: ${escapeHtml(selectedSectionName || "সকল শাখা")} &nbsp;|&nbsp;
      মাস: ${escapeHtml(formatBanglaMonth(selectedMonth))} &nbsp;|&nbsp;
      মোট শিক্ষার্থী: ${filteredStudents.length} জন
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:24px;">নং</th>
        <th style="width:32px;">রোল</th>
        <th style="text-align:left;padding-left:6px;min-width:130px;">শিক্ষার্থীর নাম</th>
        ${dayHeadersHtml}
        <th style="width:34px;">%</th>
        <th style="width:26px;color:#15803d;">উ</th>
        <th style="width:26px;color:#be123c;">অ</th>
        <th style="width:26px;color:#b45309;">বি</th>
        <th style="width:26px;color:#0369a1;">ছু</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRowsHtml}
    </tbody>
  </table>
  <div class="legend">
    <span>সংকেত: উ = উপস্থিত, অ = অনুপস্থিত, বি = বিলম্বিত, ছু = ছুটি, অর্ধ = অর্ধ-দিবস, ব = বন্ধ, শু = শুক্রবার</span>
    <span>প্রিন্টের তারিখ: ${escapeHtml(
      new Date().toLocaleDateString("bn-BD")
    )}</span>
  </div>
  <div class="signatures">
    <div class="sig-line">শ্রেণি শিক্ষকের স্বাক্ষর</div>
    <div class="sig-line">অধ্যক্ষ / মুহতামিমের স্বাক্ষর</div>
  </div>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    doc.open();
    doc.write(printHtml);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1000);
      }
    }, 250);
  };

  const isCurrentMonth = selectedMonth === currentMonthISO;
  const banglaMonthLabel = useMemo(
    () => formatBanglaMonth(selectedMonth),
    [selectedMonth]
  );

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-5 pb-24 md:pb-12 animate-in fade-in duration-300 font-bangla">
      {/* 1. Native App Top Bar */}
      <header className="flex items-center justify-between gap-2 pt-0.5 print:hidden">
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
              মাসিক হাজিরা রিপোর্ট
            </h1>
            <p className="text-[11px] sm:text-xs font-medium text-fg-muted truncate">
              {selectedClassId
                ? `${selectedClassName}${selectedSectionName ? ` • ${selectedSectionName}` : " • সকল শাখা"
                } • ${banglaMonthLabel}`
                : "মাসিক উপস্থিতির খাতা"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/admin/attendance/student"
            className="inline-flex items-center gap-1.5 h-10 px-3 sm:px-3.5 rounded-2xl bg-[#1C7D5A]/10 border border-[#1C7D5A]/20 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A] hover:text-white active:scale-95 transition-all shadow-xs"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">আজকের হাজিরা নিন</span>
            <span className="sm:hidden">হাজিরা</span>
          </Link>

          <button
            type="button"
            onClick={fetchReport}
            disabled={loadingReport || !selectedClassId}
            aria-label="রিপোর্ট রিফ্রেশ করুন"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] hover:border-[#1C7D5A]/40 active:scale-95 transition-all cursor-pointer disabled:opacity-50 shadow-xs"
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingReport ? "animate-spin text-[#1C7D5A]" : ""
                }`}
            />
          </button>
        </div>
      </header>

      {/* 2. Emerald Hero Command Card (Month Stepper + Live KPIs) */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] text-white p-4 sm:p-6 shadow-xl shadow-emerald-950/15 overflow-hidden print:hidden">
        <div className="absolute -right-14 -top-14 w-48 h-48 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-16 w-44 h-44 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />

        {/* Month Stepper Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-1.5 sm:p-2 mb-4">
          <button
            type="button"
            onClick={() => setSelectedMonth((prev) => shiftMonthISO(prev, -1))}
            aria-label="আগের মাস"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center justify-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (monthInputRef.current?.showPicker) {
                  monthInputRef.current.showPicker();
                } else {
                  monthInputRef.current?.click();
                }
              }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer min-w-0"
            >
              <Calendar className="w-4 h-4 text-[#EAB33C] shrink-0" />
              <span className="text-sm sm:text-base font-extrabold truncate">
                {banglaMonthLabel}
              </span>
              {isCurrentMonth && (
                <span className="px-2 py-0.5 rounded-full bg-[#EAB33C] text-[#123628] text-[10px] font-black shrink-0">
                  চলতি মাস
                </span>
              )}
            </button>

            <input
              ref={monthInputRef}
              type="month"
              max={currentMonthISO}
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) setSelectedMonth(e.target.value);
              }}
              className="sr-only"
              aria-label="মাস নির্বাচন করুন"
            />

            {!isCurrentMonth && (
              <button
                type="button"
                onClick={() => setSelectedMonth(currentMonthISO)}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold text-[#FDE68A] transition-colors cursor-pointer shrink-0"
              >
                চলতি মাসে যান
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={selectedMonth >= currentMonthISO}
            onClick={() => setSelectedMonth((prev) => shiftMonthISO(prev, 1))}
            aria-label="পরের মাস"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Interactive Glass KPI Cards */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {[
            {
              key: "all",
              label: "মোট শিক্ষার্থী",
              value: reportData ? reportData.students.length : "-",
              sub: reportData ? `উপস্থিত দিন: ${reportData.totals.p}` : "লোড হচ্ছে",
              dot: "bg-emerald-300",
              textCls: "text-emerald-200",
            },
            {
              key: "regular",
              label: "নিয়মিত (৭৫%+)",
              value: reportData ? reportData.regularCount : "-",
              sub: "ভালো উপস্থিতি",
              dot: "bg-[#EAB33C]",
              textCls: "text-[#FDE68A]",
            },
            {
              key: "low",
              label: "কম উপস্থিতি (<৭৫%)",
              value: reportData ? reportData.lowCount : "-",
              sub: "নজর দেওয়া প্রয়োজন",
              dot: "bg-rose-400",
              textCls: "text-rose-200",
            },
            {
              key: "has_absent",
              label: "মোট অনুপস্থিতি",
              value: reportData ? reportData.totals.a : "-",
              sub: reportData
                ? `বিলম্ব ${reportData.totals.l} • ছুটি ${reportData.totals.lv}`
                : "সারা মাসের হিসাব",
              dot: "bg-sky-300",
              textCls: "text-sky-200",
            },
          ].map((item) => {
            const isActive = healthFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setHealthFilter((prev) =>
                    prev === item.key && item.key !== "all" ? "all" : item.key
                  );
                  setCurrentPage(1);
                }}
                className={`rounded-2xl p-3 text-left transition-all cursor-pointer active:scale-95 border ${isActive
                  ? "bg-white/22 border-white/50 ring-2 ring-[#EAB33C]/70"
                  : "bg-white/10 hover:bg-white/15 border-white/10"
                  }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${item.dot} shrink-0`} />
                  <span className="text-[11px] font-bold text-emerald-50/90 truncate">
                    {item.label}
                  </span>
                </div>
                <p
                  className={`text-xl sm:text-2xl font-black mt-0.5 tabular-nums ${item.textCls}`}
                >
                  {item.value}
                </p>
                <p className="text-[10px] font-medium text-emerald-100/75 truncate mt-0.5">
                  {item.sub}
                </p>
              </button>
            );
          })}
        </div>

        {/* Monthly Attendance Health Bar */}
        {reportData && reportData.students.length > 0 && (
          <div className="relative z-10 mt-3.5 pt-3 border-t border-white/12 flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-[#EAB33C] transition-all duration-500"
                style={{ width: `${reportData.avgRate ?? 0}%` }}
              />
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-emerald-100 shrink-0 tabular-nums">
              শ্রেণির গড় উপস্থিতি:{" "}
              {reportData.avgRate !== null ? `${reportData.avgRate}%` : "তথ্য নেই"}
            </span>
          </div>
        )}
      </section>

      {/* 3. One-Tap Class & Section Quick Selector */}
      <section className="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3 print:hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-fg-muted uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1C7D5A]" />
            শ্রেণি নির্বাচন করুন
          </span>
          {classes.length > 0 && (
            <span className="text-[11px] font-semibold text-fg-muted">
              এক ট্যাপেই রিপোর্ট দেখুন
            </span>
          )}
        </div>

        {initialLoading ? (
          <div className="flex gap-2 overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0"
              />
            ))}
          </div>
        ) : classes.length === 0 ? (
          <div className="text-xs text-fg-muted py-2">
            কোনো শ্রেণি পাওয়া যায়নি। আগে একাডেমিক সেটআপ থেকে শ্রেণি যোগ করুন।
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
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

        {filteredSections.length > 0 && (
          <div className="pt-2.5 border-t border-border flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-fg-muted shrink-0 mr-1">
              শাখা:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedSectionId("");
                setCurrentPage(1);
              }}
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
                  onClick={() => {
                    setSelectedSectionId(s._id);
                    setCurrentPage(1);
                  }}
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

      {/* 4. Neat & Clean Search, View Toggle & Export Toolbar */}
      {reportData && reportData.students.length > 0 && (
        <section className="space-y-2 print:hidden">
          <div className="bg-surface border border-border rounded-2xl p-2 sm:p-2.5 shadow-xs flex flex-col md:flex-row md:items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted pointer-events-none" />
              <input
                type="text"
                placeholder="নাম, রোল বা আইডি খুঁজুন..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 pl-9 pr-8 bg-background/70 border border-transparent focus:border-[#1C7D5A]/40 focus:bg-background rounded-xl text-xs sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/70 outline-none transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(1);
                  }}
                  aria-label="অনুসন্ধান মুছুন"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center text-fg-muted cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Single-Line Controls */}
            <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
              <div className="inline-flex items-center bg-background border border-border rounded-xl p-1 gap-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === "cards"
                      ? "bg-[#1C7D5A] text-white shadow-xs"
                      : "text-fg-muted hover:text-fg-main"
                    }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>কার্ড</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === "table"
                      ? "bg-[#1C7D5A] text-white shadow-xs"
                      : "text-fg-muted hover:text-fg-main"
                    }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>খাতা</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  title="এক্সেল (CSV) ডাউনলোড"
                  className="h-10 px-3 rounded-xl bg-background border border-border hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] text-fg-main text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#1C7D5A]" />
                  <span>এক্সেল</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  title="রিপোর্ট প্রিন্ট করুন"
                  className="h-10 px-3.5 rounded-xl bg-[#1C7D5A] hover:bg-[#156347] text-white text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>প্রিন্ট</span>
                </button>
              </div>
            </div>
          </div>

          {healthFilter !== "all" && (
            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => {
                  setHealthFilter("all");
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
              >
                <span>
                  ফিল্টার:{" "}
                  {healthFilter === "regular"
                    ? "নিয়মিত (৭৫%+)"
                    : healthFilter === "low"
                      ? "কম উপস্থিতি (<৭৫%)"
                      : "অনুপস্থিত ছিল"}{" "}
                  ({filteredStudents.length})
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Helpful gentle banner if no attendance recorded yet in selected month */}
      {reportData &&
        reportData.students.length > 0 &&
        !reportData.hasRecords &&
        !loadingReport && (
          <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
            <div className="flex items-start gap-2.5">
              <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-fg-main">
                  {banglaMonthLabel} মাসে এখনো কোনো হাজিরা নেওয়া হয়নি
                </p>
                <p className="text-[11px] sm:text-xs text-fg-muted mt-0.5">
                  দৈনিক হাজিরা খাতা থেকে উপস্থিতি সেভ করলেই এখানে স্বয়ংক্রিয়ভাবে হিসাব দেখা যাবে।
                </p>
              </div>
            </div>
            <Link
              to="/admin/attendance/student"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shrink-0 transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              <span>হাজিরা নিতে যান</span>
            </Link>
          </div>
        )}

      {/* 5. Main Content Area */}
      {initialLoading || loadingReport ? (
        <div className="space-y-3">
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
                  <div
                    key={j}
                    className="h-8 w-16 rounded-xl bg-slate-200 dark:bg-slate-800"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : !selectedClassId || classes.length === 0 ? (
        <div className="bg-surface border border-border rounded-3xl py-14 px-6 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-fg-main">
            কোনো শ্রেণি পাওয়া যায়নি
          </h3>
          <p className="text-xs sm:text-sm text-fg-muted max-w-sm mx-auto">
            রিপোর্ট দেখার জন্য প্রথমে শ্রেণি ও শিক্ষার্থী যুক্ত করুন।
          </p>
        </div>
      ) : !reportData || reportData.students.length === 0 ? (
        <div className="bg-surface border border-border rounded-3xl py-14 px-6 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-fg-main">
            এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি
          </h3>
          <p className="text-xs sm:text-sm text-fg-muted max-w-sm mx-auto">
            উপর থেকে অন্য শ্রেণি বা শাখা নির্বাচন করুন অথবা নতুন শিক্ষার্থী ভর্তি করুন।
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
        <div className="bg-surface border border-border rounded-3xl py-12 px-6 text-center space-y-3 shadow-xs">
          <Search className="w-8 h-8 mx-auto text-fg-muted/60" />
          <p className="text-sm font-bold text-fg-main">
            খোঁজার সাথে মিলে এমন কোনো শিক্ষার্থী নেই
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setHealthFilter("all");
              setCurrentPage(1);
            }}
            className="px-4 py-2 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-[#1C7D5A]/20 transition-colors"
          >
            সব শিক্ষার্থী দেখুন
          </button>
        </div>
      ) : viewMode === "cards" ? (
        /* CARD VIEW (Ultra-easy on mobile & quick scanning) */
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {paginatedStudents.map((stu) => {
              const rateStyle = getRateBadgeStyle(stu.stats.percNum);
              return (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => setSelectedStudent(stu)}
                  className="text-left bg-surface border border-border hover:border-[#1C7D5A]/45 rounded-2xl p-4 shadow-xs transition-all active:scale-[0.99] cursor-pointer group space-y-3"
                >
                  {/* Top Row: Avatar + Name + Rate Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <StudentAvatar src={stu.photo} name={stu.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          {stu.roll !== "" && stu.roll !== "-" && (
                            <span className="px-2 py-0.5 rounded-lg bg-[#1C7D5A]/12 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 text-[11px] font-black tabular-nums shrink-0">
                              রোল {stu.roll}
                            </span>
                          )}
                          <h3 className="text-sm sm:text-base font-extrabold text-fg-main truncate group-hover:text-[#1C7D5A] transition-colors">
                            {stu.name}
                          </h3>
                        </div>
                        <p className="text-[11px] font-medium text-fg-muted mt-0.5 truncate">
                          {stu.code ? `আইডি: ${stu.code}` : selectedClassName}
                          {stu.sectionName ? ` • ${stu.sectionName}` : ""}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`px-2.5 py-1 rounded-xl border text-center shrink-0 ${rateStyle.pillCls}`}
                    >
                      <p className="text-sm font-black tabular-nums leading-tight">
                        {stu.stats.perc}
                      </p>
                      <p className="text-[9px] font-bold opacity-85">
                        {rateStyle.label}
                      </p>
                    </div>
                  </div>

                  {/* Progress Strip */}
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${rateStyle.barCls}`}
                      style={{ width: `${stu.stats.percNum ?? 0}%` }}
                    />
                  </div>

                  {/* 4 Quick Counters + Tap Hint */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 tabular-nums">
                        উপস্থিত: {stu.stats.p}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 tabular-nums">
                        অনুপস্থিত: {stu.stats.a}
                      </span>
                      {stu.stats.l > 0 && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 tabular-nums">
                          বিলম্ব: {stu.stats.l}
                        </span>
                      )}
                      {stu.stats.lv > 0 && (
                        <span className="px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 tabular-nums">
                          ছুটি: {stu.stats.lv}
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-400 shrink-0 inline-flex items-center gap-0.5">
                      <span>ক্যালেন্ডার</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* TABLE VIEW (Classic Monthly Attendance Khata) */
        <div className="bg-surface rounded-2xl border border-border shadow-xs overflow-hidden">
          <div className="px-4 py-2.5 bg-background/60 border-b border-border flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-fg-muted">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {LEGEND_ORDER.map((code) => {
                const meta = STATUS_META[code];
                return (
                  <span key={code} className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${meta.dotCls}`} />
                    <span>
                      <strong className="text-fg-main">{meta.short}</strong> {meta.label}
                    </span>
                  </span>
                );
              })}
            </div>
            <span className="hidden sm:inline tabular-nums">
              মোট {filteredStudents.length} জন • ট্যাপ করে ক্যালেন্ডার দেখুন
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#1C7D5A]/8 dark:bg-[#1C7D5A]/20 text-[11px] font-black text-fg-main whitespace-nowrap">
                  <th className="px-3.5 py-3 border-b border-r border-border sticky left-0 z-20 bg-surface text-left min-w-[200px]">
                    শিক্ষার্থী (রোল ও নাম)
                  </th>
                  {reportData.days.map((d) => (
                    <th
                      key={d.num}
                      className={`p-1.5 border-b border-r border-border text-center min-w-[38px] ${d.isFriday
                        ? "text-rose-600 dark:text-rose-400 bg-rose-500/8"
                        : ""
                        }`}
                    >
                      <div className="flex flex-col items-center leading-tight">
                        <span className="text-[9px] font-bold opacity-75">
                          {d.dayBn}
                        </span>
                        <span className="text-xs font-black tabular-nums">
                          {d.num}
                        </span>
                      </div>
                    </th>
                  ))}
                  <th className="px-2.5 py-3 border-b border-r border-border text-center sticky right-0 z-20 bg-surface min-w-[58px]">
                    হার (%)
                  </th>
                  <th
                    title="উপস্থিত"
                    className="px-2.5 py-3 border-b border-r border-border text-center min-w-[40px] text-emerald-600 dark:text-emerald-400"
                  >
                    উ
                  </th>
                  <th
                    title="অনুপস্থিত"
                    className="px-2.5 py-3 border-b border-r border-border text-center min-w-[40px] text-rose-600 dark:text-rose-400"
                  >
                    অ
                  </th>
                  <th
                    title="বিলম্বিত"
                    className="px-2.5 py-3 border-b border-r border-border text-center min-w-[40px] text-amber-600 dark:text-amber-400"
                  >
                    বি
                  </th>
                  <th
                    title="ছুটি"
                    className="px-2.5 py-3 border-b border-border text-center min-w-[40px] text-sky-600 dark:text-sky-400"
                  >
                    ছু
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {paginatedStudents.map((stu, sIdx) => {
                  const rateStyle = getRateBadgeStyle(stu.stats.percNum);
                  return (
                    <tr
                      key={stu.id || sIdx}
                      onClick={() => setSelectedStudent(stu)}
                      className="group hover:bg-[#1C7D5A]/4 transition-colors cursor-pointer"
                    >
                      <td className="px-3.5 py-2.5 border-b border-r border-border sticky left-0 z-10 bg-surface group-hover:bg-background text-xs font-bold text-fg-main whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar
                            src={stu.photo}
                            name={stu.name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="font-extrabold text-fg-main group-hover:text-[#1C7D5A] truncate max-w-[150px]">
                              {stu.name}
                            </p>
                            <p className="text-[10px] font-semibold text-fg-muted tabular-nums">
                              {stu.roll !== "" && stu.roll !== "-"
                                ? `রোল ${stu.roll}`
                                : stu.code || "-"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {reportData.days.map((d) => {
                        const code = stu.attendance[d.dayNum];
                        const meta = code ? STATUS_META[code] : null;
                        return (
                          <td
                            key={d.num}
                            title={
                              meta
                                ? `${d.num} (${d.dayBn}): ${meta.label}`
                                : `${d.num} (${d.dayBn}): তথ্য নেই`
                            }
                            className={`border-b border-r border-border p-1 text-center ${d.isFriday ? "bg-rose-500/4" : ""
                              }`}
                          >
                            <div className="w-full h-7 flex items-center justify-center">
                              {meta ? (
                                <span
                                  className={`w-6 h-6 flex items-center justify-center font-black text-[10px] rounded-md border ${meta.badgeCls}`}
                                >
                                  {meta.short}
                                </span>
                              ) : (
                                <span className="w-1.5 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full" />
                              )}
                            </div>
                          </td>
                        );
                      })}

                      <td
                        className={`px-2 py-2.5 text-center text-xs font-black sticky right-0 bg-surface group-hover:bg-background border-b border-r border-border tabular-nums ${rateStyle.textCls}`}
                      >
                        {stu.stats.perc}
                      </td>
                      <td className="px-2 py-2.5 text-center text-xs font-black text-emerald-600 dark:text-emerald-400 border-b border-r border-border tabular-nums">
                        {stu.stats.p}
                      </td>
                      <td className="px-2 py-2.5 text-center text-xs font-black text-rose-600 dark:text-rose-400 border-b border-r border-border tabular-nums">
                        {stu.stats.a}
                      </td>
                      <td className="px-2 py-2.5 text-center text-xs font-black text-amber-600 dark:text-amber-400 border-b border-r border-border tabular-nums">
                        {stu.stats.l}
                      </td>
                      <td className="px-2 py-2.5 text-center text-xs font-black text-sky-600 dark:text-sky-400 border-b border-border tabular-nums">
                        {stu.stats.lv}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {reportData && filteredStudents.length > itemsPerPage && (
        <div className="bg-surface border border-border rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs print:hidden">
          <p className="text-xs font-bold text-fg-muted tabular-nums">
            মোট {filteredStudents.length} জনের মধ্যে{" "}
            {(currentPage - 1) * itemsPerPage + 1} থেকে{" "}
            {Math.min(currentPage * itemsPerPage, filteredStudents.length)} জন দেখানো হচ্ছে
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="আগের পাতা"
              className="w-9 h-9 rounded-xl border border-border bg-background text-fg-main hover:border-[#1C7D5A] hover:text-[#1C7D5A] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {visiblePageNumbers.map((pageNum, idx) => {
              const prevNum = visiblePageNumbers[idx - 1];
              const showEllipsis = prevNum && pageNum - prevNum > 1;
              return (
                <div key={pageNum} className="flex items-center gap-1.5">
                  {showEllipsis && (
                    <span className="px-1 text-xs font-bold text-fg-muted">
                      ...
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-9 h-9 rounded-xl text-xs font-black transition-all border cursor-pointer tabular-nums ${currentPage === pageNum
                      ? "bg-[#1C7D5A] border-[#1C7D5A] text-white"
                      : "bg-background border-border text-fg-main hover:border-[#1C7D5A] hover:text-[#1C7D5A]"
                      }`}
                  >
                    {pageNum}
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="পরের পাতা"
              className="w-9 h-9 rounded-xl border border-border bg-background text-fg-main hover:border-[#1C7D5A] hover:text-[#1C7D5A] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 6. Student Monthly Calendar Detail Modal */}
      {selectedStudent && reportData && (
        <div
          onClick={() => setSelectedStudent(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150 print:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-surface border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <StudentAvatar
                  src={selectedStudent.photo}
                  name={selectedStudent.name}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {selectedStudent.roll !== "" &&
                      selectedStudent.roll !== "-" && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#EAB33C] text-[#123628] text-[10px] font-black tabular-nums">
                          রোল {selectedStudent.roll}
                        </span>
                      )}
                    <span className="text-[11px] font-bold text-emerald-200 truncate">
                      {banglaMonthLabel}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black truncate mt-0.5">
                    {selectedStudent.name}
                  </h2>
                  <p className="text-[11px] text-emerald-100/80 truncate">
                    {selectedClassName}
                    {selectedStudent.sectionName
                      ? ` • ${selectedStudent.sectionName}`
                      : ""}
                    {selectedStudent.code
                      ? ` • আইডি: ${selectedStudent.code}`
                      : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="বন্ধ করুন"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              {/* Summary Row */}
              <div className="grid grid-cols-5 gap-2">
                <div className="rounded-2xl bg-background border border-border p-2.5 text-center">
                  <TrendingUp className="w-3.5 h-3.5 mx-auto text-[#1C7D5A] mb-0.5" />
                  <p className="text-sm sm:text-base font-black text-fg-main tabular-nums">
                    {selectedStudent.stats.perc}
                  </p>
                  <p className="text-[9px] font-bold text-fg-muted">উপস্থিতি</p>
                </div>
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-2.5 text-center">
                  <CheckCircle2 className="w-3.5 h-3.5 mx-auto text-emerald-600 mb-0.5" />
                  <p className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {selectedStudent.stats.p}
                  </p>
                  <p className="text-[9px] font-bold text-emerald-700/80 dark:text-emerald-300/80">
                    উপস্থিত
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-500/10 border border-rose-500/20 p-2.5 text-center">
                  <XCircle className="w-3.5 h-3.5 mx-auto text-rose-600 mb-0.5" />
                  <p className="text-sm sm:text-base font-black text-rose-700 dark:text-rose-300 tabular-nums">
                    {selectedStudent.stats.a}
                  </p>
                  <p className="text-[9px] font-bold text-rose-700/80 dark:text-rose-300/80">
                    অনুপস্থিত
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-2.5 text-center">
                  <Clock className="w-3.5 h-3.5 mx-auto text-amber-600 mb-0.5" />
                  <p className="text-sm sm:text-base font-black text-amber-700 dark:text-amber-300 tabular-nums">
                    {selectedStudent.stats.l}
                  </p>
                  <p className="text-[9px] font-bold text-amber-700/80 dark:text-amber-300/80">
                    বিলম্বিত
                  </p>
                </div>
                <div className="rounded-2xl bg-sky-500/10 border border-sky-500/20 p-2.5 text-center">
                  <FileCheck className="w-3.5 h-3.5 mx-auto text-sky-600 mb-0.5" />
                  <p className="text-sm sm:text-base font-black text-sky-700 dark:text-sky-300 tabular-nums">
                    {selectedStudent.stats.lv}
                  </p>
                  <p className="text-[9px] font-bold text-sky-700/80 dark:text-sky-300/80">
                    ছুটি
                  </p>
                </div>
              </div>

              {/* 7-column Bangla Calendar Grid */}
              <div className="bg-background border border-border rounded-2xl p-3">
                <div className="grid grid-cols-7 gap-1.5 mb-2">
                  {BANGLA_WEEKDAYS_SHORT.map((dayName, idx) => (
                    <div
                      key={dayName}
                      className={`text-center text-[10px] font-black py-1 ${idx === 5
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-fg-muted"
                        }`}
                    >
                      {dayName}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: reportData.firstWeekdayIdx }).map(
                    (_, i) => (
                      <div key={`empty-${i}`} className="h-11" />
                    )
                  )}

                  {reportData.days.map((d) => {
                    const code = selectedStudent.attendance[d.dayNum];
                    const meta = code ? STATUS_META[code] : null;
                    return (
                      <div
                        key={d.num}
                        className={`h-11 rounded-xl border flex flex-col items-center justify-center leading-tight ${meta
                          ? meta.badgeCls
                          : "bg-surface border-border text-fg-muted/60"
                          }`}
                      >
                        <span className="text-[11px] font-black tabular-nums">
                          {d.num}
                        </span>
                        <span className="text-[9px] font-bold">
                          {meta ? meta.short : "-"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selectedStudent.phone && (
                  <a
                    href={`tel:${selectedStudent.phone}`}
                    className="flex-1 min-w-[140px] h-10 px-4 rounded-xl bg-[#1C7D5A] hover:bg-[#156347] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>অভিভাবককে কল</span>
                  </a>
                )}

                <Link
                  to={`/admin/student/profile/${selectedStudent.id}`}
                  className="flex-1 min-w-[140px] h-10 px-4 rounded-xl bg-background border border-border hover:border-[#1C7D5A]/40 text-fg-main text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>পূর্ণ প্রোফাইল</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#1C7D5A]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentAttendanceReport;
