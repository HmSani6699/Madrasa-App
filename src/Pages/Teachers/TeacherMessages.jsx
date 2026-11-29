import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  MessageSquare,
  Send,
  User,
  Phone,
  Search,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";

const TeacherMessages = () => {
  const [searchParams] = useSearchParams();
  const initialGuardianId = searchParams.get("guardian_id") || "";
  const initialStudentId = searchParams.get("student_id") || "";

  const [guardians, setGuardians] = useState([]);
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [selectedGuardian, setSelectedGuardian] = useState(null);
  const [formData, setFormData] = useState({
    guardian_id: initialGuardianId,
    student_id: initialStudentId,
    category: "Academic",
    subject: "",
    message: "",
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getMessages();
      if (res?.success) {
        const gList = res.data.guardians || [];
        setGuardians(gList);
        setMessages(res.data.messages || []);

        if (initialGuardianId) {
          const matched = gList.find((g) => g.id === initialGuardianId);
          if (matched) setSelectedGuardian(matched);
        } else if (gList.length > 0 && !selectedGuardian) {
          setSelectedGuardian(gList[0]);
          setFormData((prev) => ({
            ...prev,
            guardian_id: gList[0].id,
            student_id: gList[0].children?.[0]?.id || "",
          }));
        }
      }
    } catch (err) {
      console.error("Failed to fetch messages:", err);
      toast.error("বার্তা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [initialGuardianId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredGuardians = useMemo(() => {
    if (!searchTerm.trim()) return guardians;
    const q = searchTerm.toLowerCase();
    return guardians.filter(
      (g) =>
        (g.name || "").toLowerCase().includes(q) ||
        (g.phone || "").toLowerCase().includes(q) ||
        (g.children || []).some((c) => (c.name || "").toLowerCase().includes(q))
    );
  }, [guardians, searchTerm]);

  const handleSelectGuardian = (guardian) => {
    setSelectedGuardian(guardian);
    setFormData((prev) => ({
      ...prev,
      guardian_id: guardian.id,
      student_id: guardian.children?.[0]?.id || "",
    }));
  };

  const handleReplyFromMessage = (msg) => {
    const matched = guardians.find((g) => g.id === String(msg.guardian_id));
    if (matched) {
      setSelectedGuardian(matched);
    }
    setFormData((prev) => ({
      ...prev,
      guardian_id: String(msg.guardian_id || ""),
      student_id: String(msg.student_id || ""),
      category: msg.category || "Academic",
      subject: msg.subject ? `Re: ${msg.subject}` : "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.guardian_id) {
      toast.error("অনুগ্রহ করে অভিভাবক নির্বাচন করুন");
      return;
    }
    if (!formData.message.trim()) return;
    try {
      setSending(true);
      const res = await teacherService.sendMessage(formData);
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
          <h1 className="text-lg md:text-xl font-bold text-fg-main">অভিভাবক বার্তা ও যোগাযোগ</h1>
          <p className="text-xs text-fg-muted">
            অভিভাবকদের পাঠানো বার্তা দেখুন এবং সরাসরি উত্তর ও পরামর্শ পাঠান
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Guardian Directory */}
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3 h-fit">
          <h2 className="text-sm font-bold text-fg-main pb-2.5 border-b border-border">
            অভিভাবক তালিকা ({guardians.length})
          </h2>

          <div className="relative">
            <Search className="w-4 h-4 text-fg-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="অভিভাবক বা শিক্ষার্থী খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-xs text-fg-main outline-none focus:border-[#1C7D5A]"
            />
          </div>

          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
            </div>
          ) : filteredGuardians.length === 0 ? (
            <p className="text-xs text-fg-muted py-6 text-center">কোনো অভিভাবক পাওয়া যায়নি।</p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredGuardians.map((g) => {
                const active = formData.guardian_id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleSelectGuardian(g)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      active
                        ? "bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 border-[#1C7D5A]"
                        : "bg-background border-border hover:border-[#1C7D5A]/40"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#1C7D5A]/15 text-[#1C7D5A] flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-fg-main truncate">{g.name}</p>
                      {g.children?.length > 0 && (
                        <p className="text-[11px] text-fg-muted truncate">
                          সন্তান: {g.children.map((c) => c.name).join(", ")}
                        </p>
                      )}
                      {g.phone && (
                        <p className="text-[10px] text-[#1C7D5A] flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" />
                          {g.phone}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Compose + Inbox */}
        <div className="lg:col-span-2 space-y-5">
          <form
            onSubmit={handleSubmit}
            className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <div>
                <h2 className="text-base font-bold text-fg-main">অভিভাবককে বার্তা পাঠান</h2>
                <p className="text-xs text-[#1C7D5A] font-semibold">
                  প্রাপক: {selectedGuardian?.name || "অভিভাবক নির্বাচন করুন"}
                </p>
              </div>
              {selectedGuardian?.children?.length > 0 && (
                <select
                  value={formData.student_id}
                  onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                  className="px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-semibold text-fg-main outline-none"
                >
                  <option value="">সাধারণ (সকল সন্তান)</option>
                  {selectedGuardian.children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.roll ? `(রোল ${c.roll})` : ""}
                    </option>
                  ))}
                </select>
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
              <label className="text-xs font-semibold text-fg-muted block mb-1">বার্তা লিখুন</label>
              <textarea
                rows={3}
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="অভিভাবকের উদ্দেশ্যে আপনার বার্তা লিখুন..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending || !formData.guardian_id}
              className="px-5 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              বার্তা পাঠান
            </button>
          </form>

          {/* Messages History */}
          <div className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-fg-main pb-2 border-b border-border">
              আদান-প্রদানকৃত বার্তা ({messages.length})
            </h3>
            {messages.length === 0 ? (
              <p className="text-xs text-fg-muted py-6 text-center">কোনো বার্তা পাওয়া যায়নি।</p>
            ) : (
              <div className="space-y-3">
                {messages.map((m) => {
                  const isFromTeacher = m.sender === "teacher";
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${
                        isFromTeacher
                          ? "bg-[#e8f5f0]/50 dark:bg-[#1C7D5A]/15 border-[#1C7D5A]/30"
                          : "bg-background border-border"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isFromTeacher
                                ? "bg-[#1C7D5A] text-white"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {isFromTeacher ? "আপনার প্রেরিত" : "অভিভাবকের বার্তা"}
                          </span>
                          <span className="text-xs font-bold text-fg-main">
                            {m.guardianName || "অভিভাবক"}
                          </span>
                        </div>
                        <span className="text-[10px] text-fg-muted flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          {m.created_at
                            ? new Date(m.created_at).toLocaleDateString("bn-BD")
                            : "—"}
                        </span>
                      </div>
                      {m.subject && <p className="text-xs font-bold text-fg-main">{m.subject}</p>}
                      <p className="text-xs text-fg-muted leading-relaxed">{m.message}</p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {m.studentName ? (
                          <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#e8f5f0] text-[#123628]">
                            শিক্ষার্থী: {m.studentName}
                          </span>
                        ) : (
                          <span />
                        )}
                        {!isFromTeacher && m.guardian_id && (
                          <button
                            type="button"
                            onClick={() => handleReplyFromMessage(m)}
                            className="text-[11px] font-bold text-[#1C7D5A] hover:underline cursor-pointer"
                          >
                            উত্তর দিন
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherMessages;
