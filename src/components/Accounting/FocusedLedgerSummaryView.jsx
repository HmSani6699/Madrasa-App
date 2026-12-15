import { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
  SlidersHorizontal,
  Download,
  Printer,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  X,
  FilterX,
  Calendar,
  Wallet,
  Tag,
  Receipt,
  RefreshCw,
  List,
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { formatBDT, MONTH_OPTIONS } from "../../utils/reportExport";

const FocusedLedgerSummaryView = ({
  mode = "Income", // "Income" | "Expense"
  onSwitchMode,
  onBack,
  loading,
  refreshing,
  onRefresh,
  totalAmount,
  totalCount,
  categoryBreakdown,
  rows,
  totalFilteredCount,
  currentPage,
  totalPages,
  pageNumbers,
  onPageChange,
  itemsPerPage,
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedAccount,
  onAccountChange,
  selectedMonth,
  onMonthChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  categories,
  accounts,
  getCategoryLabel,
  activeFilterCount,
  hasActiveFilters,
  onResetFilters,
  onOpenVoucher,
  onExportCSV,
  onPrint,
  AnalyticsTooltip,
}) => {
  const isExpense = mode === "Expense";
  const [hideAmounts, setHideAmounts] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayMoney = (val) => (hideAmounts ? "৳ •••••" : formatBDT(val));

  const theme = isExpense
    ? {
        title: "মোট ব্যয়",
        subtitle: "ব্যয়ের বিস্তারিত ও খাতভিত্তিক বিশ্লেষণ",
        heroGradient: "from-[#4c0519] via-[#881337] to-[#be123c]",
        heroShadow: "shadow-rose-950/20",
        glowAccent: "bg-amber-300/15",
        badgeIconBg: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
        accentBtn: "bg-rose-600 hover:bg-rose-700 text-white",
        activeRing: "ring-2 ring-rose-500 border-rose-500/50 bg-rose-50/40 dark:bg-rose-950/20",
        activePage: "bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/25",
        hoverBorder: "hover:border-rose-500",
        focusBorder: "focus:border-rose-500",
        iconTint: "text-rose-600 dark:text-rose-400",
        voucherHover: "hover:bg-rose-600 hover:text-white hover:border-rose-600",
      }
    : {
        title: "মোট আয়",
        subtitle: "আয়ের বিস্তারিত ও খাতভিত্তিক বিশ্লেষণ",
        heroGradient: "from-[#022c22] via-[#123628] to-[#1C7D5A]",
        heroShadow: "shadow-emerald-950/20",
        glowAccent: "bg-[#EAB33C]/20",
        badgeIconBg: "bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-400",
        accentBtn: "bg-[#1C7D5A] hover:bg-[#156347] text-white",
        activeRing: "ring-2 ring-[#1C7D5A] border-[#1C7D5A]/50 bg-emerald-50/40 dark:bg-emerald-950/20",
        activePage: "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm shadow-emerald-700/25",
        hoverBorder: "hover:border-[#1C7D5A]",
        focusBorder: "focus:border-[#1C7D5A]",
        iconTint: "text-[#1C7D5A] dark:text-emerald-400",
        voucherHover: "hover:bg-[#1C7D5A] hover:text-white hover:border-[#1C7D5A]",
      };

  // Count non-search filters for the funnel badge
  const drawerFilterCount = [
    selectedCategory !== "all",
    selectedAccount !== "all",
    selectedMonth !== "all",
    startDate !== "",
    endDate !== "",
  ].filter(Boolean).length;

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-5 pb-20 animate-in fade-in duration-300 font-bangla">
      {/* 1. Top App Bar */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center min-w-0 px-2">
          <h1 className="text-base sm:text-lg font-extrabold text-fg-main tracking-tight truncate">
            {theme.title}
          </h1>
          <p className="text-[11px] text-fg-muted truncate hidden sm:block">
            {theme.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Income / Expense Switcher */}
          <div className="inline-flex p-0.5 rounded-xl bg-surface border border-border shadow-xs">
            <button
              type="button"
              onClick={() => onSwitchMode("Income")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                !isExpense
                  ? "bg-[#1C7D5A] text-white shadow-xs"
                  : "text-fg-muted hover:text-fg-main"
              }`}
            >
              আয়
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("Expense")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                isExpense
                  ? "bg-rose-600 text-white shadow-xs"
                  : "text-fg-muted hover:text-fg-main"
              }`}
            >
              ব্যয়
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="রিফ্রেশ"
            className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-fg-main active:scale-95 transition-all cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </header>

      {/* 2. Signature Hero Summary Card */}
      <section
        className={`relative rounded-3xl bg-gradient-to-br ${theme.heroGradient} p-5 sm:p-6 text-white shadow-xl ${theme.heroShadow} overflow-hidden`}
      >
        <div
          className={`absolute -right-12 -top-12 w-44 h-44 rounded-full ${theme.glowAccent} blur-2xl pointer-events-none`}
        />
        <div className="absolute -left-10 -bottom-14 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            {loading ? (
              <div className="h-10 w-44 bg-white/20 rounded-xl animate-pulse" />
            ) : (
              <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums truncate">
                {displayMoney(totalAmount)}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm sm:text-base font-bold text-white/95">
                {theme.title}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-white/90 tabular-nums">
                {totalCount} টি লেনদেন
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHideAmounts((prev) => !prev)}
            aria-label={hideAmounts ? "পরিমাণ দেখুন" : "পরিমাণ লুকান"}
            className="w-12 h-12 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer shadow-inner"
          >
            {hideAmounts ? (
              <EyeOff className="w-6 h-6 text-white" />
            ) : (
              <Eye className="w-6 h-6 text-white" />
            )}
          </button>
        </div>
      </section>

      {/* 3. Category-Wise Financial Analysis Card */}
      {!loading && categoryBreakdown.items.length > 0 && (
        <section className="bg-surface rounded-3xl border border-border p-4 sm:p-5 shadow-xs space-y-4">
          {/* Card Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-2xl ${theme.badgeIconBg} flex items-center justify-center shrink-0`}
              >
                <BarChart3 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-fg-main truncate">
                  খাতভিত্তিক আর্থিক বিশ্লেষণ
                </h2>
                <p className="text-[11px] text-fg-muted truncate">
                  বর্তমান ফিল্টারকৃত শীর্ষ {categoryBreakdown.items.length} টি খাত
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-[11px] font-semibold text-fg-muted tabular-nums">
                মোট ভলিউম: {totalCount} টি
              </p>
              <p className="text-xs sm:text-sm font-black text-fg-main tabular-nums">
                {displayMoney(categoryBreakdown.total)}
              </p>
            </div>
          </div>

          {/* Donut + Category Progress Cards */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Donut Chart */}
            <div className="md:col-span-5 relative h-52 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown.items}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={82}
                    paddingAngle={3}
                    cornerRadius={5}
                    strokeWidth={0}
                  >
                    {categoryBreakdown.items.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<AnalyticsTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center Donut Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] font-bold text-fg-muted">শীর্ষ খাত</span>
                <span className="text-sm font-black text-fg-main tabular-nums">
                  {categoryBreakdown.items[0]?.percent || 0}%
                </span>
              </div>
            </div>

            {/* Category List Cards */}
            <div className="md:col-span-7 space-y-2.5">
              {categoryBreakdown.items.map((item) => {
                const isSelected =
                  selectedCategory !== "all" &&
                  getCategoryLabel(selectedCategory) === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      if (!item.rawCategory) return;
                      onCategoryChange(
                        selectedCategory === item.rawCategory ? "all" : item.rawCategory
                      );
                    }}
                    className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? theme.activeRing
                        : "border-border bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs sm:text-sm font-bold text-fg-main truncate">
                          {item.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-fg-muted shrink-0 tabular-nums">
                        {item.count} টি • {item.percent}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Number(item.percent))}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                      <span className="text-xs sm:text-sm font-extrabold text-fg-main tabular-nums shrink-0">
                        {displayMoney(item.value)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4. Search, Filter & Export Toolbar */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="বিবরণ, ভাউচার নং, খাত বা অ্যাকাউন্ট খুঁজুন..."
              className={`w-full pl-10 pr-9 py-2.5 bg-surface border border-border rounded-full text-xs sm:text-sm font-medium text-fg-main placeholder:text-fg-muted/70 outline-none ${theme.focusBorder} transition-colors shadow-xs`}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-fg-muted hover:text-fg-main cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Funnel Button */}
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="ফিল্টার"
            className={`relative h-10 px-3 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer shrink-0 shadow-xs ${
              showFilters || drawerFilterCount > 0
                ? "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300"
                : "bg-surface border-border text-fg-main hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">ফিল্টার</span>
            {drawerFilterCount > 0 && (
              <span className="min-w-4 h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {drawerFilterCount}
              </span>
            )}
          </button>

          {/* Export Button + Dropdown */}
          <div className="relative shrink-0" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setShowExportMenu((prev) => !prev)}
              className={`h-10 px-3.5 sm:px-4 rounded-2xl ${theme.accentBtn} text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-surface border border-border shadow-xl py-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    onExportCSV();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-bold text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className={`w-4 h-4 ${theme.iconTint}`} />
                  CSV ডাউনলোড
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    onPrint();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-bold text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Printer className={`w-4 h-4 ${theme.iconTint}`} />
                  বিবৃতি প্রিন্ট
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Filter Drawer */}
        {showFilters && (
          <div className="bg-surface rounded-2xl border border-border p-4 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-fg-main">বিস্তারিত ফিল্টার</span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  <FilterX className="w-3.5 h-3.5" />
                  রিসেট ({activeFilterCount})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
                  <Tag className={`w-3 h-3 ${theme.iconTint}`} />
                  বিভাগ (Category)
                </span>
                <select
                  value={selectedCategory}
                  onChange={(e) => onCategoryChange(e.target.value)}
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none ${theme.focusBorder}`}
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
                  <Wallet className={`w-3 h-3 ${theme.iconTint}`} />
                  অ্যাকাউন্ট (Account)
                </span>
                <select
                  value={selectedAccount}
                  onChange={(e) => onAccountChange(e.target.value)}
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none ${theme.focusBorder}`}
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
                  <SlidersHorizontal className={`w-3 h-3 ${theme.iconTint}`} />
                  মাস (Month)
                </span>
                <select
                  value={selectedMonth}
                  onChange={(e) => onMonthChange(e.target.value)}
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none ${theme.focusBorder}`}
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
                  <Calendar className={`w-3 h-3 ${theme.iconTint}`} />
                  শুরুর তারিখ
                </span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => onStartDateChange(e.target.value)}
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none ${theme.focusBorder}`}
                />
              </label>

              <label className="space-y-1 block">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-fg-muted">
                  <Calendar className={`w-3 h-3 ${theme.iconTint}`} />
                  শেষ তারিখ
                </span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => onEndDateChange(e.target.value)}
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-border rounded-xl text-xs font-semibold text-fg-main outline-none ${theme.focusBorder}`}
                />
              </label>
            </div>
          </div>
        )}
      </section>

      {/* 5. Transaction Cards List */}
      <section className="space-y-3">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 rounded-2xl bg-surface border border-border animate-pulse"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="bg-surface rounded-3xl border border-border py-14 px-4 text-center space-y-3 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-fg-muted flex items-center justify-center mx-auto">
              <List className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-fg-main">
                {isExpense
                  ? "বর্তমান ফিল্টারে কোনো ব্যয়ের রেকর্ড পাওয়া যায়নি"
                  : "বর্তমান ফিল্টারে কোনো আয়ের রেকর্ড পাওয়া যায়নি"}
              </p>
              <p className="text-xs text-fg-muted">
                অন্য তারিখ, বিভাগ বা অনুসন্ধান শব্দ পরিবর্তন করে চেষ্টা করুন
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${theme.accentBtn} text-xs font-bold transition-colors cursor-pointer`}
              >
                <FilterX className="w-3.5 h-3.5" />
                সকল ফিল্টার রিসেট করুন
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((row, idx) => {
              const serial = (currentPage - 1) * itemsPerPage + idx + 1;
              const isInc = row.type === "Income";
              return (
                <article
                  key={row._id}
                  className="bg-surface rounded-2xl border border-border p-4 shadow-xs hover:shadow-md transition-all"
                >
                  {/* Top Meta Row */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0 text-xs">
                      <span className="font-bold text-fg-muted tabular-nums">
                        #{serial}
                      </span>
                      <span className="font-mono font-extrabold text-fg-main truncate">
                        {row.receipt_no}
                      </span>
                      <span className="text-[11px] font-semibold text-fg-muted tabular-nums shrink-0">
                        • {row.date}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                        isInc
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

                  {/* Title & Description */}
                  <div className="space-y-0.5 mb-2.5">
                    <h3 className="text-sm sm:text-base font-extrabold text-fg-main leading-snug">
                      {row.title}
                    </h3>
                    {row.description && row.description !== row.title && (
                      <p className="text-xs text-fg-muted line-clamp-2">
                        {row.description}
                      </p>
                    )}
                  </div>

                  {/* Category Pill & Account */}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-fg-main border border-border">
                      {getCategoryLabel(row.category)}
                    </span>
                    <span className="text-[11px] font-medium text-fg-muted">
                      {row.account_name} ({row.payment_method})
                    </span>
                  </div>

                  {/* Bottom Amount & Voucher Button */}
                  <div className="flex items-center justify-between pt-3 border-t border-border/70">
                    <span
                      className={`text-base sm:text-lg font-black tabular-nums ${
                        isInc
                          ? "text-[#1C7D5A] dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {isInc ? "+" : "-"} {displayMoney(row.amount)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenVoucher(row)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-fg-main border border-border ${theme.voucherHover} text-xs font-bold transition-all cursor-pointer active:scale-95`}
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      ভাউচার
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Centered Pagination (< 1, 2, .. 8 >) */}
      {!loading && totalPages > 1 && (
        <nav
          aria-label="পৃষ্ঠা নেভিগেশন"
          className="flex flex-col items-center gap-2 pt-2"
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              aria-label="আগের পৃষ্ঠা"
              className={`w-9 h-9 rounded-xl border border-border bg-surface text-fg-main flex items-center justify-center disabled:opacity-40 cursor-pointer ${theme.hoverBorder} transition-colors`}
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
                    onClick={() => onPageChange(num)}
                    className={`min-w-9 h-9 px-2.5 rounded-xl text-xs font-bold tabular-nums transition-all cursor-pointer border ${
                      currentPage === num
                        ? theme.activePage
                        : `bg-surface text-fg-main border-border ${theme.hoverBorder}`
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
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              aria-label="পরের পৃষ্ঠা"
              className={`w-9 h-9 rounded-xl border border-border bg-surface text-fg-main flex items-center justify-center disabled:opacity-40 cursor-pointer ${theme.hoverBorder} transition-colors`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] font-semibold text-fg-muted tabular-nums">
            মোট {totalFilteredCount} টি রেকর্ডের মধ্যে{" "}
            {(currentPage - 1) * itemsPerPage + 1} -{" "}
            {Math.min(currentPage * itemsPerPage, totalFilteredCount)} দেখানো হচ্ছে
          </p>
        </nav>
      )}
    </div>
  );
};

export default FocusedLedgerSummaryView;
