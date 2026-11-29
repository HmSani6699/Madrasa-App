import { useState, useEffect, useCallback, useMemo } from "react";
import {
  BarChart3,
  Search,
  Printer,
  Download,
  Users,
  UserCheck,
  UserX,
  Clock,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../api/axiosInstance";
import teacherService from "../../services/teacherService";

const getCurrentMonthStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const TeacherAttendanceReport = () => {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("all");
  const [selectedSectionId, setSelectedSectionId] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr);
  const [searchQuery, setSearchQuery] = useState("");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    avgRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [classRes, sectionRes] = await Promise.all([
          axiosInstance.get("/v1/classes"),
          axiosInstance.get("/v1/sections"),
        ]);
        if (classRes.data?.success) setClasses(classRes.data.data || []);
        if (sectionRes.data?.success) setSections(sectionRes.data.data || []);
      } catch (err) {
        console.error("Failed to load classes/sections:", err);
      }
    };
    fetchMeta();
  }, []);

  const filteredSections = useMemo(() => {
    if (selectedClassId === "all") return [];
    return sections.filter(
      (s) => String(s.class_id || s.classId?._id || s.classId || "") === String(selectedClassId)
    );
  }, [sections, selectedClassId]);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getMonthlyAttendanceReport({
        class_id: selectedClassId,
        section_id: selectedSectionId,
        month: selectedMonth,
      });
      if (res?.success) {
        setRows(res.data.rows || []);
        setSummary(
          res.data.summary || {
            totalStudents: 0,
            totalPresent: 0,
            totalAbsent: 0,
            totalLate: 0,
            avgRate: 0,
          }
        );
      }
    } catch (err) {
      console.error("Failed to fetch attendance report:", err);
      toast.error("উপস্থিতি রিপোর্ট লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, selectedSectionId, selectedMonth]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter(
      (r) =>
        (r.name || "").toLowerCase().includes(q) ||
        String(r.roll || "").toLowerCase().includes(q) ||
        (r.className || "").toLowerCase().includes(q)
    );
  }, [rows, searchQuery]);

  const handleExportCSV = () => {
    if (!filteredRows.length) {
      toast.error("ডাউনলোড করার মতো কোনো তথ্য নেই");
      return;
    }
    const headers = ["Roll", "Student Name", "Class", "Section", "Marked Days", "Present", "Late", "Absent", "Leave", "Rate %"];
    const csvRows = [
      headers.join(","),
      ...filteredRows.map((r) =>
        [
          `"${r.roll}"`,
          `"${r.name}"`,
          `"${r.className}"`,
          `"${r.sectionName}"`,
          r.totalMarked,
          r.present,
          r.late,
          r.absent,
          r.leave,
          `${r.rate}%`,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Attendance_Report_${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">মাসিক উপস্থিতি রিপোর্ট</h1>
            <p className="text-xs text-fg-muted">
              শিক্ষার্থীভিত্তিক মাসিক উপস্থিতি, অনুপস্থিতি ও গড় উপস্থিতির হার
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-background hover:border-[#1C7D5A] text-xs font-bold text-fg-main cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            CSV ডাউনলোড
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">শ্রেণি</label>
          <select
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setSelectedSectionId("all");
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            <option value="all">সকল শ্রেণি</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">শাখা</label>
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            disabled={selectedClassId === "all"}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] disabled:opacity-50"
          >
            <option value="all">সকল শাখা</option>
            {filteredSections.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">মাস</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">অনুসন্ধান</label>
          <div className="relative">
            <Search className="w-4 h-4 text-fg-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা রোল..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
            />
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-fg-muted font-semibold">মোট শিক্ষার্থী</p>
            <p className="text-2xl font-bold text-fg-main mt-1">{summary.totalStudents}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A]">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-fg-muted font-semibold">মোট উপস্থিতি</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{summary.totalPresent}</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-fg-muted font-semibold">মোট অনুপস্থিতি</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{summary.totalAbsent}</p>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600">
            <UserX className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-fg-muted font-semibold">গড় উপস্থিতি হার</p>
            <p className="text-2xl font-bold text-[#1C7D5A] mt-1">{summary.avgRate}%</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>রিপোর্ট তৈরি হচ্ছে...</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            নির্বাচিত ফিল্টারের জন্য কোনো উপস্থিতি তথ্য পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">রোল</th>
                  <th className="px-4 py-3 text-left">শিক্ষার্থীর নাম</th>
                  <th className="px-4 py-3 text-left">শ্রেণি / শাখা</th>
                  <th className="px-4 py-3 text-center">মোট কার্যদিবস</th>
                  <th className="px-4 py-3 text-center">উপস্থিত</th>
                  <th className="px-4 py-3 text-center">বিলম্বিত</th>
                  <th className="px-4 py-3 text-center">অনুপস্থিত</th>
                  <th className="px-4 py-3 text-center">ছুটি</th>
                  <th className="px-4 py-3 text-right">উপস্থিতির হার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-fg-muted">
                      #{row.roll}
                    </td>
                    <td className="px-4 py-3 font-bold text-fg-main">{row.name}</td>
                    <td className="px-4 py-3 text-xs text-fg-muted">
                      {row.className}
                      {row.sectionName ? ` (${row.sectionName})` : ""}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-fg-main">
                      {row.totalMarked}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">
                      {row.present}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-amber-600">{row.late}</td>
                    <td className="px-4 py-3 text-center font-bold text-rose-600">{row.absent}</td>
                    <td className="px-4 py-3 text-center font-bold text-blue-600">{row.leave}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          row.rate >= 80
                            ? "bg-emerald-50 text-emerald-700"
                            : row.rate >= 60
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {row.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherAttendanceReport;
