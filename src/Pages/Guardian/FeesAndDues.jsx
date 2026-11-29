import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  History,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const FeesAndDues = () => {
  const { guardianChildren, activeChild } = useAuth();
  const [scope, setScope] = useState(() =>
    guardianChildren.length > 1 ? "all" : activeChild?.id || "all"
  );
  const [statusFilter, setStatusFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [dues, setDues] = useState([]);
  const [summary, setSummary] = useState({ totalDue: 0, totalPaid: 0, pendingCount: 0 });

  useEffect(() => {
    if (guardianChildren.length === 1 && activeChild?.id) {
      setScope(activeChild.id);
    }
  }, [guardianChildren.length, activeChild?.id]);

  const fetchFees = useCallback(async () => {
    if (!guardianChildren.length) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getFees(scope);
      if (res?.success) {
        setDues(res.data.dues || []);
        setSummary(res.data.summary || { totalDue: 0, totalPaid: 0, pendingCount: 0 });
      }
    } catch (err) {
      console.error("Failed to fetch fees:", err);
      toast.error("ফি ও বকেয়া তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [scope, guardianChildren.length]);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  const filteredDues = useMemo(() => {
    if (statusFilter === "pending") return dues.filter((d) => d.due > 0);
    if (statusFilter === "paid") return dues.filter((d) => d.due === 0);
    return dues;
  }, [dues, statusFilter]);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">ফি এবং বকেয়া</h1>
            <p className="text-xs text-fg-muted">
              একাডেমিক, বোর্ডিং ও পরিবহন বিলের হালনাগাদ হিসাব
            </p>
          </div>
        </div>
        <Link
          to="/guardian/finance/history"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#123628] hover:bg-[#1C7D5A] text-white text-xs font-bold transition-colors self-start sm:self-auto"
        >
          <History className="w-4 h-4 text-[#EAB33C]" />
          পেমেন্ট ইতিহাস দেখুন
        </Link>
      </div>

      {/* Multi-Child Selector with "All Children" option */}
      <ChildSelectorBar
        allowAll
        selectedScope={scope}
        onScopeChange={(val) => setScope(val)}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">মোট বকেয়া</p>
            <h3
              className={`text-2xl font-bold mt-1 ${
                summary.totalDue > 0 ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              ৳ {Number(summary.totalDue || 0).toLocaleString()}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">মোট পরিশোধিত</p>
            <h3 className="text-2xl font-bold text-[#1C7D5A] mt-1">
              ৳ {Number(summary.totalPaid || 0).toLocaleString()}
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-fg-muted">অপেক্ষমাণ ইনভয়েস</p>
            <h3 className="text-2xl font-bold text-fg-main mt-1">
              {summary.pendingCount || 0}টি
            </h3>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Fee Ledger Table */}
      <div className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-[#1C7D5A]" />
            <h2 className="text-base font-bold text-fg-main">বিল ও বকেয়া তালিকা</h2>
          </div>
          <div className="flex items-center gap-1.5 bg-background p-1 rounded-xl border border-border w-fit">
            {[
              { id: "pending", label: "বকেয়া" },
              { id: "paid", label: "পরিশোধিত" },
              { id: "all", label: "সকল" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#1C7D5A] text-white"
                    : "text-fg-muted hover:text-fg-main"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-fg-muted text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            <span>হিসাব লোড হচ্ছে...</span>
          </div>
        ) : filteredDues.length === 0 ? (
          <div className="py-14 text-center text-xs text-fg-muted">
            {statusFilter === "pending"
              ? "কোনো বকেয়া বিল পাওয়া যায়নি।"
              : "এই ক্যাটাগরিতে কোনো ফি রেকর্ড পাওয়া যায়নি।"}
          </div>
        ) : (
          <>
            {/* Mobile Invoice Card List */}
            <div className="md:hidden divide-y divide-border/70">
              {filteredDues.map((fee) => (
                <div key={fee.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-fg-main truncate">{fee.title}</p>
                      <p className="text-[11px] text-fg-muted truncate">
                        {scope === "all" && fee.studentName ? `${fee.studentName} • ` : ""}
                        {fee.category}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        fee.due === 0
                          ? "bg-emerald-50 text-emerald-700"
                          : fee.paid > 0
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {fee.due === 0 ? "পরিশোধিত" : fee.paid > 0 ? "আংশিক" : "বকেয়া"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50 text-xs">
                    <div>
                      <p className="text-[10px] text-fg-muted">মোট ফি</p>
                      <p className="font-bold text-fg-main">৳{Number(fee.amount).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-fg-muted">জমা</p>
                      <p className="font-bold text-emerald-600">৳{Number(fee.paid).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-fg-muted">বকেয়া</p>
                      <p className="font-bold text-rose-600">৳{Number(fee.due).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-[#e8f5f0]/60 dark:bg-[#123628]/40 text-xs font-bold text-fg-muted border-b border-border">
                <tr>
                  {scope === "all" && <th className="px-4 py-3 text-left">শিক্ষার্থী</th>}
                  <th className="px-4 py-3 text-left">বিবরণ</th>
                  <th className="px-4 py-3 text-center">ধরন</th>
                  <th className="px-4 py-3 text-right">মোট ফি</th>
                  <th className="px-4 py-3 text-right">জমা</th>
                  <th className="px-4 py-3 text-right">বকেয়া</th>
                  <th className="px-4 py-3 text-center">অবস্থা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDues.map((fee) => (
                  <tr key={fee.id} className="hover:bg-background/60 transition-colors">
                    {scope === "all" && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-bold text-fg-main text-xs">{fee.studentName}</p>
                        <p className="text-[11px] text-fg-muted">{fee.studentClass}</p>
                      </td>
                    )}
                    <td className="px-4 py-3 font-semibold text-fg-main">{fee.title}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="px-2.5 py-1 rounded-lg bg-background border border-border text-[11px] font-semibold text-fg-muted">
                        {fee.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-fg-main">
                      ৳ {Number(fee.amount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                      ৳ {Number(fee.paid).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600">
                      ৳ {Number(fee.due).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          fee.due === 0
                            ? "bg-emerald-50 text-emerald-700"
                            : fee.paid > 0
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {fee.due === 0 ? "পরিশোধিত" : fee.paid > 0 ? "আংশিক" : "বকেয়া"}
                      </span>
                    </td>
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

export default FeesAndDues;
