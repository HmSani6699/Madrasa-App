import { ArrowUpRight, ArrowDownRight } from "lucide-react";

const StatCard = ({ title, value, icon: Icon, trend, isPositive, color = "text-primary", bgGradient }) => {
  return (
    <div className="relative overflow-hidden rounded-2xl p-4 sm:p-6 bg-surface border border-border shadow-xs hover:shadow-md transition-all duration-300 group">
      {/* Background Gradient Blob */}
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full -mr-8 -mt-8 opacity-10 blur-2xl group-hover:scale-150 transition-transform duration-700 ${bgGradient || "bg-primary"}`} />

      <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center bg-background border border-border transition-all duration-300">
          <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${color} transition-transform duration-300 group-hover:scale-110`} />
        </div>
        {trend && (
          <div className={`flex items-center gap-0.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
            isPositive
              ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/40"
              : "bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800/40"
          }`}>
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {trend}
          </div>
        )}
      </div>

      <div className="relative z-10 min-w-0">
        <p className="text-[11px] sm:text-xs font-semibold text-fg-muted uppercase tracking-wide mb-0.5 truncate">{title}</p>
        <h3 className="text-xl sm:text-3xl font-extrabold text-fg-main tracking-tight truncate">
          {value}
        </h3>
      </div>
    </div>
  );
};

export default StatCard;
