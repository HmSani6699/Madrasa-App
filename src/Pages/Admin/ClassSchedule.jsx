import { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  Clock,
  User,
  Plus,
  Edit2,
  Trash2,
  FileDown,
  CirclePlus,
  Globe,
  Phone,
  BookOpen,
  Loader2,
} from "lucide-react";
import jsPDF from "jspdf";
import { toPng } from "html-to-image";
import Modal from "../../components/Modal";
import DeleteConfirmationModal from "../../components/DeleteConfirmationModal";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import SelectInputField from "../../components/SelectInputField";
import { useAuth } from "../../context/AuthContext";
import logo from "../../../public/mlogo.jpg";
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

const initialRows = { subjectId: "", teacherId: "", timeFrom: "", timeTo: "" };

const createEmptyModalRows = () =>
  Object.fromEntries(DAYS_OF_WEEK.map((d) => [d, [{ ...initialRows }]]));

const ClassSchedule = () => {
  const { currentMadrasa } = useAuth();
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [duration, setDuration] = useState("");
  const [mobileDay, setMobileDay] = useState("Saturday");

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [scheduleData, setScheduleData] = useState([]);
  const [loading, setLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentSlot, setCurrentSlot] = useState(null);
  const [slotToDelete, setSlotToDelete] = useState(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState("Saturday");
  const [modalRowsByDay, setModalRowsByDay] = useState(createEmptyModalRows);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesRes, subjectsRes, teachersRes, sectionsRes] =
          await Promise.all([
            axiosInstance.get("/v1/classes"),
            axiosInstance.get("/v1/subjects"),
            axiosInstance.get("/v1/staff?role=Teacher"),
            axiosInstance.get("/v1/sections"),
          ]);
        if (classesRes.data.success) setClasses(classesRes.data.data || []);
        if (subjectsRes.data.success) setSubjects(subjectsRes.data.data || []);
        if (teachersRes.data.success) setTeachers(teachersRes.data.data || []);
        if (sectionsRes.data.success) setSections(sectionsRes.data.data || []);
      } catch (err) {
        console.error("Error fetching initial data:", err);
      }
    };
    fetchData();
  }, []);

  const filteredSections = useMemo(
    () =>
      sections.filter((s) => {
        const cls = classes.find((c) => c._id === selectedClassId);
        return (
          (s.class_id?._id || s.class_id) === selectedClassId ||
          (cls && cls.section_id === s._id)
        );
      }),
    [sections, classes, selectedClassId]
  );

  const fetchRoutines = async () => {
    if (!selectedClassId || !selectedSectionId) {
      setScheduleData([]);
      return;
    }
    setLoading(true);
    try {
      const response = await axiosInstance.get(
        `/v1/class-routines?class_id=${selectedClassId}&section_id=${selectedSectionId}`
      );
      if (response.data.success) {
        setScheduleData(response.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching routines:", err);
      toast.error("ক্লাস রুটিন লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutines();
  }, [selectedClassId, selectedSectionId]);

  const currentSection = sections.find((s) => s._id === selectedSectionId);
  const availableSubjects =
    currentSection?.subjects && currentSection.subjects.length > 0
      ? currentSection.subjects
      : subjects;

  const getSlotAccent = (index) => SLOT_ACCENTS[index % SLOT_ACCENTS.length];

  const handleAddSlot = () => {
    setCurrentSlot(null);
    setActiveTab("Saturday");
    setModalRowsByDay(createEmptyModalRows());
    setIsModalOpen(true);
  };

  const handleEditSlot = (dayRoutine) => {
    setCurrentSlot(dayRoutine);
    setActiveTab(dayRoutine.day);
    setModalRowsByDay({
      ...createEmptyModalRows(),
      [dayRoutine.day]: (dayRoutine.periods || []).map((p) => ({
        subjectId: p.subject_id,
        teacherId: p.teacher_id,
        timeFrom: p.startTime,
        timeTo: p.endTime,
      })),
    });
    setIsModalOpen(true);
  };

  const handleTabChange = (newDay) => {
    const currentDayRows = modalRowsByDay[activeTab];
    const newDayRows = modalRowsByDay[newDay];

    const isNewDayEmpty =
      newDayRows.length === 1 &&
      !newDayRows[0].subjectId &&
      !newDayRows[0].teacherId &&
      !newDayRows[0].timeFrom &&
      !newDayRows[0].timeTo;

    const hasCurrentDayData = currentDayRows.some(
      (row) => row.subjectId || row.teacherId || row.timeFrom || row.timeTo
    );

    if (isNewDayEmpty && hasCurrentDayData) {
      setModalRowsByDay((prev) => ({
        ...prev,
        [newDay]: currentDayRows.map((row) => ({ ...row })),
      }));
    }

    setActiveTab(newDay);
  };

  const handleDeleteClick = (slot) => {
    setSlotToDelete(slot);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!slotToDelete) return;
    setLoading(true);
    try {
      const payload = {
        routine_id: slotToDelete.raw._id,
        class_id: slotToDelete.raw.class_id,
        section_id: slotToDelete.raw.section_id,
        day: slotToDelete.raw.day,
        startTime: slotToDelete.period.startTime,
      };
      const response = await axiosInstance.delete(`/v1/class-routines/period`, {
        data: payload,
      });
      if (response.data.success) {
        toast.success("পিরিয়ডটি মুছে ফেলা হয়েছে");
        fetchRoutines();
      }
      setIsDeleteModalOpen(false);
      setSlotToDelete(null);
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("পিরিয়ডটি মুছে ফেলা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!selectedClassId || !selectedSectionId) {
      toast.error("অনুগ্রহ করে ক্লাস এবং সেকশন নির্বাচন করুন");
      return;
    }

    setLoading(true);
    try {
      const promises = [];
      let totalPeriods = 0;

      DAYS_OF_WEEK.forEach((day) => {
        const periods = modalRowsByDay[day]
          .map((row) => ({
            startTime: row.timeFrom || "09:00",
            endTime: row.timeTo || "10:00",
            subject_id: row.subjectId,
            teacher_id: row.teacherId,
            roomNumber: "101",
          }))
          .filter((r) => r.subject_id && r.teacher_id);

        if (periods.length > 0) {
          totalPeriods += periods.length;
          const payload = {
            routine_id: currentSlot?.day === day ? currentSlot._id : null,
            class_id: selectedClassId,
            section_id: selectedSectionId,
            day: day,
            overwrite: !!(currentSlot?._id && currentSlot?.day === day),
            periods: periods,
          };
          promises.push(axiosInstance.post("/v1/class-routines", payload));
        }
      });

      if (totalPeriods === 0) {
        toast.error("অন্তত একটি বিষয় ও শিক্ষক নির্বাচন করুন");
        setLoading(false);
        return;
      }

      await Promise.all(promises);
      toast.success("ক্লাস রুটিন সফলভাবে আপডেট হয়েছে!");
      fetchRoutines();
      setIsModalOpen(false);
    } catch (err) {
      console.error("Submit error:", err);
      toast.error("রুটিন সংরক্ষণ করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  const getSlotsByDay = (day) => {
    const dayRoutine = scheduleData.find((item) => item.day === day);
    if (!dayRoutine) return [];
    return (dayRoutine.periods || []).map((p, idx) => ({
      _id: `${dayRoutine._id}-${idx}`,
      day,
      timeRange: `${p.startTime} - ${p.endTime}`,
      subject: p.subject?.name || "Subject",
      teacher: p.teacher?.name || "Teacher",
      teacherImage: p.teacher?.image,
      subjectId: p.subjectId,
      teacherId: p.teacherId,
      raw: dayRoutine,
      period: p,
    }));
  };

  const totalWeeklyPeriods = useMemo(
    () =>
      DAYS_OF_WEEK.reduce((sum, day) => sum + getSlotsByDay(day).length, 0),
    [scheduleData]
  );

  const handleExport = async () => {
    if (scheduleData.length === 0) {
      toast.error("এক্সপোর্ট করার মতো কোনো রুটিন নেই");
      return;
    }

    setLoading(true);
    try {
      const printContent = document.getElementById("printable-routine");
      if (!printContent) return;

      const a4WidthPx = 1123;
      const a4HeightPx = 794;

      const dataUrl = await toPng(printContent, {
        pixelRatio: 2,
        width: a4WidthPx,
        height: a4HeightPx,
        style: { transform: "none" },
      });

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: [a4WidthPx, a4HeightPx],
      });

      doc.addImage(dataUrl, "PNG", 0, 0, a4WidthPx, a4HeightPx);

      const className =
        classes.find((c) => c._id === selectedClassId)?.name || "Class";
      const sectionName =
        sections.find((s) => s._id === selectedSectionId)?.name || "Section";

      doc.save(`${className}_${sectionName}_Routine.pdf`);
      toast.success("রুটিন সফলভাবে ডাউনলোড হয়েছে!");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("রুটিন এক্সপোর্ট করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  const selectedClassName =
    classes.find((c) => c._id === selectedClassId)?.name || "—";
  const selectedSectionName =
    sections.find((s) => s._id === selectedSectionId)?.name || "—";

  const renderSlotCard = (slot, slotIndex) => (
    <div
      key={slot._id}
      className={`p-3.5 rounded-2xl border shadow-xs flex flex-col gap-2.5 group relative transition-all hover:shadow-md ${getSlotAccent(
        slotIndex
      )}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold opacity-85">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {slot.timeRange}
        </span>
        <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => handleEditSlot(slot.raw)}
            className="w-6 h-6 rounded-lg bg-white/90 dark:bg-slate-900/90 text-[#1C7D5A] shadow-xs flex items-center justify-center cursor-pointer active:scale-95"
            title="সম্পাদনা"
          >
            <Edit2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => handleDeleteClick(slot)}
            className="w-6 h-6 rounded-lg bg-white/90 dark:bg-slate-900/90 text-rose-500 shadow-xs flex items-center justify-center cursor-pointer active:scale-95"
            title="মুছুন"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2">
        <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-75" />
        <p className="text-xs sm:text-[13px] font-extrabold leading-snug">
          {slot.subjectId?.name || slot.subject}
        </p>
      </div>

      <div className="flex items-center gap-2 bg-white/70 dark:bg-slate-900/50 px-2 py-1 rounded-xl w-fit max-w-full border border-white/60 dark:border-white/10">
        <div className="w-5 h-5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
          {slot.teacherId?.image || slot.teacherImage ? (
            <img
              src={slot.teacherId?.image || slot.teacherImage}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-3 h-3 text-slate-500" />
          )}
        </div>
        <span className="text-[11px] font-bold truncate">
          {slot.teacherId?.name || slot.teacher}
        </span>
      </div>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500 space-y-4 min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 rounded-none md:rounded-3xl overflow-x-hidden px-4 sm:px-6 pb-8 font-bangla">
      <AcademicPageHeader
        title="ক্লাস রুটিন"
        showTabs={false}
        rightAction={
          <button
            type="button"
            onClick={handleAddSlot}
            className="px-3.5 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm shadow-[#1C7D5A]/20 active:scale-95 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">রুটিন যোগ করুন</span>
            <span className="sm:hidden">যোগ করুন</span>
          </button>
        }
      />

      {/* Inline Class / Section Filter Bar */}
      <div className="bg-surface border border-border rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <SelectInputField
              title="ক্লাস নির্বাচন করুন"
              options={classes.map((c) => ({ value: c._id, label: c.name }))}
              value={selectedClassId}
              setValue={(val) => {
                setSelectedClassId(val);
                setSelectedSectionId("");
              }}
            />
          </div>
          <div className="sm:col-span-4">
            <SelectInputField
              title="সেকশন নির্বাচন করুন"
              options={filteredSections.map((s) => ({
                value: s._id,
                label: s.name,
              }))}
              value={selectedSectionId}
              setValue={setSelectedSectionId}
            />
          </div>
          <div className="sm:col-span-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(true)}
              disabled={!selectedClassId || !selectedSectionId}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#1C7D5A]/10 text-fg-main hover:text-[#1C7D5A] dark:hover:text-emerald-300 border border-border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <FileDown className="w-4 h-4" />
              <span>প্রিভিউ ও এক্সপোর্ট</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Timetable Card */}
      <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-fg-main leading-tight">
                সাপ্তাহিক সময়সূচি
              </h2>
              {selectedClassId && selectedSectionId && (
                <p className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300">
                  {selectedClassName} • {selectedSectionName} • মোট{" "}
                  {toBanglaDigits(totalWeeklyPeriods)} পিরিয়ড
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="w-9 h-9 text-[#1C7D5A] animate-spin mb-3" />
              <p className="text-xs sm:text-sm font-bold text-fg-muted">
                রুটিন লোড হচ্ছে...
              </p>
            </div>
          ) : !selectedClassId || !selectedSectionId ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border-2 border-dashed border-border bg-slate-50/50 dark:bg-slate-800/30">
              <div className="w-14 h-14 rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center mb-3">
                <Calendar className="w-7 h-7" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-fg-main">
                কোনো রুটিন নির্বাচন করা হয়নি
              </h3>
              <p className="text-xs text-fg-muted mt-1 max-w-md">
                ক্লাস রুটিন দেখতে বা নতুন রুটিন তৈরি করতে উপরের ড্রপডাউন থেকে ক্লাস ও সেকশন নির্বাচন করুন।
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Day Selector & Stacked Cards */}
              <div className="md:hidden space-y-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {DAYS_OF_WEEK.map((day) => {
                    const count = getSlotsByDay(day).length;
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
                  {getSlotsByDay(mobileDay).length > 0 ? (
                    getSlotsByDay(mobileDay).map((slot, idx) =>
                      renderSlotCard(slot, idx)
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
                  const slots = getSlotsByDay(day);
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
                          {toBanglaDigits(slots.length)}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {slots.length > 0 ? (
                          slots.map((slot, slotIndex) =>
                            renderSlotCard(slot, slotIndex)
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

      {/* Add / Edit Routine Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentSlot?._id ? "রুটিন সম্পাদনা করুন" : "নতুন রুটিন যোগ করুন"}
        width="w-full lg:max-w-[1000px]"
      >
        <div className="space-y-4 font-bangla">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <SelectInputField
              title="ক্লাস"
              value={selectedClassId}
              setValue={(val) => {
                setSelectedClassId(val);
                setSelectedSectionId("");
              }}
              options={classes.map((c) => ({ value: c._id, label: c.name }))}
            />
            <SelectInputField
              title="সেকশন"
              value={selectedSectionId}
              setValue={setSelectedSectionId}
              options={filteredSections.map((s) => ({
                value: s._id,
                label: s.name,
              }))}
            />
            <SelectInputField
              title="পিরিয়ড সময়কাল"
              value={duration}
              setValue={setDuration}
              options={[
                { value: "40 min", label: "৪০ মিনিট" },
                { value: "1 hr", label: "১ ঘণ্টা" },
              ]}
            />
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-border">
            <div className="flex items-center gap-1 border-b border-border mb-4 overflow-x-auto no-scrollbar">
              {DAYS_OF_WEEK.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleTabChange(day)}
                  className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold transition-all relative whitespace-nowrap cursor-pointer ${
                    activeTab === day
                      ? "text-[#1C7D5A] dark:text-emerald-300"
                      : "text-fg-muted hover:text-fg-main"
                  }`}
                >
                  {DAY_LABELS_BN[day]}
                  {activeTab === day && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#1C7D5A] rounded-t-full" />
                  )}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {modalRowsByDay[activeTab].map((row, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end p-3 rounded-xl bg-surface border border-border"
                >
                  <div className="sm:col-span-3">
                    <label className="text-xs font-bold text-fg-main mb-1 block">
                      বিষয় <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={row.subjectId}
                      onChange={(e) => {
                        const newRows = [...modalRowsByDay[activeTab]];
                        newRows[index].subjectId = e.target.value;
                        setModalRowsByDay({
                          ...modalRowsByDay,
                          [activeTab]: newRows,
                        });
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl text-xs sm:text-sm outline-none focus:border-[#1C7D5A]"
                    >
                      <option value="">--নির্বাচন--</option>
                      {availableSubjects?.map((item, i) => (
                        <option key={i} value={item?._id}>
                          {item?.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-xs font-bold text-fg-main mb-1 block">
                      শিক্ষক <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={row.teacherId}
                      onChange={(e) => {
                        const newRows = [...modalRowsByDay[activeTab]];
                        newRows[index].teacherId = e.target.value;
                        setModalRowsByDay({
                          ...modalRowsByDay,
                          [activeTab]: newRows,
                        });
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl text-xs sm:text-sm outline-none focus:border-[#1C7D5A]"
                    >
                      <option value="">--নির্বাচন--</option>
                      {teachers?.map((item, i) => (
                        <option key={i} value={item?._id}>
                          {item?.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-fg-main mb-1 block">
                      শুরু <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="time"
                      required
                      value={row.timeFrom}
                      onChange={(e) => {
                        const newRows = [...modalRowsByDay[activeTab]];
                        newRows[index].timeFrom = e.target.value;
                        setModalRowsByDay({
                          ...modalRowsByDay,
                          [activeTab]: newRows,
                        });
                      }}
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl text-xs sm:text-sm outline-none focus:border-[#1C7D5A]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-fg-main mb-1 block">
                      শেষ <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="time"
                      required
                      value={row.timeTo}
                      onChange={(e) => {
                        const newRows = [...modalRowsByDay[activeTab]];
                        newRows[index].timeTo = e.target.value;
                        setModalRowsByDay({
                          ...modalRowsByDay,
                          [activeTab]: newRows,
                        });
                      }}
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-border text-fg-main rounded-xl text-xs sm:text-sm outline-none focus:border-[#1C7D5A]"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const newRows = modalRowsByDay[activeTab].filter(
                          (_, i) => i !== index
                        );
                        setModalRowsByDay({
                          ...modalRowsByDay,
                          [activeTab]:
                            newRows.length > 0
                              ? newRows
                              : [{ ...initialRows }],
                        });
                      }}
                      className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer transition-colors"
                      title="মুছুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {index === modalRowsByDay[activeTab].length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newRows = [
                            ...modalRowsByDay[activeTab],
                            { ...initialRows },
                          ];
                          setModalRowsByDay({
                            ...modalRowsByDay,
                            [activeTab]: newRows,
                          });
                        }}
                        className="p-2 text-[#1C7D5A] hover:bg-[#1C7D5A]/10 rounded-xl cursor-pointer transition-colors"
                        title="আরও পিরিয়ড যোগ করুন"
                      >
                        <CirclePlus className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-fg-muted rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2.5 bg-[#1C7D5A] hover:bg-[#123628] text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60"
            >
              {currentSlot?._id ? "আপডেট করুন" : "সংরক্ষণ করুন"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onDelete={confirmDelete}
        itemName="পিরিয়ড"
        title="পিরিয়ড মুছে ফেলুন"
        cancelText="বাতিল"
        confirmText="মুছে ফেলুন"
      />

      {/* Routine Preview Modal */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title="রুটিন প্রিভিউ ও এক্সপোর্ট"
        width="w-full lg:max-w-[850px]"
      >
        <div className="flex flex-col gap-4 font-bangla">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleExport}
              disabled={loading}
              className="px-5 py-2 bg-[#1C7D5A] hover:bg-[#123628] text-white rounded-xl flex items-center gap-2 font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-4 h-4" />
              {loading ? "এক্সপোর্ট হচ্ছে..." : "PDF ডাউনলোড করুন"}
            </button>
          </div>
          <div className="overflow-auto bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl flex justify-center max-h-[70vh]">
            <div
              id="printable-routine"
              className="w-[794px] shrink-0 min-h-[1123px] bg-white relative z-0 flex flex-col font-bangla shadow-lg"
            >
              <div className="absolute inset-0 flex items-center justify-center opacity-[0.05] pointer-events-none z-0 overflow-hidden">
                <img
                  src={currentMadrasa?.logo || logo}
                  alt=""
                  className="w-[40%] max-w-2xl object-contain grayscale"
                />
              </div>

              <div className="p-8 flex-grow flex flex-col relative z-10">
                <div className="text-center border-b-[3px] border-[#1C7D5A] pb-4 mb-6">
                  <div className="flex items-center justify-center gap-4 mb-2">
                    <img
                      src={currentMadrasa?.logo || logo}
                      alt=""
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#1C7D5A]/20"
                    />
                    <div className="text-left">
                      <h2 className="text-3xl font-black text-[#123628] leading-tight">
                        {currentMadrasa?.name ||
                          "পাকুন্ডা ইসলামিয়া মাদ্রাসা ও এতিমখানা"}
                      </h2>
                      <p className="text-xs font-bold text-slate-600">
                        {currentMadrasa?.address ||
                          "পাকুন্ডা, সোনামুড়ী, নারায়ণগঞ্জ"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center mb-6">
                  <h3 className="inline-block px-6 py-1.5 rounded-full bg-[#1C7D5A] text-white text-lg font-extrabold">
                    ক্লাস রুটিন
                  </h3>
                </div>

                <div className="flex-grow">
                  <div className="flex justify-between text-sm font-extrabold text-[#123628] mb-3 px-2">
                    <span>ক্লাস: {selectedClassName}</span>
                    <span>সেকশন: {selectedSectionName}</span>
                  </div>
                  <table className="w-full text-left border-collapse border-2 border-[#1C7D5A]">
                    <thead>
                      <tr className="bg-[#1C7D5A] text-white">
                        <th className="p-3 font-bold border border-[#1C7D5A] text-center w-32">
                          দিন
                        </th>
                        <th className="p-3 font-bold border border-[#1C7D5A] text-center w-40">
                          সময়
                        </th>
                        <th className="p-3 font-bold border border-[#1C7D5A]">
                          বিষয়
                        </th>
                        <th className="p-3 font-bold border border-[#1C7D5A]">
                          শিক্ষক
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {DAYS_OF_WEEK.map((day) => {
                        const slots = getSlotsByDay(day);
                        if (slots.length === 0) return null;
                        return slots.map((slot, index) => (
                          <tr
                            key={slot._id}
                            className="border-b border-[#1C7D5A]/40"
                          >
                            {index === 0 && (
                              <td
                                rowSpan={slots.length}
                                className="px-3 py-2 font-black border border-[#1C7D5A]/40 text-center bg-emerald-50 text-[#123628] align-middle"
                              >
                                {DAY_LABELS_BN[day]}
                              </td>
                            )}
                            <td className="px-3 py-2 font-bold border border-[#1C7D5A]/40 text-center text-slate-700 text-sm">
                              {slot.timeRange}
                            </td>
                            <td className="px-3 py-2 font-extrabold border border-[#1C7D5A]/40 text-slate-900">
                              {slot.subjectId?.name || slot.subject}
                            </td>
                            <td className="px-3 py-2 font-bold border border-[#1C7D5A]/40 text-slate-700">
                              {slot.teacherId?.name || slot.teacher}
                            </td>
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-auto pt-12 pb-6 flex justify-end">
                  <div className="text-center w-48 mr-6">
                    <div className="pt-2 border-t-2 border-slate-800">
                      <p className="text-sm font-black text-slate-800">
                        প্রধান শিক্ষক / মুহতামিম
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#123628] text-white py-3.5 px-8 flex justify-center items-center gap-10 text-xs font-bold mt-auto shrink-0">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#EAB33C]" />
                  <span>{currentMadrasa?.website || "madrasasheba.com"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#EAB33C]" />
                  <span>{currentMadrasa?.phone || "01986566021"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ClassSchedule;
