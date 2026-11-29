import { useState } from "react";
import { Calendar, Clock, MapPin, User, Download, Info } from "lucide-react";

const StudentSchedule = () => {
  const [activeDay, setActiveDay] = useState("Saturday");

  const days = [
    { id: "Saturday", label: "শনিবার" },
    { id: "Sunday", label: "রবিবার" },
    { id: "Monday", label: "সোমবার" },
    { id: "Tuesday", label: "মঙ্গলবার" },
    { id: "Wednesday", label: "বুধবার" },
    { id: "Thursday", label: "বৃহঃ" },
  ];

  const schedule = [
    { period: "08:30 AM", title: "আল-কুরআন ও তাজভীদ", teacher: "শাইখ আব্দুল্লাহ", room: "হল ০১", type: "কোর", duration: "৯০ মিনিট" },
    { period: "10:15 AM", title: "আরবি ব্যাকরণ (নাহু)", teacher: "উস্তাদ জুনায়েদ", room: "কক্ষ ১০৫", type: "ভাষা", duration: "৬০ মিনিট" },
    { period: "12:00 PM", title: "ফিকহ ও সুন্নাহ", teacher: "মুফতি ওমর", room: "মূল কক্ষ", type: "শরীয়াহ", duration: "৬০ মিনিট" },
    { period: "02:30 PM", title: "উসূলুল হাদিস", teacher: "শাইখ আব্দুল্লাহ", room: "লাইব্রেরি হল", type: "হাদিস", duration: "৬০ মিনিট" },
  ];

  const activeDayLabel = days.find((d) => d.id === activeDay)?.label || activeDay;

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-fg-main truncate font-bangla">
              সাপ্তাহিক ক্লাস রুটিন
            </h1>
            <p className="text-xs text-fg-muted truncate font-bangla">
              প্রতিদিনের পিরিয়ড, শিক্ষক ও কক্ষের তালিকা
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="shrink-0 px-3.5 py-2 rounded-xl bg-background border border-border text-xs font-bold text-fg-main flex items-center gap-1.5 active:scale-95 cursor-pointer font-bangla"
        >
          <Download className="w-4 h-4 text-[#1C7D5A]" />
          <span className="hidden sm:inline">প্রিন্ট / PDF</span>
        </button>
      </div>

      {/* Horizontal Day Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {days.map((day) => {
          const isActive = activeDay === day.id;
          return (
            <button
              key={day.id}
              type="button"
              onClick={() => setActiveDay(day.id)}
              className={`shrink-0 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all active:scale-95 cursor-pointer font-bangla ${
                isActive
                  ? "bg-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                  : "bg-surface border border-border text-fg-muted hover:text-fg-main"
              }`}
            >
              {day.label}
            </button>
          );
        })}
      </div>

      {/* Schedule List */}
      <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">
            {activeDayLabel}ের ক্লাস সূচি
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1C7D5A] font-bangla">
            <Clock className="w-3.5 h-3.5" /> {schedule.length}টি পিরিয়ড
          </span>
        </div>

        <div className="space-y-2.5">
          {schedule.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 sm:p-4 rounded-2xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="px-3 py-2 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] text-center shrink-0 min-w-[78px]">
                  <p className="text-xs font-extrabold">{item.period.split(" ")[0]}</p>
                  <p className="text-[10px] font-bold opacity-80">{item.period.split(" ")[1]}</p>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-bold text-fg-muted">
                      {item.type}
                    </span>
                    <span className="text-[10px] text-fg-muted">{item.duration}</span>
                  </div>
                  <h4 className="text-sm font-bold text-fg-main truncate font-bangla">{item.title}</h4>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60 text-xs text-fg-muted">
                <span className="inline-flex items-center gap-1.5 font-semibold text-fg-main">
                  <User className="w-3.5 h-3.5 text-[#1C7D5A]" />
                  {item.teacher}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-surface border border-border font-semibold">
                  <MapPin className="w-3 h-3 text-[#EAB33C]" />
                  {item.room}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Break Banner */}
      <div className="bg-gradient-to-br from-slate-900 to-[#123628] rounded-3xl p-5 text-white flex items-center gap-3.5 shadow-lg">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
          <Info className="w-5 h-5 text-[#EAB33C]" />
        </div>
        <div>
          <h4 className="text-sm font-bold font-bangla">জোহর ও দুপুরের বিরতি</h4>
          <p className="text-xs text-slate-300 mt-0.5 font-bangla">
            দুপুর ১২:৪৫ – ০২:৩০ • নামাজ ও মধ্যাহ্নভোজ বিরতি
          </p>
        </div>
      </div>
    </div>
  );
};

export default StudentSchedule;
