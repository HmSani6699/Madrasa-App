import { useState, useEffect, useCallback, useMemo } from "react";
import { ClipboardCheck, Calendar, Clock, MapPin, Loader2, Printer } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const GuardianExamSchedule = () => {
  const { activeChild, currentMadrasa } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [selectedExam, setSelectedExam] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchSchedule = useCallback(async () => {
    if (!activeChild?.id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getExamSchedule(activeChild.id);
      if (res?.success) {
        setSchedules(res.data.schedules || []);
      }
    } catch (err) {
      console.error("Failed to fetch exam schedule:", err);
      toast.error("পরীক্ষার সময়সূচী লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const examOptions = useMemo(() => {
    const names = [...new Set(schedules.map((s) => s.examName).filter(Boolean))];
    return names;
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    if (selectedExam === "all") return schedules;
    return schedules.filter((s) => s.examName === selectedExam);
  }, [schedules, selectedExam]);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">পরীক্ষার সময়সূচী</h1>
            <p className="text-xs text-fg-muted">
              {currentMadrasa?.name || "মাদ্রাসা"} •{" "}
              {activeChild ? `${activeChild.name} (${activeChild.class || ""})` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {examOptions.length > 0 && (
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none"
            >
              <option value="all">সকল পরীক্ষা</option>
              {examOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট
          </button>
        </div>
      </div>

      {/* Multi-Child Selector */}
      <ChildSelectorBar compact />

      {/* Schedule Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>পরীক্ষার সময়সূচী লোড হচ্ছে...</span>
          </div>
        ) : filteredSchedules.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            এই শ্রেণির জন্য এখনো কোনো পরীক্ষার সময়সূচী প্রকাশিত হয়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">পরীক্ষা</th>
                  <th className="px-4 py-3 text-left">বিষয়</th>
                  <th className="px-4 py-3 text-left">তারিখ</th>
                  <th className="px-4 py-3 text-left">সময়</th>
                  <th className="px-4 py-3 text-center">কক্ষ</th>
                  <th className="px-4 py-3 text-right">পূর্ণমান / পাস</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSchedules.map((sch) => (
                  <tr key={sch.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-4 py-3 text-xs font-bold text-[#1C7D5A]">
                      {sch.examName}
                    </td>
                    <td className="px-4 py-3 font-bold text-fg-main">{sch.subjectName}</td>
                    <td className="px-4 py-3 text-xs text-fg-main whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#1C7D5A]" />
                        {sch.exam_date
                          ? new Date(sch.exam_date).toLocaleDateString("bn-BD", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-fg-muted whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {sch.start_time} - {sch.end_time}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-xs font-semibold text-fg-main">
                      {sch.room_no ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-fg-muted" />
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
    </div>
  );
};

export default GuardianExamSchedule;
