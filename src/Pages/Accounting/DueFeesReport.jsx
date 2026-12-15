import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Search,
  Printer,
  FilterX,
  ChevronLeft,
  ChevronRight,
  Users,
  Phone,
  RefreshCw,
  X,
  GraduationCap,
  BarChart3,
  FileSpreadsheet,
  SlidersHorizontal,
  ArrowUpDown,
  Eye,
  EyeOff,
  Download,
  CreditCard,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { toast } from "react-hot-toast";
import accountantService from "../../services/accountantService";
import { useAuth } from "../../context/AuthContext";
import { exportToCSV, printHtmlReport, formatBDT } from "../../utils/reportExport";

const ITEMS_PER_PAGE = 15;

const CHART_COLORS = [
  "#1C7D5A",
  "#EAB33C",
  "#0EA5E9",
  "#8B5CF6",
  "#F43F5E",
  "#14B8A6",
  "#F97316",
];

const DUE_TYPE_TABS = [
  { id: "all", label: "সকল বকেয়া" },
  { id: "tuition", label: "টিউশন / একাডেমিক" },
  { id: "boarding", label: "বোর্ডিং বিল" },
  { id: "transport", label: "ট্রান্সপোর্ট বিল" },
];

const AnalyticsTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl min-w-40 font-bangla">
      <div className="flex items-center gap-2 mb-1">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
          {item.name}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
          {formatBDT(item.value)}
        </span>
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
          {item.count} জন • {item.percent}%
        </span>
      </div>
    </div>
  );
};

const DueFeesReport = () => {
  const { currentMadrasa } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [hideAmounts, setHideAmounts] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");
  const [dueType, setDueType] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchDueReport = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await accountantService.getDueFeesReport({
          class_id: selectedClass,
          due_type: dueType,
        });
        if (res?.success) {
          setRows(res.data || []);
          setClasses(res.classes || []);
        }
      } catch (err) {
        console.error("Due Fees Report Error:", err);
        toast.error(err?.response?.data?.message || "বকেয়া ফি রিপোর্ট লোড করতে সমস্যা হয়েছে");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedClass, dueType]
  );

  useEffect(() => {
    fetchDueReport();
  }, [fetchDueReport]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const searched = q
      ? rows.filter(
          (r) =>
            (r.name || "").toLowerCase().includes(q) ||
            (r.student_code || "").toLowerCase().includes(q) ||
            (r.roll_number || "").toLowerCase().includes(q) ||
            (r.guardian_name || "").toLowerCase().includes(q) ||
            (r.guardian_phone || "").toLowerCase().includes(q)
        )
      : rows;

    if (sortBy === "highest") {
      return [...searched].sort((a, b) => Number(b.total_due || 0) - Number(a.total_due || 0));
    }
    if (sortBy === "lowest") {
      return [...searched].sort((a, b) => Number(a.total_due || 0) - Number(b.total_due || 0));
    }
    if (sortBy === "roll") {
      return [...searched].sort(
        (a, b) => Number(a.roll_number || 0) - Number(b.roll_number || 0)
      );
    }
    return searched;
  }, [rows, searchTerm, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedClass, dueType, sortBy]);

  const totals = useMemo(() => {
    const students = filteredRows.length;
    const tuition = filteredRows.reduce((s, r) => s + Number(r.tuition_due || 0), 0);
    const boarding = filteredRows.reduce((s, r) => s + Number(r.boarding_due || 0), 0);
    const transport = filteredRows.reduce((s, r) => s + Number(r.transport_due || 0), 0);
    const grandTotal = filteredRows.reduce((s, r) => s + Number(r.total_due || 0), 0);

    return { students, tuition, boarding, transport, grandTotal };
  }, [filteredRows]);

  const classBreakdown = useMemo(() => {
    const map = new Map();
    let total = 0;

    for (const r of filteredRows) {
      const label = r.class_name || "অনির্ধারিত";
      const amt = Number(r.total_due || 0);
      total += amt;
      const existing = map.get(label) || {
        name: label,
        classId: r.class_id || "",
        value: 0,
        count: 0,
      };
      existing.value += amt;
      existing.count += 1;
      map.set(label, existing);
    }

    const items = Array.from(map.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
      .map((item, idx) => ({
        ...item,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        percent: total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0",
      }));

    return { items, total };
  }, [filteredRows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, currentPage]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = new Set([1, totalPages, currentPage]);
    if (currentPage > 1) pages.add(currentPage - 1);
    if (currentPage < totalPages) pages.add(currentPage + 1);
    return Array.from(pages).sort((a, b) => a - b);
  }, [currentPage, totalPages]);

  const drawerFilterCount = [
    selectedClass !== "all",
    dueType !== "all",
    sortBy !== "default",
  ].filter(Boolean).length;
  const hasActiveFilters = Boolean(searchTerm.trim()) || drawerFilterCount > 0;

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedClass("all");
    setDueType("all");
    setSortBy("default");
  };

  const displayMoney = (val) => (hideAmounts ? "৳ •••••" : formatBDT(val));

  const handlePayStudent = (row) => {
    const query = encodeURIComponent(row.student_code || row._id || "");
    navigate(`/admin/accounting/fees/collect?student=${query}`, {
      state: { studentId: row._id, studentCode: row.student_code },
    });
  };

  const handleViewStudent = (row) => {
    navigate(`/admin/accounting/report/due-fees/${row._id}`, {
      state: { studentDue: row },
    });
  };

  const handleExportCSV = () => {
    setShowExportMenu(false);
    if (filteredRows.length === 0) {
      toast.error("ডাউনলোড করার মতো কোনো তথ্য নেই");
      return;
    }
    const headers = [
      "ক্রম",
      "আইডি",
      "শিক্ষার্থীর নাম",
      "ক্লাস",
      "রোল",
      "অভিভাবক",
      "মোবাইল",
      "টিউশন/ফি বকেয়া (৳)",
      "বোর্ডিং বকেয়া (৳)",
      "ট্রান্সপোর্ট বকেয়া (৳)",
      "সর্বমোট বকেয়া (৳)",
    ];
    const dataRows = filteredRows.map((r, i) => [
      i + 1,
      r.student_code,
      r.name,
      r.class_name,
      r.roll_number,
      r.guardian_name,
      r.guardian_phone,
      r.tuition_due,
      r.boarding_due,
      r.transport_due,
      r.total_due,
    ]);
    const totalRow = [
      "",
      "",
      `মোট (${totals.students} জন)`,
      "",
      "",
      "",
      "",
      totals.tuition,
      totals.boarding,
      totals.transport,
      totals.grandTotal,
    ];
    exportToCSV({ filename: "due-fees-report", headers, rows: dataRows, totalRow });
  };

  const handlePrint = () => {
    setShowExportMenu(false);
    if (filteredRows.length === 0) {
      toast.error("প্রিন্ট করার মতো কোনো তথ্য নেই");
      return;
    }
    printHtmlReport({
      title: "বকেয়া ফি রিপোর্ট (Due Fees Report)",
      subtitle: `মোট বকেয়া শিক্ষার্থী: ${totals.students} জন`,
      madrasaName: currentMadrasa?.name || "মাদ্রাসা ব্যবস্থাপনা",
      madrasaAddress: currentMadrasa?.address || "",
      summaryItems: [
        { label: "বকেয়া শিক্ষার্থী", value: `${totals.students} জন` },
        { label: "টিউশন/একাডেমিক বকেয়া", value: formatBDT(totals.tuition) },
        { label: "বোর্ডিং বকেয়া", value: formatBDT(totals.boarding) },
        { label: "ট্রান্সপোর্ট বকেয়া", value: formatBDT(totals.transport) },
        { label: "সর্বমোট বকেয়া", value: formatBDT(totals.grandTotal) },
      ],
      columns: [
        { label: "ক্রম", align: "center" },
        { label: "আইডি" },
        { label: "শিক্ষার্থীর নাম" },
        { label: "ক্লাস ও রোল" },
        { label: "অভিভাবক ও ফোন" },
        { label: "টিউশন বকেয়া", align: "right" },
        { label: "বোর্ডিং বকেয়া", align: "right" },
        { label: "ট্রান্সপোর্ট বকেয়া", align: "right" },
        { label: "সর্বমোট বকেয়া", align: "right" },
      ],
      rows: filteredRows.map((r, i) => [
        i + 1,
        r.student_code,
        r.name,
        `${r.class_name} (রোল: ${r.roll_number})`,
        `${r.guardian_name} (${r.guardian_phone})`,
        formatBDT(r.tuition_due),
        formatBDT(r.boarding_due),
        formatBDT(r.transport_due),
        formatBDT(r.total_due),
      ]),
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-5 pb-20 animate-in fade-in duration-300 font-bangla">
      {/* 1. Top App Bar */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="পিছনে যান"
          className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center min-w-0 px-2">
          <h1 className="text-base sm:text-lg font-extrabold text-fg-main tracking-tight truncate">
            বকেয়া ফি রিপোর্ট
          </h1>
          <p className="text-[11px] text-fg-muted truncate hidden sm:block">
            একাডেমিক, বোর্ডিং ও ট্রান্সপোর্ট বকেয়া শিক্ষার্থীদের তালিকা
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDueReport(true)}
          disabled={refreshing}
          aria-label="রিফ্রেশ"
          className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-fg-main active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      </header>

      {/* 2. Hero Total Due Summary Card */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#123628] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/20 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/20 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            {loading ? (
              <div className="h-10 w-44 bg-white/20 rounded-xl animate-pulse" />
            ) : (
              <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight">
                {displayMoney(totals.grandTotal)}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-white/90">
                সর্বমোট বকেয়া
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-[#FDE68A] tabular-nums">
                <Users className="w-3 h-3" />
                {totals.students} জন শিক্ষার্থী
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHideAmounts((v) => !v)}
            aria-label={hideAmounts ? "টাকার পরিমাণ দেখান" : "টাকার পরিমাণ লুকান"}
            className="w-11 h-11 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white transition-all cursor-pointer active:scale-95 shrink-0"
          >
            {hideAmounts ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </section>

      {/* 3. Class-wise Due Donut Chart Card */}
      {!loading && classBreakdown.items.length > 0 && (
        <section className="bg-surface rounded-3xl border border-border p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-fg-main">
                  শ্রেণিভিত্তিক বকেয়া বিশ্লেষণ
                </h2>
                <p className="text-[11px] text-fg-muted">
                  বর্তমান ফিল্টারের শীর্ষ {classBreakdown.items.length} টি ক্লাস
                </p>
              </div>
            </div>
            <span className="text-xs font-extrabold text-fg-main tabular-nums text-right">
              <span className="block text-[10px] text-fg-muted font-semibold">মোট বকেয়া</span>
              {displayMoney(classBreakdown.total)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 h-44 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={classBreakdown.items}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={72}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {classBreakdown.items.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<AnalyticsTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="md:col-span-7 space-y-2.5">
              {classBreakdown.items.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-border bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs font-bold text-fg-main truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-fg-muted shrink-0 tabular-nums">
                      {item.count} জন • {item.percent}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Number(item.percent))}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                    <span className="text-xs font-extrabold text-fg-main tabular-nums shrink-0">
                      {displayMoney(item.value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Compact Search + Filter Icon + Export Row */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="শিক্ষার্থীর নাম, আইডি, রোল বা মোবাইল..."
              className="w-full pl-10 pr-9 py-2.5 bg-surface border border-border rounded-2xl text-xs sm:text-sm font-medium text-fg-main placeholder:text-fg-muted/70 outline-none focus:border-[#1C7D5A] shadow-xs transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-fg-muted hover:text-fg-main cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Funnel Toggle */}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-label="ফিল্টার"
            className={`relative w-10 h-10 sm:w-auto sm:px-3.5 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer shadow-xs shrink-0 ${
              showFilters || drawerFilterCount > 0
                ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                : "bg-surface text-fg-main border-border hover:border-[#1C7D5A]"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">ফিল্টার</span>
            {drawerFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#EAB33C] text-[#123628] text-[10px] font-extrabold tabular-nums">
                {drawerFilterCount}
              </span>
            )}
          </button>

          {/* Export Dropdown Button */}
          <div className="relative shrink-0" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              className="h-10 px-3.5 rounded-2xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-surface border border-border shadow-xl z-30 p-1.5 space-y-1">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#1C7D5A]" />
                  CSV ডাউনলোড
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-fg-muted" />
                  রিপোর্ট প্রিন্ট
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Filter Panel (Class, Due Type, Sort) */}
        {showFilters && (
          <div className="bg-surface rounded-2xl border border-border p-4 shadow-xs space-y-3 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
                  <GraduationCap className="w-3 h-3 text-[#1C7D5A]" />
                  ক্লাস অনুযায়ী
                </span>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                >
                  <option value="all">সকল ক্লাস</option>
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
                  <SlidersHorizontal className="w-3 h-3 text-[#1C7D5A]" />
                  বকেয়ার ধরন
                </span>
                <select
                  value={dueType}
                  onChange={(e) => setDueType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                >
                  {DUE_TYPE_TABS.map((tab) => (
                    <option key={tab.id} value={tab.id}>
                      {tab.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
                  <ArrowUpDown className="w-3 h-3 text-[#1C7D5A]" />
                  সাজানোর ক্রম
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                >
                  <option value="default">স্বাভাবিক ক্রম</option>
                  <option value="highest">সর্বোচ্চ বকেয়া আগে</option>
                  <option value="lowest">সর্বনিম্ন বকেয়া আগে</option>
                  <option value="roll">রোল নম্বর অনুযায়ী</option>
                </select>
              </label>
            </div>

            {hasActiveFilters && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer"
                >
                  <FilterX className="w-3.5 h-3.5" />
                  ফিল্টার রিসেট করুন
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. Student Due List Cards */}
      <section className="bg-surface rounded-3xl border border-border shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-fg-muted flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-fg-main">
                কোনো বকেয়া শিক্ষার্থী পাওয়া যায়নি
              </p>
              <p className="text-xs text-fg-muted">
                অন্য ক্লাস বা অনুসন্ধান শব্দ পরিবর্তন করে চেষ্টা করুন
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <FilterX className="w-3.5 h-3.5" />
                সকল ফিল্টার রিসেট করুন
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-border">
              {paginatedRows.map((row, idx) => {
                const serial = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                return (
                  <div
                    key={row._id}
                    className="p-4 sm:px-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors space-y-2.5"
                  >
                    {/* Top Meta Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-bold text-fg-muted tabular-nums">
                          #{serial}
                        </span>
                        <span className="text-xs font-mono font-bold text-fg-main truncate">
                          {row.student_code}
                        </span>
                        <span className="text-[11px] text-fg-muted tabular-nums">
                          • রোল {row.roll_number}
                        </span>
                      </div>

                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-fg-main border border-border shrink-0">
                        {row.class_name}
                      </span>
                    </div>

                    {/* Student Name + Guardian Phone */}
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-fg-main">
                        {row.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-fg-muted">
                        <span>অভিভাবক: {row.guardian_name || "—"}</span>
                        {row.guardian_phone && (
                          <a
                            href={`tel:${row.guardian_phone}`}
                            className="inline-flex items-center gap-1 text-[#1C7D5A] dark:text-emerald-400 font-bold hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            {row.guardian_phone}
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Total Due + View & Pay Buttons */}
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/60">
                      <div>
                        <span className="text-[10px] font-bold text-fg-muted block">
                          মোট বকেয়া
                        </span>
                        <span className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums">
                          {displayMoney(row.total_due)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleViewStudent(row)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-fg-main border border-border text-xs font-bold transition-all cursor-pointer active:scale-95"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePayStudent(row)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Pay
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 6. Pagination */}
            {totalPages > 1 && (
              <div className="bg-slate-50/70 dark:bg-slate-900/40 px-4 sm:px-5 py-3.5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs font-bold text-fg-muted tabular-nums">
                  মোট {filteredRows.length} জন • {(currentPage - 1) * ITEMS_PER_PAGE + 1}-
                  {Math.min(currentPage * ITEMS_PER_PAGE, filteredRows.length)}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 border border-border rounded-xl bg-surface text-fg-main disabled:opacity-40 cursor-pointer hover:border-[#1C7D5A] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {pageNumbers.map((num, i) => {
                    const prev = pageNumbers[i - 1];
                    const showEllipsis = prev && num - prev > 1;
                    return (
                      <div key={num} className="flex items-center gap-1.5">
                        {showEllipsis && (
                          <span className="px-1 text-xs font-bold text-fg-muted">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(num)}
                          className={`min-w-8 h-8 px-2 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer border ${
                            currentPage === num
                              ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                              : "bg-surface text-fg-main border-border hover:border-[#1C7D5A]"
                          }`}
                        >
                          {num}
                        </button>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 border border-border rounded-xl bg-surface text-fg-main disabled:opacity-40 cursor-pointer hover:border-[#1C7D5A] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default DueFeesReport;
