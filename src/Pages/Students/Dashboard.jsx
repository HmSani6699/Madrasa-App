import {
  Calendar,
  Clock,
  BookOpen,
  Trophy,
  Target,
  Bell,
  MapPin,
  ChevronRight,
  User,
  Sparkles,
  Library,
  MessageSquare,
  FileText,
  PenTool,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const StudentDashboard = () => {
  const { user, currentMadrasa } = useAuth();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "সুপ্রভাত";
    if (hour < 17) return "শুভ অপরাহ্ণ";
    return "শুভ সন্ধ্যা";
  };

  const displayName = user?.name || "সম্মানিত শিক্ষার্থী";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const quickActions = [
    { label: "ক্লাস রুটিন", to: "/student/academic/schedule", icon: Calendar, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { label: "বাড়ির কাজ", to: "/student/homework/pending", icon: PenTool, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { label: "হিফজ খাতা", to: "/student/hifz", icon: BookOpen, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
    { label: "ফলাফল", to: "/student/exam/results", icon: Trophy, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "পরীক্ষা সূচি", to: "/student/exam/schedule", icon: Target, tone: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
    { label: "লাইব্রেরি", to: "/student/library", icon: Library, tone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
    { label: "ই-বুকস", to: "/student/ebooks", icon: FileText, tone: "bg-orange-500/15 text-orange-700 dark:text-orange-300" },
    { label: "নোটিশ", to: "/student/notice", icon: Bell, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
  ];

  const timeline = [
    { time: "০৮:৩০ AM", title: "আল-কুরআন ও তাজভীদ", type: "একাডেমিক", location: "হল ০১", active: true },
    { time: "১০:১৫ AM", title: "আরবি ব্যাকরণ (নাহু-সরফ)", type: "ভাষা", location: "কক্ষ ১০৫", active: false },
    { time: "১২:০০ PM", title: "ফিকহ ও সুন্নাহ", type: "শরীয়াহ", location: "মূল কক্ষ", active: false },
    { time: "০২:৩০ PM", title: "সাপ্তাহিক দরস ও আলোচনা", type: "কার্যক্রম", location: "অডিটোরিয়াম", active: false },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Native Emerald Student Hero Card */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-bold text-lg text-[#EAB33C] overflow-hidden shrink-0">
              {user?.avatar || user?.photo ? (
                <img src={user.avatar || user.photo} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                initials || "ST"
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100/80 truncate font-bangla">
                {getGreeting()} • {currentMadrasa?.name || "শিক্ষার্থী পোর্টাল"}
              </p>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate font-bangla">
                {displayName}
              </h1>
              <p className="text-[11px] text-emerald-100/75 truncate font-bangla">
                {user?.className || "শিক্ষার্থী ড্যাশবোর্ড"} •{" "}
                {new Date().toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
          </div>

          <Link
            to="/student/profile"
            aria-label="Student Profile"
            className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center shrink-0 active:scale-95 transition-all"
          >
            <User className="w-4 h-4 text-white" />
          </Link>
        </div>

        {/* Hero Summary Bar */}
        <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-3 border-t border-white/15">
          <Link
            to="/student/homework/pending"
            className="rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 p-3 transition-colors active:scale-98"
          >
            <p className="text-[10px] text-emerald-100/80 font-bangla">বাড়ির কাজ</p>
            <p className="text-sm font-bold text-white mt-0.5 font-bangla">অ্যাসাইনমেন্ট দেখুন</p>
          </Link>
          <Link
            to="/student/exam/results"
            className="rounded-2xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] p-3 transition-colors active:scale-98"
          >
            <p className="text-[10px] font-semibold opacity-80 font-bangla">ফলাফল ও প্রগতি</p>
            <p className="text-sm font-extrabold mt-0.5 font-bangla">রেজাল্ট শিট দেখুন</p>
          </Link>
        </div>
      </section>

      {/* Quick Actions App Grid */}
      <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3.5 px-1">
          <Sparkles className="w-4 h-4 text-[#1C7D5A]" />
          <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">শিক্ষার্থী সেবা</h2>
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

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Daily Timeline */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-[#1C7D5A]" />
              <h2 className="text-base font-bold text-fg-main font-bangla">আজকের ক্লাস সময়সূচি</h2>
            </div>
            <Link
              to="/student/academic/schedule"
              className="text-xs font-bold text-[#1C7D5A] hover:underline flex items-center gap-0.5 font-bangla"
            >
              সব রুটিন <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {timeline.map((item, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  item.active
                    ? "bg-[#e8f5f0]/70 dark:bg-[#1C7D5A]/15 border-[#1C7D5A]/40"
                    : "bg-background border-border"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="px-2.5 py-1.5 rounded-xl bg-surface border border-border text-center shrink-0">
                    <p className="text-xs font-bold text-[#1C7D5A]">{item.time}</p>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-fg-main truncate font-bangla">{item.title}</h4>
                    <p className="text-[11px] text-fg-muted truncate font-bangla">{item.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-surface border border-border text-[11px] font-semibold text-fg-muted shrink-0">
                  <MapPin className="w-3 h-3 text-[#EAB33C]" />
                  <span>{item.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Communication & Digital Profile Card */}
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-fg-main font-bangla">যোগাযোগ ও প্রোফাইল</h3>
            <Link
              to="/student/message"
              className="flex items-center justify-between p-3.5 rounded-2xl bg-background border border-border active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-fg-main font-bangla">মেসেজ সেন্টার</p>
                  <p className="text-[11px] text-fg-muted font-bangla">শিক্ষকদের সাথে যোগাযোগ করুন</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-fg-muted" />
            </Link>
            <Link
              to="/student/homework/history"
              className="flex items-center justify-between p-3.5 rounded-2xl bg-background border border-border active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-fg-main font-bangla">জমা দেওয়া কাজ</p>
                  <p className="text-[11px] text-fg-muted font-bangla">পূর্বের অ্যাসাইনমেন্ট দেখুন</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-fg-muted" />
            </Link>
          </div>

          <Link
            to="/student/profile"
            className="block bg-gradient-to-br from-slate-900 to-[#123628] rounded-3xl p-5 text-white shadow-lg active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Student Profile</p>
                <h4 className="text-base font-bold mt-1 font-bangla">আমার প্রোফাইল ও আইডি</h4>
                <p className="text-xs text-slate-300 mt-0.5 font-bangla">ব্যক্তিগত তথ্য দেখতে ট্যাপ করুন</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-[#EAB33C]" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
