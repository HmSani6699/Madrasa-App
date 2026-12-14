import { useState, useEffect, useCallback, useMemo } from "react";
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
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import teacherService from "../../services/teacherService";
import {
  TeacherHeroHeader,
  DayPillSelector,
  DAY_PILLS,
} from "../../components/Teacher/TeacherHeader";

const PERIOD_STATUS_BN = {
  ongoing: {
    label: "চলমান",
    cls: "bg-[#1C7D5A] text-white border-[#1C7D5A]",
  },
  finished: {
    label: "সম্পন্ন",
    cls: "bg-[#1C7D5A]/10 text-[#1C7D5A] border-[#1C7D5A]/25 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  upcoming: {
    label: "আসন্ন",
    cls: "bg-[#EAB33C]/15 text-[#9a6f0f] border-[#EAB33C]/40 dark:text-[#EAB33C]",
  },
};

const TeachersDashboard = () => {
  const { user, currentMadrasa } = useAuth();
  const [overview, setOverview] = useState(null);
  const [weeklyPeriods, setWeeklyPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const todayKey = useMemo(() => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[new Date().getDay()];
  }, []);

  const [selectedDay, setSelectedDay] = useState(todayKey);

  const fetchOverview = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const [overviewRes, scheduleRes] = await Promise.all([
        teacherService.getOverview(),
        teacherService.getSchedule().catch(() => null),
      ]);
      if (overviewRes?.success) {
        setOverview(overviewRes.data);
      }
      if (scheduleRes?.success) {
        setWeeklyPeriods(scheduleRes.data?.periods || []);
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

  const dayCounts = useMemo(() => {
    const counts = {};
    DAY_PILLS.forEach((d) => {
      counts[d.key] = 0;
    });
    weeklyPeriods.forEach((p) => {
      if (p.day) counts[p.day] = (counts[p.day] || 0) + 1;
    });
    return counts;
  }, [weeklyPeriods]);

  const displayedPeriods = useMemo(() => {
    if (selectedDay === todayKey && todaySchedule.length > 0) {
      return todaySchedule;
    }
    const dayFiltered = weeklyPeriods.filter((p) => p.day === selectedDay);
    if (dayFiltered.length > 0) {
      return dayFiltered.map((p) => ({
        id: p.id,
        subject: p.subjectName,
        className: p.className,
        sectionName: p.sectionName,
        startTime: p.startTime,
        endTime: p.endTime,
        roomNumber: p.roomNumber,
        status: selectedDay === todayKey ? "upcoming" : "upcoming",
      }));
    }
    return selectedDay === todayKey ? todaySchedule : [];
  }, [selectedDay, todayKey, todaySchedule, weeklyPeriods]);

  // Figma Home 2x3 + extended quick actions
  const quickActions = [
    {
      label: "সময়সূচি",
      to: "/teacher/academic/schedule",
      icon: CalendarDays,
      bg: "bg-[#1C7D5A]/10 text-[#1C7D5A]",
    },
    {
      label: "বেতন ও ভাতা",
      to: "/teacher/finance/salary",
      icon: Wallet,
      bg: "bg-[#EAB33C]/15 text-[#b58316]",
    },
    {
      label: "নম্বর এন্ট্রি",
      to: "/teacher/exam/marks",
      icon: GraduationCap,
      bg: "bg-[#28A175]/12 text-[#1C7D5A]",
    },
    {
      label: "শ্রেণি ও শিক্ষার্থী",
      to: "/teacher/student/list",
      icon: Users,
      bg: "bg-[#123628]/10 text-[#123628] dark:bg-emerald-500/20 dark:text-emerald-300",
    },
    {
      label: "নোটিশ বোর্ড",
      to: "/teacher/notice",
      icon: Bell,
      bg: "bg-[#EAB33C]/15 text-[#b58316]",
    },
    {
      label: "বাড়ির কাজ",
      to: "/teacher/homework/add",
      icon: BookOpen,
      bg: "bg-[#1C7D5A]/10 text-[#1C7D5A]",
    },
    {
      label: "দৈনিক হাজিরা",
      to: "/teacher/attendance/daily",
      icon: UserCheck,
      bg: "bg-[#28A175]/15 text-[#1C7D5A]",
    },
    {
      label: "হিফজ খাতা",
      to: "/teacher/hifz/dashboard",
      icon: FileSpreadsheet,
      bg: "bg-[#123628]/10 text-[#123628] dark:bg-emerald-500/20 dark:text-emerald-300",
    },
  ];

  const kpiCards = [
    {
      label: "নির্ধারিত ক্লাস",
      value: stats.assignedClasses ?? 0,
      sub: `আজ: ${stats.todayClassesCount ?? 0} পিরিয়ড`,
      icon: CalendarDays,
      to: "/teacher/academic/schedule",
    },
    {
      label: "নির্ধারিত বিষয়",
      value: stats.assignedSubjects ?? 0,
      sub: `বাড়ির কাজ: ${stats.activeHomeworkCount ?? 0}টি`,
      icon: BookOpen,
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
      to: "/teacher/student/list",
    },
    {
      label: "ছুটির আবেদন",
      value: stats.pendingLeavesCount ?? 0,
      sub: `বার্তা: ${stats.guardianMessagesCount ?? 0}টি`,
      icon: ClipboardList,
      to: "/teacher/student/leave",
    },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Figma Curved Emerald Hero Header */}
      <TeacherHeroHeader
        subtitle={`আসসালামু আলাইকুম • ${currentMadrasa?.name || "শিক্ষক ড্যাশবোর্ড"}`}
        title={displayName}
        description={
          teacher.employeeID
            ? `আইডি: ${teacher.employeeID} • ${new Date().toLocaleDateString("bn-BD", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}`
            : new Date().toLocaleDateString("bn-BD", {
                weekday: "long",
                day: "numeric",
                month: "short",
                year: "numeric",
              })
        }
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchOverview(true)}
              disabled={refreshing}
              aria-label="Refresh"
              className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-white ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <Link
              to="/teacher/notice"
              aria-label="Notices"
              className="relative w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 flex items-center justify-center active:scale-95 transition-all"
            >
              <Bell className="w-4 h-4 text-white" />
              {notices.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EAB33C]" />
              )}
            </Link>
            <Link
              to="/teacher/profile"
              className="w-11 h-11 rounded-2xl bg-white/15 border-2 border-[#EAB33C]/70 flex items-center justify-center overflow-hidden shrink-0 shadow-sm"
            >
              {avatarSrc ? (
                <img src={avatarSrc} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-7 h-7 text-[#EAB33C]" />
              )}
            </Link>
          </div>
        }
        bottomSlot={
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/teacher/attendance/daily"
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-extrabold shadow-sm active:scale-98 transition-all font-bangla"
            >
              <UserCheck className="w-4 h-4" />
              <span>আজকের হাজিরা নিন</span>
            </Link>
            <Link
              to="/teacher/student/leave"
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white/15 hover:bg-white/22 border border-white/20 text-white text-xs font-semibold active:scale-98 transition-all font-bangla"
            >
              <FileText className="w-4 h-4 text-[#EAB33C]" />
              <span>ছুটির আবেদন ({stats.pendingLeavesCount ?? 0})</span>
            </Link>
          </div>
        }
      />

      {/* Figma Quick Action Icon Grid */}
      <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)]">
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border/70 hover:border-[#1C7D5A]/40 active:scale-95 transition-all text-center group"
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${act.bg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-fg-main leading-tight line-clamp-1 font-bangla">
                  {act.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Compact KPI Row */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={idx}
              to={card.to}
              className="bg-surface border border-border rounded-2xl p-4 shadow-[0_4px_16px_rgba(18,54,40,0.03)] hover:border-[#1C7D5A]/40 active:scale-[0.98] transition-all flex items-center justify-between gap-2 group"
            >
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold text-fg-muted truncate font-bangla">
                  {card.label}
                </p>
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 dark:bg-slate-700 animate-pulse rounded mt-1" />
                ) : (
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#123628] dark:text-white mt-0.5 group-hover:text-[#1C7D5A] transition-colors">
                    {card.value}
                  </h3>
                )}
                <p className="text-[10px] sm:text-[11px] text-fg-muted mt-0.5 truncate font-bangla">
                  {card.sub}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Main Split Grid: Day-pill Timetable + Notices/Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Figma Day-Pill Timetable Card */}
          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white font-bangla">
                    ক্লাস সময়সূচি
                  </h2>
                  <p className="text-[11px] text-fg-muted font-bangla">
                    দিন নির্বাচন করে আপনার নির্ধারিত পিরিয়ড দেখুন
                  </p>
                </div>
              </div>
              <Link
                to="/teacher/academic/schedule"
                className="text-xs font-bold text-[#1C7D5A] hover:underline flex items-center gap-0.5 shrink-0 font-bangla"
              >
                পূর্ণ রুটিন <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Sat - Fri Day Pills */}
            <DayPillSelector
              selectedDay={selectedDay}
              onSelect={setSelectedDay}
              counts={dayCounts}
            />

            {loading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#1C7D5A]" />
              </div>
            ) : displayedPeriods.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#F8FAF9] dark:bg-background border border-dashed border-border space-y-1.5 px-4">
                <p className="text-xs font-semibold text-fg-main font-bangla">
                  এই দিনে কোনো ক্লাস নির্ধারিত নেই।
                </p>
                <p className="text-[11px] text-fg-muted font-bangla">
                  অন্য দিন নির্বাচন করুন অথবা পূর্ণ রুটিন দেখুন।
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {displayedPeriods.map((item, idx) => {
                  const statusMeta = PERIOD_STATUS_BN[item.status] || PERIOD_STATUS_BN.upcoming;
                  return (
                    <div
                      key={item.id || idx}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        item.status === "ongoing"
                          ? "bg-[#1C7D5A]/8 border-[#1C7D5A]/40"
                          : "bg-[#F8FAF9] dark:bg-background border-border"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="px-2.5 py-2 rounded-xl bg-surface border border-border text-center shrink-0 min-w-[78px]">
                          <p className="text-xs font-extrabold text-[#1C7D5A]">{item.startTime}</p>
                          <p className="text-[10px] text-fg-muted">{item.endTime}</p>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-[#123628] dark:text-white truncate">
                            {item.subject}
                          </h4>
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

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-[10px] font-bold text-fg-muted">
                          পিরিয়ড {idx + 1}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Homework Summary */}
          {recentHomework.length > 0 && (
            <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-[#123628] dark:text-white font-bangla">
                  সাম্প্রতিক বাড়ির কাজ
                </h2>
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
                    className="p-3 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border flex items-start justify-between gap-2 active:scale-[0.99] transition-transform"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-fg-main truncate">{hw.title}</p>
                      <p className="text-[11px] text-fg-muted mt-0.5 truncate">
                        {hw.className} • {hw.subjectName}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-[#1C7D5A] bg-[#1C7D5A]/10 px-2 py-0.5 rounded-full shrink-0">
                      {hw.dueDate ? new Date(hw.dueDate).toLocaleDateString("bn-BD") : "—"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Notices & Guardian Messages */}
        <div className="space-y-5">
          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#EAB33C]" />
                <h2 className="text-base font-bold text-[#123628] dark:text-white font-bangla">
                  নোটিশ বোর্ড
                </h2>
              </div>
              <Link to="/teacher/notice" className="text-xs font-bold text-[#1C7D5A] hover:underline font-bangla">
                সব দেখুন
              </Link>
            </div>

            {notices.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#F8FAF9] dark:bg-background border border-dashed border-border text-xs text-fg-muted font-bangla">
                নতুন কোনো নোটিশ নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {notices.map((n) => (
                  <Link
                    key={n.id}
                    to="/teacher/notice"
                    className="block p-3 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border hover:border-[#1C7D5A]/40 space-y-1 active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A]">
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

          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#1C7D5A]" />
                <h2 className="text-base font-bold text-[#123628] dark:text-white font-bangla">
                  অভিভাবক বার্তা
                </h2>
              </div>
              <Link to="/teacher/message" className="text-xs font-bold text-[#1C7D5A] hover:underline font-bangla">
                সব দেখুন
              </Link>
            </div>

            {recentMessages.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#F8FAF9] dark:bg-background border border-dashed border-border text-xs text-fg-muted font-bangla">
                অভিভাবকদের কাছ থেকে নতুন কোনো বার্তা নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentMessages.slice(0, 3).map((m) => (
                  <Link
                    key={m.id}
                    to="/teacher/message"
                    className="block p-3 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border hover:border-[#1C7D5A]/40 active:scale-[0.99] transition-all space-y-1"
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
