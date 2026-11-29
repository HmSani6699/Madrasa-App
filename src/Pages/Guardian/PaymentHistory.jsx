import { useState, useEffect, useCallback, useMemo } from "react";
import {
  History,
  Search,
  Receipt,
  CheckCircle2,
  Loader2,
  X,
  Printer,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const PaymentHistory = () => {
  const { guardianChildren, activeChild, currentMadrasa } = useAuth();
  const [scope, setScope] = useState(() =>
    guardianChildren.length > 1 ? "all" : activeChild?.id || "all"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    if (guardianChildren.length === 1 && activeChild?.id) {
      setScope(activeChild.id);
    }
  }, [guardianChildren.length, activeChild?.id]);

  const fetchHistory = useCallback(async () => {
    if (!guardianChildren.length) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getFees(scope);
      if (res?.success) {
        setTransactions(res.data.transactions || []);
      }
    } catch (err) {
      console.error("Failed to fetch payment history:", err);
      toast.error("পেমেন্ট ইতিহাস লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [scope, guardianChildren.length]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const filteredTransactions = useMemo(() => {
    if (!searchTerm.trim()) return transactions;
    const q = searchTerm.toLowerCase();
    return transactions.filter(
      (t) =>
        (t.receipt_no || "").toLowerCase().includes(q) ||
        (t.studentName || "").toLowerCase().includes(q) ||
        (t.method || "").toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q)
    );
  }, [transactions, searchTerm]);

  const totalPaidAmount = useMemo(
    () => filteredTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
    [filteredTransactions]
  );

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">পেমেন্ট ইতিহাস ও রসিদ</h1>
            <p className="text-xs text-fg-muted">
              মোট পরিশোধ: ৳ {totalPaidAmount.toLocaleString()} ({filteredTransactions.length}টি লেনদেন)
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="রসিদ নম্বর বা নাম দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
          />
        </div>
      </div>

      {/* Multi-Child Selector */}
      <ChildSelectorBar
        allowAll
        selectedScope={scope}
        onScopeChange={(val) => setScope(val)}
      />

      {/* Transactions Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>লেনদেন লোড হচ্ছে...</span>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি।
          </div>
        ) : (
          <>
            {/* Mobile Payment Card List */}
            <div className="md:hidden divide-y divide-border/70">
              {filteredTransactions.map((txn) => (
                <div key={txn.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1C7D5A] truncate">{txn.receipt_no}</p>
                      <p className="text-[11px] text-fg-muted truncate">
                        {scope === "all" && txn.studentName ? `${txn.studentName} • ` : ""}
                        {txn.date ? new Date(txn.date).toLocaleDateString("bn-BD") : "—"} • {txn.method}
                      </p>
                    </div>
                    <p className="text-base font-extrabold text-fg-main shrink-0">
                      ৳{Number(txn.amount).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/50">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> সফল
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(txn)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold text-fg-main active:scale-95 cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5 text-[#1C7D5A]" />
                      রসিদ দেখুন
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left">রসিদ নং</th>
                  {scope === "all" && <th className="px-4 py-3 text-left">শিক্ষার্থী</th>}
                  <th className="px-4 py-3 text-left">তারিখ</th>
                  <th className="px-4 py-3 text-left">মাধ্যম</th>
                  <th className="px-4 py-3 text-right">পরিমাণ</th>
                  <th className="px-4 py-3 text-center">অবস্থা</th>
                  <th className="px-4 py-3 text-right">রসিদ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-background/60 transition-colors">
                    <td className="px-4 py-3 font-bold text-[#1C7D5A] whitespace-nowrap">
                      {txn.receipt_no}
                    </td>
                    {scope === "all" && (
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-fg-main">
                        {txn.studentName || "—"}
                      </td>
                    )}
                    <td className="px-4 py-3 text-xs text-fg-muted whitespace-nowrap">
                      {txn.date ? new Date(txn.date).toLocaleDateString("bn-BD") : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-fg-main whitespace-nowrap">
                      {txn.method}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-fg-main whitespace-nowrap">
                      ৳ {Number(txn.amount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        সফল
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(txn)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background border border-border hover:border-[#1C7D5A] text-xs font-semibold text-fg-main cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#1C7D5A]" />
                        রসিদ দেখুন
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Receipt Preview Modal */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedReceipt(null)}
        >
          <div
            className="bg-surface border border-border rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#123628] text-white p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-[#EAB33C] font-bold">পেমেন্ট রসিদ</p>
                <h3 className="text-base font-bold">{currentMadrasa?.name || "মাদ্রাসা"}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-fg-muted text-xs">রসিদ নং</span>
                <span className="font-bold text-fg-main">{selectedReceipt.receipt_no}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-fg-muted text-xs">শিক্ষার্থী</span>
                <span className="font-bold text-fg-main">{selectedReceipt.studentName}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-fg-muted text-xs">তারিখ</span>
                <span className="font-semibold text-fg-main">
                  {selectedReceipt.date
                    ? new Date(selectedReceipt.date).toLocaleDateString("bn-BD")
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-fg-muted text-xs">মাধ্যম</span>
                <span className="font-semibold text-fg-main">{selectedReceipt.method}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border">
                <span className="text-fg-muted text-xs">পরিশোধিত পরিমাণ</span>
                <span className="font-bold text-[#1C7D5A] text-base">
                  ৳ {Number(selectedReceipt.amount).toLocaleString()}
                </span>
              </div>
              {selectedReceipt.remaining_due > 0 && (
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-fg-muted text-xs">অবশিষ্ট বকেয়া</span>
                  <span className="font-bold text-rose-600">
                    ৳ {Number(selectedReceipt.remaining_due).toLocaleString()}
                  </span>
                </div>
              )}

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  প্রিন্ট করুন
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="px-4 py-2.5 rounded-xl bg-background border border-border text-xs font-semibold text-fg-main cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentHistory;
