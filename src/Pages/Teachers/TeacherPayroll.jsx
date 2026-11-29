import { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  CreditCard,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import teacherService from "../../services/teacherService";
import PayslipPrintModal from "../../components/PayslipPrintModal";

const MONTHS_BN = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

const TeacherPayroll = () => {
  const { currentMadrasa } = useAuth();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [loading, setLoading] = useState(true);
  const [salaryData, setSalaryData] = useState(null);
  const [payslipTarget, setPayslipTarget] = useState(null);

  const fetchSalary = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getSalary(selectedYear);
      if (res?.success) {
        setSalaryData(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch teacher salary:", err);
      toast.error("বেতনের তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    fetchSalary();
  }, [fetchSalary]);

  const summary = salaryData?.summary || {};
  const setup = salaryData?.salarySetup || null;
  const records = salaryData?.records || [];
  const staff = salaryData?.staff || {};
  const advanceBalance = salaryData?.advanceBalance || 0;

  const yearOptions = [currentYear, currentYear - 1, currentYear - 2].map(String);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">আমার বেতন ও ভাতা</h1>
            <p className="text-xs text-fg-muted">
              মাসিক বেতন কাঠামো, পরিশোধের ইতিহাস ও পে-স্লিপ ডাউনলোড
            </p>
          </div>
        </div>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-4 py-2 rounded-xl border border-border bg-background text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A] w-fit"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y} সাল
            </option>
          ))}
        </select>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">নির্ধারিত মাসিক বেতন</p>
            <h3 className="text-2xl font-bold text-[#1C7D5A] mt-1">
              ৳ {Number(summary.netSalary || 0).toLocaleString()}
            </h3>
            <p className="text-[11px] text-fg-muted mt-1">মূল বেতন ও ভাতাসহ</p>
          </div>
          <div className="p-3 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A]">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">এ বছর মোট প্রাপ্ত ({selectedYear})</p>
            <h3 className="text-2xl font-bold text-fg-main mt-1">
              ৳ {Number(summary.totalEarnedYear || 0).toLocaleString()}
            </h3>
            <p className="text-[11px] text-fg-muted mt-1">
              {summary.lastPaymentDate
                ? `সর্বশেষ: ${new Date(summary.lastPaymentDate).toLocaleDateString("bn-BD")}`
                : "পেমেন্ট তথ্য নেই"}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">বকেয়া প্রাপ্য</p>
            <h3 className="text-2xl font-bold text-amber-600 mt-1">
              ৳ {Number(summary.totalPending || 0).toLocaleString()}
            </h3>
            <p className="text-[11px] text-fg-muted mt-1">চলতি বছরের বকেয়া</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">অগ্রিম সমন্বয় বাকি</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">
              ৳ {Number(advanceBalance || 0).toLocaleString()}
            </h3>
            <p className="text-[11px] text-fg-muted mt-1">অগ্রিম গ্রহণ ব্যালেন্স</p>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Salary Breakdown Card */}
      {setup && (
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs">
          <h2 className="text-sm font-bold text-fg-main mb-3">সক্রিয় বেতন কাঠামো</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "মূল বেতন", val: setup.basic_salary },
              { label: "বাড়ি ভাড়া", val: setup.house_rent },
              { label: "চিকিৎসা ভাতা", val: setup.medical_allowance },
              { label: "যাতায়াত ভাতা", val: setup.transport_allowance },
              { label: "অন্যান্য ভাতা", val: setup.other_allowance },
            ].map((item, i) => (
              <div key={i} className="p-3 rounded-xl bg-background border border-border">
                <p className="text-[11px] text-fg-muted">{item.label}</p>
                <p className="text-sm font-bold text-fg-main mt-0.5">
                  ৳ {Number(item.val || 0).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment History Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-fg-main flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1C7D5A]" />
            বেতন পরিশোধের ইতিহাস ({selectedYear})
          </h2>
          <span className="text-xs text-fg-muted">{records.length}টি রেকর্ড</span>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>বেতন তালিকা লোড হচ্ছে...</span>
          </div>
        ) : records.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            {selectedYear} সালের জন্য এখনো কোনো বেতন রেকর্ড তৈরি হয়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">মাস</th>
                  <th className="px-4 py-3 text-right">মোট বেতন</th>
                  <th className="px-4 py-3 text-right">বোনাস</th>
                  <th className="px-4 py-3 text-right">কর্তন</th>
                  <th className="px-4 py-3 text-right">পরিশোধিত</th>
                  <th className="px-4 py-3 text-left">মাধ্যম ও তারিখ</th>
                  <th className="px-4 py-3 text-center">অবস্থা</th>
                  <th className="px-4 py-3 text-right">পে-স্লিপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((rec) => {
                  const monthLabel = MONTHS_BN[(Number(rec.month) || 1) - 1] || rec.month;
                  const deductions =
                    (Number(rec.absent_deduction) || 0) + (Number(rec.advance_deduction) || 0);
                  const status = String(rec.status || "unpaid").toLowerCase();

                  return (
                    <tr key={rec.id} className="hover:bg-background/60 transition-colors">
                      <td className="px-4 py-3 font-bold text-fg-main">
                        {monthLabel}, {rec.year}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-fg-main">
                        ৳ {Number(rec.net_payable || rec.gross_salary || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-600 font-semibold">
                        {rec.bonus > 0 ? `+৳ ${Number(rec.bonus).toLocaleString()}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-rose-600 font-semibold">
                        {deductions > 0 ? `-৳ ${deductions.toLocaleString()}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#1C7D5A]">
                        ৳ {Number(rec.paid_amount || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-xs text-fg-muted">
                        <span className="inline-flex items-center gap-1">
                          <CreditCard className="w-3.5 h-3.5" />
                          {rec.payment_method || "—"}
                        </span>
                        {rec.payment_date && (
                          <p className="text-[10px]">
                            {new Date(rec.payment_date).toLocaleDateString("bn-BD")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : status === "partial"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {status === "paid"
                            ? "পরিশোধিত"
                            : status === "partial"
                            ? "আংশিক"
                            : "বকেয়া"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setPayslipTarget({
                              payroll: rec,
                              staff,
                              madrasa: currentMadrasa,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          স্লিপ
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {payslipTarget && (
        <PayslipPrintModal data={payslipTarget} onClose={() => setPayslipTarget(null)} />
      )}
    </div>
  );
};

export default TeacherPayroll;
