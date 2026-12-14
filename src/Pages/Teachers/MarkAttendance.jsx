import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserCheck,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck,
  Calendar,
  Users,
  Save,
  RotateCcw,
  Loader2,
  MessageSquare,
} from "lucide-react";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";
import portalService from "../../services/portalService";
import axiosInstance from "../../api/axiosInstance";
import {
  TeacherHeroHeader,
  TeacherSegmentedTabs,
} from "../../components/Teacher/TeacherHeader";

const STATUS_OPTIONS = [
  {
    key: "present",
    label: "উপস্থিত",
    icon: CheckCircle2,
    activeCls: "bg-emerald-600 text-white border-emerald-600",
    idleCls: "bg-background text-fg-muted border-border hover:border-emerald-400 hover:text-emerald-600",
  },
  {
    key: "absent",
    label: "অনুপস্থিত",
    icon: XCircle,
    activeCls: "bg-rose-600 text-white border-rose-600",
    idleCls: "bg-background text-fg-muted border-border hover:border-rose-400 hover:text-rose-600",
  },
  {
    key: "late",
    label: "বিলম্বিত",
    icon: Clock,
    activeCls: "bg-amber-500 text-white border-amber-500",
    idleCls: "bg-background text-fg-muted border-border hover:border-amber-400 hover:text-amber-600",
  },
  {
    key: "leave",
    label: "ছুটি",
    icon: FileCheck,
    activeCls: "bg-blue-600 text-white border-blue-600",
    idleCls: "bg-background text-fg-muted border-border hover:border-blue-400 hover:text-blue-600",
  },
];

const MarkAttendance = () => {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [smsSettings, setSmsSettings] = useState(null);
  const [sendAutoSms, setSendAutoSms] = useState(true);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [classesRes, sectionsRes, smsRes] = await Promise.all([
          axiosInstance.get("/v1/classes"),
          axiosInstance.get("/v1/sections"),
          portalService.getSmsSettings().catch(() => null),
        ]);
        if (classesRes.data?.success) {
          const list = classesRes.data.data || [];
          setClasses(list);
          if (list.length > 0) setSelectedClassId(list[0]._id);
        }
        if (sectionsRes.data?.success) {
          setSections(sectionsRes.data.data || []);
        }
        if (smsRes?.success && smsRes?.data?.settings) {
          setSmsSettings(smsRes.data.settings);
        }
      } catch (err) {
        console.error("Failed to load classes/sections:", err);
        toast.error("শ্রেণি ও শাখার তথ্য লোড করতে সমস্যা হয়েছে");
      } finally {
        setLoading(false);
      }
    };
    fetchInitial();
  }, []);

  const filteredSections = useMemo(() => {
    if (!selectedClassId) return [];
    return sections.filter(
      (s) => String(s.class_id || s.classId?._id || s.classId || "") === String(selectedClassId)
    );
  }, [sections, selectedClassId]);

  useEffect(() => {
    if (filteredSections.length > 0) {
      if (!filteredSections.find((s) => s._id === selectedSectionId)) {
        setSelectedSectionId(filteredSections[0]._id);
      }
    } else {
      setSelectedSectionId("");
    }
  }, [filteredSections, selectedSectionId]);

  const fetchStudentsAndAttendance = useCallback(async () => {
    if (!selectedClassId) return;
    try {
      setLoading(true);
      const studentParams = { class_id: selectedClassId, limit: 500 };
      if (selectedSectionId) studentParams.section_id = selectedSectionId;

      const attParams = {
        date: selectedDate,
        class_id: selectedClassId,
        type: "student",
      };
      if (selectedSectionId) attParams.section_id = selectedSectionId;

      const [studentsRes, attendanceRes] = await Promise.all([
        axiosInstance.get("/v1/students", { params: studentParams }),
        teacherService.getStudentAttendance(attParams),
      ]);

      const studentList = studentsRes.data?.success ? studentsRes.data.data || [] : [];
      setStudents(studentList);

      const statusMap = {};
      if (attendanceRes?.success && Array.isArray(attendanceRes.data)) {
        attendanceRes.data.forEach((r) => {
          const sid = String(r.student_id?._id || r.student_id || "");
          if (sid) statusMap[sid] = String(r.status || "present").toLowerCase();
        });
      }

      const initialAttendance = {};
      studentList.forEach((s) => {
        initialAttendance[s._id] = statusMap[s._id] || "present";
      });
      setAttendance(initialAttendance);
    } catch (err) {
      console.error("Failed to fetch students/attendance:", err);
      toast.error("শিক্ষার্থীর তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, selectedSectionId, selectedDate]);

  useEffect(() => {
    if (selectedClassId) {
      fetchStudentsAndAttendance();
    }
  }, [selectedClassId, selectedSectionId, selectedDate, fetchStudentsAndAttendance]);

  const handleStatusChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleBatchMark = (status) => {
    const next = {};
    students.forEach((s) => {
      next[s._id] = status;
    });
    setAttendance(next);
  };

  const handleSubmit = async () => {
    if (!selectedClassId || students.length === 0) return;
    try {
      setSubmitting(true);
      const records = students.map((s) => {
        const st = attendance[s._id] || "present";
        return {
          student_id: s._id,
          status: st.charAt(0).toUpperCase() + st.slice(1),
        };
      });

      const payload = {
        class_id: selectedClassId,
        date: selectedDate,
        records,
        sendSms: smsSettings?.attendance ? sendAutoSms : false,
      };
      if (selectedSectionId) payload.section_id = selectedSectionId;

      const res = await teacherService.markAttendance(payload);
      if (res?.smsSummary?.sentCount > 0) {
        toast.success(`হাজিরা সংরক্ষণ ও ${res.smsSummary.sentCount} জন অভিভাবককে SMS পাঠানো হয়েছে`);
      } else if (res?.smsSummary?.skippedReason === "insufficient_balance") {
        toast("হাজিরা সংরক্ষণ হয়েছে (অপর্যাপ্ত SMS ব্যালেন্সের কারণে SMS যায়নি)", { icon: "⚠️" });
      } else {
        toast.success("দৈনিক উপস্থিতি সফলভাবে সংরক্ষণ করা হয়েছে");
      }
      fetchStudentsAndAttendance();
    } catch (err) {
      toast.error(err?.response?.data?.message || "উপস্থিতি সংরক্ষণ করতে সমস্যা হয়েছে");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter((s) => {
      const fullName = [s.firstName, s.lastName].filter(Boolean).join(" ").trim() || s.name || "";
      const roll = String(s.roll_number || s.roll || "");
      const code = String(s.student_id || "");
      return (
        fullName.toLowerCase().includes(q) ||
        roll.toLowerCase().includes(q) ||
        code.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery]);

  const counts = useMemo(() => {
    const vals = Object.values(attendance);
    return {
      present: vals.filter((v) => v === "present").length,
      absent: vals.filter((v) => v === "absent").length,
      late: vals.filter((v) => v === "late").length,
      leave: vals.filter((v) => v === "leave").length,
    };
  }, [attendance]);

  return (
    <div className="space-y-5 pb-12 animate-in fade-in duration-500">
      {/* Figma Curved Hero Header */}
      <TeacherHeroHeader
        subtitle="স্বাগতম"
        title="শ্রেণি ও দৈনিক হাজিরা"
        description="শ্রেণি, শাখা ও তারিখ নির্বাচন করে হাজিরা গ্রহণ ও সংরক্ষণ করুন"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {smsSettings?.attendance && (
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/15 border border-white/20 text-xs font-semibold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendAutoSms}
                  onChange={(e) => setSendAutoSms(e.target.checked)}
                  className="accent-[#EAB33C] w-3.5 h-3.5"
                />
                <MessageSquare className="w-3.5 h-3.5 text-[#EAB33C]" />
                <span className="hidden sm:inline">অটো SMS</span>
              </label>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || students.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        }
      />

      {/* Figma 2-Tab Switch: Students | Attendance */}
      <TeacherSegmentedTabs
        activeTab="attendance"
        onChange={(tabId) => {
          if (tabId === "students") navigate("/teacher/student/list");
        }}
        tabs={[
          { id: "students", label: "শিক্ষার্থী", icon: Users },
          { id: "attendance", label: "দৈনিক হাজিরা", icon: UserCheck, count: students.length },
        ]}
      />

      {/* Filters & Controls */}
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-fg-muted flex items-center gap-1.5 mb-1.5">
              <Users className="w-3.5 h-3.5 text-[#1C7D5A]" /> শ্রেণি (Class)
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
            >
              {classes.length === 0 && <option value="">কোনো শ্রেণি নেই</option>}
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-fg-muted flex items-center gap-1.5 mb-1.5">
              শাখা (Section)
            </label>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
            >
              {filteredSections.length === 0 ? (
                <option value="">সকল শাখা</option>
              ) : (
                filteredSections.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-fg-muted flex items-center gap-1.5 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#1C7D5A]" /> তারিখ
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা রোল দিয়ে শিক্ষার্থী খুঁজুন..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBatchMark("present")}
              className="px-3.5 py-2 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              সবাই উপস্থিত
            </button>
            <button
              type="button"
              onClick={() => handleBatchMark("absent")}
              className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              সবাই অনুপস্থিত
            </button>
            <button
              type="button"
              onClick={fetchStudentsAndAttendance}
              className="p-2 rounded-xl border border-border bg-background hover:border-[#1C7D5A] text-fg-muted hover:text-[#1C7D5A] transition-colors cursor-pointer"
              title="রিসেট করুন"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-surface border border-border rounded-xl p-3.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-fg-muted">উপস্থিত</span>
          <span className="text-lg font-bold text-emerald-600">{counts.present}</span>
        </div>
        <div className="bg-surface border border-border rounded-xl p-3.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-fg-muted">অনুপস্থিত</span>
          <span className="text-lg font-bold text-rose-600">{counts.absent}</span>
        </div>
        <div className="bg-surface border border-border rounded-xl p-3.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-fg-muted">বিলম্বিত</span>
          <span className="text-lg font-bold text-amber-600">{counts.late}</span>
        </div>
        <div className="bg-surface border border-border rounded-xl p-3.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-fg-muted">ছুটি</span>
          <span className="text-lg font-bold text-blue-600">{counts.leave}</span>
        </div>
      </div>

      {/* Students Attendance List */}
      {loading ? (
        <div className="bg-surface border border-border rounded-2xl py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
          <span>শিক্ষার্থীর তালিকা লোড হচ্ছে...</span>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-14 text-center text-xs text-fg-muted">
          নির্বাচিত শ্রেণি ও শাখায় কোনো শিক্ষার্থী পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredStudents.map((student) => {
            const fullName =
              [student.firstName, student.lastName].filter(Boolean).join(" ").trim() ||
              student.name ||
              "শিক্ষার্থী";
            const roll = student.roll_number || student.roll || "—";
            const currentStatus = attendance[student._id] || "present";

            return (
              <div
                key={student._id}
                className="bg-surface border border-border rounded-2xl p-4 shadow-xs space-y-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                    {student.photo ? (
                      <img src={student.photo} alt={fullName} className="w-full h-full object-cover" />
                    ) : (
                      fullName.charAt(0)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-fg-main truncate">{fullName}</h4>
                    <p className="text-[11px] text-fg-muted">
                      রোল: {roll}
                      {student.student_id ? ` • আইডি: ${student.student_id}` : ""}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = currentStatus === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleStatusChange(student._id, opt.key)}
                        className={`py-2 px-1 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          active ? opt.activeCls : opt.idleCls
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MarkAttendance;
