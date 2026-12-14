import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Download,
  BookOpen,
  X,
  Printer,
  Loader2,
  User,
  CalendarDays,
  Sparkles,
  Megaphone,
} from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";
import { useAuth } from "../../context/AuthContext";
import {
  TeacherHeroHeader,
  TeacherSegmentedTabs,
  DayPillSelector,
  DAY_PILLS,
} from "../../components/Teacher/TeacherHeader";

const DAYS_ORDER = [
  { key: "Saturday", bn: "শনিবার" },
  { key: "Sunday", bn: "রবিবার" },
  { key: "Monday", bn: "সোমবার" },
  { key: "Tuesday", bn: "মঙ্গলবার" },
  { key: "Wednesday", bn: "বুধবার" },
  { key: "Thursday", bn: "বৃহস্পতিবার" },
  { key: "Friday", bn: "শুক্রবার" },
];

const MySchedule = () => {
  const { currentMadrasa } = useAuth();
  const [activeTab, setActiveTab] = useState("timetable");
  const [periods, setPeriods] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [notices, setNotices] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [scope, setScope] = useState("mine");
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(null);

  const todayKey = useMemo(
    () => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()],
    []
  );
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [showAllDays, setShowAllDays] = useState(false);

  const fetchSchedule = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (scope === "all") {
        params.scope = "all";
      } else if (selectedTeacherId) {
        params.teacher_id = selectedTeacherId;
      }
      const [res, noticeRes] = await Promise.all([
        teacherService.getSchedule(params),
        teacherService.getNotices().catch(() => null),
      ]);
      if (res?.success) {
        setPeriods(res.data.periods || []);
        if (res.data.teachers?.length) {
          setTeachers(res.data.teachers);
        }
      }
      if (noticeRes?.success) {
        setNotices(noticeRes.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch teacher schedule:", err);
      toast.error("ক্লাস রুটিন লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [scope, selectedTeacherId]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const groupedByDay = useMemo(() => {
    const map = new Map();
    DAYS_ORDER.forEach((d) => map.set(d.key, []));
    periods.forEach((p) => {
      if (!map.has(p.day)) map.set(p.day, []);
      map.get(p.day).push(p);
    });
    return map;
  }, [periods]);

  const dayCounts = useMemo(() => {
    const counts = {};
    DAY_PILLS.forEach((d) => {
      counts[d.key] = (groupedByDay.get(d.key) || []).length;
    });
    return counts;
  }, [groupedByDay]);

  const eventItems = useMemo(
    () => notices.filter((n) => n.type === "Exam" || n.type === "Event"),
    [notices]
  );

  const announcementItems = useMemo(
    () => notices.filter((n) => n.type !== "Exam" && n.type !== "Event"),
    [notices]
  );

  const handleDownloadPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.setTextColor(18, 54, 40);
    doc.text(currentMadrasa?.name || "Madrasa Teacher Routine", 14, 15);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Weekly Class Schedule", 14, 22);

    const rows = [];
    DAYS_ORDER.forEach((day) => {
      const dayPeriods = groupedByDay.get(day.key) || [];
      if (dayPeriods.length === 0) {
        rows.push([day.key, "-", "-", "-", "-"]);
      } else {
        dayPeriods.forEach((p) => {
          rows.push([
            day.key,
            `${p.startTime} - ${p.endTime}`,
            p.subjectName,
            `${p.className}${p.sectionName ? ` (${p.sectionName})` : ""}`,
            p.roomNumber || "-",
          ]);
        });
      }
    });

    doc.autoTable({
      head: [["Day", "Time", "Subject", "Class / Section", "Room"]],
      body: rows,
      startY: 28,
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [28, 125, 90], textColor: 255, fontStyle: "bold" },
      theme: "grid",
    });

    doc.save("My_Class_Routine.pdf");
  };

  const visibleDays = showAllDays
    ? DAYS_ORDER
    : DAYS_ORDER.filter((d) => d.key === selectedDay);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Figma Curved Hero Header */}
      <TeacherHeroHeader
        subtitle="স্বাগতম"
        title="আমার ক্লাস রুটিন ও কার্যক্রম"
        description={`সাপ্তাহিক পাঠদান সময়সূচী (${periods.length}টি পিরিয়ড)`}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">প্রিন্ট</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>PDF</span>
            </button>
          </div>
        }
      />

      {/* Figma 3-Tab Switch: Time Table | Events | Announcement */}
      <TeacherSegmentedTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "timetable", label: "সময়সূচি", icon: CalendarDays, count: periods.length },
          { id: "events", label: "ইভেন্টস", icon: Sparkles, count: eventItems.length },
          { id: "announcement", label: "ঘোষণা", icon: Megaphone, count: announcementItems.length },
        ]}
      />

      {activeTab === "timetable" && (
        <div className="space-y-4">
          {/* Controls & Day Selector */}
          <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex bg-[#F8FAF9] dark:bg-background p-1 rounded-xl border border-border">
                <button
                  type="button"
                  onClick={() => setScope("mine")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    scope === "mine" ? "bg-[#1C7D5A] text-white" : "text-fg-muted hover:text-fg-main"
                  }`}
                >
                  আমার রুটিন
                </button>
                <button
                  type="button"
                  onClick={() => setScope("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    scope === "all" ? "bg-[#1C7D5A] text-white" : "text-fg-muted hover:text-fg-main"
                  }`}
                >
                  মাদ্রাসার সকল ক্লাস
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {teachers.length > 0 && (
                  <select
                    value={selectedTeacherId}
                    onChange={(e) => {
                      setSelectedTeacherId(e.target.value);
                      setScope("mine");
                    }}
                    className="px-3 py-2 rounded-xl border border-border bg-[#F8FAF9] dark:bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                  >
                    <option value="">আমার রুটিন</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setShowAllDays((v) => !v)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    showAllDays
                      ? "bg-[#123628] text-white border-[#123628]"
                      : "bg-[#F8FAF9] dark:bg-background text-fg-main border-border hover:border-[#1C7D5A]"
                  }`}
                >
                  {showAllDays ? "শুধু নির্বাচিত দিন" : "সপ্তাহের সব দিন"}
                </button>
              </div>
            </div>

            {!showAllDays && (
              <DayPillSelector
                selectedDay={selectedDay}
                onSelect={setSelectedDay}
                counts={dayCounts}
              />
            )}
          </div>

          {/* Routine List */}
          {loading ? (
            <div className="bg-surface border border-border rounded-3xl py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
              <span>ক্লাস রুটিন লোড হচ্ছে...</span>
            </div>
          ) : periods.length === 0 ? (
            <div className="bg-surface border border-border rounded-3xl py-14 text-center space-y-1.5">
              <p className="text-sm font-bold text-fg-main">কোনো ক্লাস রুটিন পাওয়া যায়নি</p>
              <p className="text-xs text-fg-muted">
                অ্যাডমিন প্যানেল থেকে ক্লাস রুটিন সেট করা হলে এখানে স্বয়ংক্রিয়ভাবে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleDays.map((day) => {
                const dayPeriods = groupedByDay.get(day.key) || [];
                const isToday = day.key === todayKey;

                return (
                  <div
                    key={day.key}
                    className={`bg-surface border rounded-3xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(18,54,40,0.04)] ${
                      isToday ? "border-[#1C7D5A]/50 ring-1 ring-[#1C7D5A]/15" : "border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-border">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#123628] dark:text-emerald-200">
                          {day.bn} ({day.key})
                        </h3>
                        {isToday && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#1C7D5A] text-white text-[10px] font-bold">
                            আজ
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-fg-muted">
                        {dayPeriods.length}টি পিরিয়ড
                      </span>
                    </div>

                    {dayPeriods.length === 0 ? (
                      <p className="text-xs text-fg-muted text-center py-6">
                        {day.bn} তারিখে কোনো ক্লাস নির্ধারিত নেই।
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {dayPeriods.map((p, idx) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPeriod({ ...p, dayBn: day.bn })}
                            className="w-full p-3.5 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border hover:border-[#1C7D5A]/50 text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                          >
                            <div className="min-w-0 space-y-1">
                              <h4 className="text-sm font-bold text-[#123628] dark:text-white group-hover:text-[#1C7D5A] truncate transition-colors">
                                {p.subjectName}
                              </h4>
                              <p className="text-xs font-semibold text-[#1C7D5A] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                {p.startTime} - {p.endTime}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-fg-muted">
                                <span className="flex items-center gap-1 font-medium">
                                  <BookOpen className="w-3 h-3 text-[#28A175]" />
                                  {p.className}
                                  {p.sectionName ? ` (${p.sectionName})` : ""}
                                </span>
                                {p.roomNumber && (
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-[#EAB33C]" />
                                    কক্ষ {p.roomNumber}
                                  </span>
                                )}
                                {scope === "all" && p.teacherName && (
                                  <span className="flex items-center gap-1">
                                    <User className="w-3 h-3" />
                                    {p.teacherName}
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className="px-3 py-1 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] text-[11px] font-bold shrink-0">
                              পিরিয়ড {idx + 1}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "events" && (
        <div className="space-y-3">
          {eventItems.length === 0 ? (
            <div className="bg-surface border border-border rounded-3xl py-14 text-center text-xs text-fg-muted">
              কোনো আসন্ন ইভেন্ট বা পরীক্ষার তথ্য পাওয়া যায়নি।
            </div>
          ) : (
            eventItems.map((ev) => (
              <div
                key={ev.id}
                className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_16px_rgba(18,54,40,0.04)] flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#EAB33C]/15 text-[#b58316] flex items-center justify-center shrink-0">
                  <Calendar className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#123628] dark:text-white truncate">
                      {ev.title}
                    </h3>
                    <span className="text-[11px] font-semibold text-[#1C7D5A] shrink-0">
                      {ev.date ? new Date(ev.date).toLocaleDateString("bn-BD") : "—"}
                    </span>
                  </div>
                  {ev.summary && <p className="text-xs text-fg-muted leading-relaxed">{ev.summary}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "announcement" && (
        <div className="space-y-3">
          {announcementItems.length === 0 ? (
            <div className="bg-surface border border-border rounded-3xl py-14 text-center text-xs text-fg-muted">
              কোনো নতুন ঘোষণা পাওয়া যায়নি।
            </div>
          ) : (
            announcementItems.map((ann) => (
              <div
                key={ann.id}
                className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-[0_4px_16px_rgba(18,54,40,0.04)] flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center shrink-0">
                  <Megaphone className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#123628] dark:text-white truncate">
                      {ann.title}
                    </h3>
                    <span className="text-[11px] font-semibold text-fg-muted shrink-0">
                      {ann.date ? new Date(ann.date).toLocaleDateString("bn-BD") : "—"}
                    </span>
                  </div>
                  {ann.summary && <p className="text-xs text-fg-muted leading-relaxed">{ann.summary}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Period Details Modal */}
      {selectedPeriod && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-surface border border-border rounded-3xl w-full max-w-md shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-[#123628] via-[#1C7D5A] to-[#28A175] p-5 text-white flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-[#EAB33C]">
                  {selectedPeriod.dayBn} • পিরিয়ড বিস্তারিত
                </span>
                <h2 className="text-xl font-bold mt-2">{selectedPeriod.subjectName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPeriod(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="p-3 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#1C7D5A]" />
                <div>
                  <p className="text-[10px] text-fg-muted font-semibold">সময়</p>
                  <p className="text-sm font-bold text-fg-main">
                    {selectedPeriod.startTime} - {selectedPeriod.endTime}
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border flex items-center gap-3">
                <BookOpen className="w-4 h-4 text-[#1C7D5A]" />
                <div>
                  <p className="text-[10px] text-fg-muted font-semibold">শ্রেণি ও শাখা</p>
                  <p className="text-sm font-bold text-fg-main">
                    {selectedPeriod.className}
                    {selectedPeriod.sectionName ? ` (${selectedPeriod.sectionName})` : ""}
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#F8FAF9] dark:bg-background border border-border flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#EAB33C]" />
                <div>
                  <p className="text-[10px] text-fg-muted font-semibold">কক্ষ নম্বর</p>
                  <p className="text-sm font-bold text-fg-main">
                    {selectedPeriod.roomNumber || "নির্ধারিত নয়"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPeriod(null)}
                className="w-full py-2.5 rounded-2xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MySchedule;
