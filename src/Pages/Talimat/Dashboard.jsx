import { Link } from "react-router-dom";
import {
  GraduationCap,
  BookOpen,
  Calendar,
  Users,
  Clock,
  Bell,
  AlertCircle,
  FileText,
  PenTool,
  Award,
  Library,
  MessageSquare,
  ChevronRight,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const TalimatDashboard = () => {
  const { user, currentMadrasa } = useAuth();

  const quickActions = [
    { label: "ক্লাস রুটিন", to: "/admin/academic/schedule/class", icon: Calendar, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { label: "শিক্ষক রুটিন", to: "/admin/academic/schedule/teacher", icon: Clock, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { label: "পরীক্ষা সেটআপ", to: "/admin/exam/setup", icon: GraduationCap, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "নম্বর এন্ট্রি", to: "/teacher/exam/marks", icon: PenTool, tone: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
    { label: "হিফজ খাতা", to: "/admin/hifz/dashboard", icon: BookOpen, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
    { label: "ফলাফল কার্ড", to: "/admin/exam/marks/position", icon: Award, tone: "bg-orange-500/15 text-orange-700 dark:text-orange-300" },
    { label: "লাইব্রেরি", to: "/teacher/library", icon: Library, tone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
    { label: "বার্তা কেন্দ্র", to: "/teacher/message", icon: MessageSquare, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
  ];

  const kpiCards = [
    { label: "শিক্ষার্থী তালিকা", sub: "সকল শ্রেণি দেখুন", to: "/teacher/student/list", icon: Users, tone: "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600" },
    { label: "বিষয় ব্যবস্থাপনা", sub: "সাবজেক্ট ও সিলেবাস", to: "/admin/academic/subject", icon: BookOpen, tone: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600" },
    { label: "শিক্ষক নিয়োগ", sub: "শ্রেণি ও বিষয় বণ্টন", to: "/admin/academic/assign-teacher", icon: UserCheck, tone: "bg-amber-50 dark:bg-amber-950/30 text-amber-600" },
    { label: "ট্যাবুলেশন শিট", sub: "পরীক্ষার রিপোর্ট", to: "/admin/reports/exam", icon: FileText, tone: "bg-rose-50 dark:bg-rose-950/30 text-rose-600" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Native Emerald Hero Banner */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold text-[#FDE68A] mb-1.5 font-bangla">
              শিক্ষা সচিব (তালিমাত প্যানেল)
            </span>
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight truncate font-bangla">
              {user?.name || "তালিমাত বিভাগ"} • {currentMadrasa?.name || "মাদ্রাসা সেবা"}
            </h1>
            <p className="text-xs text-emerald-100/80 mt-0.5 font-bangla">
              ক্লাস রুটিন, পরীক্ষা, হিফজ ও শিক্ষা কার্যক্রম পরিচালনা করুন
            </p>
          </div>
          <Link
            to="/teacher/message"
            aria-label="Messages"
            className="w-10 h-10 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center shrink-0 active:scale-95 transition-all"
          >
            <Bell className="w-5 h-5 text-white" />
          </Link>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-3 border-t border-white/15">
          <Link
            to="/admin/exam/setup"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-[#EAB33C] text-[#123628] text-xs font-bold active:scale-98 transition-transform font-bangla"
          >
            <GraduationCap className="w-4 h-4" />
            <span>পরীক্ষা পরিচালনা</span>
          </Link>
          <Link
            to="/admin/hifz/dashboard"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white/12 border border-white/15 text-white text-xs font-semibold active:scale-98 transition-transform font-bangla"
          >
            <BookOpen className="w-4 h-4 text-[#EAB33C]" />
            <span>হিফজ ড্যাশবোর্ড</span>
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

      {/* 2x2 Bento Navigation Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Link
              key={idx}
              to={stat.to}
              className="bg-surface p-4 sm:p-5 rounded-2xl border border-border shadow-xs active:scale-[0.98] transition-all flex items-center justify-between gap-2 group"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-fg-main truncate font-bangla group-hover:text-[#1C7D5A] transition-colors">
                  {stat.label}
                </h3>
                <p className="text-[11px] text-fg-muted mt-0.5 truncate font-bangla">{stat.sub}</p>
              </div>
              <div className={`w-10 h-10 ${stat.tone} rounded-xl flex items-center justify-center shrink-0`}>
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Exam Action Banner */}
          <div className="bg-gradient-to-br from-slate-900 to-[#123628] rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold text-emerald-300 mb-2">
                <AlertCircle className="w-3.5 h-3.5" /> একাডেমিক কন্ট্রোল
              </div>
              <h2 className="text-lg font-bold font-bangla">পরীক্ষা ও হল ব্যবস্থাপনা</h2>
              <p className="text-xs text-slate-300 mt-0.5 font-bangla">
                পরীক্ষার হল বণ্টন, নম্বর এন্ট্রি ও রেজাল্ট শিট পরিচালনা করুন
              </p>
            </div>
            <Link
              to="/admin/exam/hall"
              className="shrink-0 px-5 py-2.5 bg-white text-[#123628] rounded-2xl font-bold text-xs text-center active:scale-95 transition-transform font-bangla"
            >
              হল ব্যবস্থাপনা
            </Link>
          </div>

          {/* Daily Schedule Shortcut List */}
          <div className="bg-surface rounded-3xl border border-border shadow-xs p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-fg-main font-bangla">ক্লাস ও রুটিন পরিচালনা</h3>
              <Link
                to="/admin/academic/schedule/class"
                className="text-xs font-bold text-[#1C7D5A] flex items-center gap-0.5 font-bangla"
              >
                পূর্ণ রুটিন <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="space-y-2.5">
              {[
                { title: "শ্রেণি অনুযায়ী ক্লাস রুটিন", sub: "সকল ক্লাসের পিরিয়ড দেখুন ও সাজান", to: "/admin/academic/schedule/class" },
                { title: "শিক্ষক অনুযায়ী রুটিন", sub: "শিক্ষকদের ক্লাস সময়সূচি চেক করুন", to: "/admin/academic/schedule/teacher" },
                { title: "উপস্থিতি ও শিক্ষার্থীর লগ", sub: "দৈনিক উপস্থিতির রিপোর্ট দেখুন", to: "/teacher/attendance/report" },
              ].map((item, i) => (
                <Link
                  key={i}
                  to={item.to}
                  className="flex items-center justify-between p-3.5 bg-background border border-border rounded-2xl active:scale-[0.99] transition-transform"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-fg-main truncate font-bangla">{item.title}</h4>
                    <p className="text-[11px] text-fg-muted truncate font-bangla">{item.sub}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-fg-muted shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Reports & Academic Shortcuts */}
        <div className="bg-surface rounded-3xl border border-border shadow-xs p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-fg-main mb-3 font-bangla">রিপোর্ট ও মূল্যায়ন</h3>
            <div className="space-y-2.5">
              {[
                { label: "ট্যাবুলেশন শিট ও ফলাফল", to: "/admin/reports/exam" },
                { label: "মেধাতালিকা ও পজিশন তৈরি", to: "/admin/exam/marks/position" },
                { label: "হিফজ মাসিক রিপোর্ট", to: "/admin/hifz/monthly-report" },
              ].map((task, i) => (
                <Link
                  key={i}
                  to={task.to}
                  className="flex items-center justify-between p-3.5 border border-border bg-background rounded-2xl active:scale-[0.99] transition-transform"
                >
                  <span className="text-xs font-bold text-fg-main font-bangla">{task.label}</span>
                  <ChevronRight className="w-4 h-4 text-fg-muted shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          <Link
            to="/teacher/academic/schedule"
            className="mt-4 w-full py-3 bg-[#123628] text-white rounded-2xl font-bold text-xs text-center active:scale-98 transition-transform block font-bangla"
          >
            আমার ব্যক্তিগত রুটিন দেখুন
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TalimatDashboard;
