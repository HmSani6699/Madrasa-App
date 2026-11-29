import { useState, useEffect, useCallback } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Clock,
  Loader2,
  FileCheck,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const getCurrentMonthStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const shiftMonth = (monthStr, delta) => {
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const GuardianAttendance = () => {
  const { activeChild } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr);
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ present: 0, absent: 0, late: 0, leave: 0, rate: 0 });

  const fetchAttendance = useCallback(async () => {
    if (!activeChild?.id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getAttendance(activeChild.id, selectedMonth);
      if (res?.success) {
        setRecords(res.data.records || []);
        setSummary(res.data.summary || { present: 0, absent: 0, late: 0, leave: 0, rate: 0 });
      }
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
      toast.error("উপস্থিতির তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id, selectedMonth]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const [yearNum, monthNum] = selectedMonth.split("-").map(Number);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const firstWeekday = new Date(yearNum, monthNum - 1, 1).getDay();
  const monthLabel = new Date(yearNum, monthNum - 1, 1).toLocaleDateString("bn-BD", {
    month: "long",
    year: "numeric",
  });

  const recordByDay = new Map(records.map((r) => [r.day, r]));

  const statCards = [
    {
      label: "উপস্থিত",
      value: summary.present || 0,
      icon: UserCheck,
      cls: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "অনুপস্থিত",
      value: summary.absent || 0,
      icon: UserX,
      cls: "text-rose-600 bg-rose-50 dark:bg-rose-950/30",
    },
    {
      label: "বিলম্বিত",
      value: summary.late || 0,
      icon: Clock,
      cls: "text-amber-600 bg-amber-50 dark:bg-amber-950/30",
    },
    {
      label: "ছুটি / উপস্থিতি হার",
      value: `${summary.rate || 0}%`,
      icon: FileCheck,
      cls: "text-[#1C7D5A] bg-[#e8f5f0] dark:bg-[#1C7D5A]/20",
    },
  ];

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">দৈনিক উপস্থিতি</h1>
            <p className="text-xs text-fg-muted">
              {activeChild ? `${activeChild.name} • ${activeChild.class || ""}` : "মাসিক হাজিরা বিবরণী"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
            className="p-2 rounded-xl border border-border bg-background hover:border-[#1C7D5A] text-fg-muted cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-bold text-fg-main"
          />
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
            className="p-2 rounded-xl border border-border bg-background hover:border-[#1C7D5A] text-fg-muted cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Multi-Child Selector */}
      <ChildSelectorBar compact />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={idx}
              className="bg-surface border border-border rounded-2xl p-4 md:p-5 shadow-xs flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-fg-muted">{s.label}</p>
                <p className="text-2xl font-bold text-fg-main mt-1">{s.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${s.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Monthly Calendar */}
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 className="text-base font-bold text-fg-main">{monthLabel}</h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-fg-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> উপস্থিত
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> অনুপস্থিত
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> বিলম্বিত
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> ছুটি
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>উপস্থিতি লোড হচ্ছে...</span>
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"].map((d) => (
              <div key={d} className="text-center text-xs font-bold text-fg-muted py-2">
                {d}
              </div>
            ))}

            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`pad-${i}`} className="h-14 sm:h-16 rounded-xl bg-background/40" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const rec = recordByDay.get(day);
              const status = rec?.status || "";

              let boxCls = "bg-background border-border text-fg-muted";
              let dotCls = "";
              let shortLabel = "";

              if (status === "Present") {
                boxCls = "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 text-emerald-700";
                dotCls = "bg-emerald-500";
                shortLabel = "উপস্থিত";
              } else if (status === "Absent") {
                boxCls = "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 text-rose-700";
                dotCls = "bg-rose-500";
                shortLabel = "অনুপস্থিত";
              } else if (status === "Late") {
                boxCls = "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 text-amber-700";
                dotCls = "bg-amber-500";
                shortLabel = "বিলম্বিত";
              } else if (status === "Leave" || status === "Excused") {
                boxCls = "bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 text-blue-700";
                dotCls = "bg-blue-500";
                shortLabel = "ছুটি";
              }

              return (
                <div
                  key={day}
                  title={rec?.remarks || shortLabel || `${day}`}
                  className={`h-14 sm:h-16 rounded-xl border p-2 flex flex-col justify-between transition-all ${boxCls}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{day < 10 ? `0${day}` : day}</span>
                    {dotCls && <span className={`w-2 h-2 rounded-full ${dotCls}`} />}
                  </div>
                  {shortLabel && (
                    <span className="text-[10px] font-bold truncate hidden sm:block">
                      {shortLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default GuardianAttendance;
