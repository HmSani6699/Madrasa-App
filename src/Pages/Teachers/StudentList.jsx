import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Search,
  Phone,
  Eye,
  MessageSquare,
  X,
  Loader2,
  CalendarCheck,
  Award,
  BookOpen,
} from "lucide-react";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";
import {
  TeacherHeroHeader,
  TeacherSegmentedTabs,
} from "../../components/Teacher/TeacherHeader";

const StudentList = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);

  const [selectedClass, setSelectedClass] = useState("all");
  const [selectedSection, setSelectedSection] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentSummary, setStudentSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getDirectoryStudents({
        class_id: selectedClass,
        section_id: selectedSection,
      });
      if (res?.success) {
        setStudents(res.data.students || []);
        setClasses(res.data.classes || []);
        setSections(res.data.sections || []);
      }
    } catch (err) {
      console.error("Failed to load students:", err);
      toast.error("শিক্ষার্থীর তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [selectedClass, selectedSection]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const filteredSections = useMemo(() => {
    if (selectedClass === "all") return [];
    return sections.filter((s) => String(s.class_id) === String(selectedClass));
  }, [sections, selectedClass]);

  const filteredStudents = useMemo(() => {
    if (!searchTerm.trim()) return students;
    const q = searchTerm.toLowerCase();
    return students.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        String(s.roll || "").toLowerCase().includes(q) ||
        String(s.student_id || "").toLowerCase().includes(q) ||
        (s.guardianName || "").toLowerCase().includes(q) ||
        (s.guardianPhone || "").toLowerCase().includes(q)
    );
  }, [students, searchTerm]);

  const openStudentModal = async (student) => {
    setSelectedStudent(student);
    setStudentSummary(null);
    setSummaryLoading(true);
    try {
      const res = await teacherService.getStudentSummary(student.id);
      if (res?.success) {
        setStudentSummary(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch student summary:", err);
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Figma Curved Hero Header */}
      <TeacherHeroHeader
        subtitle="স্বাগতম"
        title="শ্রেণি ব্যবস্থাপনা"
        description={`মোট ${filteredStudents.length} জন সক্রিয় শিক্ষার্থী ও অভিভাবকের তথ্য`}
      />

      {/* Figma 2-Tab Switch: Students | Attendance */}
      <TeacherSegmentedTabs
        activeTab="students"
        onChange={(tabId) => {
          if (tabId === "attendance") navigate("/teacher/attendance/daily");
        }}
        tabs={[
          { id: "students", label: "শিক্ষার্থী", icon: Users, count: filteredStudents.length },
          { id: "attendance", label: "দৈনিক হাজিরা", icon: CalendarCheck },
        ]}
      />

      {/* Search & Filter Bar */}
      <div className="bg-surface border border-border rounded-3xl p-4 shadow-[0_4px_16px_rgba(18,54,40,0.04)] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="শিক্ষার্থীর নাম, রোল বা অভিভাবক খুঁজুন..."
            className="w-full pl-4 pr-11 py-2.5 rounded-2xl border border-border bg-[#F8FAF9] dark:bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
          />
          <span className="absolute right-1.5 top-1.5 w-8 h-8 rounded-xl bg-[#1C7D5A] text-white flex items-center justify-center pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
        </div>

        <select
          value={selectedClass}
          onChange={(e) => {
            setSelectedClass(e.target.value);
            setSelectedSection("all");
          }}
          className="px-3.5 py-2.5 rounded-2xl border border-border bg-[#F8FAF9] dark:bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
        >
          <option value="all">সকল শ্রেণি</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          disabled={selectedClass === "all"}
          className="px-3.5 py-2.5 rounded-2xl border border-border bg-[#F8FAF9] dark:bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A] disabled:opacity-50"
        >
          <option value="all">সকল শাখা</option>
          {filteredSections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>শিক্ষার্থীর তালিকা লোড হচ্ছে...</span>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            কোনো শিক্ষার্থী পাওয়া যায়নি।
          </div>
        ) : (
          <>
            {/* Mobile Student Directory Card List */}
            <div className="md:hidden divide-y divide-border/70">
              {filteredStudents.map((student) => (
                <div key={student.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      onClick={() => openStudentModal(student)}
                      className="flex items-center gap-3 min-w-0 cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                        {student.photo ? (
                          <img src={student.photo} alt={student.name} className="w-full h-full object-cover" />
                        ) : (
                          student.name.charAt(0)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-fg-main truncate">{student.name}</p>
                        <p className="text-[11px] text-fg-muted truncate">
                          রোল #{student.roll || "—"} • {student.className}
                          {student.sectionName ? ` (${student.sectionName})` : ""}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                    <div className="min-w-0 pr-2">
                      <p className="text-[11px] font-semibold text-fg-main truncate">{student.guardianName}</p>
                      {student.guardianPhone && (
                        <a href={`tel:${student.guardianPhone}`} className="text-[11px] text-[#1C7D5A] inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {student.guardianPhone}
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openStudentModal(student)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] text-xs font-bold active:scale-95 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> বিস্তারিত
                      </button>
                      {student.guardian_id && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/teacher/message?guardian_id=${student.guardian_id}&student_id=${student.id}`)
                          }
                          className="p-2 rounded-xl border border-border text-fg-muted active:scale-95 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">রোল / আইডি</th>
                  <th className="px-4 py-3 text-left">শিক্ষার্থীর নাম</th>
                  <th className="px-4 py-3 text-left">শ্রেণি ও শাখা</th>
                  <th className="px-4 py-3 text-left">অভিভাবক ও ফোন</th>
                  <th className="px-4 py-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-bold text-fg-main">
                        #{student.roll || "—"}
                      </span>
                      {student.student_id && (
                        <p className="text-[10px] text-fg-muted">{student.student_id}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                          {student.photo ? (
                            <img
                              src={student.photo}
                              alt={student.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            student.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-fg-main">{student.name}</p>
                          {student.bloodGroup && (
                            <p className="text-[10px] text-fg-muted">রক্তের গ্রুপ: {student.bloodGroup}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-fg-main">
                      {student.className}
                      {student.sectionName ? ` (${student.sectionName})` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-bold text-fg-main">{student.guardianName}</p>
                      {student.guardianPhone && (
                        <a
                          href={`tel:${student.guardianPhone}`}
                          className="text-[11px] text-[#1C7D5A] hover:underline inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          {student.guardianPhone}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openStudentModal(student)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          বিস্তারিত
                        </button>
                        {student.guardian_id && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/teacher/message?guardian_id=${student.guardian_id}&student_id=${student.id}`
                              )
                            }
                            className="p-2 rounded-lg border border-border hover:border-[#1C7D5A] text-fg-muted hover:text-[#1C7D5A] cursor-pointer"
                            title="অভিভাবককে বার্তা পাঠান"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Student Quick Profile Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#123628] to-[#1C7D5A] p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center font-bold text-lg overflow-hidden shrink-0">
                  {selectedStudent.photo ? (
                    <img
                      src={selectedStudent.photo}
                      alt={selectedStudent.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    selectedStudent.name.charAt(0)
                  )}
                </div>
                <div>
                  <h2 className="text-base font-bold">{selectedStudent.name}</h2>
                  <p className="text-xs text-emerald-100/85">
                    {selectedStudent.className}
                    {selectedStudent.sectionName ? ` (${selectedStudent.sectionName})` : ""} • রোল{" "}
                    {selectedStudent.roll || "—"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="p-3.5 rounded-xl bg-background border border-border flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-fg-muted">অভিভাবক</p>
                  <p className="text-sm font-bold text-fg-main">{selectedStudent.guardianName}</p>
                  <p className="text-xs text-[#1C7D5A]">{selectedStudent.guardianPhone || "—"}</p>
                </div>
                {selectedStudent.guardian_id && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedStudent;
                      setSelectedStudent(null);
                      navigate(`/teacher/message?guardian_id=${target.guardian_id}&student_id=${target.id}`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    বার্তা পাঠান
                  </button>
                )}
              </div>

              {summaryLoading ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-background border border-border text-center">
                      <CalendarCheck className="w-4 h-4 text-[#1C7D5A] mx-auto mb-1" />
                      <p className="text-base font-bold text-fg-main">
                        {studentSummary?.attendance?.rate !== null &&
                        studentSummary?.attendance?.rate !== undefined
                          ? `${studentSummary.attendance.rate}%`
                          : "—"}
                      </p>
                      <p className="text-[10px] text-fg-muted">উপস্থিতির হার</p>
                    </div>
                    <div className="p-3 rounded-xl bg-background border border-border text-center">
                      <p className="text-base font-bold text-emerald-600 mt-1">
                        {studentSummary?.attendance?.present ?? 0}
                      </p>
                      <p className="text-[10px] text-fg-muted">মোট উপস্থিত</p>
                    </div>
                    <div className="p-3 rounded-xl bg-background border border-border text-center">
                      <p className="text-base font-bold text-rose-600 mt-1">
                        {studentSummary?.attendance?.absent ?? 0}
                      </p>
                      <p className="text-[10px] text-fg-muted">মোট অনুপস্থিত</p>
                    </div>
                  </div>

                  {studentSummary?.hifz && (
                    <div className="p-3.5 rounded-xl bg-[#e8f5f0]/60 dark:bg-[#1C7D5A]/15 border border-[#1C7D5A]/20 space-y-1">
                      <p className="text-xs font-bold text-[#1C7D5A] flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        সর্বশেষ হিফজ তথ্য ({studentSummary.hifz.date})
                      </p>
                      <p className="text-xs text-fg-main">
                        সবক: পারা {studentSummary.hifz.sabak?.para || "—"}, পৃষ্ঠা{" "}
                        {studentSummary.hifz.sabak?.page || "—"}
                      </p>
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-bold text-fg-main flex items-center gap-1.5 mb-2">
                      <Award className="w-3.5 h-3.5 text-[#EAB33C]" />
                      সাম্প্রতিক পরীক্ষার ফলাফল
                    </h4>
                    {studentSummary?.results?.length ? (
                      <div className="space-y-1.5">
                        {studentSummary.results.slice(0, 5).map((r) => (
                          <div
                            key={r.id}
                            className="px-3 py-2 rounded-lg bg-background border border-border flex items-center justify-between text-xs"
                          >
                            <span className="font-semibold text-fg-main">
                              {r.subjectName} ({r.examName})
                            </span>
                            <span className="font-bold text-[#1C7D5A]">
                              {r.marks_obtained} / {r.total_marks}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-fg-muted">এখনো কোনো পরীক্ষার নম্বর পাওয়া যায়নি।</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentList;
