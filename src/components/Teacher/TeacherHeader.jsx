import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * Curved emerald gradient hero header matching the Figma Teacher Dashboard design,
 * styled with the Madrasa Sheba brand palette (#123628, #1C7D5A, #28A175, #EAB33C).
 */
export const TeacherHeroHeader = ({
  subtitle = "স্বাগতম",
  title,
  description,
  rightSlot,
  bottomSlot,
  backTo,
  className = "",
}) => {
  const navigate = useNavigate();

  return (
    <section
      className={`relative rounded-3xl bg-gradient-to-br from-[#123628] via-[#1C7D5A] to-[#28A175] text-white shadow-[0_12px_32px_rgba(18,54,40,0.18)] overflow-hidden ${className}`}
    >
      {/* Decorative organic circles inspired by Figma header */}
      <div className="absolute -right-10 -top-12 w-48 h-48 rounded-full bg-white/10 pointer-events-none" />
      <div className="absolute right-12 -bottom-16 w-40 h-40 rounded-full bg-[#EAB33C]/15 pointer-events-none" />
      <div className="absolute -left-10 -bottom-12 w-32 h-32 rounded-full bg-white/5 pointer-events-none" />

      <div className="relative z-10 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            {backTo && (
              <button
                type="button"
                onClick={() => (typeof backTo === "string" ? navigate(backTo) : navigate(-1))}
                aria-label="Back"
                className="mt-0.5 w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-white" />
              </button>
            )}
            <div className="min-w-0">
              {subtitle && (
                <p className="text-xs font-medium text-emerald-100/85 tracking-wide truncate font-bangla">
                  {subtitle}
                </p>
              )}
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate font-bangla mt-0.5">
                {title}
              </h1>
              {description && (
                <p className="text-xs text-emerald-50/80 mt-1 line-clamp-2 font-bangla">
                  {description}
                </p>
              )}
            </div>
          </div>

          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>

        {bottomSlot && <div className="mt-4 pt-3.5 border-t border-white/15">{bottomSlot}</div>}
      </div>
    </section>
  );
};

/**
 * Icon-first segmented tab bar used in Figma's Teacher Dashboard, Class Management, and Homework screens.
 */
export const TeacherSegmentedTabs = ({ tabs = [], activeTab, onChange }) => {
  return (
    <div className="bg-surface border border-border rounded-2xl p-1.5 shadow-[0_4px_16px_rgba(18,54,40,0.04)] grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isActive
                ? "bg-[#1C7D5A] text-white shadow-sm"
                : "text-fg-muted hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/5"
            }`}
          >
            {Icon && (
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? "text-[#EAB33C]" : "text-fg-muted"
                }`}
              />
            )}
            <span className="truncate font-bangla">{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#1C7D5A]/10 text-[#1C7D5A]"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

/**
 * Day-of-week pill selector matching Figma Home & Time Table screens.
 */
export const DAY_PILLS = [
  { key: "Saturday", short: "শনি" },
  { key: "Sunday", short: "রবি" },
  { key: "Monday", short: "সোম" },
  { key: "Tuesday", short: "মঙ্গল" },
  { key: "Wednesday", short: "বুধ" },
  { key: "Thursday", short: "বৃহঃ" },
  { key: "Friday", short: "শুক্র" },
];

export const DayPillSelector = ({ selectedDay, onSelect, counts = {} }) => {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
      {DAY_PILLS.map((d) => {
        const isActive = selectedDay === d.key;
        const count = counts[d.key];
        return (
          <button
            key={d.key}
            type="button"
            onClick={() => onSelect(d.key)}
            className={`flex-1 min-w-[52px] py-2 px-2.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 border ${
              isActive
                ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm"
                : "bg-surface text-fg-muted border-border hover:border-[#28A175]/50 hover:text-[#1C7D5A]"
            }`}
          >
            <span className="font-bangla">{d.short}</span>
            {typeof count === "number" && count > 0 && (
              <span
                className={`w-4 h-4 rounded-full text-[9px] flex items-center justify-center font-bold ${
                  isActive ? "bg-[#EAB33C] text-[#123628]" : "bg-[#1C7D5A]/10 text-[#1C7D5A]"
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
