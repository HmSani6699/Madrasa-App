import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  MessageSquare,
  Send,
  Wallet,
  AlertTriangle,
  Users,
  BookOpen,
  Briefcase,
  GraduationCap,
  Copy,
  Check,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  History,
  ChevronLeft,
  RefreshCw,
  Sparkles,
  Search,
  X,
  Phone,
  Hash,
  Receipt,
} from "lucide-react";
import { toast } from "react-hot-toast";
import portalService from "../../services/portalService";
import axiosInstance from "../../api/axiosInstance";

const QUICK_TEMPLATES = [
  {
    label: "ছুটির নোটিশ",
    text: "আসসালামু আলাইকুম। আগামীকাল অনিবার্য কারণবশত মাদ্রাসার সকল শ্রেণির পাঠদান বন্ধ থাকবে।",
  },
  {
    label: "অভিভাবক সমাবেশ",
    text: "আসসালামু আলাইকুম। আগামী শনিবার সকাল ১০:০০ টায় মাদ্রাসায় অভিভাবক সমাবেশ অনুষ্ঠিত হবে।",
  },
  {
    label: "বকেয়া ফি",
    text: "আসসালামু আলাইকুম। আপনার সন্তানের চলতি মাসের মাদ্রাসার ফি পরিশোধ করার জন্য অনুরোধ করা যাচ্ছে।",
  },
  {
    label: "পরীক্ষার নোটিশ",
    text: "আসসালামু আলাইকুম। আগামী সপ্তাহ থেকে সাময়িক পরীক্ষা শুরু হবে। যথাসময়ে উপস্থিত থাকার অনুরোধ রইল।",
  },
];

const QUICK_RECHARGE_AMOUNTS = [200, 500, 1000, 2000];
const MERCHANT_NUMBER = "+880 1700 000000";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBanglaDigits = (val) => {
  if (val === null || val === undefined) return "";
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
};

const NAV_TABS = [
  { id: "send", label: "বার্তা পাঠান", shortLabel: "বার্তা", icon: Send },
  { id: "recharge", label: "ওয়ালেট ও রিচার্জ", shortLabel: "রিচার্জ", icon: Wallet },
  { id: "logs", label: "এসএমএস লগ", shortLabel: "লগ", icon: History },
];

const CATEGORIES = [
  { id: "Student", label: "শিক্ষার্থী", icon: GraduationCap },
  { id: "Parent", label: "অভিভাবক", icon: Users },
  { id: "Teacher", label: "শিক্ষক", icon: Briefcase },
  { id: "Class", label: "শ্রেণি", icon: BookOpen },
];

const LOG_FILTERS = [
  { id: "all", label: "সব" },
  { id: "attendance", label: "হাজিরা (Auto)" },
  { id: "broadcast", label: "ব্রডকাস্ট" },
];

const SmsPortal = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("send");
  const [copiedMerchant, setCopiedMerchant] = useState(false);

  // Wallet & Recharge States
  const [wallet, setWallet] = useState({
    balance: 0.0,
    rates: { single: 0.3, bulk: 0.25, masking: 0.4 },
  });
  const [recharges, setRecharges] = useState([]);
  const [smsLogs, setSmsLogs] = useState([]);
  const [logCategoryFilter, setLogCategoryFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");

  // Broadcast Compose States
  const [recipientType, setRecipientType] = useState("Student");
  const [recipientId, setRecipientId] = useState("");
  const [classId, setClassId] = useState("");
  const [message, setMessage] = useState("");
  const [smsType, setSmsType] = useState("Bulk");

  // Directory Lists
  const [students, setStudents] = useState([]);
  const [parents, setParents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);

  // Loading States
  const [loading, setLoading] = useState(false);
  const [submittingRecharge, setSubmittingRecharge] = useState(false);
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      const [balRes, recRes, logsRes, classRes, studRes, parentRes, staffRes] =
        await Promise.all([
          portalService.getSmsBalance(),
          portalService.getSmsRecharges(),
          portalService.getSmsLogs({ limit: 100 }).catch(() => ({ data: [] })),
          axiosInstance.get("/v1/classes").catch(() => ({ data: { data: [] } })),
          axiosInstance.get("/v1/students?limit=200").catch(() => ({ data: { data: [] } })),
          axiosInstance.get("/v1/parents").catch(() => ({ data: { data: [] } })),
          axiosInstance.get("/v1/staffs").catch(() => ({ data: { data: [] } })),
        ]);

      if (balRes?.success) setWallet(balRes.data);
      if (recRes?.success) setRecharges(recRes.data || []);
      if (logsRes?.success) setSmsLogs(logsRes.data || []);

      setClasses(classRes?.data?.data || []);
      setStudents(studRes?.data?.data || []);
      setParents(parentRes?.data?.data || []);

      const staffList = staffRes?.data?.data || [];
      const teacherList = staffList.filter(
        (s) => s.role === "teacher" || s.designation?.toLowerCase().includes("teacher")
      );
      setTeachers(teacherList.length > 0 ? teacherList : staffList);
    } catch (err) {
      console.error("Failed to sync SMS configs", err);
      toast.error("এসএমএস তথ্য লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleCopyMerchant = async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT_NUMBER.replace(/\s+/g, ""));
      setCopiedMerchant(true);
      toast.success("নম্বর কপি হয়েছে");
      setTimeout(() => setCopiedMerchant(false), 2000);
    } catch {
      toast.error("কপি করা যায়নি");
    }
  };

  const handleRechargeSubmit = async (e) => {
    e.preventDefault();
    if (Number(rechargeAmount) < 100) {
      toast.error("সর্বনিম্ন রিচার্জ ৳ ১০০");
      return;
    }

    try {
      setSubmittingRecharge(true);
      const res = await portalService.submitSmsRecharge({
        amount: Number(rechargeAmount),
        senderNumber: senderNumber.trim(),
        transactionId: transactionId.trim(),
      });

      if (res.success) {
        toast.success("রিচার্জ অনুরোধ জমা হয়েছে (অনুমোদনের অপেক্ষায়)");
        setRechargeAmount("");
        setSenderNumber("");
        setTransactionId("");

        const recRes = await portalService.getSmsRecharges();
        if (recRes.success) setRecharges(recRes.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "রিচার্জ অনুরোধ ব্যর্থ হয়েছে");
    } finally {
      setSubmittingRecharge(false);
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("অনুগ্রহ করে বার্তা লিখুন");
      return;
    }

    try {
      setSendingBroadcast(true);
      const res = await portalService.broadcastSms({
        recipientType,
        recipientId: recipientId || undefined,
        classId: classId || undefined,
        message: message.trim(),
        smsType,
      });

      if (res.success) {
        toast.success(
          `${toBanglaDigits(res.data.totalSent)} জন প্রাপকের কাছে বার্তা পাঠানো হয়েছে`
        );
        setMessage("");
        setRecipientId("");
        setClassId("");

        const [balRes, logsRes] = await Promise.all([
          portalService.getSmsBalance(),
          portalService.getSmsLogs({ limit: 100 }).catch(() => null),
        ]);
        if (balRes?.success) setWallet(balRes.data);
        if (logsRes?.success) setSmsLogs(logsRes.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "বার্তা পাঠানো যায়নি");
    } finally {
      setSendingBroadcast(false);
    }
  };

  const getSelectedRate = () => {
    if (smsType === "Bulk") return Number(wallet.rates?.bulk ?? 0.25);
    if (smsType === "Masking") return Number(wallet.rates?.masking ?? 0.4);
    return Number(wallet.rates?.single ?? 0.3);
  };

  const getStudentClassId = (s) =>
    s?.class_id?._id || s?.class_id || s?.classId?._id || s?.classId;

  const countRecipients = () => {
    if (recipientType === "Student") return recipientId ? 1 : students.length;
    if (recipientType === "Class") {
      if (!classId) return 0;
      return students.filter((s) => String(getStudentClassId(s)) === String(classId)).length;
    }
    if (recipientType === "Teacher") return recipientId ? 1 : teachers.length;
    if (recipientType === "Parent") return recipientId ? 1 : parents.length;
    return 0;
  };

  const isUnicode = useMemo(
    () => Array.from(message).some((ch) => ch.charCodeAt(0) > 127),
    [message]
  );
  const charCount = message.length;
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;
  const smsSegments =
    charCount === 0 ? 0 : charCount <= singleLimit ? 1 : Math.ceil(charCount / multiLimit);

  const totalRecipients = countRecipients();
  const activeRate = getSelectedRate();
  const estimatedCost = Number((totalRecipients * activeRate).toFixed(2));
  const isInsufficientBalance = estimatedCost > Number(wallet.balance || 0);
  const pendingCount = useMemo(
    () => recharges.filter((r) => r.status === "Pending").length,
    [recharges]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return smsLogs.filter((l) => {
      const catMatch =
        logCategoryFilter === "all" || (l.category || "broadcast") === logCategoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        String(l.recipientName || "").toLowerCase().includes(q) ||
        String(l.to || "").toLowerCase().includes(q) ||
        String(l.message || "").toLowerCase().includes(q)
      );
    });
  }, [smsLogs, logCategoryFilter, logSearch]);

  const renderStatus = (status) => {
    if (status === "Approved") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
          <CheckCircle2 className="w-3 h-3 shrink-0" /> অনুমোদিত
        </span>
      );
    }
    if (status === "Rejected") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
          <XCircle className="w-3 h-3 shrink-0" /> বাতিল
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
        <Clock className="w-3 h-3 shrink-0" /> অপেক্ষমান
      </span>
    );
  };

  const renderLogStatus = (status) => {
    if (status === "failed") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
          ব্যর্থ
        </span>
      );
    }
    if (status === "simulated") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
          লগড (Sim)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
        প্রেরিত
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 font-bangla animate-in fade-in duration-300 pb-10 mx-4">
      {/* Native Mobile App Top Bar */}
      <header className="flex items-center justify-between gap-2.5 pt-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="পেছনে যান"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/20 border border-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black text-fg-main truncate leading-tight">
              বার্তা ও এসএমএস
            </h1>

          </div>
        </div>

        <button
          type="button"
          onClick={loadInitialData}
          disabled={loading}
          aria-label="তথ্য রিফ্রেশ করুন"
          className="h-10 px-3 sm:px-3.5 rounded-2xl bg-surface border border-border text-fg-main hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs inline-flex items-center gap-1.5 text-xs font-bold disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-[#1C7D5A]" : ""}`} />
          <span className="hidden sm:inline">রিফ্রেশ</span>
        </button>
      </header>

      {/* Mobile-First Wallet & KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
        {/* Balance Card (Full width on mobile, 1/3 on sm+) */}
        <div className="col-span-2 sm:col-span-1 bg-surface border border-border p-3.5 sm:p-4 rounded-[8px] shadow-xs flex items-center justify-between gap-3 relative overflow-hidden">
          <div className="absolute -top-[20%] -left-[12%] h-[130px] w-[130px] bg-[#1C7D5A]/10 rounded-full pointer-events-none" />
          <div className="relative z-10 min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-fg-muted">
              বর্তমান এসএমএস ব্যালেন্স
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#1C7D5A] dark:text-emerald-400 mt-0.5 tabular-nums truncate">
              ৳ {toBanglaDigits(Number(wallet.balance || 0).toFixed(2))}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("recharge")}
            className="relative z-10 h-9 px-3 rounded-xl bg-[#1C7D5A]/10 hover:bg-[#1C7D5A] text-[#1C7D5A] dark:text-emerald-300 hover:text-white border border-[#1C7D5A]/20 text-xs font-extrabold transition-all active:scale-95 cursor-pointer shrink-0"
          >
            + রিচার্জ
          </button>
        </div>

        {/* Rate Card */}
        <div className="bg-surface border border-border p-3.5 sm:p-4 rounded-2xl shadow-xs flex items-center justify-between gap-2 relative overflow-hidden">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-fg-muted truncate">
              রেট ({smsType})
            </p>
            <p className="text-base sm:text-xl font-black text-fg-main mt-0.5 tabular-nums truncate">
              ৳ {toBanglaDigits(activeRate.toFixed(2))}
              <span className="text-[10px] sm:text-xs font-medium text-fg-muted ml-1">
                / SMS
              </span>
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Pending Recharge Card */}
        <button
          type="button"
          onClick={() => setActiveTab("recharge")}
          className="bg-surface border border-border p-3.5 sm:p-4 rounded-2xl shadow-xs flex items-center justify-between gap-2 text-left hover:border-[#1C7D5A]/40 active:scale-[0.98] transition-all cursor-pointer relative overflow-hidden"
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-fg-muted truncate">
              অপেক্ষমান রিচার্জ
            </p>
            <p className="text-base sm:text-xl font-black text-fg-main mt-0.5 tabular-nums truncate">
              {toBanglaDigits(pendingCount)} টি
            </p>
          </div>
          <div
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${pendingCount > 0
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
              : "bg-slate-100 dark:bg-slate-800 text-fg-muted"
              }`}
          >
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </button>
      </section>

      {/* Segmented App Dock */}
      <nav
        aria-label="এসএমএস পোর্টাল মেনু"
        className="bg-surface/95 backdrop-blur-md border border-border rounded-2xl p-1.5 shadow-xs"
      >
        <div className="grid grid-cols-3 gap-1.5">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition-all active:scale-95 cursor-pointer min-w-0 ${active
                  ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                  : "text-fg-muted hover:text-[#1C7D5A] dark:hover:text-emerald-300 hover:bg-[#1C7D5A]/8"
                  }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? "text-[#EAB33C]" : ""}`}
                />
                <span className="sm:hidden truncate max-w-full leading-tight">
                  {tab.shortLabel}
                </span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
                {tab.id === "recharge" && pendingCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${active
                      ? "bg-[#EAB33C] text-[#123628]"
                      : "bg-amber-500 text-white"
                      }`}
                  >
                    {toBanglaDigits(pendingCount)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>



      {/* TAB 1: COMPOSE */}
      {activeTab === "send" && (
        <form
          onSubmit={handleSendBroadcast}
          className="bg-surface rounded-2xl border border-border p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-xs"
        >
          {/* Recipient Type Segmented Grid */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-fg-muted block">
              প্রাপকের ধরন নির্বাচন করুন
            </label>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = recipientType === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setRecipientType(cat.id);
                      setRecipientId("");
                      setClassId("");
                    }}
                    className={`py-2.5 px-1.5 sm:px-3.5 rounded-xl border text-[11px] sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all active:scale-95 cursor-pointer ${active
                      ? "border-[#1C7D5A] bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 shadow-xs"
                      : "border-border bg-background/60 text-fg-muted hover:text-fg-main hover:bg-background"
                      }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate max-w-full">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target & SMS Rate Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted block">
                {recipientType === "Class" ? "শ্রেণি নির্বাচন করুন" : "প্রাপক নির্বাচন করুন"}
              </label>
              {recipientType === "Class" ? (
                <select
                  required
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full h-11 px-3.5 bg-background border border-border rounded-xl text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A] cursor-pointer"
                >
                  <option value="">-- শ্রেণি বাছাই করুন --</option>
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  className="w-full h-11 px-3.5 bg-background border border-border rounded-xl text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A] cursor-pointer"
                >
                  <option value="">
                    সকল{" "}
                    {recipientType === "Student"
                      ? `শিক্ষার্থী (${toBanglaDigits(students.length)})`
                      : recipientType === "Parent"
                        ? `অভিভাবক (${toBanglaDigits(parents.length)})`
                        : `শিক্ষক (${toBanglaDigits(teachers.length)})`}
                  </option>
                  {recipientType === "Student" &&
                    students.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.firstName} {s.lastName || ""} (রোল: {s.roll_number || "N/A"})
                      </option>
                    ))}
                  {recipientType === "Teacher" &&
                    teachers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.phone || "নম্বর নেই"})
                      </option>
                    ))}
                  {recipientType === "Parent" &&
                    parents.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.fatherName || p.motherName || "অভিভাবক"} ({p.contact || "নম্বর নেই"})
                      </option>
                    ))}
                </select>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted block">
                এসএমএস ধরন
              </label>
              <select
                value={smsType}
                onChange={(e) => setSmsType(e.target.value)}
                className="w-full h-11 px-3.5 bg-background border border-border rounded-xl text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A] cursor-pointer"
              >
                <option value="Bulk">
                  Bulk SMS (৳ {Number(wallet.rates?.bulk ?? 0.25).toFixed(2)} / SMS)
                </option>
                <option value="Single">
                  Single SMS (৳ {Number(wallet.rates?.single ?? 0.3).toFixed(2)} / SMS)
                </option>
                <option value="Masking">
                  Masking SMS (৳ {Number(wallet.rates?.masking ?? 0.4).toFixed(2)} / SMS)
                </option>
              </select>
            </div>
          </div>

          {/* Message Body */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-fg-muted">
                বার্তা লিখুন
              </label>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-background border border-border text-[11px] font-bold text-fg-muted tabular-nums">
                  {toBanglaDigits(charCount)} অক্ষর • {toBanglaDigits(smsSegments)} অংশ
                </span>
                <span className="hidden sm:inline text-[11px] text-fg-muted">
                  ({isUnicode ? "৭০ অক্ষর/অংশ" : "160 chars/part"})
                </span>
              </div>
            </div>

            <div className="relative">
              <textarea
                required
                rows={4}
                placeholder="এখানে আপনার বার্তা লিখুন..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-3 bg-background border border-border rounded-2xl text-sm text-fg-main outline-none focus:border-[#1C7D5A] leading-relaxed resize-y"
              />
              {message && (
                <button
                  type="button"
                  onClick={() => setMessage("")}
                  aria-label="বার্তা মুছুন"
                  className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-surface border border-border text-fg-muted hover:text-rose-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Horizontal Scrollable Template Chips on Mobile */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pt-0.5 pb-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-fg-muted shrink-0 mr-0.5">
                <Sparkles className="w-3.5 h-3.5 text-[#EAB33C]" />
                টেমপ্লেট:
              </span>
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => setMessage(tpl.text)}
                  className="h-8 px-3 rounded-xl text-xs font-bold text-fg-muted bg-background hover:bg-[#1C7D5A]/10 hover:text-[#1C7D5A] dark:hover:text-emerald-300 border border-border transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile-Friendly Cost Summary & Submit Bar */}
          <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="rounded-xl bg-background/80 border border-border px-3.5 py-2.5 flex flex-wrap items-center justify-between sm:justify-start gap-x-5 gap-y-1.5 text-xs sm:text-sm">
              <span className="text-fg-muted font-medium">
                প্রাপক:{" "}
                <strong className="text-fg-main font-extrabold tabular-nums">
                  {toBanglaDigits(totalRecipients)} জন
                </strong>
              </span>
              <span className="text-fg-muted font-medium">
                সম্ভাব্য খরচ:{" "}
                <strong className="text-[#1C7D5A] dark:text-emerald-400 font-extrabold tabular-nums">
                  ৳ {toBanglaDigits(estimatedCost.toFixed(2))}
                </strong>
              </span>
              {isInsufficientBalance && totalRecipients > 0 && (
                <div className="w-full sm:w-auto flex items-center justify-between gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-border">
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    পর্যাপ্ত ব্যালেন্স নেই
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("recharge")}
                    className="text-xs font-extrabold text-[#1C7D5A] dark:text-emerald-300 underline cursor-pointer"
                  >
                    রিচার্জ করুন
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={
                loading ||
                sendingBroadcast ||
                isInsufficientBalance ||
                totalRecipients === 0 ||
                !message.trim()
              }
              className="w-full sm:w-auto h-11 px-6 bg-[#1C7D5A] hover:bg-[#123628] text-white text-sm font-bold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-xs shrink-0"
            >
              {sendingBroadcast ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  পাঠানো হচ্ছে...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  বার্তা পাঠান
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: WALLET & RECHARGE */}
      {activeTab === "recharge" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Recharge Form */}
          <div className="lg:col-span-4 bg-surface rounded-2xl border border-border p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-fg-main">
                রিচার্জ অনুরোধ
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300">
                সর্বনিম্ন ৳ ১০০
              </span>
            </div>

            {/* Merchant Box */}
            <div className="bg-background border border-border rounded-xl p-3.5 space-y-2">
              <p className="text-[11px] font-semibold text-fg-muted">
                bKash / Nagad Merchant (Send Money / Payment)
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-extrabold text-fg-main tracking-wide">
                  {MERCHANT_NUMBER}
                </span>
                <button
                  type="button"
                  onClick={handleCopyMerchant}
                  className="h-8 px-3 rounded-lg bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 hover:bg-[#1C7D5A]/20 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  {copiedMerchant ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedMerchant ? "কপি হয়েছে" : "কপি"}
                </button>
              </div>
            </div>

            <form onSubmit={handleRechargeSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fg-muted block">
                  পরিমাণ (৳)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={100}
                  required
                  placeholder="যেমন: ৫০০"
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  className="w-full h-11 px-3.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                />
                {/* Quick Amount Chips */}
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {QUICK_RECHARGE_AMOUNTS.map((amt) => {
                    const selected = Number(rechargeAmount) === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setRechargeAmount(String(amt))}
                        className={`h-8 rounded-lg text-xs font-bold border transition-all active:scale-95 cursor-pointer tabular-nums ${selected
                          ? "bg-[#1C7D5A] text-white border-[#1C7D5A]"
                          : "bg-background text-fg-muted border-border hover:text-fg-main"
                          }`}
                      >
                        ৳{toBanglaDigits(amt)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fg-muted block">
                  প্রেরকের নম্বর
                </label>
                <input
                  type="text"
                  inputMode="tel"
                  required
                  placeholder="017XXXXXXXX"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  className="w-full h-11 px-3.5 bg-background border border-border rounded-xl text-sm font-mono text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fg-muted block">
                  ট্রানজেকশন আইডি (TrxID)
                </label>
                <input
                  type="text"
                  required
                  placeholder="TR_BKA897A"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full h-11 px-3.5 bg-background border border-border rounded-xl text-sm font-mono uppercase text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingRecharge || Number(rechargeAmount) < 100}
                className="w-full h-11 bg-[#1C7D5A] hover:bg-[#123628] text-white text-sm font-bold rounded-xl transition-all active:scale-95 disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-xs"
              >
                {submittingRecharge ? "জমা হচ্ছে..." : "অনুরোধ জমা দিন"}
              </button>
            </form>
          </div>

          {/* Recharge History (Mobile Cards + Desktop Table) */}
          <div className="lg:col-span-8 space-y-3">
            <div className="bg-surface rounded-2xl border border-border px-4 sm:px-5 py-3.5 flex items-center justify-between shadow-xs">
              <h2 className="text-sm font-extrabold text-fg-main">
                রিচার্জ ইতিহাস
              </h2>
              <span className="text-xs font-bold text-fg-muted tabular-nums">
                মোট {toBanglaDigits(recharges.length)} টি
              </span>
            </div>

            {loading ? (
              <div className="space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-surface border border-border rounded-2xl p-4 animate-pulse h-24"
                  />
                ))}
              </div>
            ) : recharges.length === 0 ? (
              <div className="bg-surface border border-border rounded-2xl py-12 px-6 text-center space-y-2 shadow-xs">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
                  <Receipt className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-fg-main">
                  কোনো রিচার্জ ইতিহাস পাওয়া যায়নি
                </p>
                <p className="text-xs text-fg-muted">
                  বিকাশ বা নগদ থেকে টাকা পাঠিয়ে বাম পাশের ফর্ম দিয়ে অনুরোধ জমা দিন।
                </p>
              </div>
            ) : (
              <>
                {/* Mobile Cards (< md) */}
                <div className="md:hidden space-y-2.5">
                  {recharges.map((req) => (
                    <article
                      key={req._id}
                      className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-black text-fg-main tabular-nums">
                            ৳ {toBanglaDigits(Number(req.amount || 0).toFixed(2))}
                          </p>
                          <p className="text-[11px] font-medium text-fg-muted mt-0.5">
                            {new Date(req.created_at).toLocaleDateString("bn-BD")}
                          </p>
                        </div>
                        {renderStatus(req.status)}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs">
                        <div className="flex items-center gap-1.5 text-fg-muted min-w-0">
                          <Phone className="w-3.5 h-3.5 shrink-0 text-[#1C7D5A]" />
                          <span className="font-mono text-fg-main truncate">
                            {req.senderNumber || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-end gap-1.5 text-fg-muted min-w-0">
                          <Hash className="w-3.5 h-3.5 shrink-0 text-fg-muted" />
                          <span className="font-mono text-fg-main truncate">
                            {req.transactionId || "-"}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden md:block bg-surface rounded-2xl border border-border overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#e8f5f0] dark:bg-[#123628] text-[#123628] dark:text-emerald-100 border-b border-[#1C7D5A]/20 text-xs font-bold">
                          <th className="px-5 py-3.5">তারিখ</th>
                          <th className="px-5 py-3.5">পরিমাণ</th>
                          <th className="px-5 py-3.5">নম্বর</th>
                          <th className="px-5 py-3.5">TrxID</th>
                          <th className="px-5 py-3.5 text-center">অবস্থা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-sm">
                        {recharges.map((req) => (
                          <tr
                            key={req._id}
                            className="hover:bg-[#1C7D5A]/[0.03] transition-colors"
                          >
                            <td className="px-5 py-3.5 text-xs text-fg-muted whitespace-nowrap">
                              {new Date(req.created_at).toLocaleDateString("bn-BD")}
                            </td>
                            <td className="px-5 py-3.5 font-extrabold text-fg-main whitespace-nowrap tabular-nums">
                              ৳ {toBanglaDigits(Number(req.amount || 0).toFixed(2))}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-fg-main whitespace-nowrap">
                              {req.senderNumber}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-fg-main whitespace-nowrap">
                              {req.transactionId}
                            </td>
                            <td className="px-5 py-3.5 text-center whitespace-nowrap">
                              {renderStatus(req.status)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SMS LOGS */}
      {activeTab === "logs" && (
        <div className="space-y-3">
          {/* Search + Category Filter Bar */}
          <div className="bg-surface rounded-2xl border border-border p-3.5 sm:p-4 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h2 className="text-sm font-extrabold text-fg-main">
                  প্রেরিত এসএমএস লগ
                </h2>
                <p className="text-[11px] sm:text-xs text-fg-muted mt-0.5">
                  হাজিরা অটো-এসএমএস ও ব্রডকাস্ট বার্তার ডেলিভারি রেকর্ড
                </p>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {LOG_FILTERS.map((item) => {
                  const active = logCategoryFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLogCategoryFilter(item.id)}
                      className={`h-8 px-3 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer ${active
                        ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                        : "bg-background text-fg-muted border-border hover:text-fg-main"
                        }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="প্রাপকের নাম, নম্বর বা বার্তা দিয়ে খুঁজুন..."
                  className="w-full h-10 pl-9 pr-9 rounded-xl bg-background border border-border text-xs sm:text-sm text-fg-main outline-none focus:border-[#1C7D5A]"
                />
                {logSearch && (
                  <button
                    type="button"
                    onClick={() => setLogSearch("")}
                    aria-label="সার্চ মুছুন"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-main p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-xs font-bold text-fg-muted shrink-0 tabular-nums px-1">
                {toBanglaDigits(filteredLogs.length)} টি
              </span>
            </div>
          </div>

          {/* Logs List */}
          {loading ? (
            <div className="space-y-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-surface border border-border rounded-2xl p-4 animate-pulse h-28"
                />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl py-12 px-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
                <History className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-fg-main">
                কোনো এসএমএস লগ পাওয়া যায়নি
              </p>
              {(logCategoryFilter !== "all" || logSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setLogCategoryFilter("all");
                    setLogSearch("");
                  }}
                  className="mt-1 px-4 py-2 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  ফিল্টার রিসেট করুন
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Log Cards (< md) */}
              <div className="md:hidden space-y-2.5">
                {filteredLogs.map((log) => (
                  <article
                    key={log._id}
                    className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-fg-main truncate">
                          {log.recipientName || "প্রাপক"}
                        </p>
                        <p className="text-[11px] font-mono text-fg-muted mt-0.5">
                          {log.to || "-"}
                        </p>
                      </div>
                      <div className="shrink-0">{renderLogStatus(log.status)}</div>
                    </div>

                    <p className="text-xs text-fg-main bg-background/80 border border-border rounded-xl p-2.5 leading-relaxed break-words">
                      {log.message}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold shrink-0 ${log.category === "attendance"
                            ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60"
                            : "bg-slate-100 dark:bg-slate-800 text-fg-muted border border-border"
                            }`}
                        >
                          {log.category === "attendance"
                            ? `হাজিরা (${log.attendanceStatus || ""})`
                            : "ব্রডকাস্ট"}
                        </span>
                        <span className="text-fg-muted truncate">
                          {log.sentAt
                            ? new Date(log.sentAt).toLocaleString("bn-BD")
                            : "-"}
                        </span>
                      </div>

                      <span className="font-extrabold text-[#1C7D5A] dark:text-emerald-400 tabular-nums shrink-0">
                        ৳ {toBanglaDigits(Number(log.cost || 0).toFixed(2))}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block bg-surface rounded-2xl border border-border overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#e8f5f0] dark:bg-[#123628] text-[#123628] dark:text-emerald-100 border-b border-[#1C7D5A]/20 text-xs font-bold">
                        <th className="px-5 py-3.5">সময়</th>
                        <th className="px-5 py-3.5">ধরন</th>
                        <th className="px-5 py-3.5">প্রাপক ও নম্বর</th>
                        <th className="px-5 py-3.5">বার্তা</th>
                        <th className="px-5 py-3.5 text-right">খরচ</th>
                        <th className="px-5 py-3.5 text-center">অবস্থা</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-sm">
                      {filteredLogs.map((log) => (
                        <tr
                          key={log._id}
                          className="hover:bg-[#1C7D5A]/[0.03] transition-colors"
                        >
                          <td className="px-5 py-3.5 text-xs text-fg-muted whitespace-nowrap">
                            {log.sentAt
                              ? new Date(log.sentAt).toLocaleString("bn-BD")
                              : "-"}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${log.category === "attendance"
                                ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60"
                                : "bg-slate-100 dark:bg-slate-800 text-fg-muted border border-border"
                                }`}
                            >
                              {log.category === "attendance"
                                ? `হাজিরা (${log.attendanceStatus || ""})`
                                : "ব্রডকাস্ট"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <p className="text-xs font-extrabold text-fg-main">
                              {log.recipientName}
                            </p>
                            <p className="text-[11px] font-mono text-fg-muted">
                              {log.to}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-fg-main max-w-md">
                            {log.message}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs font-extrabold text-fg-main whitespace-nowrap tabular-nums">
                            ৳ {toBanglaDigits(Number(log.cost || 0).toFixed(2))}
                          </td>
                          <td className="px-5 py-3.5 text-center whitespace-nowrap">
                            {renderLogStatus(log.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SmsPortal;
