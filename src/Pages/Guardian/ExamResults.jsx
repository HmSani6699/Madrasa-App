import { useState, useEffect, useCallback, useMemo } from "react";
import { Award, Printer, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const GuardianExamResults = () => {
  const { activeChild, currentMadrasa } = useAuth();
  const [results, setResults] = useState([]);
  const [selectedExam, setSelectedExam] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchResults = useCallback(async () => {
    if (!activeChild?.id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getExamResults(activeChild.id);
      if (res?.success) {
        setResults(res.data.results || []);
      }
    } catch (err) {
      console.error("Failed to fetch exam results:", err);
      toast.error("পরীক্ষার ফলাফল লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const examOptions = useMemo(
    () => [...new Set(results.map((r) => r.examName).filter(Boolean))],
    [results]
  );

  const filteredResults = useMemo(() => {
    if (selectedExam === "all") return results;
    return results.filter((r) => r.examName === selectedExam);
  }, [results, selectedExam]);

  const totals = useMemo(() => {
    const obtained = filteredResults.reduce((s, r) => s + (Number(r.marks_obtained) || 0), 0);
    const total = filteredResults.reduce((s, r) => s + (Number(r.total_marks) || 0), 0);
    const pct = total > 0 ? Math.round((obtained / total) * 100) : 0;
    const avgGpa =
      filteredResults.length > 0
        ? (
            filteredResults.reduce((s, r) => s + (Number(r.gpa) || 0), 0) /
            filteredResults.length
          ).toFixed(2)
        : "0.00";
    return { obtained, total, pct, avgGpa };
  }, [filteredResults]);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">পরীক্ষার ফলাফল ও মার্কশিট</h1>
            <p className="text-xs text-fg-muted">
              {currentMadrasa?.name || "মাদ্রাসা"} •{" "}
              {activeChild
                ? `${activeChild.name} (${activeChild.class || ""}${
                    activeChild.roll ? `, রোল ${activeChild.roll}` : ""
                  })`
                : ""}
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

      {/* Summary Strip */}
      {filteredResults.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-surface border border-border rounded-2xl p-3 sm:p-4 shadow-xs">
            <p className="text-[11px] sm:text-xs text-fg-muted font-semibold truncate">মোট প্রাপ্ত নম্বর</p>
            <p className="text-base sm:text-xl font-bold text-[#1C7D5A] mt-0.5">
              {totals.obtained}/{totals.total}
            </p>
          </div>
          <div className="bg-surface border border-border rounded-2xl p-3 sm:p-4 shadow-xs">
            <p className="text-[11px] sm:text-xs text-fg-muted font-semibold truncate">শতকরা হার</p>
            <p className="text-base sm:text-xl font-bold text-fg-main mt-0.5">{totals.pct}%</p>
          </div>
          <div className="bg-surface border border-border rounded-2xl p-3 sm:p-4 shadow-xs">
            <p className="text-[11px] sm:text-xs text-fg-muted font-semibold truncate">গড় জিপিএ</p>
            <p className="text-base sm:text-xl font-bold text-amber-600 mt-0.5">{totals.avgGpa}</p>
          </div>
        </div>
      )}

      {/* Results Table & Mobile Cards */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>ফলাফল লোড হচ্ছে...</span>
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            এই শিক্ষার্থীর জন্য এখনো কোনো পরীক্ষার ফলাফল প্রকাশিত হয়নি।
          </div>
        ) : (
          <>
            {/* Mobile Subject Result Cards */}
            <div className="md:hidden divide-y divide-border/70">
              {filteredResults.map((r) => (
                <div key={r.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#1C7D5A] truncate">{r.examName}</p>
                      <h4 className="text-sm font-bold text-fg-main truncate">{r.subjectName}</h4>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        r.grade === "F" ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-[#1C7D5A]"
                      }`}
                    >
                      গ্রেড: {r.grade}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/50">
                    <span className="text-fg-muted">
                      নম্বর: <strong className="text-fg-main">{r.marks_obtained}</strong> / {r.total_marks}
                    </span>
                    <span className="font-semibold text-fg-main">
                      GPA: {r.gpa !== null && r.gpa !== undefined ? Number(r.gpa).toFixed(2) : "—"}
                    </span>
                  </div>
                  {r.remarks && <p className="text-[11px] text-fg-muted">{r.remarks}</p>}
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">পরীক্ষা</th>
                  <th className="px-4 py-3 text-left">বিষয়</th>
                  <th className="px-4 py-3 text-center">প্রাপ্ত নম্বর</th>
                  <th className="px-4 py-3 text-center">পূর্ণমান</th>
                  <th className="px-4 py-3 text-center">গ্রেড</th>
                  <th className="px-4 py-3 text-center">জিপিএ</th>
                  <th className="px-4 py-3 text-left">মন্তব্য</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredResults.map((r) => (
                  <tr key={r.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-4 py-3 text-xs font-bold text-[#1C7D5A]">{r.examName}</td>
                    <td className="px-4 py-3 font-bold text-fg-main">{r.subjectName}</td>
                    <td className="px-4 py-3 text-center font-bold text-fg-main">
                      {r.marks_obtained}
                    </td>
                    <td className="px-4 py-3 text-center text-fg-muted">{r.total_marks}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          r.grade === "F"
                            ? "bg-rose-50 text-rose-600"
                            : "bg-emerald-50 text-[#1C7D5A]"
                        }`}
                      >
                        {r.grade}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-fg-main">
                      {r.gpa !== null && r.gpa !== undefined ? Number(r.gpa).toFixed(2) : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-fg-muted">{r.remarks || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default GuardianExamResults;
