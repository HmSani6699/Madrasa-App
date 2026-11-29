import { useState, useEffect, useCallback } from "react";
import {
  MessageSquare,
  Send,
  User,
  Phone,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";
import ChildSelectorBar from "../../components/Guardian/ChildSelectorBar";

const GuardianCommunication = () => {
  const { activeChild } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [formData, setFormData] = useState({
    teacher_id: "",
    recipient_name: "মাদ্রাসা অফিস / প্রধান শিক্ষক",
    category: "Academic",
    subject: "",
    message: "",
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await guardianService.getCommunication(activeChild?.id);
      if (res?.success) {
        setTeachers(res.data.teachers || []);
        setMessages(res.data.messages || []);
      }
    } catch (err) {
      console.error("Failed to fetch communication data:", err);
      toast.error("তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleTeacherSelect = (teacher) => {
    if (!teacher) {
      setFormData((prev) => ({
        ...prev,
        teacher_id: "",
        recipient_name: "মাদ্রাসা অফিস / প্রধান শিক্ষক",
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      teacher_id: teacher.id,
      recipient_name: `${teacher.name} (${teacher.designation})`,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.message.trim()) return;
    try {
      setSending(true);
      const res = await guardianService.sendMessage({
        ...formData,
        student_id: activeChild?.id || "",
      });
      if (res?.success) {
        toast.success(res.message || "বার্তা পাঠানো হয়েছে");
        setFormData((prev) => ({ ...prev, subject: "", message: "" }));
        fetchData();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "বার্তা পাঠানো যায়নি");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex items-center gap-3.5 shadow-xs">
        <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
          <MessageSquare className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg md:text-xl font-bold text-fg-main">শিক্ষক ও অফিস যোগাযোগ</h1>
          <p className="text-xs text-fg-muted">
            {activeChild
              ? `${activeChild.name}-এর পড়াশোনা বা প্রয়োজনীয় বিষয়ে সরাসরি বার্তা পাঠান`
              : "মাদ্রাসার শিক্ষক ও প্রশাসনের সাথে যোগাযোগ"}
          </p>
        </div>
      </div>

      {/* Multi-Child Selector */}
      <ChildSelectorBar compact />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Teachers Directory */}
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3 h-fit">
          <h2 className="text-sm font-bold text-fg-main pb-2.5 border-b border-border">
            সম্মানিত শিক্ষকবৃন্দ ({teachers.length})
          </h2>

          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            </div>
          ) : teachers.length === 0 ? (
            <p className="text-xs text-fg-muted py-6 text-center">
              কোনো শিক্ষকের তথ্য পাওয়া যায়নি।
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => handleTeacherSelect(null)}
                className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  !formData.teacher_id
                    ? "bg-[#e8f5f0] border-[#1C7D5A] text-[#123628]"
                    : "bg-background border-border hover:border-[#1C7D5A]/40"
                }`}
              >
                <p className="text-xs font-bold">মাদ্রাসা অফিস / প্রধান শিক্ষক</p>
                <p className="text-[11px] text-fg-muted">সাধারণ অনুসন্ধান ও সহায়তা</p>
              </button>

              {teachers.map((teacher) => {
                const active = formData.teacher_id === teacher.id;
                return (
                  <button
                    key={teacher.id}
                    type="button"
                    onClick={() => handleTeacherSelect(teacher)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      active
                        ? "bg-[#e8f5f0] border-[#1C7D5A]"
                        : "bg-background border-border hover:border-[#1C7D5A]/40"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#1C7D5A]/15 text-[#1C7D5A] flex items-center justify-center shrink-0 overflow-hidden">
                      {teacher.photo ? (
                        <img
                          src={teacher.photo}
                          alt={teacher.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-fg-main truncate">{teacher.name}</p>
                      <p className="text-[11px] text-fg-muted truncate">{teacher.designation}</p>
                      {teacher.phone && (
                        <p className="text-[10px] text-[#1C7D5A] flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" />
                          {teacher.phone}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Compose + Message History */}
        <div className="lg:col-span-2 space-y-5">
          <form
            onSubmit={handleSubmit}
            className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h2 className="text-base font-bold text-fg-main">বার্তা পাঠান</h2>
                <p className="text-xs text-[#1C7D5A] font-semibold">
                  প্রাপক: {formData.recipient_name}
                </p>
              </div>
              {activeChild && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e8f5f0] text-[#123628]">
                  শিক্ষার্থী: {activeChild.name}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1">বিষয়বস্তু</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                >
                  <option value="Academic">পড়াশোনা / একাডেমিক</option>
                  <option value="Hifz">হিফজ অগ্রগতি</option>
                  <option value="Attendance">উপস্থিতি</option>
                  <option value="Finance">ফি ও হিসাব</option>
                  <option value="General">সাধারণ</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1">শিরোনাম</label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="সংক্ষিপ্ত বিষয়..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs font-medium text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-fg-muted block mb-1">আপনার বার্তা</label>
              <textarea
                rows={3}
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="এখানে আপনার বার্তা লিখুন..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              বার্তা পাঠান
            </button>
          </form>

          {/* Sent Messages History */}
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-fg-main pb-2 border-b border-border">
              প্রেরিত বার্তার ইতিহাস ({messages.length})
            </h3>
            {messages.length === 0 ? (
              <p className="text-xs text-fg-muted py-6 text-center">
                এখনো কোনো বার্তা পাঠানো হয়নি।
              </p>
            ) : (
              <div className="space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-background border border-border space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1C7D5A]">
                        {m.recipient_name || "মাদ্রাসা অফিস"}
                      </span>
                      <span className="text-[10px] text-fg-muted flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        {m.created_at
                          ? new Date(m.created_at).toLocaleDateString("bn-BD")
                          : "—"}
                      </span>
                    </div>
                    {m.subject && (
                      <p className="text-xs font-bold text-fg-main">{m.subject}</p>
                    )}
                    <p className="text-xs text-fg-muted">{m.message}</p>
                    {m.studentName && (
                      <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#e8f5f0] text-[#123628]">
                        শিক্ষার্থী: {m.studentName}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuardianCommunication;
