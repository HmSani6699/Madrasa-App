import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  Clock,
  Bell,
  ChevronRight,
  LayoutGrid,
  UserCheck,
  GraduationCap,
  CalendarDays,
  FileSpreadsheet,
  MessageSquare,
  Wallet,
  UserCircle,
  ClipboardList,
  Loader2,
  MapPin,
  FileText,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import teacherService from "../../services/teacherService";

const DAY_LABELS_BN = {
  Saturday: "শনিবার",
  Sunday: "রবিবার",
  Monday: "সোমবার",
  Tuesday: "মঙ্গলবার",
  Wednesday: "বুধবার",
  Thursday: "বৃহস্পতিবার",
  Friday: "শুক্রবার",
};

const PERIOD_STATUS_BN = {
  ongoing: {
    label: "চলমান",
    cls: "bg-[#1C7D5A] text-white border-[#1C7D5A]",
  },
  finished: {
    label: "সম্পন্ন",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
  upcoming: {
    label: "আসন্ন",
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
};

const TeachersDashboard = () => {
  const { user, currentMadrasa } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOverview = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await teacherService.getOverview();
      if (res?.success) {
        setOverview(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch teacher overview:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const teacher = overview?.teacher || {};
  const stats = overview?.stats || {};
  const todaySchedule = overview?.todaySchedule || [];
  const todayAtt = overview?.todayAttendanceSummary || {};
  const recentHomework = overview?.recentHomework || [];
  const recentMessages = overview?.recentMessages || [];
  const notices = overview?.notices || [];

  const displayName = teacher.name || user?.name || "সম্মানিত শিক্ষক";
  const avatarSrc = teacher.photo || user?.avatar || "";
  const todayBn = DAY_LABELS_BN[overview?.todayDayName] || "আজ";

  const kpiCards = [
    {
      label: "নির্ধারিত ক্লাস",
      value: stats.assignedClasses ?? 0,
      sub: `আজ: ${stats.todayClassesCount ?? 0} পিরিয়ড`,
      icon: CalendarDays,
      cls: "text-[#1C7D5A] bg-[#e8f5f0] dark:bg-[#1C7D5A]/20",
      to: "/teacher/academic/schedule",
    },
    {
      label: "নির্ধারিত বিষয়",
      value: stats.assignedSubjects ?? 0,
      sub: `বাড়ির কাজ: ${stats.activeHomeworkCount ?? 0}টি`,
      icon: BookOpen,
      cls: "text-amber-600 bg-amber-50 dark:bg-amber-950/30",
      to: "/teacher/academic/subjects",
    },
    {
      label: "আমার শিক্ষার্থী",
      value: stats.myStudents ?? 0,
      sub:
        todayAtt.markedCount > 0
          ? `উপস্থিত: ${todayAtt.present || 0} জন`
          : "হাজিরা বাকি",
      icon: Users,
      cls: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30",
      to: "/teacher/student/list",
    },
    {
      label: "ছুটির আবেদন",
      value: stats.pendingLeavesCount ?? 0,
      sub: `বার্তা: ${stats.guardianMessagesCount ?? 0}টি`,
      icon: ClipboardList,
      cls: "text-sky-600 bg-sky-50 dark:bg-sky-950/30",
      to: "/teacher/student/leave",
    },
  ];

  const quickActions = [
    { label: "দৈনিক হাজিরা", to: "/teacher/attendance/daily", icon: UserCheck, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { label: "বাড়ির কাজ", to: "/teacher/homework/add", icon: BookOpen, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { label: "নম্বর এন্ট্রি", to: "/teacher/exam/marks", icon: GraduationCap, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "হিফজ খাতা", to: "/teacher/hifz/dashboard", icon: FileSpreadsheet, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
    { label: "ছুটির আবেদন", to: "/teacher/student/leave", icon: FileText, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
    { label: "অভিভাবক বার্তা", to: "/teacher/message", icon: MessageSquare, tone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
    { label: "আমার রুটিন", to: "/teacher/academic/schedule", icon: Clock, tone: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
    { label: "আমার বেতন", to: "/teacher/finance/salary", icon: Wallet, tone: "bg-orange-500/15 text-orange-700 dark:text-orange-300" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Native App Emerald Hero Header */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center overflow-hidden shrink-0">
              {avatarSrc ? (
                <img src={avatarSrc} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-7 h-7 text-[#EAB33C]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100/80 truncate font-bangla">
                আসসালামু আলাইকুম • {currentMadrasa?.name || "শিক্ষক প্যানেল"}
              </p>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate font-bangla">
                {displayName}
              </h1>
              <p className="text-[11px] text-emerald-100/75 truncate font-bangla">
                আজ {todayBn} • {new Date().toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}
                {teacher.employeeID ? ` • ID: ${teacher.employeeID}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchOverview(true)}
              disabled={refreshing}
              aria-label="Refresh Overview"
              className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-white ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <Link
              to="/teacher/notice"
              aria-label="Notices"
              className="relative w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center active:scale-95 transition-all"
            >
              <Bell className="w-4 h-4 text-white" />
              {notices.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EAB33C]" />
              )}
            </Link>
          </div>
        </div>

        {/* Hero Quick CTA Row */}
        <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-3 border-t border-white/15">
          <Link
            to="/teacher/attendance/daily"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-bold active:scale-98 transition-all font-bangla"
          >
            <UserCheck className="w-4 h-4" />
            <span>আজকের হাজিরা নিন</span>
          </Link>
          <Link
            to="/teacher/profile"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold active:scale-98 transition-all font-bangla"
          >
            <UserCircle className="w-4 h-4 text-[#EAB33C]" />
            <span>আমার প্রোফাইল</span>
          </Link>
        </div>
      </section>

      {/* Quick Actions App Grid */}
      <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3.5 px-1">
          <Sparkles className="w-4 h-4 text-[#1C7D5A]" />
          <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">দ্রুত কার্যক্রম</h2>
        </div>
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-background/80 border border-border/60 active:scale-95 transition-all text-center group"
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

      {/* 2x2 Compact Bento KPI Cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={idx}
              to={card.to}
              className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#1C7D5A]/40 active:scale-[0.98] transition-all flex items-center justify-between gap-2 group"
            >
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold text-fg-muted truncate font-bangla">
                  {card.label}
                </p>
                {loading ? (
                  <div className="h-7 w-14 bg-slate-200 dark:bg-slate-700 animate-pulse rounded mt-1" />
                ) : (
                  <h3 className="text-xl sm:text-2xl font-extrabold text-fg-main mt-0.5 group-hover:text-[#1C7D5A] transition-colors">
                    {card.value}
                  </h3>
                )}
                <p className="text-[10px] sm:text-[11px] text-fg-muted mt-0.5 truncate font-bangla">
                  {card.sub}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl ${card.cls} shrink-0`}>
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Today's Class Schedule */}
          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-fg-main truncate font-bangla">
                    আজকের ক্লাস রুটিন ({todayBn})
                  </h2>
                  <p className="text-[11px] text-fg-muted truncate font-bangla">
                    আপনার নির্ধারিত পিরিয়ড ও শ্রেণিকক্ষ
                  </p>
                </div>
              </div>
              <Link
                to="/teacher/academic/schedule"
                className="text-xs font-bold text-[#1C7D5A] hover:underline flex items-center gap-0.5 shrink-0 font-bangla"
              >
                সব রুটিন <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#1C7D5A]" />
              </div>
            ) : todaySchedule.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-background border border-dashed border-border space-y-1.5 px-4">
                <p className="text-xs font-semibold text-fg-main font-bangla">
                  আজকের জন্য কোনো ক্লাস রুটিন নির্ধারিত নেই।
                </p>
                <p className="text-[11px] text-fg-muted font-bangla">
                  সাপ্তাহিক রুটিন দেখতে &ldquo;সব রুটিন&rdquo;-এ ট্যাপ করুন।
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todaySchedule.map((item, idx) => {
                  const statusMeta = PERIOD_STATUS_BN[item.status] || PERIOD_STATUS_BN.upcoming;
                  return (
                    <div
                      key={item.id || idx}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        item.status === "ongoing"
                          ? "bg-[#e8f5f0]/70 dark:bg-[#1C7D5A]/15 border-[#1C7D5A]/40"
                          : "bg-background border-border"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="px-2.5 py-1.5 rounded-xl bg-surface border border-border text-center shrink-0 min-w-[76px]">
                          <p className="text-xs font-bold text-[#1C7D5A]">{item.startTime}</p>
                          <p className="text-[10px] text-fg-muted">{item.endTime}</p>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-fg-main truncate">{item.subject}</h4>
                          <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-fg-muted mt-0.5">
                            <span className="flex items-center gap-1 font-medium">
                              <LayoutGrid className="w-3 h-3 text-[#1C7D5A]" />
                              {item.className}
                              {item.sectionName ? ` (${item.sectionName})` : ""}
                            </span>
                            {item.roomNumber && (
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-[#EAB33C]" />
                                কক্ষ {item.roomNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.cls}`}>
                          {statusMeta.label}
                        </span>
                        <Link
                          to="/teacher/attendance/daily"
                          className="px-2.5 py-1 rounded-lg bg-surface border border-border text-[11px] font-bold text-fg-main active:scale-95"
                        >
                          হাজিরা
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Homework Summary */}
          {recentHomework.length > 0 && (
            <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-fg-main font-bangla">সাম্প্রতিক বাড়ির কাজ</h2>
                <Link
                  to="/teacher/homework/evaluation"
                  className="text-xs font-bold text-[#1C7D5A] hover:underline flex items-center gap-0.5 font-bangla"
                >
                  সব দেখুন <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recentHomework.slice(0, 4).map((hw) => (
                  <Link
                    key={hw.id}
                    to="/teacher/homework/evaluation"
                    className="p-3 rounded-2xl bg-background border border-border flex items-start justify-between gap-2 active:scale-[0.99] transition-transform"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-fg-main truncate">{hw.title}</p>
                      <p className="text-[11px] text-fg-muted mt-0.5 truncate">
                        {hw.className} • {hw.subjectName}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#1C7D5A] bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 px-2 py-0.5 rounded-full shrink-0">
                      {hw.dueDate ? new Date(hw.dueDate).toLocaleDateString("bn-BD") : "—"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (Notices + Guardian Messages) */}
        <div className="space-y-5">
          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#EAB33C]" />
                  <h2 className="text-base font-bold text-fg-main font-bangla">নোটিশ বোর্ড</h2>
                </div>
                <Link to="/teacher/notice" className="text-xs font-bold text-[#1C7D5A] hover:underline font-bangla">
                  সব দেখুন
                </Link>
              </div>

              {notices.length === 0 ? (
                <div className="py-8 text-center rounded-2xl bg-background border border-dashed border-border text-xs text-fg-muted font-bangla">
                  নতুন কোনো নোটিশ নেই।
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notices.map((n) => (
                    <Link
                      key={n.id}
                      to="/teacher/notice"
                      className="block p-3 rounded-2xl bg-background border border-border space-y-1 active:scale-[0.99] transition-transform"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e8f5f0] text-[#1C7D5A]">
                          {n.type === "Exam" ? "পরীক্ষা" : "বিজ্ঞপ্তি"}
                        </span>
                        <span className="text-[10px] text-fg-muted">
                          {n.date ? new Date(n.date).toLocaleDateString("bn-BD") : ""}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-fg-main line-clamp-1">{n.title}</p>
                      {n.summary && (
                        <p className="text-[11px] text-fg-muted line-clamp-2">{n.summary}</p>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#1C7D5A]" />
                <h2 className="text-base font-bold text-fg-main font-bangla">অভিভাবক বার্তা</h2>
              </div>
              <Link to="/teacher/message" className="text-xs font-bold text-[#1C7D5A] hover:underline font-bangla">
                সব দেখুন
              </Link>
            </div>

            {recentMessages.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-background border border-dashed border-border text-xs text-fg-muted font-bangla">
                অভিভাবকদের কাছ থেকে নতুন কোনো বার্তা নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentMessages.slice(0, 3).map((m) => (
                  <Link
                    key={m.id}
                    to="/teacher/message"
                    className="block p-3 rounded-2xl bg-background border border-border hover:border-[#1C7D5A]/40 active:scale-[0.99] transition-all space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-fg-main truncate">{m.guardianName}</span>
                      <span className="text-[10px] text-fg-muted shrink-0">
                        {m.created_at ? new Date(m.created_at).toLocaleDateString("bn-BD") : ""}
                      </span>
                    </div>
                    {m.studentName && (
                      <p className="text-[10px] font-semibold text-[#1C7D5A]">
                        শিক্ষার্থী: {m.studentName}
                      </p>
                    )}
                    <p className="text-[11px] text-fg-muted line-clamp-2">{m.message}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeachersDashboard;
