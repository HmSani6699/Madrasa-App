import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  ChevronLeft,
  AlertCircle,
  Wallet,
  UtensilsCrossed,
  Bus,
  Phone,
  User,
  GraduationCap,
  CreditCard,
  RefreshCw,
  Receipt,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import accountantService from "../../services/accountantService";
import { formatBDT } from "../../utils/reportExport";

const StudentDueDetails = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [studentDue, setStudentDue] = useState(location.state?.studentDue || null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(!location.state?.studentDue);
  const [historyLoading, setHistoryLoading] = useState(true);

  const loadStudentData = useCallback(async () => {
    setHistoryLoading(true);
    try {
      let current = location.state?.studentDue || null;

      if (!current) {
        setLoading(true);
        const reportRes = await accountantService.getDueFeesReport({});
        if (reportRes?.success && Array.isArray(reportRes.data)) {
          current =
            reportRes.data.find(
              (r) => String(r._id) === String(studentId) || String(r.student_code) === String(studentId)
            ) || null;
          setStudentDue(current);
        }
        setLoading(false);
      }

      const targetId = current?._id || studentId;
      if (targetId) {
        const histRes = await accountantService.getStudentFeeHistory(targetId);
        if (histRes?.success && histRes?.data?.transactions) {
          setTransactions(histRes.data.transactions.slice(0, 8));
        }
      }
    } catch (err) {
      console.error("StudentDueDetails Error:", err);
      toast.error("শিক্ষার্থীর বকেয়া তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
      setHistoryLoading(false);
    }
  }, [studentId, location.state]);

  useEffect(() => {
    loadStudentData();
  }, [loadStudentData]);

  const handlePayNow = () => {
    const query = encodeURIComponent(studentDue?.student_code || studentId || "");
    navigate(`/admin/accounting/fees/collect?student=${query}`, {
      state: {
        studentId: studentDue?._id || studentId,
        studentCode: studentDue?.student_code,
      },
    });
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4 pb-20 font-bangla">
        <div className="h-10 w-40 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-44 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!studentDue) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4 font-bangla">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-[#1C7D5A] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-fg-main">কোনো বকেয়া তথ্য পাওয়া যায়নি</h2>
          <p className="text-xs text-fg-muted">
            এই শিক্ষার্থীর কোনো বকেয়া নেই অথবা তথ্যটি পাওয়া যায়নি।
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/admin/accounting/report/due-fees")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          বকেয়া তালিকায় ফিরে যান
        </button>
      </div>
    );
  }

  const tuitionDue = Number(studentDue.tuition_due || 0);
  const boardingDue = Number(studentDue.boarding_due || 0);
  const transportDue = Number(studentDue.transport_due || 0);
  const totalDue = Number(studentDue.total_due || 0);

  const dueCategories = [
    {
      id: "tuition",
      label: "টিউশন / একাডেমিক বকেয়া",
      amount: tuitionDue,
      icon: Wallet,
      colorClass: "text-amber-600 dark:text-amber-400",
      bgClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
      borderClass: tuitionDue > 0 ? "border-amber-500/30" : "border-border",
    },
    {
      id: "boarding",
      label: "বোর্ডিং বিল বকেয়া",
      amount: boardingDue,
      icon: UtensilsCrossed,
      colorClass: "text-indigo-600 dark:text-indigo-400",
      bgClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
      borderClass: boardingDue > 0 ? "border-indigo-500/30" : "border-border",
    },
    {
      id: "transport",
      label: "ট্রান্সপোর্ট বিল বকেয়া",
      amount: transportDue,
      icon: Bus,
      colorClass: "text-sky-600 dark:text-sky-400",
      bgClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
      borderClass: transportDue > 0 ? "border-sky-500/30" : "border-border",
    },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5 pb-24 animate-in fade-in duration-300 font-bangla">
      {/* Top App Bar */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => navigate("/admin/accounting/report/due-fees")}
          aria-label="পিছনে যান"
          className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center min-w-0 px-2">
          <h1 className="text-base sm:text-lg font-extrabold text-fg-main tracking-tight truncate">
            শিক্ষার্থীর বকেয়া বিবরণী
          </h1>
          <p className="text-[11px] text-fg-muted truncate">
            ID: {studentDue.student_code} • {studentDue.class_name}
          </p>
        </div>

        <button
          type="button"
          onClick={loadStudentData}
          disabled={historyLoading}
          aria-label="রিফ্রেশ"
          className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-fg-main active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
        >
          <RefreshCw className={`w-4 h-4 ${historyLoading ? "animate-spin" : ""}`} />
        </button>
      </header>

      {/* Hero Student & Total Due Card */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#4c0519] via-[#881337] to-[#be123c] p-5 sm:p-6 text-white shadow-xl shadow-rose-950/20 overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-amber-300/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-rose-100">
                  <GraduationCap className="w-3 h-3" />
                  {studentDue.class_name}
                  {studentDue.section_name ? ` (${studentDue.section_name})` : ""}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-white/90 tabular-nums">
                  রোল: {studentDue.roll_number}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                {studentDue.name}
              </h2>
              <p className="text-xs text-rose-100/85 font-mono">
                শিক্ষার্থী আইডি: {studentDue.student_code}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[11px] font-bold text-rose-100/80 block">
                সর্বমোট বকেয়া
              </span>
              <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight">
                {formatBDT(totalDue)}
              </p>
            </div>
          </div>

          {/* Guardian Contact Strip + Pay CTA */}
          <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs text-rose-100/90">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <User className="w-3.5 h-3.5 text-rose-200" />
                {studentDue.guardian_name || "অভিভাবক"}
              </span>
              {studentDue.guardian_phone && (
                <a
                  href={`tel:${studentDue.guardian_phone}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold transition-colors"
                >
                  <Phone className="w-3 h-3" />
                  {studentDue.guardian_phone}
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={handlePayNow}
              className="px-4 py-2.5 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22b] text-[#123628] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-black/20 transition-all cursor-pointer active:scale-95"
            >
              <CreditCard className="w-4 h-4" />
              ফি আদায় করুন (Pay)
            </button>
          </div>
        </div>
      </section>

      {/* All Due Categories Breakdown */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-extrabold text-fg-main px-1 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          সকল বকেয়ার খাতভিত্তিক বিবরণ
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {dueCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className={`bg-surface rounded-2xl p-4 border ${cat.borderClass} shadow-xs space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-fg-muted">{cat.label}</span>
                  <div
                    className={`w-9 h-9 rounded-xl ${cat.bgClass} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <p className={`text-2xl font-black tabular-nums ${cat.colorClass}`}>
                  {formatBDT(cat.amount)}
                </p>
                <div className="pt-2 border-t border-border text-[11px] font-semibold text-fg-muted">
                  {cat.amount > 0 ? "পরিশোধ বাকি আছে" : "কোনো বকেয়া নেই"}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Payment History */}
      <section className="bg-surface rounded-2xl border border-border shadow-xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#1C7D5A]" />
            <h3 className="text-sm font-extrabold text-fg-main">সাম্প্রতিক ফি পরিশোধের ইতিহাস</h3>
          </div>
          <span className="text-[11px] font-bold text-fg-muted tabular-nums">
            সর্বশেষ {transactions.length} টি
          </span>
        </div>

        {historyLoading ? (
          <div className="p-4 space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs font-semibold text-fg-muted">
            পূর্বে কোনো ফি পরিশোধের রেকর্ড পাওয়া যায়নি
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map((tx, i) => (
              <div
                key={tx._id || i}
                className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-fg-main truncate">
                    {tx.title || tx.category || "ফি পরিশোধ"}
                  </p>
                  <p className="text-[11px] text-fg-muted tabular-nums">
                    {tx.receipt_no ? `${tx.receipt_no} • ` : ""}
                    {tx.date ? new Date(tx.date).toLocaleDateString("bn-BD") : ""}
                  </p>
                </div>
                <span className="text-sm font-black text-[#1C7D5A] dark:text-emerald-400 tabular-nums shrink-0">
                  {formatBDT(tx.amount || 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Sticky Pay Bar for App Feel */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-3xl z-30 md:hidden">
        <button
          type="button"
          onClick={handlePayNow}
          className="w-full py-3.5 px-5 rounded-2xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-xl shadow-emerald-950/30 active:scale-98 transition-all cursor-pointer"
        >
          <CreditCard className="w-4 h-4" />
          বকেয়া পরিশোধ করুন ({formatBDT(totalDue)})
        </button>
      </div>
    </div>
  );
};

export default StudentDueDetails;
