import { useEffect, useRef, useState } from "react";
import { Search, X, Filter, ChevronDown, Plus } from "lucide-react";
import { toBanglaDigits } from "./academicConstants";

const AcademicSearchFilterBar = ({
  searchTerm,
  onSearchChange,
  placeholder = "খুঁজুন...",
  filterLabel = "ফিল্টার",
  isFiltered = false,
  activeCount = 0,
  menuTitle = "ফিল্টার অপশন",
  menuWidthClass = "w-48",
  onReset = null,
  onAdd = null,
  addLabel = "যোগ করুন",
  children = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const closeMenu = () => setIsOpen(false);

  return (
    <div className="flex flex-row items-center gap-2 font-bangla">
      <div className="relative flex-1 min-w-0">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-8 py-2.5 bg-surface border border-border text-fg-main rounded-full text-sm outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15 transition-all"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="মুছুন"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-fg-main cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {children && (
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className={`px-3.5 py-2.5 rounded-[4px] border text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap ${
              isFiltered
                ? "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 border-[#1C7D5A]/30 text-[#1C7D5A] dark:text-emerald-300"
                : "bg-surface border-border text-fg-main hover:border-[#1C7D5A]/40"
            }`}
          >
            <Filter className="w-4 h-4 text-[#1C7D5A] dark:text-emerald-300 shrink-0" />
            <span>{filterLabel}</span>
            {activeCount > 1 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#1C7D5A] text-white text-[10px] font-black leading-none">
                {toBanglaDigits(activeCount)}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isOpen && (
            <div
              className={`absolute right-0 top-[calc(100%+8px)] z-30 ${menuWidthClass} max-w-[calc(100vw-2rem)] bg-surface border border-border rounded-2xl shadow-xl p-2 space-y-1 animate-in fade-in zoom-in-95 duration-150`}
            >
              {(menuTitle || (onReset && isFiltered)) && (
                <div className="px-2 py-1 flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold text-fg-muted">
                    {menuTitle}
                  </p>
                  {onReset && isFiltered && (
                    <button
                      type="button"
                      onClick={() => {
                        onReset();
                        closeMenu();
                      }}
                      className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                    >
                      রিসেট
                    </button>
                  )}
                </div>
              )}
              {typeof children === "function"
                ? children({ close: closeMenu })
                : children}
            </div>
          )}
        </div>
      )}

      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={addLabel}
          title={addLabel}
          className="shrink-0 h-[42px] min-w-[42px] px-2.5 sm:px-3.5 rounded-[4px] bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-[#1C7D5A]/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
          <span className="hidden sm:inline">{addLabel}</span>
        </button>
      )}
    </div>
  );
};

export default AcademicSearchFilterBar;
