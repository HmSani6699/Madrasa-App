import { useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  ClipboardEdit,
  CalendarRange,
  FileBarChart2,
  ChevronLeft,
  Calendar,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import {
  getTodayDateStr,
  getWeekInfoForDate,
  formatBanglaFullDate,
} from "./hifzUtils";

const HifzPageHeader = ({ basePath = "/admin/hifz", rightActions = null }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = useMemo(
    () => [
      {
        key: "dashboard",
        label: "ড্যাশবোর্ড",
        shortLabel: "ড্যাশবোর্ড",
        subtitle: "সার্বিক অবস্থা ও শ্রেণিভিত্তিক অগ্রগতি",
        path: `${basePath}/dashboard`,
        icon: LayoutDashboard,
      },
      {
        key: "daily-entry",
        label: "দৈনিক এন্ট্রি",
        shortLabel: "দৈনিক",
        subtitle: "সবক, সাত সবক, আমুখতা ও তিলাওয়াত",
        path: `${basePath}/daily-entry`,
        icon: ClipboardEdit,
      },
      {
        key: "weekly-khata",
        label: "সাপ্তাহিক খাতা",
        shortLabel: "সাপ্তাহিক",
        subtitle: "শনি–শুক্র ৭ দিনের খাতা ও পরীক্ষা",
        path: `${basePath}/weekly-khata`,
        icon: CalendarRange,
      },
      {
        key: "monthly-report",
        label: "মাসিক রিপোর্ট ও প্রিন্ট",
        shortLabel: "মাসিক",
        subtitle: "মাসিক সারসংক্ষেপ ও খাতা প্রিন্ট",
        path: `${basePath}/monthly-report`,
        icon: FileBarChart2,
      },
    ],
    [basePath]
  );

  const activeTab = useMemo(
    () =>
      tabs.find(
        (tab) =>
          location.pathname === tab.path ||
          location.pathname.startsWith(`${tab.path}/`)
      ) || tabs[0],
    [tabs, location.pathname]
  );

  const todayMeta = useMemo(() => {
    const todayStr = getTodayDateStr();
    const weekInfo = getWeekInfoForDate(todayStr);
    return {
      fullDateBn: formatBanglaFullDate(todayStr),
      monthNameBn: weekInfo.monthNameBn,
      ordinalBn: weekInfo.ordinalBn,
    };
  }, []);

  const quickShortcut =
    activeTab.key === "daily-entry"
      ? {
        label: "সাপ্তাহিক খাতা",
        shortLabel: "খাতা",
        path: `${basePath}/weekly-khata`,
        icon: CalendarRange,
      }
      : {
        label: "আজকের এন্ট্রি",
        shortLabel: "এন্ট্রি",
        path: `${basePath}/daily-entry`,
        icon: ClipboardEdit,
      };

  const QuickIcon = quickShortcut.icon;

  return (
    <div className="space-y-3.5 sm:space-y-4 font-bangla print:hidden">
      {/* 1. Native App Top Bar */}
      <header className="flex items-center justify-between gap-2.5 pt-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="পেছনে যান"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-xl font-black text-fg-main truncate leading-tight">
                হিফজ তথ্য খাতা
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 border border-[#1C7D5A]/20 text-[10px] font-extrabold shrink-0">
                {activeTab.shortLabel}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-fg-muted truncate">
              {activeTab.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightActions && (
            <div className="flex items-center gap-2">{rightActions}</div>
          )}

          <Link
            to={quickShortcut.path}
            className="inline-flex items-center gap-1.5 h-10 px-3 sm:px-3.5 rounded-2xl bg-[#1C7D5A]/10 border border-[#1C7D5A]/20 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A] hover:text-white active:scale-95 transition-all shadow-xs"
          >
            <QuickIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{quickShortcut.label}</span>
            <span className="sm:hidden">{quickShortcut.shortLabel}</span>
            <ArrowUpRight className="w-3.5 h-3.5 hidden md:inline opacity-75" />
          </Link>
        </div>
      </header>

      {/* 2. Emerald Glass Hero Banner */}


      {/* 3. Native App Segmented Navigation Dock */}
      <nav
        aria-label="হিফজ মডিউল নেভিগেশন"
        className="bg-surface/95 backdrop-blur-md border border-border rounded-2xl p-1.5 shadow-xs"
      >
        <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
          {tabs.map((tab) => {
            const active = activeTab.key === tab.key;
            const IconComp = tab.icon;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition-all active:scale-95 min-w-0 ${active
                  ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                  : "text-fg-muted hover:text-[#1C7D5A] dark:hover:text-emerald-300 hover:bg-[#1C7D5A]/8"
                  }`}
              >
                <IconComp
                  className={`w-4 h-4 shrink-0 ${active ? "text-[#EAB33C]" : ""
                    }`}
                />
                <span className="sm:hidden truncate max-w-full text-center leading-tight">
                  {tab.shortLabel}
                </span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default HifzPageHeader;
