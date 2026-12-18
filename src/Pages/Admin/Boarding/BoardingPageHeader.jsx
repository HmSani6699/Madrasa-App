import { useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ChevronLeft,
  ClipboardList,
  Clock,
  ShoppingBag,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { toBanglaDigits } from "./boardingConstants";

const BOARDING_TABS = [
  {
    key: "roster",
    label: "দৈনিক মিল রোস্টার",
    shortLabel: "রোস্টার",

    path: "/admin/boarding/roster",
    icon: ClipboardList,
  },
  {
    key: "students",
    label: "বোর্ডিং ছাত্র",
    shortLabel: "ছাত্র",

    path: "/admin/boarding/students",
    icon: Users,
  },
  {
    key: "schedule",
    label: "মিল ও মেনু",
    shortLabel: "মেনু",

    path: "/admin/boarding/schedule",
    icon: Clock,
  },
  {
    key: "bazar",
    label: "বাজার ও খরচ",
    shortLabel: "বাজার",

    path: "/admin/boarding/bazar",
    icon: ShoppingBag,
  },
];

const BoardingPageHeader = ({
  title,
  subtitle,
  icon = UtensilsCrossed,
  lowStockCount = 0,
  rightActions = null,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = useMemo(
    () =>
      BOARDING_TABS.find(
        (tab) =>
          location.pathname === tab.path ||
          location.pathname.startsWith(`${tab.path}/`)
      ) || null,
    [location.pathname]
  );

  const IconComp = icon;
  const resolvedTitle = title || activeTab?.label || "বোর্ডিং ব্যবস্থাপনা";
  const resolvedSubtitle = subtitle || activeTab?.subtitle || "";

  return (
    <div className="space-y-3.5 sm:space-y-4 font-bangla print:hidden">
      {/* Native App Top Bar */}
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

          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 border border-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 items-center justify-center shrink-0">
            <IconComp className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-xl font-black text-fg-main truncate leading-tight">
                {resolvedTitle}
              </h1>
              {activeTab && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 border border-[#1C7D5A]/20 text-[10px] font-extrabold shrink-0">
                  {activeTab.shortLabel}
                </span>
              )}
            </div>
            {resolvedSubtitle && (
              <p className="text-[11px] sm:text-xs font-medium text-fg-muted truncate">
                {resolvedSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {lowStockCount > 0 && (
            <Link
              to="/admin/boarding/inventory"
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-800 dark:text-amber-200 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-950/60 active:scale-95 transition-all shadow-xs"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="hidden sm:inline">লো-স্টক</span>
              <span>({toBanglaDigits(lowStockCount)})</span>
            </Link>
          )}
          {rightActions && (
            <div className="flex items-center gap-2">{rightActions}</div>
          )}
        </div>
      </header>

      {/* Native App Segmented Navigation Dock */}
      <nav
        aria-label="বোর্ডিং মডিউল নেভিগেশন"
        className="bg-surface/95 backdrop-blur-md border border-border rounded-2xl p-1.5 shadow-xs"
      >
        <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
          {BOARDING_TABS.map((tab) => {
            const active = activeTab?.key === tab.key;
            const TabIcon = tab.icon;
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
                <TabIcon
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

export default BoardingPageHeader;
