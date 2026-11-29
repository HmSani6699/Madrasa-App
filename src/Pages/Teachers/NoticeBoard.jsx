import { useState, useEffect, useCallback, useMemo } from "react";
import { Bell, Megaphone, Calendar, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import teacherService from "../../services/teacherService";

const TeacherNoticeBoard = () => {
  const [notices, setNotices] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchNotices = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getNotices();
      if (res?.success) {
        setNotices(res.data || []);
      }
    } catch (err) {
      console.error("Failed to load notices:", err);
      toast.error("নোটিশ বোর্ড লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const filteredNotices = useMemo(() => {
    if (filter === "all") return notices;
    return notices.filter((n) => n.priority === filter || n.type === filter);
  }, [notices, filter]);

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-fg-main">নোটিশ বোর্ড</h1>
            <p className="text-xs text-fg-muted">
              মাদ্রাসার গুরুত্বপূর্ণ বিজ্ঞপ্তি, পরীক্ষার সময়সূচী ও প্রাতিষ্ঠানিক নির্দেশনা
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-background p-1 rounded-xl border border-border w-fit">
          {[
            { id: "all", label: "সকল" },
            { id: "high", label: "জরুরি" },
            { id: "Exam", label: "পরীক্ষা" },
            { id: "Notice", label: "বিজ্ঞপ্তি" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-[#1C7D5A] text-white"
                  : "text-fg-muted hover:text-fg-main"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notices List */}
      {loading ? (
        <div className="bg-surface border border-border rounded-2xl py-16 flex items-center justify-center gap-2 text-fg-muted text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#1C7D5A]" />
          <span>নোটিশ লোড হচ্ছে...</span>
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-14 text-center text-xs text-fg-muted">
          কোনো নোটিশ পাওয়া যায়নি।
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotices.map((notice) => (
            <div
              key={notice.id}
              className="bg-surface border border-border rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    notice.priority === "high"
                      ? "bg-rose-50 text-rose-600 dark:bg-rose-950/30"
                      : "bg-[#e8f5f0] text-[#1C7D5A] dark:bg-[#1C7D5A]/20"
                  }`}
                >
                  <Bell className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#e8f5f0] text-[#1C7D5A] text-[10px] font-bold">
                      {notice.type === "Exam" ? "পরীক্ষা" : "বিজ্ঞপ্তি"}
                    </span>
                    {notice.priority === "high" && (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px] font-bold">
                        গুরুত্বপূর্ণ
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-fg-main">{notice.title}</h3>
                  {notice.summary && (
                    <p className="text-xs text-fg-muted leading-relaxed">{notice.summary}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-fg-muted shrink-0">
                <Calendar className="w-3.5 h-3.5 text-[#1C7D5A]" />
                {notice.date ? new Date(notice.date).toLocaleDateString("bn-BD") : "—"}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeacherNoticeBoard;
