import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  User,
} from "lucide-react";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";

const LEAVE_TYPE_BN = {
  Sick: "অসুস্থতা",
  Family: "পারিবারিক",
  Emergency: "জরুরি",
  Other: "অন্যান্য",
};

const STATUS_BADGE = {
  Pending: {
    label: "অপেক্ষমাণ",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  Approved: {
    label: "অনুমোদিত",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  Rejected: {
    label: "প্রত্যাখ্যাত",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
    icon: XCircle,
  },
};

const LeaveRequests = () => {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [remarksMap, setRemarksMap] = useState({});

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getLeaveApplications(statusFilter);
      if (res?.success) {
        setApplications(res.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch leave requests:", err);
      toast.error("ছুটির আবেদন লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleStatusUpdate = async (id, status) => {
    try {
      setProcessingId(id);
      const res = await teacherService.updateLeaveStatus(id, {
        status,
        teacherRemarks: remarksMap[id] || "",
      });
      if (res?.success) {
        toast.success(res.message || "হালনাগাদ সম্পন্ন হয়েছে");
        fetchApplications();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "হালনাগাদ ব্যর্থ হয়েছে");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">শিক্ষার্থীর ছুটির আবেদন</h1>
            <p className="text-xs text-fg-muted">
              অভিভাবকদের পাঠানো ছুটির আবেদন পর্যালোচনা ও অনুমোদন করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-background p-1 rounded-xl border border-border w-fit">
          {[
            { id: "all", label: "সকল" },
            { id: "Pending", label: "অপেক্ষমাণ" },
            { id: "Approved", label: "অনুমোদিত" },
            { id: "Rejected", label: "প্রত্যাখ্যাত" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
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

      {/* Applications List */}
      {loading ? (
        <div className="bg-surface border border-border rounded-2xl py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
          <span>ছুটির আবেদন লোড হচ্ছে...</span>
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-14 text-center text-xs text-fg-muted">
          এই বিভাগে কোনো ছুটির আবেদন পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {applications.map((app) => {
            const badge = STATUS_BADGE[app.status] || STATUS_BADGE.Pending;
            const StatusIcon = badge.icon;
            const isPending = app.status === "Pending";

            return (
              <div
                key={app.id}
                className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-fg-main">{app.studentName}</h3>
                      {app.studentClass && (
                        <span className="px-2 py-0.5 rounded bg-[#e8f5f0] text-[#1C7D5A] text-[10px] font-bold">
                          {app.studentClass}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-background border border-border text-[10px] font-semibold text-fg-muted">
                        {LEAVE_TYPE_BN[app.leaveType] || app.leaveType}
                      </span>
                    </div>
                    {app.guardianName && (
                      <p className="text-[11px] text-fg-muted flex items-center gap-1 mt-1">
                        <User className="w-3 h-3 text-[#1C7D5A]" />
                        অভিভাবক: {app.guardianName}
                      </p>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${badge.cls}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    {badge.label}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-background border border-border space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1C7D5A]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {app.fromDate} থেকে {app.toDate}
                    </span>
                  </div>
                  <p className="text-xs text-fg-main leading-relaxed">{app.reason}</p>
                </div>

                {isPending ? (
                  <div className="space-y-2.5 pt-1">
                    <input
                      type="text"
                      value={remarksMap[app.id] || ""}
                      onChange={(e) =>
                        setRemarksMap((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      placeholder="শিক্ষকের মন্তব্য (ঐচ্ছিক)..."
                      className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-fg-main outline-none focus:border-[#1C7D5A]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingId === app.id}
                        onClick={() => handleStatusUpdate(app.id, "Approved")}
                        className="flex-1 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        অনুমোদন করুন
                      </button>
                      <button
                        type="button"
                        disabled={processingId === app.id}
                        onClick={() => handleStatusUpdate(app.id, "Rejected")}
                        className="flex-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        প্রত্যাখ্যান করুন
                      </button>
                    </div>
                  </div>
                ) : (
                  (app.teacherRemarks || app.reviewedBy) && (
                    <p className="text-[11px] text-fg-muted">
                      {app.reviewedBy ? `পর্যালোচনা: ${app.reviewedBy}` : ""}
                      {app.teacherRemarks ? ` • মন্তব্য: ${app.teacherRemarks}` : ""}
                    </p>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LeaveRequests;
