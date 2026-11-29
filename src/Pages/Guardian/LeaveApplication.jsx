import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Trash2,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const LeaveApplication = () => {
  const { guardianChildren, activeChild } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    student_id: activeChild?.id || "",
    fromDate: "",
    toDate: "",
    leaveType: "Family",
    reason: "",
  });

  useEffect(() => {
    if (activeChild?.id) {
      setFormData((prev) => ({ ...prev, student_id: activeChild.id }));
    }
  }, [activeChild?.id]);

  const fetchApplications = useCallback(async () => {
    if (!guardianChildren.length) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await guardianService.getLeaveApplications("all");
      if (res?.success) {
        setApplications(res.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch leave applications:", err);
      toast.error("ছুটির আবেদনের তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [guardianChildren.length]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.student_id) {
      toast.error("অনুগ্রহ করে শিক্ষার্থী নির্বাচন করুন");
      return;
    }
    if (formData.toDate < formData.fromDate) {
      toast.error("শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না");
      return;
    }
    try {
      setSubmitting(true);
      const res = await guardianService.createLeaveApplication(formData);
      if (res?.success) {
        toast.success(res.message || "ছুটির আবেদন জমা হয়েছে");
        setFormData((prev) => ({ ...prev, fromDate: "", toDate: "", reason: "" }));
        fetchApplications();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "আবেদন জমা দেওয়া যায়নি");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await guardianService.deleteLeaveApplication(id);
      if (res?.success) {
        toast.success(res.message || "আবেদন বাতিল করা হয়েছে");
        fetchApplications();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "আবেদন বাতিল করা যায়নি");
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex items-center gap-3.5 shadow-xs">
        <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg md:text-xl font-bold text-fg-main">ছুটির আবেদন</h1>
          <p className="text-xs text-fg-muted">
            সন্তানের ছুটির আবেদন জমা দিন ও অনুমোদনের অবস্থা দেখুন
          </p>
        </div>
      </div>

      {/* Multi-Child Selector */}
      <ChildSelectorBar compact />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4 h-fit"
        >
          <h2 className="text-base font-bold text-fg-main flex items-center gap-2 pb-3 border-b border-border">
            <Send className="w-4 h-4 text-[#1C7D5A]" />
            নতুন ছুটির আবেদন
          </h2>

          {guardianChildren.length > 1 && (
            <div>
              <label className="text-xs font-semibold text-fg-muted block mb-1">
                শিক্ষার্থী নির্বাচন করুন
              </label>
              <select
                required
                value={formData.student_id}
                onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
              >
                {guardianChildren.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.class || "শ্রেণি"})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-fg-muted block mb-1">ছুটির ধরন</label>
            <select
              value={formData.leaveType}
              onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
            >
              <option value="Family">পারিবারিক প্রয়োজন</option>
              <option value="Sick">অসুস্থতা</option>
              <option value="Emergency">জরুরি কারণ</option>
              <option value="Other">অন্যান্য</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-fg-muted block mb-1">শুরুর তারিখ</label>
              <input
                type="date"
                required
                value={formData.fromDate}
                onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-fg-muted block mb-1">শেষ তারিখ</label>
              <input
                type="date"
                required
                value={formData.toDate}
                onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-fg-muted block mb-1">ছুটির কারণ</label>
            <textarea
              rows={3}
              required
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              placeholder="সংক্ষেপে কারণ উল্লেখ করুন..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            আবেদন জমা দিন
          </button>
        </form>

        {/* History */}
        <div className="lg:col-span-3 bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-fg-main pb-3 border-b border-border">
            পূর্ববর্তী আবেদনসমূহ ({applications.length})
          </h2>

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-fg-muted text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
              <span>লোড হচ্ছে...</span>
            </div>
          ) : applications.length === 0 ? (
            <div className="py-12 text-center text-xs text-fg-muted">
              এখনো কোনো ছুটির আবেদন করা হয়নি।
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-fg-main">{app.studentName}</span>
                      {app.studentClass && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#e8f5f0] text-[#1C7D5A]">
                          {app.studentClass}
                        </span>
                      )}
                      <span className="text-[11px] text-fg-muted">• {app.leaveType}</span>
                    </div>
                    <p className="text-xs font-semibold text-fg-main flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#1C7D5A]" />
                      {app.fromDate} থেকে {app.toDate}
                    </p>
                    <p className="text-xs text-fg-muted">{app.reason}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold ${
                        app.status === "Approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : app.status === "Rejected"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {app.status === "Approved" ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : app.status === "Rejected" ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {app.status === "Approved"
                        ? "অনুমোদিত"
                        : app.status === "Rejected"
                        ? "বাতিল"
                        : "অপেক্ষমাণ"}
                    </span>
                    {app.status === "Pending" && (
                      <button
                        type="button"
                        onClick={() => handleCancel(app.id)}
                        title="আবেদন বাতিল করুন"
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaveApplication;
