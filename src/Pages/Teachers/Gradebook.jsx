import { useState, useEffect, useCallback, useMemo } from "react";
import {
  GraduationCap,
  Search,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../api/axiosInstance";
import teacherService from "../../services/teacherService";

const Gradebook = () => {
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");

  const [rows, setRows] = useState([]);
  const [grades, setGrades] = useState([]);
  const [totalMarks, setTotalMarks] = useState(100);
  const [passMarks, setPassMarks] = useState(33);
  const [searchTerm, setSearchTerm] = useState("");

  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [examRes, classRes] = await Promise.all([
          axiosInstance.get("/v1/exam-names"),
          axiosInstance.get("/v1/classes"),
        ]);
        if (examRes.data?.success) {
          const exList = examRes.data.data || [];
          setExams(exList);
          if (exList.length > 0) setSelectedExam(exList[0]._id);
        }
        if (classRes.data?.success) {
          const clList = classRes.data.data || [];
          setClasses(clList);
          if (clList.length > 0) setSelectedClass(clList[0]._id);
        }
      } catch (err) {
        console.error("Failed to load exam/class metadata:", err);
        toast.error("পরীক্ষা ও শ্রেণির তথ্য লোড করা যায়নি");
      } finally {
        setLoadingMeta(false);
      }
    };
    fetchInitial();
  }, []);

  useEffect(() => {
    if (!selectedClass) {
      setSubjects([]);
      setSelectedSubject("");
      return;
    }
    const fetchSubjects = async () => {
      try {
        const res = await axiosInstance.get(`/v1/subjects?class_id=${selectedClass}`);
        if (res.data?.success) {
          const list = res.data.data || [];
          setSubjects(list);
          setSelectedSubject(list[0]?._id || "");
        }
      } catch (err) {
        console.error("Failed to load subjects:", err);
      }
    };
    fetchSubjects();
  }, [selectedClass]);

  const fetchGradebookRows = useCallback(async () => {
    if (!selectedExam || !selectedClass || !selectedSubject) {
      setRows([]);
      return;
    }
    try {
      setLoadingRows(true);
      const res = await teacherService.getGradebook({
        exam_id: selectedExam,
        class_id: selectedClass,
        subject_id: selectedSubject,
      });
      if (res?.success) {
        setRows(res.data.rows || []);
        setGrades(res.data.grades || []);
        setTotalMarks(res.data.total_marks || 100);
        setPassMarks(res.data.pass_marks || 33);
      }
    } catch (err) {
      console.error("Failed to load gradebook:", err);
      toast.error("নম্বর তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoadingRows(false);
    }
  }, [selectedExam, selectedClass, selectedSubject]);

  useEffect(() => {
    fetchGradebookRows();
  }, [fetchGradebookRows]);

  const handleRowChange = (studentId, field, value) => {
    if (field === "marks_obtained") {
      if (value !== "" && (Number(value) < 0 || Number(value) > Number(totalMarks))) return;
    }
    setRows((prev) =>
      prev.map((row) => (row.student_id === studentId ? { ...row, [field]: value } : row))
    );
  };

  const getGradeLabel = (marks) => {
    if (marks === "" || marks === null || marks === undefined) return null;
    const pct = totalMarks > 0 ? (Number(marks) / Number(totalMarks)) * 100 : 0;
    const matched = grades.find((g) => pct >= g.min_marks && pct <= g.max_marks);
    return matched ? matched.name : Number(marks) >= passMarks ? "পাস" : "ফেল";
  };

  const handleSaveMarks = async () => {
    if (!selectedExam || !selectedClass || !selectedSubject) {
      toast.error("অনুগ্রহ করে পরীক্ষা, শ্রেণি ও বিষয় নির্বাচন করুন");
      return;
    }
    const entries = rows
      .filter((r) => r.marks_obtained !== "" && r.marks_obtained !== null && r.marks_obtained !== undefined)
      .map((r) => ({
        student_id: r.student_id,
        marks_obtained: Number(r.marks_obtained),
        remarks: r.remarks || "",
      }));

    if (entries.length === 0) {
      toast.error("অন্তত একজন শিক্ষার্থীর নম্বর লিখুন");
      return;
    }

    try {
      setSaving(true);
      const res = await teacherService.saveGradebook({
        exam_id: selectedExam,
        class_id: selectedClass,
        subject_id: selectedSubject,
        total_marks: Number(totalMarks),
        entries,
      });
      if (res?.success) {
        toast.success(res.message || "নম্বর সফলভাবে সংরক্ষণ করা হয়েছে");
        fetchGradebookRows();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "নম্বর সংরক্ষণ ব্যর্থ হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!searchTerm.trim()) return rows;
    const q = searchTerm.toLowerCase();
    return rows.filter(
      (r) =>
        (r.name || "").toLowerCase().includes(q) ||
        String(r.roll || "").toLowerCase().includes(q) ||
        String(r.student_code || "").toLowerCase().includes(q)
    );
  }, [rows, searchTerm]);

  const enteredCount = rows.filter((r) => r.marks_obtained !== "" && r.marks_obtained !== null).length;

  return (
    <div className="space-y-5 pb-12 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">পরীক্ষার নম্বর এন্ট্রি</h1>
            <p className="text-xs text-fg-muted">
              পরীক্ষা, শ্রেণি ও বিষয় নির্বাচন করে শিক্ষার্থীদের প্রাপ্ত নম্বর সংরক্ষণ করুন
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveMarks}
          disabled={saving || rows.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          নম্বর সংরক্ষণ করুন
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">পরীক্ষা</label>
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            disabled={loadingMeta}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            {exams.length === 0 && <option value="">কোনো পরীক্ষা নেই</option>}
            {exams.map((ex) => (
              <option key={ex._id} value={ex._id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">শ্রেণি</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            disabled={loadingMeta}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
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
          <label className="text-xs font-semibold text-fg-muted block mb-1">বিষয়</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            disabled={!selectedClass}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            {subjects.length === 0 && <option value="">কোনো বিষয় নেই</option>}
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-fg-muted block mb-1">পূর্ণমান (Total Marks)</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={totalMarks}
            onChange={(e) => setTotalMarks(Math.max(1, Number(e.target.value) || 100))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
          />
        </div>
      </div>

      {/* Gradebook Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold text-fg-main">শিক্ষার্থীদের নম্বর তালিকা</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] text-[11px] font-bold">
              এন্ট্রি সম্পন্ন: {enteredCount} / {rows.length}
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-fg-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="নাম বা রোল খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
            />
          </div>
        </div>

        {loadingRows ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>তথ্য লোড হচ্ছে...</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            নির্বাচিত পরীক্ষা, শ্রেণি ও বিষয়ের জন্য কোনো শিক্ষার্থী পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">রোল</th>
                  <th className="px-4 py-3 text-left">শিক্ষার্থীর নাম</th>
                  <th className="px-4 py-3 text-center">প্রাপ্ত নম্বর (/{totalMarks})</th>
                  <th className="px-4 py-3 text-center">গ্রেড / ফলাফল</th>
                  <th className="px-4 py-3 text-left">মন্তব্য (Remarks)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.map((row) => {
                  const gradeLabel = getGradeLabel(row.marks_obtained);
                  const passed =
                    row.marks_obtained !== "" && Number(row.marks_obtained) >= Number(passMarks);

                  return (
                    <tr key={row.student_id} className="hover:bg-background/60 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-fg-muted">
                        #{row.roll}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-fg-main">{row.name}</p>
                        {row.student_code && (
                          <p className="text-[11px] text-fg-muted">{row.student_code}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min={0}
                          max={totalMarks}
                          value={row.marks_obtained}
                          onChange={(e) =>
                            handleRowChange(row.student_id, "marks_obtained", e.target.value)
                          }
                          placeholder="00"
                          className="w-24 px-3 py-1.5 rounded-xl border border-border bg-background text-center text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {gradeLabel ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              passed
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5" />
                            )}
                            {gradeLabel}
                          </span>
                        ) : (
                          <span className="text-xs text-fg-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={row.remarks}
                          onChange={(e) => handleRowChange(row.student_id, "remarks", e.target.value)}
                          placeholder="মন্তব্য..."
                          className="w-full min-w-[150px] px-3 py-1.5 rounded-xl border border-border bg-background text-xs text-fg-main outline-none focus:border-[#1C7D5A]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Gradebook;
