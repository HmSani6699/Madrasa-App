import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Search,
  Printer,
  FilterX,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  List,
  RefreshCw,
  Calendar,
  Wallet,
  Tag,
  BarChart3,
  X,
  FileSpreadsheet,
  SlidersHorizontal,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import accountantService from "../../services/accountantService";
import { useAuth } from "../../context/AuthContext";
import Voucher from "../../components/Voucher";
import FocusedLedgerSummaryView from "../../components/Accounting/FocusedLedgerSummaryView";
import {
  exportToCSV,
  printHtmlReport,
  formatBDT,
  MONTH_OPTIONS,
} from "../../utils/reportExport";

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
          {item.percent}%
        </span>
      </div>
    </div>
  );
};

const IncomeExpenseReport = () => {
  const { t } = useTranslation();
  const { currentMadrasa } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const urlType = searchParams.get("type");
  const isFocusedMode = urlType === "Income" || urlType === "Expense";

  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState(
    urlType === "Income" || urlType === "Expense" ? urlType : "all"
  );
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedAccount, setSelectedAccount] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAnalytics, setShowAnalytics] = useState(true);

  const [selectedVoucher, setSelectedVoucher] = useState(null);

  const getCategoryLabel = useCallback(
    (cat) => {
      if (!cat) return "-";
      const bnMap = {
        Fee: "শিক্ষার্থী ফি",
        "Boarding Fee": "বোর্ডিং ফি",
        "Transport Fee": "ট্রান্সপোর্ট ফি",
        Donation: "অনুদান",
        Salary: "কর্মচারী বেতন",
        "Boarding Bazar": "বোর্ডিং বাজার খরচ",
        Fuel: "জ্বালানি খরচ",
        Maintenance: "মেরামত ও রক্ষণাবেক্ষণ",
        "Driver Allowance": "ড্রাইভার ভাতা",
        "Toll & Parking": "টোল ও পার্কিং",
        "Insurance & Tax": "বীমা ও ট্যাক্স",
      };
      if (bnMap[cat]) return bnMap[cat];
      const incKey = `income_page.categories.${cat}`;
      const tInc = t(incKey);
      if (tInc !== incKey) return tInc;
      const expKey = `expense_page.categories.${cat}`;
      const tExp = t(expKey);
      if (tExp !== expKey) return tExp;
      return cat;
    },
    [t]
  );

  const fetchReport = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await accountantService.getIncomeExpenseReport({
          type: selectedType,
          category: selectedCategory,
          account_id: selectedAccount,
          month: selectedMonth,
          start_date: startDate,
          end_date: endDate,
        });
        if (res?.success) {
          setRows(res.data || []);
          setCategories(res.categories || []);
          setAccounts(res.accounts || []);
        }
      } catch (err) {
        console.error("Income Expense Report Error:", err);
        toast.error(err?.response?.data?.message || "আয়-ব্যয় রিপোর্ট লোড করতে সমস্যা হয়েছে");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedType, selectedCategory, selectedAccount, selectedMonth, startDate, endDate]
  );

  useEffect(() => {
    setSelectedType(urlType === "Income" || urlType === "Expense" ? urlType : "all");
  }, [urlType]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const filteredRows = useMemo(() => {
    const baseRows = isFocusedMode ? rows.filter((r) => r.type === urlType) : rows;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return baseRows;
    return baseRows.filter(
      (r) =>
        (r.title || "").toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q) ||
        (r.receipt_no || "").toLowerCase().includes(q) ||
        (r.category || "").toLowerCase().includes(q) ||
        (r.account_name || "").toLowerCase().includes(q) ||
        getCategoryLabel(r.category).toLowerCase().includes(q)
    );
  }, [rows, searchTerm, getCategoryLabel, isFocusedMode, urlType]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    selectedType,
    selectedCategory,
    selectedAccount,
    selectedMonth,
    startDate,
    endDate,
  ]);

  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const r of filteredRows) {
      const amt = Number(r.amount || 0);
      if (r.type === "Income") {
        income += amt;
        incomeCount += 1;
      } else {
        expense += amt;
        expenseCount += 1;
      }
    }

    const totalVolume = income + expense;
    const incomeShare = totalVolume > 0 ? Math.round((income / totalVolume) * 100) : 0;
    const expenseShare = totalVolume > 0 ? 100 - incomeShare : 0;
    const expenseRatio = income > 0 ? Math.round((expense / income) * 100) : 0;

    return {
      income,
      expense,
      balance: income - expense,
      count: filteredRows.length,
      incomeCount,
      expenseCount,
      incomeShare,
      expenseShare,
      expenseRatio,
    };
  }, [filteredRows]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    let total = 0;

    for (const r of filteredRows) {
      const label = getCategoryLabel(r.category);
      const amt = Number(r.amount || 0);
      total += amt;
      const existing = map.get(label) || {
        name: label,
        rawCategory: r.category,
        value: 0,
        count: 0,
      };
      existing.value += amt;
      existing.count += 1;
      map.set(label, existing);
    }

    const sorted = Array.from(map.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
      .map((item, idx) => ({
        ...item,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        percent: total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0",
      }));

    return { items: sorted, total };
  }, [filteredRows, getCategoryLabel]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, currentPage]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  }, [totalPages, currentPage]);

  const activeFilterCount = [
    searchTerm.trim() !== "",
    !isFocusedMode && selectedType !== "all",
    selectedCategory !== "all",
    selectedAccount !== "all",
    selectedMonth !== "all",
    startDate !== "",
    endDate !== "",
  ].filter(Boolean).length;

  const hasActiveFilters = activeFilterCount > 0;

  const resetFilters = () => {
    setSearchTerm("");
    if (!isFocusedMode) {
      setSelectedType("all");
    }
    setSelectedCategory("all");
    setSelectedAccount("all");
    setSelectedMonth("all");
    setStartDate("");
    setEndDate("");
  };

  const openVoucher = (row) => {
    const isExp = row.type === "Expense";
    setSelectedVoucher({
      receiptNo: row.receipt_no,
      date: row.date,
      amount: row.amount,
      subtotal: row.amount,
      paidAmount: row.amount,
      remainingDue: 0,
      purpose: row.description || row.title,
      badgeTitle: isExp ? "Payment\nVoucher" : "Income\nReceipt",
      modalTitle: isExp ? "অফিসিয়াল ব্যয় ভাউচার" : "অফিসিয়াল আয় রসিদ",
      partyTitle: isExp ? "ব্যয়ের বিবরণ" : "আয়ের উৎস",
      partyName: row.title,
      partySubtitle: `${getCategoryLabel(row.category)} • ${row.payment_method}`,
      partyIdText: `নং: ${row.receipt_no}`,
      paymentMethod: row.payment_method,
      feeDetails: [
        {
          head: row.title,
          period: getCategoryLabel(row.category),
          amount: row.amount,
        },
      ],
    });
  };

  const handleExportCSV = () => {
    if (filteredRows.length === 0) {
      toast.error("ডাউনলোড করার মতো কোনো তথ্য নেই");
      return;
    }
    const headers = [
      "ক্রম",
      "তারিখ",
      "ভাউচার/রসিদ নং",
      "ধরন",
      "বিভাগ",
      "শিরোনাম ও বিবরণ",
      "অ্যাকাউন্ট / মাধ্যম",
      "পরিমাণ (৳)",
    ];
    const dataRows = filteredRows.map((r, i) => [
      i + 1,
      r.date,
      r.receipt_no,
      r.type === "Income" ? "আয়" : "ব্যয়",
      getCategoryLabel(r.category),
      r.description || r.title,
      `${r.account_name} (${r.payment_method})`,
      r.type === "Income" ? r.amount : -r.amount,
    ]);
    const totalRow = [
      "",
      "",
      "",
      `আয়: ${stats.income} | ব্যয়: ${stats.expense}`,
      "",
      "",
      "নিট ব্যালেন্স:",
      stats.balance,
    ];
    const filename = isFocusedMode
      ? urlType === "Income"
        ? "total-income-report"
        : "total-expense-report"
      : "income-expense-report";
    exportToCSV({ filename, headers, rows: dataRows, totalRow });
  };

  const handlePrint = () => {
    if (filteredRows.length === 0) {
      toast.error("প্রিন্ট করার মতো কোনো তথ্য নেই");
      return;
    }
    const reportTitle = isFocusedMode
      ? urlType === "Income"
        ? "মোট আয় রিপোর্ট (Total Income Report)"
        : "মোট ব্যয় রিপোর্ট (Total Expense Report)"
      : "আয় ও ব্যয় রিপোর্ট (Income & Expense Report)";
    const summaryItems = isFocusedMode
      ? [
          {
            label: urlType === "Income" ? "মোট আয়" : "মোট ব্যয়",
            value: formatBDT(urlType === "Income" ? stats.income : stats.expense),
          },
          { label: "মোট লেনদেন", value: `${stats.count} টি` },
        ]
      : [
          { label: "মোট আয়", value: formatBDT(stats.income) },
          { label: "মোট ব্যয়", value: formatBDT(stats.expense) },
          {
            label: stats.balance >= 0 ? "নিট উদ্বৃত্ত" : "নিট ঘাটতি",
            value: formatBDT(Math.abs(stats.balance)),
          },
        ];

    printHtmlReport({
      title: reportTitle,
      subtitle: `মোট লেনদেন: ${stats.count} টি`,
      madrasaName: currentMadrasa?.name || "মাদ্রাসা ব্যবস্থাপনা",
      madrasaAddress: currentMadrasa?.address || "",
      summaryItems,
      columns: [
        { label: "ক্রম", align: "center" },
        { label: "তারিখ" },
        { label: "রসিদ / ভাউচার" },
        { label: "বিভাগ" },
        { label: "বিবরণ" },
        { label: "অ্যাকাউন্ট / মাধ্যম" },
        { label: "ধরন", align: "center" },
        { label: "পরিমাণ", align: "right" },
      ],
      rows: filteredRows.map((r, i) => [
        i + 1,
        r.date,
        r.receipt_no,
        getCategoryLabel(r.category),
        r.description || r.title,
        `${r.account_name} (${r.payment_method})`,
        r.type === "Income" ? "আয়" : "ব্যয়",
        `${r.type === "Income" ? "+" : "-"} ${formatBDT(r.amount)}`,
      ]),
    });
  };

  if (isFocusedMode) {
    const isExpMode = urlType === "Expense";
    return (
      <>
        <FocusedLedgerSummaryView
          mode={urlType}
          onSwitchMode={(nextMode) => setSearchParams({ type: nextMode })}
          onBack={() => navigate(-1)}
          loading={loading}
          refreshing={refreshing}
          onRefresh={() => fetchReport(true)}
          totalAmount={isExpMode ? stats.expense : stats.income}
          totalCount={isExpMode ? stats.expenseCount : stats.incomeCount}
          categoryBreakdown={categoryBreakdown}
          rows={paginatedRows}
          totalFilteredCount={filteredRows.length}
          currentPage={currentPage}
          totalPages={totalPages}
          pageNumbers={pageNumbers}
          onPageChange={setCurrentPage}
          itemsPerPage={ITEMS_PER_PAGE}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedAccount={selectedAccount}
          onAccountChange={setSelectedAccount}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
          categories={categories}
          accounts={accounts}
          getCategoryLabel={getCategoryLabel}
          activeFilterCount={activeFilterCount}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
          onOpenVoucher={openVoucher}
          onExportCSV={handleExportCSV}
          onPrint={handlePrint}
          AnalyticsTooltip={AnalyticsTooltip}
        />

        {selectedVoucher && (
          <Voucher
            data={selectedVoucher}
            onClose={() => setSelectedVoucher(null)}
            madrasaName={currentMadrasa?.name}
            address={currentMadrasa?.address}
          />
        )}
      </>
    );
  }

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-500 font-bangla">
      {/* Executive Emerald Header */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#123628] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-14 -top-14 w-52 h-52 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-40 h-40 rounded-full bg-emerald-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-[#FDE68A]">
                <Activity className="w-3 h-3" />
                হিসাবরক্ষণ ও আর্থিক প্রতিবেদন
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-100 tabular-nums">
                মোট লেনদেন: {stats.count} টি
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              আয় ও ব্যয় রিপোর্ট
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80 max-w-2xl">
              ফি, অনুদান, বোর্ডিং, ট্রান্সপোর্ট, বেতন ও সকল খাতের একত্রিত আয়-ব্যয় বিবরণী
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">


            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-200" />
              বিবৃতি প্রিন্ট
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22b] text-[#123628] text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-black/15 transition-all cursor-pointer active:scale-95"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV ডাউনলোড
            </button>
          </div>
        </div>
      </section>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Income */}
        <div className="bg-surface rounded-2xl p-5 border border-border shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1C7D5A]" />
                <p className="text-xs font-bold text-fg-muted">মোট আয় (Total Income)</p>
              </div>
              {loading ? (
                <div className="h-8 w-36 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse mt-1" />
              ) : (
                <p className="text-2xl sm:text-3xl font-black text-[#1C7D5A] dark:text-emerald-400 tabular-nums">
                  {formatBDT(stats.income)}
                </p>
              )}
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
            <span className="text-fg-muted font-medium tabular-nums">
              লেনদেন: <strong className="text-fg-main">{stats.incomeCount} টি</strong>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#1C7D5A] dark:text-emerald-400 font-bold tabular-nums">
              মোট প্রবাহের {stats.incomeShare}%
            </span>
          </div>
        </div>

        {/* Total Expense */}
        <div className="bg-surface rounded-2xl p-5 border border-border shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <p className="text-xs font-bold text-fg-muted">মোট ব্যয় (Total Expense)</p>
              </div>
              {loading ? (
                <div className="h-8 w-36 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse mt-1" />
              ) : (
                <p className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatBDT(stats.expense)}
                </p>
              )}
            </div>
            <div className="w-11 h-11 rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
            <span className="text-fg-muted font-medium tabular-nums">
              লেনদেন: <strong className="text-fg-main">{stats.expenseCount} টি</strong>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold tabular-nums">
              আয়ের তুলনায় {stats.expenseRatio}%
            </span>
          </div>
        </div>

        {/* Net Balance Card */}
        <div
          className={`rounded-2xl p-5 border shadow-sm relative overflow-hidden text-white ${stats.balance >= 0
            ? "bg-gradient-to-br from-[#123628] to-[#1C7D5A] border-emerald-700/60"
            : "bg-gradient-to-br from-rose-950 to-rose-800 border-rose-700/60"
            }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${stats.balance >= 0
                    ? "bg-[#EAB33C]/20 text-[#FDE68A]"
                    : "bg-white/20 text-rose-100"
                    }`}
                >
                  {stats.balance >= 0 ? "উদ্বৃত্ত (Surplus)" : "ঘাটতি (Deficit)"}
                </span>
              </div>
              {loading ? (
                <div className="h-8 w-36 bg-white/20 rounded-lg animate-pulse mt-1" />
              ) : (
                <p className="text-2xl sm:text-3xl font-black tabular-nums">
                  {stats.balance < 0 ? "-" : ""}
                  {formatBDT(Math.abs(stats.balance))}
                </p>
              )}
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-white" />
            </div>
          </div>

          {/* Cashflow Ratio Bar */}
          <div className="mt-4 pt-3 border-t border-white/15 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-white/80 font-semibold tabular-nums">
              <span>আয় {stats.incomeShare}%</span>
              <span>ব্যয় {stats.expenseShare}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden flex">
              <div
                className="h-full bg-[#EAB33C] transition-all duration-500"
                style={{ width: `${stats.incomeShare}%` }}
              />
              <div
                className="h-full bg-rose-400 transition-all duration-500"
                style={{ width: `${stats.expenseShare}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Category Analytics Strip */}
      {showAnalytics && !loading && categoryBreakdown.items.length > 0 && (
        <section className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-xs animate-in fade-in duration-300">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-400 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-fg-main">খাতভিত্তিক আর্থিক বিশ্লেষণ</h2>
                <p className="text-[11px] text-fg-muted">
                  বর্তমান ফিল্টারের শীর্ষ {categoryBreakdown.items.length} টি খাত
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-fg-muted tabular-nums">
              মোট ভলিউম: {formatBDT(categoryBreakdown.total)}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-4 h-44 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown.items}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={72}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {categoryBreakdown.items.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<AnalyticsTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categoryBreakdown.items.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-border bg-slate-50/60 dark:bg-slate-800/40 p-3 space-y-2"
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
                      {item.count} টি • {item.percent}%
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
                      {formatBDT(item.value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <section className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-xs space-y-4">
        {/* Top Row: Segmented Type Tabs + Search + Reset */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Type Control */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-border self-start">
            {[
              { id: "all", label: "সকল লেনদেন" },
              { id: "Income", label: "শুধু আয়" },
              { id: "Expense", label: "শুধু ব্যয়" },
            ].map((tab) => {
              const active = selectedType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedType(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${active
                    ? tab.id === "Expense"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-[#1C7D5A] text-white shadow-xs"
                    : "text-fg-muted hover:text-fg-main"
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Reset */}
          <div className="flex flex-1 items-center gap-2 lg:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="বিবরণ, ভাউচার নং, খাত বা অ্যাকাউন্ট..."
                className="w-full pl-10 pr-9 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs sm:text-sm font-medium text-fg-main placeholder:text-fg-muted/70 outline-none focus:border-[#1C7D5A] transition-colors"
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

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <FilterX className="w-3.5 h-3.5" />
                <span>রিসেট ({activeFilterCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Labeled Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-border">
          <label className="space-y-1 block">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
              <Tag className="w-3 h-3 text-[#1C7D5A]" />
              বিভাগ (Category)
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
            >
              <option value="all">সকল বিভাগ</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(cat)}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
              <Wallet className="w-3 h-3 text-[#1C7D5A]" />
              অ্যাকাউন্ট (Account)
            </span>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
            >
              <option value="all">সকল অ্যাকাউন্ট</option>
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
              <SlidersHorizontal className="w-3 h-3 text-[#1C7D5A]" />
              মাস (Month)
            </span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value === "all" ? "all" : m.num}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
              <Calendar className="w-3 h-3 text-[#1C7D5A]" />
              শুরুর তারিখ
            </span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
            />
          </label>

          <label className="space-y-1 block">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
              <Calendar className="w-3 h-3 text-[#1C7D5A]" />
              শেষ তারিখ
            </span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
            />
          </label>
        </div>
      </section>

      {/* Transactions Ledger: Loading / Empty / Data */}
      <section className="bg-surface rounded-2xl border border-border shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-fg-muted flex items-center justify-center mx-auto">
              <List className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-fg-main">
                বর্তমান ফিল্টারে কোনো লেনদেন পাওয়া যায়নি
              </p>
              <p className="text-xs text-fg-muted">
                অন্য তারিখ, বিভাগ বা অনুসন্ধান শব্দ পরিবর্তন করে চেষ্টা করুন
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
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[940px]">
                <thead className="bg-emerald-500/10 dark:bg-emerald-950/40 text-fg-main text-[11px] uppercase font-extrabold tracking-wider whitespace-nowrap border-b border-border">
                  <tr>
                    <th className="px-4 py-3.5"># / ভাউচার নং</th>
                    <th className="px-4 py-3.5">তারিখ</th>
                    <th className="px-4 py-3.5">বিভাগ</th>
                    <th className="px-4 py-3.5">বিবরণ</th>
                    <th className="px-4 py-3.5">অ্যাকাউন্ট / মাধ্যম</th>
                    <th className="px-4 py-3.5 text-center">ধরন</th>
                    <th className="px-4 py-3.5 text-right">পরিমাণ (৳)</th>
                    <th className="px-4 py-3.5 text-right">ভাউচার</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {paginatedRows.map((row, idx) => {
                    const serial = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                    const isInc = row.type === "Income";
                    return (
                      <tr
                        key={row._id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="text-[11px] font-bold text-fg-muted tabular-nums">
                            #{serial}
                          </div>
                          <div className="text-xs font-mono font-bold text-fg-main">
                            {row.receipt_no}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-xs font-semibold text-fg-muted tabular-nums">
                          {row.date}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-fg-main border border-border">
                            {getCategoryLabel(row.category)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div
                            className="font-bold text-fg-main max-w-xs truncate"
                            title={row.title}
                          >
                            {row.title}
                          </div>
                          {row.description && row.description !== row.title && (
                            <div
                              className="text-xs text-fg-muted max-w-xs truncate"
                              title={row.description}
                            >
                              {row.description}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="text-xs font-bold text-fg-main">{row.account_name}</div>
                          <div className="text-[11px] text-fg-muted">{row.payment_method}</div>
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${isInc
                              ? "bg-emerald-500/10 text-[#1C7D5A] dark:text-emerald-400 border-emerald-500/25"
                              : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                              }`}
                          >
                            {isInc ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : (
                              <ArrowDownRight className="w-3 h-3" />
                            )}
                            {isInc ? "আয়" : "ব্যয়"}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right whitespace-nowrap font-black tabular-nums ${isInc
                            ? "text-[#1C7D5A] dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                            }`}
                        >
                          {isInc ? "+" : "-"} {formatBDT(row.amount)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openVoucher(row)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-[#1C7D5A] text-fg-main hover:text-white rounded-xl text-xs font-bold border border-border hover:border-[#1C7D5A] transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50/80 dark:bg-slate-900/50 border-t-2 border-border text-xs sm:text-sm font-black">
                  <tr>
                    <td colSpan="6" className="px-4 py-3.5 text-right text-fg-muted">
                      <span className="mr-4">
                        মোট আয়:{" "}
                        <strong className="text-[#1C7D5A] dark:text-emerald-400 tabular-nums">
                          {formatBDT(stats.income)}
                        </strong>
                      </span>
                      <span className="mr-4">
                        মোট ব্যয়:{" "}
                        <strong className="text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatBDT(stats.expense)}
                        </strong>
                      </span>
                      <span className="text-fg-main">নিট ব্যালেন্স:</span>
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right whitespace-nowrap tabular-nums ${stats.balance >= 0
                        ? "text-[#1C7D5A] dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                        }`}
                    >
                      {stats.balance < 0 ? "-" : ""}
                      {formatBDT(Math.abs(stats.balance))}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="md:hidden divide-y divide-border">
              {paginatedRows.map((row, idx) => {
                const serial = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                const isInc = row.type === "Income";
                return (
                  <div key={row._id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-bold text-fg-muted tabular-nums">
                          #{serial}
                        </span>
                        <span className="text-xs font-mono font-bold text-fg-main truncate">
                          {row.receipt_no}
                        </span>
                        <span className="text-[11px] text-fg-muted tabular-nums">
                          • {row.date}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${isInc
                          ? "bg-emerald-500/10 text-[#1C7D5A] dark:text-emerald-400 border-emerald-500/25"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                          }`}
                      >
                        {isInc ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {isInc ? "আয়" : "ব্যয়"}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-fg-main">{row.title}</p>
                      {row.description && row.description !== row.title && (
                        <p className="text-xs text-fg-muted line-clamp-2">{row.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-fg-main border border-border">
                          {getCategoryLabel(row.category)}
                        </span>
                        <span className="text-[11px] text-fg-muted">
                          {row.account_name} ({row.payment_method})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/60">
                      <span
                        className={`text-base font-black tabular-nums ${isInc
                          ? "text-[#1C7D5A] dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                          }`}
                      >
                        {isInc ? "+" : "-"} {formatBDT(row.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openVoucher(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-[#1C7D5A] text-fg-main hover:text-white rounded-xl text-xs font-bold border border-border transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        ভাউচার
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-slate-50/70 dark:bg-slate-900/40 px-4 sm:px-5 py-3.5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs font-bold text-fg-muted tabular-nums">
                  মোট {filteredRows.length} টি রেকর্ডের মধ্যে{" "}
                  {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                  {Math.min(currentPage * ITEMS_PER_PAGE, filteredRows.length)} দেখানো হচ্ছে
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
                          className={`min-w-8 h-8 px-2 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer border ${currentPage === num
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

      {selectedVoucher && (
        <Voucher
          data={selectedVoucher}
          onClose={() => setSelectedVoucher(null)}
          madrasaName={currentMadrasa?.name}
          address={currentMadrasa?.address}
        />
      )}
    </div>
  );
};

export default IncomeExpenseReport;
