import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  CalendarCheck,
  Wallet,
  GraduationCap,
  BookOpen,
  Bell,
  Clock,
  ChevronRight,
  FileText,
  MessageSquare,
  Award,
  Loader2,
  UserCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const STATUS_LABELS_BN = {
  Present: { text: "উপস্থিত", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  Late: { text: "বিলম্বিত", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  Absent: { text: "অনুপস্থিত", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  Leave: { text: "ছুটিতে", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  Excused: { text: "অনুমোদিত", cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

const GuardianDashboard = () => {
  const { user, currentMadrasa, guardianChildren, activeChild, selectChild } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOverview = useCallback(async (isRefresh = false) => {
    if (!activeChild?.id) {
      setOverview(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await guardianService.getOverview(activeChild.id);
      if (res?.success) {
        setOverview(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch guardian overview:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (!activeChild || guardianChildren.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-3xl p-8 sm:p-10 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-[#e8f5f0] text-[#1C7D5A] flex items-center justify-center mx-auto">
          <Users className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-fg-main font-bangla">কোনো শিক্ষার্থী সংযুক্ত নেই</h2>
        <p className="text-xs text-fg-muted max-w-md mx-auto font-bangla">
          আপনার অভিভাবক অ্যাকাউন্টের সাথে এখনো কোনো শিক্ষার্থীর তথ্য পাওয়া যায়নি। অনুগ্রহ করে মাদ্রাসা অফিসে যোগাযোগ করুন।
        </p>
        <Link
          to="/guardian/profile"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1C7D5A] text-white text-xs font-bold active:scale-95 transition-transform"
        >
          <UserCircle className="w-4 h-4" />
          প্রোফাইল দেখুন
        </Link>
      </div>
    );
  }

  const att = overview?.attendance || {};
  const fin = overview?.finance || {};
  const acad = overview?.academic || {};
  const hifz = overview?.hifz;
  const todayRoutine = overview?.todayRoutine || [];
  const notices = overview?.notices || [];
  const allChildrenSummary = overview?.allChildrenSummary || [];
  const todayBadge = att.todayStatus ? STATUS_LABELS_BN[att.todayStatus] : null;

  const quickActions = [
    { label: "উপস্থিতি", to: "/guardian/attendance", icon: CalendarCheck, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { label: "ফি ও বকেয়া", to: "/guardian/finance/fees", icon: Wallet, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "হিফজ খাতা", to: "/guardian/hifz", icon: BookOpen, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
    { label: "ফলাফল", to: "/guardian/examination/results", icon: Award, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { label: "ছুটির আবেদন", to: "/guardian/leave-application", icon: FileText, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
    { label: "শিক্ষক বার্তা", to: "/guardian/message", icon: MessageSquare, tone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Native App Emerald Hero Banner */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center overflow-hidden shrink-0">
              {user?.photo ? (
                <img src={user.photo} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-7 h-7 text-[#EAB33C]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100/80 truncate font-bangla">
                আসসালামু আলাইকুম • {currentMadrasa?.name || "অভিভাবক পোর্টাল"}
              </p>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate font-bangla">
                {user?.name || "সম্মানিত অভিভাবক"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchOverview(true)}
              disabled={refreshing}
              aria-label="Refresh Guardian Overview"
              className="w-9 h-9 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-white ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <Link
              to="/guardian/notice"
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

        {/* Active Child Summary Pill inside Hero */}
        <div className="relative z-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] text-emerald-100/75 font-bangla">সক্রিয় শিক্ষার্থী</p>
            <p className="text-sm font-bold text-white truncate">{activeChild.name}</p>
            <p className="text-[11px] text-emerald-100/80 truncate">
              {activeChild.class || "শ্রেণি"}
              {activeChild.section ? ` (${activeChild.section})` : ""}
              {activeChild.roll ? ` • রোল ${activeChild.roll}` : ""}
            </p>
          </div>
          <Link
            to="/guardian/finance/fees"
            className="shrink-0 px-3.5 py-2 rounded-xl bg-[#EAB33C] text-[#123628] text-xs font-bold active:scale-95 transition-transform font-bangla"
          >
            বকেয়া: ৳{Number(fin.pendingDue || 0).toLocaleString()}
          </Link>
        </div>
      </section>

      {/* Multi-Child Selector Bar */}
      <ChildSelectorBar compact />

      {/* Multi-Child Comparative Strip (Only when parent has 2+ children) */}
      {allChildrenSummary.length > 1 && (
        <div className="bg-surface border border-border rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-fg-muted uppercase tracking-wider font-bangla">
              সব সন্তানের আজকের সারসংক্ষেপ
            </h2>
            <Link
              to="/guardian/finance/fees"
              className="text-xs font-bold text-[#1C7D5A] hover:underline flex items-center gap-1 font-bangla"
            >
              সম্মিলিত ফি <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {allChildrenSummary.map((item) => {
              const isSelected = activeChild.id === item.id;
              const badge = item.todayStatus ? STATUS_LABELS_BN[item.todayStatus] : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const found = guardianChildren.find((c) => c.id === item.id);
                    if (found) selectChild(found);
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 active:scale-[0.99] ${
                    isSelected
                      ? "bg-[#e8f5f0]/70 dark:bg-[#1C7D5A]/15 border-[#1C7D5A]"
                      : "bg-background border-border hover:border-[#1C7D5A]/40"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-fg-main truncate">{item.name}</p>
                    <p className="text-[11px] text-fg-muted truncate">
                      {item.class || "শ্রেণি"}
                      {item.roll ? ` • রোল ${item.roll}` : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    {badge ? (
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                        {badge.text}
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                        হাজিরা হয়নি
                      </span>
                    )}
                    <p className={`text-[11px] font-bold ${item.pendingDue > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                      {item.pendingDue > 0 ? `বকেয়া: ৳${item.pendingDue.toLocaleString()}` : "বকেয়া নেই"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Services 3x2 Mobile Grid */}
      <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3.5 px-1">
          <Sparkles className="w-4 h-4 text-[#1C7D5A]" />
          <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">দ্রুত সেবা সমূহ</h2>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-background/80 border border-border/60 active:scale-95 transition-all text-center"
              >
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${act.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold text-fg-main leading-tight line-clamp-1 font-bangla">
                  {act.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Active Child 2x2 Compact Bento KPI Cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Link
          to="/guardian/attendance"
          className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between gap-2 active:scale-[0.98] transition-transform"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-fg-muted font-bangla">মাসিক উপস্থিতি</p>
            {loading ? (
              <div className="h-6 w-16 bg-slate-200 animate-pulse rounded mt-1" />
            ) : (
              <h3 className="text-xl font-extrabold text-[#1C7D5A] mt-0.5">
                {att.rate !== null && att.rate !== undefined ? `${att.rate}%` : "—"}
              </h3>
            )}
            <p className="text-[10px] text-fg-muted mt-1 truncate">
              {todayBadge ? `আজ: ${todayBadge.text}` : `উপস্থিত: ${att.present || 0} দিন`}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to="/guardian/finance/fees"
          className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between gap-2 active:scale-[0.98] transition-transform"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-fg-muted font-bangla">বকেয়া ফি</p>
            {loading ? (
              <div className="h-6 w-20 bg-slate-200 animate-pulse rounded mt-1" />
            ) : (
              <h3 className={`text-xl font-extrabold mt-0.5 truncate ${(fin.pendingDue || 0) > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                ৳{Number(fin.pendingDue || 0).toLocaleString()}
              </h3>
            )}
            <p className="text-[10px] text-fg-muted mt-1 truncate">
              পরিশোধ: ৳{Number(fin.recentPaid || 0).toLocaleString()}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to="/guardian/examination/results"
          className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between gap-2 active:scale-[0.98] transition-transform"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-fg-muted font-bangla">গড় ফলাফল</p>
            {loading ? (
              <div className="h-6 w-16 bg-slate-200 animate-pulse rounded mt-1" />
            ) : (
              <h3 className="text-xl font-extrabold text-fg-main mt-0.5">
                {acad.avgScore !== null && acad.avgScore !== undefined ? `${acad.avgScore}%` : "—"}
              </h3>
            )}
            <p className="text-[10px] text-fg-muted mt-1 truncate">
              {acad.resultsCount ? `${acad.resultsCount}টি বিষয়` : "প্রকাশিত হয়নি"}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to={hifz ? "/guardian/hifz" : "/guardian/academic/routine"}
          className="bg-surface border border-border rounded-2xl p-4 shadow-xs flex items-center justify-between gap-2 active:scale-[0.98] transition-transform"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-fg-muted font-bangla truncate">
              {hifz ? "সর্বশেষ হিফজ সবক" : "আজকের ক্লাস"}
            </p>
            {loading ? (
              <div className="h-6 w-16 bg-slate-200 animate-pulse rounded mt-1" />
            ) : hifz?.sabak?.para ? (
              <h3 className="text-base font-extrabold text-[#1C7D5A] mt-0.5 truncate">
                পারা {hifz.sabak.para}
              </h3>
            ) : (
              <h3 className="text-xl font-extrabold text-fg-main mt-0.5">
                {todayRoutine.length}টি
              </h3>
            )}
            <p className="text-[10px] text-fg-muted mt-1 truncate">
              {hifz?.sabak?.page ? `পৃষ্ঠা ${hifz.sabak.page}` : `${activeChild.class || "রুটিন"}`}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
        </Link>
      </section>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Routine */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-5 h-5 text-[#1C7D5A] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-fg-main truncate font-bangla">
                  আজকের ক্লাস রুটিন ({activeChild.name})
                </h2>
                <p className="text-[11px] text-fg-muted truncate">
                  {activeChild.class}
                  {activeChild.section ? ` (${activeChild.section})` : ""}
                </p>
              </div>
            </div>
            <Link
              to="/guardian/academic/routine"
              className="text-xs font-bold text-[#1C7D5A] hover:underline flex items-center gap-0.5 shrink-0 font-bangla"
            >
              পূর্ণ রুটিন <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#1C7D5A]" />
            </div>
          ) : todayRoutine.length === 0 ? (
            <div className="py-8 text-center rounded-2xl bg-background border border-dashed border-border text-xs text-fg-muted font-bangla">
              আজকের জন্য কোনো ক্লাস রুটিন নির্ধারিত নেই।
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {todayRoutine.map((period, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-background border border-border flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-fg-main truncate">{period.subject}</p>
                    <p className="text-[11px] text-fg-muted truncate">
                      শিক্ষক: {period.teacher}
                      {period.roomNumber ? ` • কক্ষ ${period.roomNumber}` : ""}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] text-[11px] font-bold shrink-0">
                    {period.startTime} - {period.endTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notices */}
        <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#EAB33C]" />
                <h2 className="text-base font-bold text-fg-main font-bangla">নোটিশ ও বার্তা</h2>
              </div>
              <Link to="/guardian/notice" className="text-xs font-bold text-[#1C7D5A] hover:underline font-bangla">
                সব দেখুন
              </Link>
            </div>

            {notices.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-background border border-dashed border-border text-xs text-fg-muted font-bangla">
                নতুন কোনো নোটিশ বা বার্তা নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {notices.map((n) => (
                  <Link
                    key={n.id}
                    to="/guardian/notice"
                    className="block p-3 rounded-2xl bg-background border border-border space-y-1 active:scale-[0.99] transition-transform"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e8f5f0] text-[#1C7D5A]">
                        {n.type}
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
      </div>
    </div>
  );
};

export default GuardianDashboard;
