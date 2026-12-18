import { useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ACADEMIC_TABS } from "./academicConstants";

const AcademicPageHeader = ({
  title,
  rightAction = null,
  showTabs = true,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = useMemo(
    () =>
      ACADEMIC_TABS.find(
        (tab) =>
          location.pathname === tab.path ||
          location.pathname.startsWith(`${tab.path}/`)
      ) || null,
    [location.pathname]
  );

  const resolvedTitle = title || activeTab?.label || "একাডেমিক";

  return (
    <header className="sticky top-0 z-20 -mx-4 sm:-mx-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm  overflow-hidden font-bangla print:hidden">
      {/* Overlapping Brand Wave SVG (matches CreateAdmission & StudentList) */}
      <div className="relative overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 375 84"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
        >
          <path
            d="M0,0 L375,0 L375,54 C320,30 265,30 205,58 C145,82 70,22 0,44 Z"
            className="fill-[#1C7D5A]/[0.07] dark:fill-[#1C7D5A]/20"
          />
          <path
            d="M0,0 L375,0 L375,44 C315,72 250,24 170,56 C95,84 40,28 0,58 Z"
            className="fill-[#1C7D5A]/[0.07] dark:fill-[#1C7D5A]/15"
          />
        </svg>

        <div className="relative z-10 px-4 sm:px-6 pt-6 sm:pt-5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="পিছনে যান"
              className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#123628] dark:text-white hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-[#123628] dark:text-white tracking-tight truncate leading-tight">
                  {resolvedTitle}
                </h1>
                {activeTab && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold shrink-0">
                    একাডেমিক
                  </span>
                )}
              </div>
            </div>
          </div>

          {rightAction && (
            <div className="flex items-center gap-2 shrink-0">{rightAction}</div>
          )}
        </div>
      </div>

      {/* Horizontal Sub-Menu Tab Strip */}
      {showTabs && (
        <div className="px-4 sm:px-6 pb-2.5 pt-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {ACADEMIC_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              location.pathname === tab.path ||
              location.pathname.startsWith(`${tab.path}/`);
            return (
              <Link
                key={tab.key}
                to={tab.path}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 active:scale-95 ${isActive
                  ? "bg-[#1C7D5A] text-white shadow-sm shadow-[#1C7D5A]/25"
                  : "bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-[#1C7D5A]/10 hover:text-[#1C7D5A] dark:hover:text-emerald-300"
                  }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#EAB33C]" : ""}`} />
                <span>{tab.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};

export default AcademicPageHeader;
