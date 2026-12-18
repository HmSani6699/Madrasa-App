import { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  Clock,
  User,
  Search,
  MapPin,
  Filter,
  Check,
  X,
  BookOpen,
  School,
  Loader2,
} from "lucide-react";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import AcademicPageHeader from "./Academic/AcademicPageHeader";
import {
  DAYS_OF_WEEK,
  DAY_LABELS_BN,
  DAY_SHORT_BN,
  toBanglaDigits,
} from "./Academic/academicConstants";

const SLOT_ACCENTS = [
  "bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-100",
  "bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/50 text-amber-900 dark:text-amber-100",
  "bg-sky-50/90 dark:bg-sky-950/35 border-sky-200/80 dark:border-sky-800/50 text-sky-900 dark:text-sky-100",
  "bg-violet-50/90 dark:bg-violet-950/35 border-violet-200/80 dark:border-violet-800/50 text-violet-900 dark:text-violet-100",
  "bg-rose-50/90 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-800/50 text-rose-900 dark:text-rose-100",
  "bg-teal-50/90 dark:bg-teal-950/35 border-teal-200/80 dark:border-teal-800/50 text-teal-900 dark:text-teal-100",
];

const TeacherSchedule = () => {
  const [loading, setLoading] = useState(true);
  const [scheduleLoading, setScheduleLoading] = useState(false);

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [teacherSearchQuery, setTeacherSearchQuery] = useState("");
  const [isTeacherDropdownOpen, setIsTeacherDropdownOpen] = useState(false);
  const [scheduleData, setScheduleData] = useState([]);
  const [mobileDay, setMobileDay] = useState("Saturday");

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const teachersRes = await axiosInstance.get("/v1/staff?role=Teacher");
        if (teachersRes.data.success) {
          const list = teachersRes.data.data || [];
          setTeachers(list);
          if (list.length > 0) {
            setSelectedTeacherIds([list[0]._id]);
          }
        }
      } catch (err) {
        console.error("Error fetching initial data:", err);
        toast.error("শিক্ষকদের তথ্য লোড করা যায়নি");
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedTeacherIds.length > 0) {
      fetchSchedule(selectedTeacherIds);
    } else {
      setScheduleData([]);
    }
  }, [selectedTeacherIds]);

  const fetchSchedule = async (teacherIds) => {
    setScheduleLoading(true);
    try {
      const queryParams = new URLSearchParams();
      teacherIds.forEach((id) => queryParams.append("teacher_id", id));
      queryParams.append("view", "teacher");

      const res = await axiosInstance.get(
        `/v1/class-routines?${queryParams.toString()}`
      );
      if (res.data.success) {
        setScheduleData(res.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching schedule:", err);
      toast.error("শিক্ষক রুটিন লোড করা যায়নি");
    } finally {
      setScheduleLoading(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isTeacherDropdownOpen &&
        !event.target.closest(".teacher-selector-container")
      ) {
        setIsTeacherDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isTeacherDropdownOpen]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearchQuery.trim().toLowerCase();
    return teachers.filter(
      (t) =>
        !q ||
        t.name?.toLowerCase().includes(q) ||
        t.employeeID?.toLowerCase().includes(q)
    );
  }, [teachers, teacherSearchQuery]);

  const toggleTeacherSelection = (id) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((tId) => tId !== id) : [...prev, id]
    );
  };

  const removeTeacher = (id, e) => {
    e.stopPropagation();
    setSelectedTeacherIds((prev) => prev.filter((tId) => tId !== id));
  };

  const getDaySchedule = (day) =>
    scheduleData
      .filter((item) => item.day === day)
      .sort((a, b) => a.startTime?.localeCompare(b.startTime));

  const getSlotAccent = (index) => SLOT_ACCENTS[index % SLOT_ACCENTS.length];

  const renderPeriodCard = (period, slotIndex) => (
    <div
      key={`${period._id}-${slotIndex}`}
      className={`p-3.5 rounded-2xl border shadow-xs flex flex-col gap-2.5 group relative transition-all hover:shadow-md ${getSlotAccent(
        slotIndex
      )}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold opacity-85">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {period.startTime} - {period.endTime}
        </span>
        {period.roomNo && (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/75 dark:bg-slate-900/50 text-[10px] font-bold">
            <MapPin className="w-2.5 h-2.5" />
            {period.roomNo}
          </span>
        )}
      </div>

      <div className="flex items-start gap-2">
        <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-75" />
        <p className="text-xs sm:text-[13px] font-extrabold leading-snug">
          {period.subjectId?.name || "—"}
        </p>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] font-bold opacity-90">
        <School className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">
          {period.classId?.name || "—"}
          {period.sectionId?.name ? ` (${period.sectionId.name})` : ""}
        </span>
      </div>

      {selectedTeacherIds.length > 1 && (
        <div className="flex items-center gap-2 bg-white/70 dark:bg-slate-900/50 px-2 py-1 rounded-xl w-fit max-w-full border border-white/60 dark:border-white/10">
          <div className="w-5 h-5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
            {period.teacherId?.photo ? (
              <img
                src={period.teacherId.photo}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[9px] font-bold uppercase text-slate-600">
                {period.teacherId?.name?.charAt(0) || "T"}
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold truncate">
            {period.teacherId?.name}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500 space-y-4 min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 rounded-none md:rounded-3xl overflow-x-hidden px-4 sm:px-6 pb-8 font-bangla">
      <AcademicPageHeader
        rightAction={
          <div className="relative teacher-selector-container">
            <button
              type="button"
              onClick={() => setIsTeacherDropdownOpen(!isTeacherDropdownOpen)}
              className="px-3.5 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#1C7D5A]/20 active:scale-95 transition-all whitespace-nowrap"
            >
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">শিক্ষক নির্বাচন</span>
              <span className="sm:hidden">শিক্ষক</span>
              {selectedTeacherIds.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black">
                  {toBanglaDigits(selectedTeacherIds.length)}
                </span>
              )}
            </button>

            {isTeacherDropdownOpen && (
              <div className="fixed sm:absolute top-auto sm:top-[48px] right-4 sm:right-0 left-4 sm:left-auto z-[100] bg-surface border border-border p-4 rounded-2xl shadow-2xl sm:w-[320px] mt-2">
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="নাম বা আইডি দিয়ে খুঁজুন..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl outline-none focus:border-[#1C7D5A] text-xs sm:text-sm"
                      value={teacherSearchQuery}
                      onChange={(e) => setTeacherSearchQuery(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                    {filteredTeachers.length === 0 ? (
                      <p className="text-center text-fg-muted text-xs py-6">
                        কোনো শিক্ষক পাওয়া যায়নি
                      </p>
                    ) : (
                      filteredTeachers.map((t) => {
                        const isSelected = selectedTeacherIds.includes(t._id);
                        return (
                          <button
                            key={t._id}
                            type="button"
                            className={`w-full flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all text-left ${
                              isSelected
                                ? "bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/70"
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTeacherSelection(t._id);
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center font-bold text-xs shrink-0 ${
                                  isSelected
                                    ? "bg-[#1C7D5A] text-white"
                                    : "bg-slate-200 dark:bg-slate-700 text-fg-muted"
                                }`}
                              >
                                {t.photo ? (
                                  <img
                                    src={t.photo}
                                    alt={t.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  t.name?.charAt(0) || "T"
                                )}
                              </div>
                              <p
                                className={`text-xs sm:text-sm font-bold truncate ${
                                  isSelected
                                    ? "text-[#1C7D5A] dark:text-emerald-300"
                                    : "text-fg-main"
                                }`}
                              >
                                {t.name}
                              </p>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#1C7D5A] dark:text-emerald-300 shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-border">
                    <button
                      type="button"
                      className="text-xs font-bold text-rose-500 hover:underline px-2 py-1 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTeacherIds([]);
                      }}
                    >
                      সব মুছুন
                    </button>
                    <button
                      type="button"
                      className="text-xs font-bold bg-[#1C7D5A] hover:bg-[#123628] cursor-pointer text-white rounded-xl px-4 py-1.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsTeacherDropdownOpen(false);
                      }}
                    >
                      প্রয়োগ করুন
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        }
      />

      {/* Selected Teachers & Summary Strip */}
      <div className="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-fg-main leading-tight">
              সাপ্তাহিক ক্লাস ওভারভিউ
            </h2>
            <p className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300">
              নির্বাচিত শিক্ষক: {toBanglaDigits(selectedTeacherIds.length)} জন •
              মোট ক্লাস: {toBanglaDigits(scheduleData.length)} টি
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          {selectedTeacherIds.slice(0, 5).map((id) => {
            const teacher = teachers.find((t) => t._id === id);
            if (!teacher) return null;
            return (
              <div
                key={id}
                className="flex items-center gap-1.5 bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 border border-[#1C7D5A]/20 text-[#123628] dark:text-emerald-200 pl-1.5 pr-1 py-1 rounded-full"
              >
                <div className="w-5 h-5 rounded-full overflow-hidden bg-white dark:bg-slate-800 flex items-center justify-center shrink-0">
                  {teacher.photo ? (
                    <img
                      src={teacher.photo}
                      alt={teacher.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[9px] font-bold uppercase text-[#1C7D5A]">
                      {teacher.name?.charAt(0)}
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold max-w-[110px] truncate">
                  {teacher.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => removeTeacher(id, e)}
                  className="w-4 h-4 rounded-full hover:bg-[#1C7D5A]/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
          {selectedTeacherIds.length > 5 && (
            <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-fg-muted rounded-full text-[11px] font-bold">
              +{toBanglaDigits(selectedTeacherIds.length - 5)} জন
            </span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-xs min-h-[380px]">
        {loading || scheduleLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-9 h-9 text-[#1C7D5A] animate-spin mb-3" />
            <p className="text-xs sm:text-sm font-bold text-fg-muted">
              {loading ? "শিক্ষকদের তালিকা লোড হচ্ছে..." : "রুটিন লোড হচ্ছে..."}
            </p>
          </div>
        ) : selectedTeacherIds.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border-2 border-dashed border-border bg-slate-50/50 dark:bg-slate-800/30">
            <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
              <User className="w-7 h-7" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-fg-main">
              কোনো শিক্ষক নির্বাচন করা হয়নি
            </h3>
            <p className="text-xs text-fg-muted mt-1 max-w-md">
              শিক্ষকদের সাপ্তাহিক রুটিন দেখতে উপরের "শিক্ষক নির্বাচন" বাটনে ক্লিক করুন।
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Day Selector */}
            <div className="md:hidden space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {DAYS_OF_WEEK.map((day) => {
                  const count = getDaySchedule(day).length;
                  const active = mobileDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setMobileDay(day)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-all ${
                        active
                          ? "bg-[#1C7D5A] text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 text-fg-muted"
                      }`}
                    >
                      <span>{DAY_SHORT_BN[day]}</span>
                      <span
                        className={`text-[10px] px-1.5 rounded-full ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-white dark:bg-slate-700 text-fg-muted"
                        }`}
                      >
                        {toBanglaDigits(count)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {getDaySchedule(mobileDay).length > 0 ? (
                  getDaySchedule(mobileDay).map((period, idx) =>
                    renderPeriodCard(period, idx)
                  )
                ) : (
                  <div className="py-12 rounded-2xl border-2 border-dashed border-border text-center">
                    <p className="text-xs font-bold text-fg-muted">
                      {DAY_LABELS_BN[mobileDay]} কোনো ক্লাস নেই
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Weekly Grid */}
            <div className="hidden md:flex gap-3.5 overflow-x-auto pb-2">
              {DAYS_OF_WEEK.map((day) => {
                const daySchedule = getDaySchedule(day);
                return (
                  <div
                    key={day}
                    className="flex flex-col gap-3 min-w-[200px] flex-1"
                  >
                    <div className="bg-[#1C7D5A]/[0.07] dark:bg-[#1C7D5A]/15 border border-[#1C7D5A]/15 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-[#123628] dark:text-emerald-200 text-xs sm:text-sm">
                        {DAY_LABELS_BN[day]}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold">
                        {toBanglaDigits(daySchedule.length)}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {daySchedule.length > 0 ? (
                        daySchedule.map((period, slotIndex) =>
                          renderPeriodCard(period, slotIndex)
                        )
                      ) : (
                        <div className="h-28 rounded-2xl border-2 border-dashed border-border flex items-center justify-center">
                          <span className="text-[11px] font-bold text-fg-muted/60">
                            কোনো ক্লাস নেই
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TeacherSchedule;
