import { useState, useEffect } from "react";
import {
  Users,
  GraduationCap,
  Wallet,
  TrendingDown,
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  Bell,
  RefreshCw,
  Eye,
  EyeOff,
  UserPlus,
  ClipboardCheck,
  BookOpen,
  UtensilsCrossed,
  MessageSquare,
  Edit3,
  FileWarning,
  ChevronRight,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import RecentAdmissions from "../../components/RecentAdmissions";
import ClassDistributionCard from "../../components/ClassDistributionCard";
import AttendanceOverviewSection from "../../components/Dashboard/AttendanceOverviewSection";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import portalService from "../../services/portalService";
import axiosInstance from "../../api/axiosInstance";
import endpoints from "../../api/endpoints";

const AdminDashboard = () => {
  const { user, currentMadrasa } = useAuth();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    studentStats: null,
    financialOverview: null,
    attendanceRecords: [],
  });

  const sub = currentMadrasa?.subscription || {};
  const nextBillingDate = sub.nextBillingDate;
  const status = currentMadrasa?.status || "Active";

  let daysLeft = null;
  let showBillingWarning = false;

  if (nextBillingDate && status === "Active") {
    const dueDate = new Date(nextBillingDate);
    const today = new Date();
    dueDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffTime = dueDate - today;
    daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (daysLeft >= 0 && daysLeft <= 5) {
      showBillingWarning = true;
    }
  }

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const todayISO = new Date().toISOString().split("T")[0];
      const [studentRes, financeRes, attendanceRes] = await Promise.allSettled([
        portalService.getStudentStats(),
        portalService.getFinancialOverview(),
        axiosInstance.get(endpoints.teacher.attendanceReport, {
          params: { type: "Student", date: todayISO },
        }),
      ]);
      setDashboardData({
        studentStats: studentRes.status === "fulfilled" ? studentRes.value?.data : null,
        financialOverview: financeRes.status === "fulfilled" ? financeRes.value?.data : null,
        attendanceRecords:
          attendanceRes.status === "fulfilled" && Array.isArray(attendanceRes.value?.data?.data)
            ? attendanceRes.value.data.data
            : [],
      });
    } catch (err) {
      console.error("Failed to fetch dashboard data", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const classDistribution = (dashboardData.studentStats?.classDistribution || []).map((item) => ({
    name: item.className || item.name || item.class || "Class",
    count: item.studentCount || item.count || item.students || 0,
  }));

  const financial = dashboardData.financialOverview || {};
  const totalAmount =
    financial.totalAmount ?? financial.totalIncome ?? financial.totalRevenue ?? financial.balance ?? 0;
  const totalExpense =
    financial.totalExpense ?? financial.expense ?? financial.totalExpenses ?? 0;
  const dueAmount =
    financial.dueAmount ?? financial.totalDue ?? financial.pendingDues ?? financial.pendingDue ?? 0;
  const netBalance = Number(totalAmount) - Number(totalExpense);

  const formatMoney = (val) =>
    hideAmounts ? "৳ •••••" : `৳ ${Number(val || 0).toLocaleString()}`;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "সুপ্রভাত";
    if (hour < 17) return "শুভ অপরাহ্ণ";
    return "শুভ সন্ধ্যা";
  };

  const todayFormatted = new Date().toLocaleDateString(
    i18n?.language?.startsWith("en") ? "en-US" : "bn-BD",
    { weekday: "short", day: "numeric", month: "short", year: "numeric" }
  );

  const quickActions = [
    {
      label: "নতুন ভর্তি",
      path: "/admin/admission/create",
      icon: UserPlus,
      iconBg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "ছাত্র হাজিরা",
      path: "/admin/attendance/student",
      icon: ClipboardCheck,
      iconBg: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    },
    {
      label: "ফি আদায়",
      path: "/admin/accounting/fees/collect",
      icon: Wallet,
      iconBg: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    },
    {
      label: "হিফজ খাতা",
      path: "/admin/hifz/daily-entry",
      icon: BookOpen,
      iconBg: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
    },
    {
      label: "বোর্ডিং",
      path: "/admin/boarding/roster",
      icon: UtensilsCrossed,
      iconBg: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
    },
    {
      label: "SMS পোর্টাল",
      path: "/admin/sms-portal",
      icon: MessageSquare,
      iconBg: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
    },
    {
      label: "নম্বর এন্ট্রি",
      path: "/admin/exam/marks/entry",
      icon: Edit3,
      iconBg: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
    },
    {
      label: "বকেয়া তালিকা",
      path: "/admin/accounting/report/due-fees",
      icon: FileWarning,
      iconBg: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    },
  ];

  const stats = [
    {
      title: t("dashboard.total_students", "মোট শিক্ষার্থী"),
      value: Number(dashboardData.studentStats?.totalStudents ?? 0).toLocaleString(),
      icon: Users,
      color: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-50 dark:bg-sky-900/30",
      link: "/admin/student/list",
    },
    {
      title: t("dashboard.total_staff", "মোট শিক্ষক ও স্টাফ"),
      value: Number(dashboardData.studentStats?.totalStaff ?? 0).toLocaleString(),
      icon: GraduationCap,
      color: "text-violet-600 dark:text-violet-400",
      bg: "bg-violet-50 dark:bg-violet-900/30",
      link: "/admin/employee/list",
    },
    {
      title: t("dashboard.total_subjects", "মোট বিষয়"),
      value: Number(dashboardData.studentStats?.totalSubjects ?? 0).toLocaleString(),
      icon: CalendarCheck,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-900/30",
      link: "/admin/academic/class-subject",
    },
    {
      title: t("dashboard.total_amount", "মোট আয়"),
      value: formatMoney(totalAmount),
      icon: Wallet,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-900/30",
      link: "/admin/accounting/report/income-expense?type=Income",
      hideOnMobileHero: true,
    },
    {
      title: t("dashboard.expense", "মোট ব্যয়"),
      value: formatMoney(totalExpense),
      icon: TrendingDown,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-900/30",
      link: "/admin/accounting/report/income-expense?type=Expense",
      hideOnMobileHero: true,
    },
    {
      title: t("dashboard.due_amount", "মোট বকেয়া"),
      value: formatMoney(dueAmount),
      icon: AlertCircle,
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-50 dark:bg-orange-900/30",
      link: "/admin/accounting/report/due-fees",
      hideOnMobileHero: true,
    },
  ];

  const notices = [
    { id: 1, title: "শিক্ষক ও স্টাফ মিটিং", date: "আজ, দুপুর ২:০০", type: "জরুরি", tone: "bg-rose-50 text-rose-600 border-rose-100" },
    { id: 2, title: "পরীক্ষার সময়সূচি প্রকাশিত হয়েছে", date: "গতকাল", type: "একাডেমিক", tone: "bg-emerald-50 text-emerald-700 border-emerald-100" },
    { id: 3, title: "আসন্ন ছুটির নোটিশ", date: "২ দিন আগে", type: "সাধারণ", tone: "bg-slate-100 text-slate-600 border-slate-200" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* 1. Native App-Style Emerald Hero & Wallet Card */}
      <section className="relative rounded-b-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] text-white p-5 sm:p-6 shadow-xl shadow-emerald-950/15 overflow-hidden">
        {/* Soft decorative glow */}
        <div className="absolute -top-16 -right-12 w-48 h-48 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-12 w-44 h-44 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />
        <div className="absolute -right-12 -top-14 w-52 h-52 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute right-24 -bottom-20 w-40 h-40 rounded-full bg-[#EAB33C]/15 pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-32 h-32 rounded-full bg-white/5 pointer-events-none" />


        {/* Top User & Madrasa Identity Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white/15 border border-white/20 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
              <img
                src={currentMadrasa?.logo || "/applogo.png"}
                alt={currentMadrasa?.name || "Madrasa Sheba"}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100/80 font-bangla truncate">
                {/* {getGreeting()}, */}
                {user?.name || "মুহতামিম"} • {todayFormatted}
              </p>
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate font-bangla">
                {currentMadrasa?.name || "মাদ্রাসা সেবা প্যানেল"}
              </h1>
            </div>
          </div>

          {/* <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
              aria-label="Refresh Dashboard"
              className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-white ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <Link
              to="/admin/events"
              aria-label="Notices and Events"
              className="relative w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-all active:scale-95"
            >
              <Bell className="w-4 h-4 text-white" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EAB33C] ring-2 ring-[#0f3d2e]" />
            </Link>
          </div> */}
        </div>

        {/* Wallet / Financial Command Card inside Hero */}
        <div className="relative z-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <p className="text-[11px] text-emerald-100/80 font-medium font-bangla">
                নিট ক্যাশ ব্যালেন্স (আয় - ব্যয়)
              </p>
              {loading ? (
                <div className="h-7 w-32 bg-white/20 rounded-lg animate-pulse mt-1" />
              ) : (
                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
                  {formatMoney(netBalance)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setHideAmounts((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-emerald-50 transition-all active:scale-95 cursor-pointer font-bangla"
            >
              {hideAmounts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{hideAmounts ? "দেখুন" : "লুকান"}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15">
            <Link
              to="/admin/accounting/report/income-expense?type=Income"
              className="rounded-xl bg-white/8 hover:bg-white/15 p-2.5 transition-colors active:scale-98"
            >
              <p className="text-[10px] text-emerald-200/80 font-bangla truncate">মোট আয়</p>
              <p className="text-xs sm:text-sm font-bold text-white mt-0.5 truncate">
                {loading ? "..." : formatMoney(totalAmount)}
              </p>
            </Link>
            <Link
              to="/admin/accounting/report/income-expense?type=Expense"
              className="rounded-xl bg-white/8 hover:bg-white/15 p-2.5 transition-colors active:scale-98"
            >
              <p className="text-[10px] text-rose-200/90 font-bangla truncate">মোট ব্যয়</p>
              <p className="text-xs sm:text-sm font-bold text-rose-100 mt-0.5 truncate">
                {loading ? "..." : formatMoney(totalExpense)}
              </p>
            </Link>
            <Link
              to="/admin/accounting/report/due-fees"
              className="rounded-xl bg-white/8 hover:bg-white/15 p-2.5 transition-colors active:scale-98"
            >
              <p className="text-[10px] text-amber-200/90 font-bangla truncate">মোট বকেয়া</p>
              <p className="text-xs sm:text-sm font-bold text-[#FDE68A] mt-0.5 truncate">
                {loading ? "..." : formatMoney(dueAmount)}
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Subscription Expiring Warning */}
      {showBillingWarning && (
        <Link
          to="/admin/settings/subscription"
          className="block bg-gradient-to-r from-amber-500 to-orange-600 text-white p-4 rounded-2xl shadow-lg shadow-orange-500/15 border border-orange-400/30 active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 bg-white/15 rounded-xl shrink-0">
                <Bell className="w-5 h-5 text-white animate-bounce" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm font-bangla truncate">
                  সাবস্ক্রিপশন মেয়াদ শেষ হতে আর {daysLeft} দিন বাকি!
                </p>
                <p className="text-[11px] text-white/90 mt-0.5 font-bangla">
                  Due: {new Date(nextBillingDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })} • রিনিউ করতে ট্যাপ করুন
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 shrink-0 text-white/80" />
          </div>
        </Link>
      )}

      {/* 2. App-Style Quick Actions Grid */}
      <section className="bg-surface rounded-3xl mx-4 border border-border p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3.5 px-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1C7D5A]" />
            <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">
              দ্রুত কাজ (Quick Actions)
            </h2>
          </div>
          <span className="text-[11px] font-medium text-fg-muted font-bangla">
            এক ট্যাপে ওপেন করুন
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.path}
                to={action.path}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-background/80 hover:bg-[#1C7D5A]/5 border border-border/60 active:scale-95 transition-all text-center group"
              >
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${action.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-fg-main leading-tight line-clamp-1 font-bangla">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Key Academic & Campus Stats (Compact 3-col on mobile for Campus, full 3-col on desktop) */}
      <section className="grid grid-cols-3 md:grid-cols-3 gap-2.5 sm:gap-4 mx-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link
              key={index}
              to={stat.link}
              className={`${stat.hideOnMobileHero ? "hidden md:flex" : "flex"} bg-surface p-3.5 sm:p-5 rounded-2xl border border-border shadow-xs hover:shadow-md active:scale-[0.98] transition-all flex-col justify-between gap-2 group`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`p-2 sm:p-2.5 rounded-xl ${stat.bg} ${stat.color} shrink-0`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-fg-muted/40 group-hover:text-primary transition-colors hidden sm:block" />
              </div>
              <div className="min-w-0">
                {loading ? (
                  <div className="h-6 sm:h-8 w-14 rounded-md bg-slate-200 dark:bg-slate-700 animate-pulse mb-1" />
                ) : (
                  <h3 className="text-lg sm:text-2xl font-extrabold text-fg-main tracking-tight truncate">
                    {stat.value}
                  </h3>
                )}
                <p className="text-[11px] sm:text-xs font-medium text-fg-muted truncate font-bangla">
                  {stat.title}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* 3.5. Student & Attendance Report Section (শিক্ষার্থী ও হাজিরা) */}
      <AttendanceOverviewSection
        studentStats={dashboardData.studentStats}
        attendanceRecords={dashboardData.attendanceRecords}
        loading={loading}
      />

      {/* 4. Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Left Column (Main) */}
        <div className="xl:col-span-2 space-y-4">
          {/* Student Distribution Overview */}
          <ClassDistributionCard
            data={classDistribution}
            totalStudents={dashboardData.studentStats?.totalStudents || 0}
            loading={loading}
          />

          {/* Recent Admissions (App List on Mobile, Table on Desktop) */}
          <RecentAdmissions />
        </div>

        {/* Right Column (Notices & Upcoming Event) */}
        <div className="space-y-4 mx-4">
          {/* Notice Board */}
          <div className="bg-surface rounded-3xl border border-border shadow-xs p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-fg-main font-bangla">
                {t("dashboard.notice_board", "নোটিশ বোর্ড")}
              </h2>
              <Link
                to="/admin/events"
                className="text-xs font-semibold text-[#1C7D5A] hover:underline flex items-center gap-0.5 font-bangla"
              >
                <span>সব দেখুন</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {notices.map((notice) => (
                <Link
                  key={notice.id}
                  to="/admin/events"
                  className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-background/70 hover:bg-[#1C7D5A]/5 border border-border/60 active:scale-[0.99] transition-all group"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-fg-main group-hover:text-primary transition-colors truncate font-bangla">
                      {notice.title}
                    </h4>
                    <p className="text-xs text-fg-muted mt-0.5 font-bangla">{notice.date}</p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 text-[10px] font-bold rounded-full border font-bangla ${notice.tone}`}
                  >
                    {notice.type}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming Event Card */}
          <div className="bg-gradient-to-br from-slate-900 to-[#123628] rounded-3xl p-5 text-white shadow-lg flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-emerald-300 text-[11px] font-bold uppercase tracking-wider mb-1">
                <CalendarDays className="w-3.5 h-3.5" />
                <span>{t("dashboard.upcoming", "আসন্ন ইভেন্ট")}</span>
              </div>
              <p className="font-bold text-base truncate font-bangla">বার্ষিক পুরস্কার বিতরণী ও ক্রীড়া</p>
              <p className="text-xs text-slate-300 mt-1 font-bangla">
                ইভেন্ট ম্যানেজার থেকে সকল ইভেন্ট দেখুন ও পরিচালনা করুন
              </p>
            </div>
            <Link
              to="/admin/events"
              className="shrink-0 px-4 py-2.5 bg-white text-[#123628] text-xs font-bold rounded-2xl hover:bg-emerald-50 active:scale-95 transition-all font-bangla"
            >
              খুলুন
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
