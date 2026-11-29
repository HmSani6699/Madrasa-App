import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ClipboardCheck,
  Calendar,
  Clock,
  MapPin,
  Download,
  Printer,
  FileText,
  Loader2,
} from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import teacherService from "../../services/teacherService";

const TeacherExamSchedule = () => {
  const { currentMadrasa } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [examNames, setExamNames] = useState([]);
  const [classes, setClasses] = useState([]);

  const [selectedExam, setSelectedExam] = useState("all");
  const [selectedClass, setSelectedClass] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchSchedule = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getExamSchedule({
        exam_id: selectedExam,
        class_id: selectedClass,
      });
      if (res?.success) {
        setSchedules(res.data.schedules || []);
        setExamNames(res.data.examNames || []);
        setClasses(res.data.classes || []);
      }
    } catch (err) {
      console.error("Failed to fetch exam schedules:", err);
      toast.error("পরীক্ষার সময়সূচী লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [selectedExam, selectedClass]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const handleDownloadPDF = () => {
    if (!schedules.length) {
      toast.error("ডাউনলোড করার মতো কোনো সময়সূচী নেই");
      return;
    }
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.setTextColor(18, 54, 40);
    doc.text(currentMadrasa?.name || "Madrasa Examination Routine", 148, 15, { align: "center" });
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(currentMadrasa?.address || "Examination Schedule", 148, 22, { align: "center" });

    const rows = schedules.map((s) => [
      s.examName,
      s.className,
      s.subjectName,
      s.exam_date ? new Date(s.exam_date).toLocaleDateString("en-GB") : "-",
      `${s.start_time} - ${s.end_time}`,
      s.room_no || "-",
      `${s.full_marks} / ${s.pass_marks}`,
    ]);

    doc.autoTable({
      head: [["Exam", "Class", "Subject", "Date", "Time", "Room", "Full / Pass"]],
      body: rows,
      startY: 30,
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [28, 125, 90], textColor: 255, fontStyle: "bold" },
      theme: "grid",
    });

    doc.save("Exam_Routine.pdf");
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">পরীক্ষার সময়সূচী</h1>
            <p className="text-xs text-fg-muted">
              {currentMadrasa?.name || "মাদ্রাসা"} • নির্ধারিত পরীক্ষার রুটিন ও কক্ষ বিন্যাস
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            <option value="all">সকল পরীক্ষা</option>
            {examNames.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
          >
            <option value="all">সকল শ্রেণি</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-background hover:border-[#1C7D5A] text-xs font-bold text-fg-main cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>পরীক্ষার সময়সূচী লোড হচ্ছে...</span>
          </div>
        ) : schedules.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            নির্বাচিত পরীক্ষা বা শ্রেণির জন্য এখনো কোনো সময়সূচী যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">পরীক্ষা</th>
                  <th className="px-4 py-3 text-left">শ্রেণি</th>
                  <th className="px-4 py-3 text-left">বিষয়</th>
                  <th className="px-4 py-3 text-left">তারিখ</th>
                  <th className="px-4 py-3 text-left">সময়</th>
                  <th className="px-4 py-3 text-center">কক্ষ</th>
                  <th className="px-4 py-3 text-right">পূর্ণমান / পাস</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {schedules.map((sch) => (
                  <tr key={sch.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-4 py-3 text-xs font-bold text-[#1C7D5A]">{sch.examName}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-fg-main">{sch.className}</td>
                    <td className="px-4 py-3 font-bold text-fg-main">{sch.subjectName}</td>
                    <td className="px-4 py-3 text-xs text-fg-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#1C7D5A]" />
                        {sch.exam_date ? new Date(sch.exam_date).toLocaleDateString("bn-BD") : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-fg-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#EAB33C]" />
                        {sch.start_time} - {sch.end_time}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-xs font-semibold text-fg-main">
                      {sch.room_no ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-background border border-border">
                          <MapPin className="w-3 h-3 text-[#1C7D5A]" />
                          {sch.room_no}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-fg-main">
                      {sch.full_marks} / {sch.pass_marks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Instructions Card */}
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-2.5">
        <h3 className="text-sm font-bold text-fg-main flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#1C7D5A]" />
          পরীক্ষা পরিচালনা সংক্রান্ত নির্দেশনা
        </h3>
        <ul className="text-xs text-fg-muted space-y-1.5 list-disc pl-5">
          <li>পরীক্ষা শুরুর অন্তত ১৫ মিনিট পূর্বে পরীক্ষার হলে উপস্থিত থাকা আবশ্যক।</li>
          <li>পরীক্ষা শেষে উত্তরপত্র সংগ্রহ ও নম্বর এন্ট্রি নির্ধারিত সময়ের মধ্যে সম্পন্ন করুন।</li>
          <li>প্রবেশপত্র ও হাজিরা শিট যাচাই করে স্বাক্ষর সংগ্রহ করুন।</li>
        </ul>
      </div>
    </div>
  );
};

export default TeacherExamSchedule;
