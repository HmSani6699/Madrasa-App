import { useState } from "react";
import {
  PenTool,
  Clock,
  CheckCircle2,
  X,
  Paperclip,
  Upload,
  BookOpen,
  Calendar,
  Zap,
  Star,
} from "lucide-react";

const PendingTasks = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");

  const tasks = [
    {
      id: 1,
      subject: "আরবি ব্যাকরণ (নাহু)",
      title: "সূরা কাহাফের তারকিব অনুশীলন",
      dueDate: "১০ জানুয়ারি",
      status: "pending",
      priority: "জরুরি",
      points: 20,
    },
    {
      id: 2,
      subject: "তাজভীদ নিয়মাবলি",
      title: "মাখরাজ ও গুন্নাহর অনুশীলন",
      dueDate: "১২ জানুয়ারি",
      status: "pending",
      priority: "মাঝারি",
      points: 15,
    },
    {
      id: 3,
      subject: "ফিকহুল ইবাদাত",
      title: "পবিত্রতার শর্তাবলি ও মাসআলা",
      dueDate: "০৮ জানুয়ারি",
      status: "overdue",
      priority: "অগ্রাধিকার",
      points: 25,
    },
  ];

  const openSubmitModal = (task) => {
    setSelectedTask(task);
    setIsSubmitting(true);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
            <PenTool className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-fg-main truncate font-bangla">
              বাড়ির কাজ ও অ্যাসাইনমেন্ট
            </h1>
            <p className="text-xs text-fg-muted truncate font-bangla">
              চলমান অ্যাসাইনমেন্ট দেখুন ও জমা দিন
            </p>
          </div>
        </div>

        <div className="flex bg-background p-1 rounded-2xl border border-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer font-bangla ${
              activeTab === "pending" ? "bg-[#1C7D5A] text-white" : "text-fg-muted"
            }`}
          >
            বাকি ({tasks.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("review")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer font-bangla ${
              activeTab === "review" ? "bg-[#1C7D5A] text-white" : "text-fg-muted"
            }`}
          >
            মূল্যায়নাধীন
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-gradient-to-br from-[#022c22] to-[#1C7D5A] p-3.5 sm:p-5 rounded-2xl text-white flex items-center justify-between shadow-md">
          <div>
            <p className="text-[10px] sm:text-xs font-semibold text-emerald-100/80 font-bangla">সম্পন্ন হার</p>
            <h2 className="text-xl sm:text-3xl font-extrabold mt-0.5">82%</h2>
          </div>
          <Zap className="w-5 h-5 text-[#EAB33C] hidden sm:block" />
        </div>
        <div className="bg-surface p-3.5 sm:p-5 rounded-2xl border border-border shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-fg-muted font-bangla truncate">পরবর্তী শেষ সময়</p>
            <h4 className="text-sm sm:text-lg font-extrabold text-fg-main mt-0.5 truncate font-bangla">১০ জানুয়ারি</h4>
          </div>
          <Calendar className="w-5 h-5 text-indigo-500 hidden sm:block shrink-0" />
        </div>
        <div className="bg-surface p-3.5 sm:p-5 rounded-2xl border border-border shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-fg-muted font-bangla truncate">মোট পয়েন্ট</p>
            <h4 className="text-sm sm:text-lg font-extrabold text-amber-600 mt-0.5">420 Pts</h4>
          </div>
          <Star className="w-5 h-5 text-amber-500 hidden sm:block shrink-0" />
        </div>
      </div>

      {/* Task List */}
      <div className="bg-surface rounded-3xl border border-border shadow-xs overflow-hidden divide-y divide-border/70">
        {activeTab === "review" ? (
          <div className="py-12 px-4 text-center text-xs text-fg-muted font-bangla">
            বর্তমানে কোনো অ্যাসাইনমেন্ট মূল্যায়নাধীন নেই।
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    task.status === "overdue"
                      ? "bg-rose-50 border-rose-100 text-rose-600"
                      : "bg-[#e8f5f0] border-[#1C7D5A]/20 text-[#1C7D5A]"
                  }`}
                >
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-background border border-border text-[10px] font-bold text-[#1C7D5A] font-bangla">
                      {task.subject}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-bangla ${
                        task.status === "overdue"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {task.priority}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-fg-main truncate font-bangla">
                    {task.title}
                  </h3>
                  <div className="flex items-center gap-4 text-[11px] text-fg-muted mt-1 font-bangla">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> শেষ তারিখ: {task.dueDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500" /> {task.points} পয়েন্ট
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openSubmitModal(task)}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer font-bangla ${
                  task.status === "overdue"
                    ? "bg-rose-600 text-white"
                    : "bg-[#1C7D5A] text-white"
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>জমা দিন</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* Mobile Bottom Sheet / Modal */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setIsSubmitting(false)} />
          <div
            className="bg-surface w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 relative z-10 shadow-2xl space-y-5"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
          >
            <div className="sm:hidden flex justify-center -mt-2 mb-1">
              <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 bg-[#1C7D5A] rounded-2xl flex items-center justify-center text-white shrink-0">
                  <Paperclip className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-fg-main font-bangla">কাজ জমা দিন</h3>
                  <p className="text-xs text-fg-muted truncate font-bangla">
                    {selectedTask?.title || "অ্যাসাইনমেন্ট"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitting(false)}
                className="p-2 bg-background rounded-xl text-fg-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-background border-2 border-dashed border-border rounded-2xl p-6 text-center cursor-pointer">
              <Upload className="w-8 h-8 text-[#1C7D5A] mx-auto mb-2" />
              <p className="text-xs font-bold text-fg-main font-bangla">ফাইল আপলোড করতে ট্যাপ করুন</p>
              <p className="text-[10px] text-fg-muted mt-0.5">PDF, DOCX, JPG (MAX 10MB)</p>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-muted block mb-1.5 font-bangla">শিক্ষকের জন্য নোট</label>
              <textarea
                className="w-full bg-background border border-border rounded-2xl p-3 text-sm outline-none focus:border-[#1C7D5A] min-h-[90px]"
                placeholder="কোনো মন্তব্য থাকলে লিখুন..."
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setIsSubmitting(false)}
                className="flex-1 py-3 bg-background border border-border text-fg-muted font-bold text-xs rounded-2xl cursor-pointer font-bangla"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => setIsSubmitting(false)}
                className="flex-[2] py-3 bg-[#1C7D5A] text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 cursor-pointer font-bangla"
              >
                <CheckCircle2 className="w-4 h-4" /> নিশ্চিত ও জমা দিন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PendingTasks;
