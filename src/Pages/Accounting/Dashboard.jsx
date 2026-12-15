import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  TrendingDown,
  AlertCircle,
  CreditCard,
  Receipt,
  RefreshCw,
  Eye,
  EyeOff,
  DollarSign,
  Banknote,
  FileText,
  Calculator,
  ChevronRight,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import portalService from "../../services/portalService";

const AccountingDashboard = () => {
  const { user, currentMadrasa } = useAuth();
  const [financialOverview, setFinancialOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(false);

  const fetchFinancialData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await portalService.getFinancialOverview();
      setFinancialOverview(res?.data || null);
    } catch (err) {
      console.error("Failed to fetch accounting overview:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFinancialData();
  }, [fetchFinancialData]);

  const financial = financialOverview || {};
  const totalAmount =
    financial.totalAmount ?? financial.totalIncome ?? financial.totalRevenue ?? financial.balance ?? 0;
  const totalExpense =
    financial.totalExpense ?? financial.expense ?? financial.totalExpenses ?? 0;
  const dueAmount =
    financial.dueAmount ?? financial.totalDue ?? financial.pendingDues ?? financial.pendingDue ?? 0;
  const netBalance = Number(totalAmount) - Number(totalExpense);

  const formatMoney = (val) =>
    hideAmounts ? "৳ •••••" : `৳ ${Number(val || 0).toLocaleString()}`;

  const quickActions = [
    { label: "ফি আদায়", to: "/admin/accounting/fees/collect", icon: DollarSign, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { label: "মাসিক বেতন", to: "/admin/accounting/payroll/monthly", icon: Calculator, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { label: "নতুন ব্যয়", to: "/admin/inventory/purchase", icon: TrendingDown, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
    { label: "অন্যান্য আয়", to: "/admin/inventory/sales", icon: TrendingUp, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
    { label: "ফি টাইপ", to: "/admin/accounting/fees/type", icon: CreditCard, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "বেতন সেটআপ", to: "/admin/accounting/payroll/setup", icon: Banknote, tone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
    { label: "বকেয়া তালিকা", to: "/admin/accounting/report/due-fees", icon: AlertCircle, tone: "bg-orange-500/15 text-orange-700 dark:text-orange-300" },
    { label: "আয়-ব্যয় রিপোর্ট", to: "/admin/accounting/report/income-expense", icon: FileText, tone: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
  ];

  const reportLinks = [
    { title: "ফি কালেকশন রিপোর্ট", sub: "দৈনিক ও মাসিক ফি সংগ্রহ", to: "/admin/accounting/report/free-collection" },
    { title: "বকেয়া ফি রিপোর্ট", sub: "অপরিশোধিত শিক্ষার্থীদের তালিকা", to: "/admin/accounting/report/due-fees" },
    { title: "বেতন ও পে-রোল রিপোর্ট", sub: "শিক্ষক ও স্টাফ বেতনের হিসাব", to: "/admin/accounting/report/salary" },
    { title: "অ্যাকাউন্ট লেজার রিপোর্ট", sub: "খাতওয়ারি পূর্ণ হিসাব বিবরণী", to: "/admin/accounting/report/accounts" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Native Emerald Wallet Hero */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold text-[#FDE68A] mb-1 font-bangla">
              হিসাবরক্ষণ বিভাগ
            </span>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate font-bangla">
              {user?.name || "হিসাবরক্ষক"} • {currentMadrasa?.name || "মাদ্রাসা সেবা"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => fetchFinancialData(true)}
            disabled={refreshing}
            aria-label="Refresh Financial Overview"
            className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-white ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Balance Glass Card */}
        <div className="relative z-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <p className="text-[11px] text-emerald-100/80 font-bangla">নিট ক্যাশ ব্যালেন্স (আয় - ব্যয়)</p>
              {loading ? (
                <div className="h-7 w-32 bg-white/20 rounded-lg animate-pulse mt-1" />
              ) : (
                <p className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                  {formatMoney(netBalance)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setHideAmounts((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/12 border border-white/15 text-[11px] font-semibold text-emerald-50 active:scale-95 cursor-pointer font-bangla"
            >
              {hideAmounts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{hideAmounts ? "দেখুন" : "লুকান"}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15">
            <Link to="/admin/accounting/report/income-expense?type=Income" className="rounded-xl bg-white/8 hover:bg-white/15 p-2.5 transition-colors">
              <p className="text-[10px] text-emerald-200/80 font-bangla truncate">মোট আয়</p>
              <p className="text-xs sm:text-sm font-bold text-white mt-0.5 truncate">
                {loading ? "..." : formatMoney(totalAmount)}
              </p>
            </Link>
            <Link to="/admin/accounting/report/income-expense?type=Expense" className="rounded-xl bg-white/8 hover:bg-white/15 p-2.5 transition-colors">
              <p className="text-[10px] text-rose-200/90 font-bangla truncate">মোট ব্যয়</p>
              <p className="text-xs sm:text-sm font-bold text-rose-100 mt-0.5 truncate">
                {loading ? "..." : formatMoney(totalExpense)}
              </p>
            </Link>
            <Link to="/admin/accounting/report/due-fees" className="rounded-xl bg-white/8 p-2.5">
              <p className="text-[10px] text-amber-200/90 font-bangla truncate">মোট বকেয়া</p>
              <p className="text-xs sm:text-sm font-bold text-[#FDE68A] mt-0.5 truncate">
                {loading ? "..." : formatMoney(dueAmount)}
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Actions App Grid */}
      <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3.5 px-1">
          <Sparkles className="w-4 h-4 text-[#1C7D5A]" />
          <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">হিসাব ও লেনদেন</h2>
        </div>
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-background/80 border border-border/60 active:scale-95 transition-all text-center"
              >
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${act.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-fg-main leading-tight line-clamp-1 font-bangla">
                  {act.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Reports & Payroll Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-surface rounded-3xl p-4 sm:p-5 border border-border shadow-xs">
          <h3 className="text-base font-bold text-fg-main mb-3.5 font-bangla">আর্থিক রিপোর্ট সমূহ</h3>
          <div className="space-y-2.5">
            {reportLinks.map((rep, i) => (
              <Link
                key={i}
                to={rep.to}
                className="flex items-center justify-between p-3.5 bg-background border border-border rounded-2xl active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center shrink-0">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-fg-main text-sm truncate font-bangla">{rep.title}</h4>
                    <p className="text-[11px] text-fg-muted truncate font-bangla">{rep.sub}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-fg-muted shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <Link
            to="/admin/accounting/payroll/monthly"
            className="block bg-surface rounded-3xl p-5 border border-border shadow-xs active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl flex items-center justify-center text-indigo-600 shrink-0">
                <CreditCard className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-fg-main font-bangla">মাসিক বেতন প্রদান</h3>
                <p className="text-xs text-fg-muted font-bangla">শিক্ষক ও কর্মচারীদের বেতন প্রসেস করুন</p>
              </div>
            </div>
          </Link>

          <Link
            to="/admin/accounting/report/boarding-transport"
            className="block bg-gradient-to-br from-slate-900 to-[#123628] rounded-3xl p-5 text-white shadow-lg active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Boarding & Transport</p>
                <h4 className="text-base font-bold mt-1 font-bangla">বোর্ডিং ও পরিবহন হিসাব</h4>
                <p className="text-xs text-slate-300 mt-0.5 font-bangla">রিপোর্ট দেখতে ট্যাপ করুন</p>
              </div>
              <Wallet className="w-8 h-8 text-[#EAB33C] shrink-0" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AccountingDashboard;
