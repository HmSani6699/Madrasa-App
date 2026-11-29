import { Users, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/**
 * Minimal multi-child selector bar matching the Madrasa Sheba palette.
 * Supports single-child selection via AuthContext and optional "all" mode.
 */
const ChildSelectorBar = ({
  allowAll = false,
  selectedScope = null,
  onScopeChange = null,
  compact = false,
}) => {
  const { guardianChildren, activeChild, selectChild } = useAuth();

  if (!guardianChildren || guardianChildren.length === 0) {
    return null;
  }

  const currentId = allowAll && selectedScope !== null ? selectedScope : activeChild?.id;

  const handleSelect = (child) => {
    if (child === "all") {
      onScopeChange?.("all");
      return;
    }
    selectChild(child);
    onScopeChange?.(child.id);
  };

  if (guardianChildren.length === 1 && !allowAll && compact) {
    return null;
  }

  return (
    <div className="bg-surface border border-border rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 text-xs font-bold text-fg-muted shrink-0">
        <div className="w-8 h-8 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center">
          <Users className="w-4 h-4" />
        </div>
        <div>
          <span className="text-fg-main font-bold block leading-tight">
            শিক্ষার্থী নির্বাচন
          </span>
          <span className="text-[11px] font-medium text-fg-muted">
            মোট {guardianChildren.length} জন সংযুক্ত
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {allowAll && guardianChildren.length > 1 && (
          <button
            type="button"
            onClick={() => handleSelect("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
              currentId === "all"
                ? "bg-[#123628] text-white border-[#123628] shadow-xs"
                : "bg-background text-fg-muted border-border hover:border-[#1C7D5A]/40 hover:text-fg-main"
            }`}
          >
            <span>সকল সন্তান ({guardianChildren.length})</span>
            {currentId === "all" && <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB33C]" />}
          </button>
        )}

        {guardianChildren.map((child) => {
          const isActive = currentId === child.id;
          return (
            <button
              key={child.id}
              type="button"
              onClick={() => handleSelect(child)}
              className={`px-3 py-1.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-2.5 ${
                isActive
                  ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                  : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/40"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center overflow-hidden shrink-0 ${
                  isActive
                    ? "bg-white/20 text-white border border-white/30"
                    : "bg-[#e8f5f0] text-[#123628]"
                }`}
              >
                {child.photo ? (
                  <img
                    src={child.photo}
                    alt={child.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  child.initials
                )}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-bold">{child.name}</p>
                <p
                  className={`text-[10px] font-medium ${
                    isActive ? "text-emerald-100" : "text-fg-muted"
                  }`}
                >
                  {child.class || "শ্রেণি"}
                  {child.section ? ` (${child.section})` : ""}
                  {child.roll ? ` • রোল ${child.roll}` : ""}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ChildSelectorBar;
