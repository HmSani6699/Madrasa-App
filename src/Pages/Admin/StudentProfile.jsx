import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  User,
  Users,
  BookOpen,
  Wallet,
  FileText,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ChevronLeft,
  Printer,
  Edit2,
  CheckCircle2,
  Clock,
  AlertCircle,
  GraduationCap,
  Download,
  Eye,
  TrendingUp,
  CreditCard,
  X,
  Copy,
  Check,
  Droplets,
  Bus,
  Utensils,
  ShieldCheck,
  Sparkles,
  Upload,
  ImageIcon,
  RefreshCw,
  Receipt,
  Award,
  Building2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../api/axiosInstance";
import portalService from "../../services/portalService";
import accountantService from "../../services/accountantService";
import { useAuth } from "../../context/AuthContext";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const formatBDT = (amount) => {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "৳ ০";
  return `৳ ${num.toLocaleString("en-US")}`;
};

const formatDisplayDate = (raw) => {
  if (!raw) return "নির্ধারিত নয়";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleDateString("bn-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const calculateAgeLabel = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 0 ? `${age} বছর` : null;
};

const getInitials = (name) => {
  if (!name) return "ST";
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "ST"
  );
};

const normalizeStudentData = (portal = {}, raw = {}, feeData = null, routeId = "") => {
  const gRaw = raw?.guardian || {};
  const gPortal = portal?.guardian || {};

  const firstName = raw?.firstName ?? portal?.firstName ?? "";
  const lastName = raw?.lastName ?? portal?.lastName ?? "";
  const fullName =
    portal?.name ||
    `${firstName} ${lastName}`.trim() ||
    "নাম পাওয়া যায়নি";

  const fatherPhone =
    gPortal?.father?.phone || gRaw?.contact || portal?.phone || "";
  const motherPhone =
    gPortal?.mother?.phone || gRaw?.motherContact || "";

  const address =
    raw?.address ||
    portal?.address ||
    gRaw?.address ||
    "ঠিকানা দেওয়া হয়নি";

  const email =
    raw?.email ||
    portal?.email ||
    gRaw?.email ||
    "";

  const phone =
    raw?.phone ||
    portal?.phone ||
    fatherPhone ||
    motherPhone ||
    "";

  // Merge transaction history from fee-management API or portal data
  const rawTxns =
    (Array.isArray(feeData?.transactions) && feeData.transactions) ||
    (Array.isArray(portal?.financial?.history) && portal.financial.history) ||
    [];

  const history = rawTxns.map((tx, idx) => ({
    id: tx.receipt_no || tx.invoiceId || tx.id || tx._id || `INV-${idx + 1}`,
    date: tx.date || tx.payment_date || tx.createdAt || tx.created_at || "",
    type:
      tx.type ||
      tx.fee_type ||
      (Array.isArray(tx.items) && tx.items.map((i) => i.name).join(", ")) ||
      tx.description ||
      "মাসিক / একাডেমিক ফি",
    amount: Number(tx.amount ?? tx.total_amount ?? tx.paid_amount ?? 0),
    status: tx.status || "Paid",
    method: tx.payment_method || tx.method || "Cash",
    months: Array.isArray(tx.months) ? tx.months.join(", ") : tx.month || "",
  }));

  const feePackageEntries = Object.entries(raw?.fees || portal?.fees || {}).filter(
    ([, val]) => val !== undefined && val !== null && val !== ""
  );
  const feePackageTotal = feePackageEntries.reduce(
    (sum, [, val]) => sum + (Number(val) || 0),
    0
  );

  const paidFromTx = history
    .filter((h) => String(h.status).toLowerCase() === "paid")
    .reduce((sum, h) => sum + (Number(h.amount) || 0), 0);

  const pendingFees = Number(
    feeData?.previous_due ?? portal?.financial?.pendingFees ?? 0
  );
  const paidFees = Number(portal?.financial?.paidFees ?? paidFromTx ?? 0);
  const totalFees = Number(
    portal?.financial?.totalFees ?? (paidFees + pendingFees || feePackageTotal)
  );

  const marks = Array.isArray(portal?.academic?.marks)
    ? portal.academic.marks
    : [];

  const attendancePct = Number(portal?.academic?.attendance ?? 0);

  // Build documents dynamically from real available fields + API documents array
  const dynamicDocs = [];
  const studentPhoto = raw?.photo || portal?.photo || "";
  if (studentPhoto) {
    dynamicDocs.push({
      id: "student-photo",
      name: "শিক্ষার্থীর পাসপোর্ট ছবি",
      category: "পরিচয়পত্র",
      url: studentPhoto,
      date: raw?.admissionDate || raw?.createdAt || "",
    });
  }
  const guardianNid = gRaw?.guardianNID || gPortal?.guardianNID || portal?.guardianNID;
  if (guardianNid) {
    dynamicDocs.push({
      id: "guardian-nid",
      name: "অভিভাবকের জাতীয় পরিচয়পত্র (NID)",
      category: "অভিভাবক ডকুমেন্ট",
      url: guardianNid,
      date: raw?.admissionDate || "",
    });
  }
  const fatherPhoto = gRaw?.fatherPhoto || gPortal?.father?.photo;
  if (fatherPhoto) {
    dynamicDocs.push({
      id: "father-photo",
      name: "পিতার ছবি",
      category: "অভিভাবক",
      url: fatherPhoto,
      date: raw?.admissionDate || "",
    });
  }
  const motherPhoto = gRaw?.motherPhoto || gPortal?.mother?.photo;
  if (motherPhoto) {
    dynamicDocs.push({
      id: "mother-photo",
      name: "মাতার ছবি",
      category: "অভিভাবক",
      url: motherPhoto,
      date: raw?.admissionDate || "",
    });
  }
  const apiDocs = Array.isArray(raw?.documents)
    ? raw.documents
    : Array.isArray(portal?.documents)
      ? portal.documents
      : [];
  apiDocs.forEach((doc, idx) => {
    if (doc?.url || doc?.fileUrl) {
      dynamicDocs.push({
        id: doc._id || `doc-${idx}`,
        name: doc.name || doc.title || `ডকুমেন্ট ${idx + 1}`,
        category: doc.category || "অ্যাটাচমেন্ট",
        url: doc.url || doc.fileUrl,
        date: doc.date || doc.createdAt || "",
      });
    }
  });

  return {
    mongoId: raw?._id || portal?._id || routeId,
    studentCode: raw?.student_id || portal?.student_id || portal?.id || routeId,
    firstName,
    lastName,
    fullName,
    photo: studentPhoto,
    status: String(raw?.status || portal?.status || "active").toLowerCase(),
    className:
      raw?.classInfo?.name ||
      raw?.class_id?.name ||
      portal?.class ||
      "শ্রেণি নির্ধারিত নয়",
    sectionName:
      raw?.sectionInfo?.name ||
      raw?.section_id?.name ||
      portal?.section ||
      "",
    classId: raw?.class_id?._id || raw?.class_id || "",
    sectionId: raw?.section_id?._id || raw?.section_id || "",
    rollNo: raw?.roll_number ?? portal?.rollNo ?? raw?.rollNo ?? "—",
    academicYear: raw?.academicYear || portal?.academicYear || "2025-2026",
    admissionDate: raw?.admissionDate || portal?.admissionDate || raw?.createdAt || "",
    gender: raw?.gender || portal?.gender || "Male",
    dateOfBirth: raw?.dateOfBirth || portal?.dateOfBirth || "",
    bloodGroup: raw?.bloodGroup || portal?.bloodGroup || "",
    religion: raw?.religion || portal?.religion || "ইসলাম",
    phone,
    email,
    address,
    note: raw?.note || portal?.note || "",
    fees: raw?.fees || portal?.fees || {},
    feePackageEntries,
    boarding: raw?.boarding || portal?.boarding || null,
    hostel: raw?.hostel || portal?.hostel || null,
    transport: raw?.transport || portal?.transport || null,
    guardian: {
      father: {
        name: gPortal?.father?.name || gRaw?.fatherName || "তথ্য পাওয়া যায়নি",
        phone: fatherPhone,
        occupation: gPortal?.father?.occupation || gRaw?.fatherOccupation || "উল্লেখ নেই",
        photo: fatherPhoto || "",
      },
      mother: {
        name: gPortal?.mother?.name || gRaw?.motherName || "তথ্য পাওয়া যায়নি",
        phone: motherPhone,
        occupation: gPortal?.mother?.occupation || gRaw?.motherOccupation || "উল্লেখ নেই",
        photo: motherPhoto || "",
      },
    },
    academic: {
      attendance: Number.isNaN(attendancePct) ? 0 : attendancePct,
      presentDays: portal?.academic?.presentDays ?? null,
      absentDays: portal?.academic?.absentDays ?? null,
      leaveDays: portal?.academic?.leaveDays ?? null,
      avgGrade: portal?.academic?.avgGrade || "—",
      lastExam: portal?.academic?.lastExam || "সাম্প্রতিক পরীক্ষা",
      lastGPA: portal?.academic?.lastGPA || "—",
      marks,
    },
    financial: {
      totalFees,
      paidFees,
      pendingFees,
      history,
    },
    documents: dynamicDocs,
  };
};

const AvatarImage = ({ src, alt, fallbackText, className = "" }) => {
  const [imgError, setImgError] = useState(false);

  if (!src || imgError) {
    return (
      <div
        className={`flex items-center justify-center font-black select-none ${className}`}
      >
        {fallbackText || <User className="w-6 h-6" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || "Avatar"}
      onError={() => setImgError(true)}
      className={`object-cover ${className}`}
    />
  );
};

const ProfileSkeleton = () => (
  <div className="space-y-5 animate-pulse">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2">
          <div className="h-5 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="h-10 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>

    <div className="h-64 rounded-3xl bg-emerald-900/20 dark:bg-slate-800/80" />
    <div className="h-12 rounded-2xl bg-slate-200 dark:bg-slate-800 w-full max-w-2xl" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
    </div>
  </div>
);

const StudentProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentMadrasa } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [student, setStudent] = useState(null);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);

  // Modals & Interactive States
  const [showEditModal, setShowEditModal] = useState(false);
  const [showIdCardModal, setShowIdCardModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Financial Filters
  const [txRangeFilter, setTxRangeFilter] = useState("all");
  const [txStatusFilter, setTxStatusFilter] = useState("all");

  const fetchStudentProfile = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const [portalRes, rawRes, feeRes, classesRes, sectionsRes] =
          await Promise.allSettled([
            portalService.getStudentPortalData(id),
            axiosInstance.get(`/v1/students/${id}`),
            accountantService.getStudentFeeHistory(id),
            axiosInstance.get("/v1/classes"),
            axiosInstance.get("/v1/sections"),
          ]);

        const portalData =
          portalRes.status === "fulfilled" ? portalRes.value?.data : null;
        const rawData =
          rawRes.status === "fulfilled" ? rawRes.value?.data?.data : null;
        const feeData =
          feeRes.status === "fulfilled" ? feeRes.value?.data : null;

        if (classesRes.status === "fulfilled" && classesRes.value?.data?.success) {
          setClasses(classesRes.value.data.data || []);
        }
        if (sectionsRes.status === "fulfilled" && sectionsRes.value?.data?.success) {
          setSections(sectionsRes.value.data.data || []);
        }

        if (!portalData && !rawData) {
          setStudent(null);
          return;
        }

        setStudent(normalizeStudentData(portalData || {}, rawData || {}, feeData, id));
      } catch (err) {
        console.error("Failed to fetch student profile", err);
        toast.error("শিক্ষার্থীর তথ্য লোড করতে সমস্যা হয়েছে");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchStudentProfile();
  }, [fetchStudentProfile]);

  const handleCopy = async (text, key, label) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(String(text));
      setCopiedKey(key);
      toast.success(`${label} কপি হয়েছে`);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("কপি করা যায়নি");
    }
  };

  const filteredTransactions = useMemo(() => {
    if (!student?.financial?.history) return [];
    const now = new Date();
    return student.financial.history.filter((tx) => {
      if (txStatusFilter !== "all") {
        const isPaid = String(tx.status).toLowerCase() === "paid";
        if (txStatusFilter === "paid" && !isPaid) return false;
        if (txStatusFilter === "pending" && isPaid) return false;
      }
      if (txRangeFilter !== "all" && tx.date) {
        const dt = new Date(tx.date);
        if (!Number.isNaN(dt.getTime())) {
          const diffDays = (now - dt) / (1000 * 60 * 60 * 24);
          if (diffDays > Number(txRangeFilter)) return false;
        }
      }
      return true;
    });
  }, [student, txRangeFilter, txStatusFilter]);

  const triggerDownload = (url, filename) => {
    if (!url) {
      toast.error("ডাউনলোডের জন্য ফাইল পাওয়া যায়নি");
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "document";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("ডাউনলোড শুরু হয়েছে");
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!student) {
    return (
      <div className="bg-surface border border-border rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto my-8 shadow-sm space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-black text-fg-main font-bangla">
            শিক্ষার্থীর প্রোফাইল পাওয়া যায়নি
          </h2>
          <p className="text-xs sm:text-sm text-fg-muted font-bangla">
            প্রদত্ত আইডি ({id}) অনুযায়ী কোনো শিক্ষার্থীর রেকর্ড পাওয়া যায়নি অথবা মুছে ফেলা হয়েছে।
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => fetchStudentProfile(true)}
            className="px-5 py-2.5 rounded-xl border border-border bg-background text-fg-main text-xs font-bold flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            পুনরায় চেষ্টা করুন
          </button>
          <Link
            to="/admin/student/list"
            className="px-5 py-2.5 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold shadow-sm hover:bg-[#166548] active:scale-95 transition-all"
          >
            শিক্ষার্থী তালিকায় ফিরুন
          </Link>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "এক নজরে", icon: Sparkles },
    { id: "personal", label: "ব্যক্তিগত ও অভিভাবক", icon: User },
    { id: "academic", label: "একাডেমিক", icon: BookOpen },
    {
      id: "financial",
      label: "আর্থিক হিসাব",
      icon: Wallet,
      badge: student.financial.pendingFees > 0 ? formatBDT(student.financial.pendingFees) : null,
    },
    {
      id: "documents",
      label: "ডকুমেন্টস",
      icon: FileText,
      count: student.documents.length,
    },
  ];

  const primaryPhone = student.guardian.father.phone || student.phone || student.guardian.mother.phone;
  const isActive = student.status === "active";
  const isBoarding = Boolean(student.boarding?.enrolled || student.hostel?.required);
  const isTransport = Boolean(student.transport?.required);
  const ageLabel = calculateAgeLabel(student.dateOfBirth);

  return (
    <div className="space-y-5 animate-in fade-in duration-500 font-bangla">
      {/* 1. App-Friendly Sticky Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/admin/student/list")}
            aria-label="Back to Student List"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:border-[#1C7D5A]/40 active:scale-95 transition-all shadow-xs shrink-0 cursor-pointer no-print"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-fg-main tracking-tight truncate">
              শিক্ষার্থীর প্রোফাইল
            </h1>
            <button
              type="button"
              onClick={() => handleCopy(student.studentCode, "studentId", "Student ID")}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-fg-muted hover:text-[#1C7D5A] transition-colors cursor-pointer"
            >
              <span>ID: {student.studentCode}</span>
              {copiedKey === "studentId" ? (
                <Check className="w-3 h-3 text-emerald-500" />
              ) : (
                <Copy className="w-3 h-3 opacity-70" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => fetchStudentProfile(true)}
            aria-label="Refresh profile"
            title="তথ্য রিফ্রেশ করুন"
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-[#1C7D5A] active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-[#1C7D5A]" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print profile"
            title="প্রিন্ট করুন"
            className="hidden sm:flex w-10 h-10 rounded-2xl bg-surface border border-border items-center justify-center text-fg-muted hover:text-[#1C7D5A] active:scale-95 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-1.5 px-3.5 sm:px-4 h-10 rounded-2xl bg-[#1C7D5A] hover:bg-[#156347] text-white text-xs sm:text-sm font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />

          </button>
        </div>
      </div>

      {/* 2. Native Emerald Hero Card */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] text-white p-5 sm:p-7 shadow-xl shadow-emerald-950/15 overflow-hidden">
        {/* Decorative ambient glows */}
        <div className="absolute -right-14 -top-14 w-48 h-48 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-16 w-44 h-44 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Avatar + Primary Identity */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start lg:items-center gap-4 sm:gap-5 text-center sm:text-left">
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-white/25 bg-white/10 shadow-2xl overflow-hidden backdrop-blur-sm">
                <AvatarImage
                  src={student.photo}
                  alt={student.fullName}
                  fallbackText={getInitials(student.fullName)}
                  className="w-full h-full text-2xl sm:text-3xl text-[#EAB33C] bg-white/10"
                />
              </div>
              <span
                title={isActive ? "সক্রিয় শিক্ষার্থী" : "নিষ্ক্রিয় শিক্ষার্থী"}
                className={`absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border-2 border-[#0f3d2e] shadow-md ${isActive ? "bg-emerald-400 text-[#022c22]" : "bg-rose-500 text-white"
                  }`}
              >
                {isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
              </span>
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/15 text-[11px] font-bold text-emerald-100">
                  শিক্ষাবর্ষ {student.academicYear}
                </span>
                {student.bloodGroup && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-300/30 text-[11px] font-bold text-rose-100">
                    <Droplets className="w-3 h-3" />
                    {student.bloodGroup}
                  </span>
                )}
                {isBoarding && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAB33C]/20 border border-[#EAB33C]/40 text-[11px] font-bold text-[#FDE68A]">
                    <Utensils className="w-3 h-3" />
                    {student.boarding?.residential_type === "Lillah" ? "লিল্লাহ বোর্ডিং" : "আবাসিক"}
                  </span>
                )}
                {isTransport && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/30 text-[11px] font-bold text-sky-100">
                    <Bus className="w-3 h-3" />
                    ট্রান্সপোর্ট
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                {student.fullName}
              </h2>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs sm:text-sm font-semibold text-emerald-100/90">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#EAB33C]" />
                  {student.className}
                  {student.sectionName ? ` (${student.sectionName})` : ""}
                </span>
                <span className="opacity-40 hidden sm:inline">•</span>
                <span>রোল নং: {student.rollNo}</span>
                {ageLabel && (
                  <>
                    <span className="opacity-40 hidden sm:inline">•</span>
                    <span>বয়স: {ageLabel}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* App-style Quick Action Cluster */}
          <div className="grid grid-cols-4 sm:flex items-center gap-2 sm:gap-2.5 shrink-0 no-print">
            {primaryPhone ? (
              <a
                href={`tel:${primaryPhone}`}
                className="flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-[11px] sm:text-xs font-bold active:scale-95 transition-all"
              >
                <Phone className="w-4 h-4 text-[#EAB33C]" />
                <span>কল</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white/40 text-[11px] sm:text-xs font-bold cursor-not-allowed"
              >
                <Phone className="w-4 h-4" />
                <span>কল</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate("/admin/accounting/fees/collect")}
              className="flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-2xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-[11px] sm:text-xs font-extrabold shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>ফি আদায়</span>
            </button>

            <button
              type="button"
              onClick={() => setShowIdCardModal(true)}
              className="flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-[11px] sm:text-xs font-bold active:scale-95 transition-all cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-emerald-200" />
              <span>কার্ড</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="flex flex-col sm:flex-row items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-[11px] sm:text-xs font-bold active:scale-95 transition-all cursor-pointer"
            >
              <Edit2 className="w-4 h-4 text-emerald-200" />
              <span>আপডেট</span>
            </button>
          </div>
        </div>

        {/* 4 Glass KPI Summary Strip */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mt-5 pt-5 border-t border-white/15">
          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 p-3 sm:p-3.5">
            <p className="text-[11px] font-medium text-emerald-100/80">উপস্থিতি হার</p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-lg sm:text-xl font-black text-white">
                {student.academic.attendance}%
              </p>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200">
                {student.academic.attendance >= 80 ? "ভালো" : "নজর দিন"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 p-3 sm:p-3.5">
            <p className="text-[11px] font-medium text-emerald-100/80">একাডেমিক মান</p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-lg sm:text-xl font-black text-white">
                {student.academic.avgGrade}
              </p>
              <span className="text-[10px] font-bold text-[#FDE68A]">
                GPA {student.academic.lastGPA}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 p-3 sm:p-3.5">
            <p className="text-[11px] font-medium text-emerald-100/80">মোট পরিশোধিত</p>
            <p className="text-lg sm:text-xl font-black text-emerald-200 mt-1">
              {formatBDT(student.financial.paidFees)}
            </p>
          </div>

          <div
            onClick={() => setActiveTab("financial")}
            className="rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/10 p-3 sm:p-3.5 cursor-pointer transition-colors"
          >
            <p className="text-[11px] font-medium text-emerald-100/80">বর্তমান বকেয়া</p>
            <div className="flex items-baseline justify-between mt-1">
              <p
                className={`text-lg sm:text-xl font-black ${student.financial.pendingFees > 0 ? "text-rose-200" : "text-emerald-200"
                  }`}
              >
                {formatBDT(student.financial.pendingFees)}
              </p>
              <span className="text-[10px] font-bold text-white/75">
                {student.financial.pendingFees > 0 ? "বকেয়া" : "পরিশোধিত"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Smooth Horizontal-Scrollable Pill Tabs */}
      <div className="sticky top-2 md:top-[78px] z-20 no-print">
        <div className="bg-surface/90 backdrop-blur-md border border-border rounded-2xl p-1.5 shadow-sm overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 min-w-max sm:justify-center">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap active:scale-95 ${active
                    ? "bg-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                    : "text-fg-muted hover:text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                >
                  <tab.icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${active
                        ? "bg-white/20 text-white"
                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {typeof tab.count === "number" && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${active
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/70 dark:bg-slate-700 text-fg-muted"
                        }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Tab Content Panels */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
        {/* TAB: OVERVIEW (এক নজরে) */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-5">
              {/* Quick Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-3xl p-5 shadow-xs flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-fg-muted uppercase tracking-wider">
                      সর্বশেষ পরীক্ষা
                    </p>
                    <p className="text-base font-black text-fg-main truncate">
                      {student.academic.lastExam}
                    </p>
                    <p className="text-xs font-semibold text-[#1C7D5A] dark:text-emerald-400">
                      GPA {student.academic.lastGPA} • গ্রেড {student.academic.avgGrade}
                    </p>
                  </div>
                </div>

                <div className="bg-surface border border-border rounded-3xl p-5 shadow-xs flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-fg-muted uppercase tracking-wider">
                      ভর্তির তারিখ
                    </p>
                    <p className="text-base font-black text-fg-main truncate">
                      {formatDisplayDate(student.admissionDate)}
                    </p>
                    <p className="text-xs font-semibold text-fg-muted">
                      শিক্ষাবর্ষ: {student.academicYear}
                    </p>
                  </div>
                </div>
              </div>

              {/* Marks Distribution */}
              <div className="bg-surface border border-border rounded-3xl p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base sm:text-lg font-black text-fg-main flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#1C7D5A]" />
                    বিষয়ভিত্তিক নম্বর ও প্রগতি
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("academic")}
                    className="text-xs font-bold text-[#1C7D5A] hover:underline cursor-pointer"
                  >
                    বিস্তারিত দেখুন
                  </button>
                </div>

                {student.academic.marks.length > 0 ? (
                  <div className="space-y-4">
                    {student.academic.marks.map((m, i) => {
                      const score = Math.min(100, Math.max(0, Number(m.marks) || 0));
                      return (
                        <div key={i} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                            <span className="text-fg-main">{m.subject}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[#1C7D5A] dark:text-emerald-400">
                                {score}/100
                              </span>
                              {m.grade && (
                                <span className="px-2 py-0.5 rounded-md bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-black">
                                  {m.grade}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-400 to-[#1C7D5A] rounded-full transition-all duration-700"
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-8 text-center rounded-2xl bg-background border border-dashed border-border">
                    <BookOpen className="w-8 h-8 text-fg-muted/40 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm font-bold text-fg-muted">
                      এখনো কোনো পরীক্ষার নম্বর যুক্ত হয়নি
                    </p>
                  </div>
                )}
              </div>

              {/* Boarding, Transport & Internal Note */}
              {(isBoarding || isTransport || student.note) && (
                <div className="bg-surface border border-border rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
                  <h3 className="text-base font-black text-fg-main flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-[#1C7D5A]" />
                    সুবিধা ও প্রশাসনিক নোট
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {isBoarding && (
                      <div className="p-4 rounded-2xl bg-amber-500/8 border border-amber-500/20 space-y-1">
                        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs">
                          <Utensils className="w-4 h-4" />
                          <span>আবাসিক / বোর্ডিং</span>
                        </div>
                        <p className="text-sm font-black text-fg-main">
                          {student.boarding?.residential_type || "আবাসিক"}
                          {student.boarding?.monthly_fee
                            ? ` • ${formatBDT(student.boarding.monthly_fee)}/মাস`
                            : ""}
                        </p>
                      </div>
                    )}
                    {isTransport && (
                      <div className="p-4 rounded-2xl bg-sky-500/8 border border-sky-500/20 space-y-1">
                        <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-bold text-xs">
                          <Bus className="w-4 h-4" />
                          <span>যাতায়াত (ট্রান্সপোর্ট)</span>
                        </div>
                        <p className="text-sm font-black text-fg-main">
                          {student.transport?.route || "রুট নির্ধারিত"}
                          {student.transport?.stoppage ? ` (${student.transport.stoppage})` : ""}
                        </p>
                      </div>
                    )}
                  </div>
                  {student.note && (
                    <div className="p-4 rounded-2xl bg-background border border-border text-xs sm:text-sm text-fg-muted leading-relaxed">
                      <span className="font-black text-fg-main block mb-1">অভ্যন্তরীণ নোট:</span>
                      {student.note}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar Column */}
            <div className="space-y-5">
              {/* Financial Pulse Dark Card */}
              <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#0f2920] to-[#123628] p-6 text-white relative overflow-hidden shadow-lg">
                <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/5 rounded-full -mb-14 -mr-14 pointer-events-none" />
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-black flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-[#EAB33C]" />
                    আর্থিক সারসংক্ষেপ
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${student.financial.pendingFees > 0
                      ? "bg-rose-500/20 text-rose-200 border border-rose-400/30"
                      : "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                      }`}
                  >
                    {student.financial.pendingFees > 0 ? "বকেয়া রয়েছে" : "ক্লিয়ার"}
                  </span>
                </div>

                <div className="space-y-4 relative z-10">
                  <div>
                    <p className="text-[11px] font-bold text-emerald-100/70">বকেয়া ফি</p>
                    <p className="text-3xl font-black text-[#EAB33C]">
                      {formatBDT(student.financial.pendingFees)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/10">
                    <div>
                      <p className="text-[10px] font-bold text-slate-300">পরিশোধিত</p>
                      <p className="text-base font-black text-white">
                        {formatBDT(student.financial.paidFees)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-300">মোট রশিদ</p>
                      <p className="text-base font-black text-white">
                        {student.financial.history.length} টি
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("financial")}
                    className="w-full py-2.5 bg-white/12 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all border border-white/10 cursor-pointer active:scale-95"
                  >
                    সকল লেনদেন দেখুন
                  </button>
                </div>
              </div>

              {/* Quick Contacts */}
              <div className="bg-surface border border-border rounded-3xl p-5 shadow-xs space-y-3">
                <h3 className="text-xs font-black text-fg-muted uppercase tracking-wider px-1">
                  দ্রুত যোগাযোগ
                </h3>

                {student.guardian.father.phone && (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-emerald-500/8 border border-emerald-500/15">
                    <a
                      href={`tel:${student.guardian.father.phone}`}
                      className="flex items-center gap-3 min-w-0 flex-1 group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 text-[#1C7D5A]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-fg-muted">পিতার মোবাইল</p>
                        <p className="text-sm font-black text-fg-main group-hover:text-[#1C7D5A] truncate">
                          {student.guardian.father.phone}
                        </p>
                      </div>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(student.guardian.father.phone, "fatherPhone", "ফোন নম্বর")
                      }
                      aria-label="Copy phone"
                      className="p-2 rounded-xl hover:bg-surface text-fg-muted cursor-pointer"
                    >
                      {copiedKey === "fatherPhone" ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                )}

                {student.guardian.mother.phone && (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-background border border-border">
                    <a
                      href={`tel:${student.guardian.mother.phone}`}
                      className="flex items-center gap-3 min-w-0 flex-1 group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 text-[#1C7D5A]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-fg-muted">মাতার মোবাইল</p>
                        <p className="text-sm font-black text-fg-main group-hover:text-[#1C7D5A] truncate">
                          {student.guardian.mother.phone}
                        </p>
                      </div>
                    </a>
                  </div>
                )}

                {student.email && (
                  <a
                    href={`mailto:${student.email}`}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-background border border-border hover:border-[#1C7D5A]/30 transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4 text-[#1C7D5A]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-fg-muted">ইমেইল</p>
                      <p className="text-sm font-bold text-fg-main group-hover:text-[#1C7D5A] truncate">
                        {student.email}
                      </p>
                    </div>
                  </a>
                )}

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-background border border-border">
                  <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-[#1C7D5A]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-fg-muted">ঠিকানা</p>
                    <p className="text-xs sm:text-sm font-bold text-fg-main leading-relaxed">
                      {student.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: PERSONAL & GUARDIAN (ব্যক্তিগত ও অভিভাবক) */}
        {activeTab === "personal" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Personal Bio Card */}
            <div className="bg-surface border border-border p-5 sm:p-7 rounded-3xl shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="text-base sm:text-lg font-black text-fg-main flex items-center gap-2">
                  <User className="w-5 h-5 text-[#1C7D5A]" />
                  ব্যক্তিগত তথ্য
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="text-xs font-bold text-[#1C7D5A] hover:underline cursor-pointer no-print"
                >
                  তথ্য পরিবর্তন
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:gap-5">
                <InfoField label="পূর্ণ নাম" value={student.fullName} />
                <InfoField label="লিঙ্গ" value={student.gender === "Female" ? "ছাত্রী (Female)" : student.gender === "Other" ? "অন্যান্য" : "ছাত্র (Male)"} />
                <InfoField
                  label="জন্ম তারিখ"
                  value={formatDisplayDate(student.dateOfBirth)}
                  sub={ageLabel}
                />
                <InfoField
                  label="রক্তের গ্রুপ"
                  value={student.bloodGroup || "উল্লেখ নেই"}
                  highlight={Boolean(student.bloodGroup)}
                />
                <InfoField label="ধর্ম" value={student.religion} />
                <InfoField label="ভর্তির তারিখ" value={formatDisplayDate(student.admissionDate)} />
                <InfoField
                  label="শ্রেণি ও শাখা"
                  value={`${student.className}${student.sectionName ? ` (${student.sectionName})` : ""}`}
                />
                <InfoField label="রোল নম্বর" value={student.rollNo} />
                <div className="col-span-2 pt-2 border-t border-border/60">
                  <InfoField label="স্থায়ী / বর্তমান ঠিকানা" value={student.address} />
                </div>
              </div>
            </div>

            {/* Guardian Info Card */}
            <div className="bg-surface border border-border p-5 sm:p-7 rounded-3xl shadow-xs space-y-5">
              <h3 className="text-base sm:text-lg font-black text-fg-main flex items-center gap-2 border-b border-border pb-4">
                <Users className="w-5 h-5 text-[#1C7D5A]" />
                অভিভাবকের তথ্য
              </h3>

              <div className="space-y-4">
                {/* Father Card */}
                <div className="flex items-center justify-between gap-4 bg-background p-4 rounded-2xl border border-border">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AvatarImage
                      src={student.guardian.father.photo}
                      alt={student.guardian.father.name}
                      fallbackText={getInitials(student.guardian.father.name)}
                      className="w-14 h-14 rounded-2xl border border-border bg-emerald-500/10 text-[#1C7D5A] shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-black text-[#1C7D5A] uppercase tracking-wider">
                        পিতার তথ্য
                      </span>
                      <p className="font-black text-fg-main text-sm sm:text-base truncate">
                        {student.guardian.father.name}
                      </p>
                      <p className="text-xs font-semibold text-fg-muted truncate">
                        {student.guardian.father.occupation}
                        {student.guardian.father.phone
                          ? ` • ${student.guardian.father.phone}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  {student.guardian.father.phone && (
                    <a
                      href={`tel:${student.guardian.father.phone}`}
                      aria-label="Call father"
                      className="w-10 h-10 rounded-xl bg-[#1C7D5A] text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-transform"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Mother Card */}
                <div className="flex items-center justify-between gap-4 bg-background p-4 rounded-2xl border border-border">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AvatarImage
                      src={student.guardian.mother.photo}
                      alt={student.guardian.mother.name}
                      fallbackText={getInitials(student.guardian.mother.name)}
                      className="w-14 h-14 rounded-2xl border border-border bg-amber-500/10 text-amber-600 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                        মাতার তথ্য
                      </span>
                      <p className="font-black text-fg-main text-sm sm:text-base truncate">
                        {student.guardian.mother.name}
                      </p>
                      <p className="text-xs font-semibold text-fg-muted truncate">
                        {student.guardian.mother.occupation}
                        {student.guardian.mother.phone
                          ? ` • ${student.guardian.mother.phone}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  {student.guardian.mother.phone && (
                    <a
                      href={`tel:${student.guardian.mother.phone}`}
                      aria-label="Call mother"
                      className="w-10 h-10 rounded-xl bg-[#1C7D5A] text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-transform"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>

              {/* Fee Package Configuration Summary */}
              {student.feePackageEntries.length > 0 && (
                <div className="pt-3 border-t border-border space-y-2.5">
                  <p className="text-xs font-black text-fg-muted uppercase tracking-wider">
                    নির্ধারিত মাসিক / ভর্তি ফি কাঠামো
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {student.feePackageEntries.map(([name, val]) => (
                      <span
                        key={name}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300"
                      >
                        {name}: {formatBDT(val)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: ACADEMIC HUB (একাডেমিক) */}
        {activeTab === "academic" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Exam Reports */}
            <div className="bg-surface border border-border p-5 sm:p-7 rounded-3xl shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="text-base sm:text-lg font-black text-fg-main flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#1C7D5A]" />
                  পরীক্ষার ফলাফল ও নম্বরপত্র
                </h3>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="মার্কশিট প্রিন্ট করুন"
                  className="p-2 border border-border rounded-xl hover:bg-background transition-all text-fg-muted hover:text-[#1C7D5A] cursor-pointer no-print"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 bg-emerald-500/10 rounded-2xl flex items-center justify-between border border-emerald-500/20">
                <div>
                  <p className="text-sm sm:text-base font-black text-emerald-800 dark:text-emerald-200">
                    {student.academic.lastExam}
                  </p>
                  <p className="text-xs font-bold text-emerald-700/80 dark:text-emerald-300/80">
                    সাম্প্রতিক একাডেমিক মূল্যায়ন
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg sm:text-xl font-black text-emerald-900 dark:text-emerald-100">
                    GPA {student.academic.lastGPA}
                  </p>
                  <span className="inline-block text-[10px] font-black text-white bg-[#1C7D5A] px-2.5 py-0.5 rounded-full uppercase">
                    গ্রেড: {student.academic.avgGrade}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-black text-fg-muted uppercase tracking-wider px-1">
                  বিষয়ভিত্তিক নম্বর বিবরণী
                </p>
                {student.academic.marks.length > 0 ? (
                  <div className="space-y-2.5">
                    {student.academic.marks.map((m, i) => {
                      const score = Math.min(100, Math.max(0, Number(m.marks) || 0));
                      return (
                        <div
                          key={i}
                          className="bg-background p-3.5 rounded-2xl border border-border space-y-2"
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-fg-main">
                              {m.subject}
                            </span>
                            <div className="flex gap-3 items-center">
                              <span className="text-xs font-bold text-fg-muted">
                                {score}/100
                              </span>
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#1C7D5A]/10 text-xs font-black text-[#1C7D5A] dark:text-emerald-300">
                                {m.grade || "—"}
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1C7D5A] rounded-full"
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-10 text-center rounded-2xl bg-background border border-dashed border-border">
                    <BookOpen className="w-8 h-8 text-fg-muted/40 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm font-bold text-fg-muted">
                      কোনো পরীক্ষার নম্বর এখনো পাওয়া যায়নি
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Attendance Pulse */}
            <div className="bg-surface border border-border p-5 sm:p-7 rounded-3xl shadow-xs space-y-6">
              <h3 className="text-base sm:text-lg font-black text-fg-main flex items-center gap-2 border-b border-border pb-4">
                <Clock className="w-5 h-5 text-[#1C7D5A]" />
                উপস্থিতির পরিসংখ্যান
              </h3>

              <div className="py-6 flex flex-col items-center justify-center">
                <div className="relative w-44 h-44 sm:w-48 sm:h-48 mb-6">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 192 192">
                    <circle
                      cx="96"
                      cy="96"
                      r="80"
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="transparent"
                      className="text-slate-100 dark:text-slate-800"
                    />
                    <circle
                      cx="96"
                      cy="96"
                      r="80"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 80}
                      strokeDashoffset={
                        2 * Math.PI * 80 * (1 - Math.min(100, student.academic.attendance) / 100)
                      }
                      className="text-[#1C7D5A] transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-4xl font-black text-fg-main">
                      {student.academic.attendance}%
                    </p>
                    <p className="text-[11px] font-bold text-fg-muted uppercase tracking-wider mt-1">
                      মোট উপস্থিতি
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 w-full">
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                    <p className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400">
                      {student.academic.presentDays ?? "—"}
                    </p>
                    <p className="text-[11px] font-bold text-fg-muted">উপস্থিত</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center">
                    <p className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400">
                      {student.academic.absentDays ?? "—"}
                    </p>
                    <p className="text-[11px] font-bold text-fg-muted">অনুপস্থিত</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                    <p className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400">
                      {student.academic.leaveDays ?? "—"}
                    </p>
                    <p className="text-[11px] font-bold text-fg-muted">ছুটি</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: FINANCIAL LEDGER (আর্থিক হিসাব) */}
        {activeTab === "financial" && (
          <div className="space-y-5">
            {/* 3 Financial KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  label: "মোট নির্ধারিত ফি",
                  value: formatBDT(student.financial.totalFees),
                  icon: Wallet,
                  color: "text-sky-600 dark:text-sky-400",
                  bg: "bg-sky-500/12",
                },
                {
                  label: "মোট পরিশোধিত",
                  value: formatBDT(student.financial.paidFees),
                  icon: CheckCircle2,
                  color: "text-emerald-600 dark:text-emerald-400",
                  bg: "bg-emerald-500/12",
                },
                {
                  label: "বকেয়া ব্যালেন্স",
                  value: formatBDT(student.financial.pendingFees),
                  icon: AlertCircle,
                  color: "text-rose-600 dark:text-rose-400",
                  bg: "bg-rose-500/12",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-surface border border-border p-5 rounded-3xl shadow-xs flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-fg-muted mb-1">{item.label}</p>
                    <p className="text-2xl font-black text-fg-main">{item.value}</p>
                  </div>
                  <div
                    className={`w-12 h-12 ${item.bg} rounded-2xl flex items-center justify-center shrink-0`}
                  >
                    <item.icon className={`w-6 h-6 ${item.color}`} />
                  </div>
                </div>
              ))}
            </div>

            {/* Transaction Ledger Container */}
            <div className="bg-surface border border-border rounded-3xl shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-fg-main">
                    লেনদেনের ইতিহাস
                  </h3>
                  <p className="text-xs font-medium text-fg-muted">
                    সর্বমোট {filteredTransactions.length} টি লেনদেন
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <div className="flex bg-background border border-border rounded-xl p-1">
                    {[
                      { id: "all", label: "সব" },
                      { id: "paid", label: "পরিশোধিত" },
                      { id: "pending", label: "বকেয়া" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTxStatusFilter(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${txStatusFilter === opt.id
                          ? "bg-[#1C7D5A] text-white"
                          : "text-fg-muted hover:text-fg-main"
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={txRangeFilter}
                    onChange={(e) => setTxRangeFilter(e.target.value)}
                    className="px-3 py-2 bg-background border border-border text-fg-main rounded-xl text-xs font-bold outline-none focus:border-[#1C7D5A]"
                  >
                    <option value="all">সকল সময়</option>
                    <option value="7">সর্বশেষ ৭ দিন</option>
                    <option value="30">সর্বশেষ ৩০ দিন</option>
                    <option value="90">সর্বশেষ ৯০ দিন</option>
                    <option value="365">সর্বশেষ ১ বছর</option>
                  </select>
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-3">
                  <Receipt className="w-10 h-10 text-fg-muted/40 mx-auto" />
                  <p className="text-sm font-bold text-fg-muted">
                    কোনো লেনদেনের তথ্য পাওয়া যায়নি
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/admin/accounting/fees/collect")}
                    className="px-4 py-2 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                  >
                    ফি আদায় করুন
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile App Card List */}
                  <div className="md:hidden divide-y divide-border">
                    {filteredTransactions.map((inv, i) => {
                      const isPaid = String(inv.status).toLowerCase() === "paid";
                      return (
                        <div key={i} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-black text-[#1C7D5A]">{inv.id}</p>
                              <p className="text-sm font-bold text-fg-main">{inv.type}</p>
                              <p className="text-[11px] text-fg-muted">
                                {formatDisplayDate(inv.date)}
                                {inv.months ? ` • ${inv.months}` : ""}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-base font-black text-fg-main">
                                {formatBDT(inv.amount)}
                              </p>
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isPaid
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  }`}
                              >
                                {isPaid ? "পরিশোধিত" : inv.status}
                              </span>
                            </div>
                          </div>
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => setPreviewReceipt(inv)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-bold text-[#1C7D5A] active:scale-95 cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              রশিদ দেখুন
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-background border-b border-border">
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-fg-muted uppercase">
                            রশিদ / ইনভয়েস
                          </th>
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-fg-muted uppercase">
                            তারিখ
                          </th>
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-fg-muted uppercase">
                            বিবরণ
                          </th>
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-fg-muted uppercase">
                            পরিমাণ
                          </th>
                          <th className="px-6 py-3.5 text-left text-[11px] font-black text-fg-muted uppercase">
                            অবস্থা
                          </th>
                          <th className="px-6 py-3.5 text-right text-[11px] font-black text-fg-muted uppercase">
                            অ্যাকশন
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredTransactions.map((inv, i) => {
                          const isPaid = String(inv.status).toLowerCase() === "paid";
                          return (
                            <tr
                              key={i}
                              className="hover:bg-background/60 transition-colors text-sm font-bold"
                            >
                              <td className="px-6 py-4 text-[#1C7D5A] font-black">
                                {inv.id}
                              </td>
                              <td className="px-6 py-4 text-fg-muted">
                                {formatDisplayDate(inv.date)}
                              </td>
                              <td className="px-6 py-4 text-fg-main">
                                {inv.type}
                                {inv.months && (
                                  <span className="block text-[11px] text-fg-muted font-medium">
                                    মাস: {inv.months}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-fg-main font-black">
                                {formatBDT(inv.amount)}
                              </td>
                              <td className="px-6 py-4">
                                <span
                                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${isPaid
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    }`}
                                >
                                  {isPaid ? "পরিশোধিত" : inv.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setPreviewReceipt(inv)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border border-border hover:border-[#1C7D5A]/40 text-xs font-bold text-[#1C7D5A] cursor-pointer active:scale-95 transition-all"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  রশিদ
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB: DOCUMENTS (ডকুমেন্টস) */}
        {activeTab === "documents" && (
          <div className="space-y-4">
            {student.documents.length === 0 ? (
              <div className="bg-surface border border-border rounded-3xl p-10 text-center space-y-3">
                <FileText className="w-10 h-10 text-fg-muted/40 mx-auto" />
                <p className="text-sm font-bold text-fg-main">
                  কোনো ডকুমেন্ট বা ছবি আপলোড করা নেই
                </p>
                <p className="text-xs text-fg-muted">
                  শিক্ষার্থীর ছবি বা অভিভাবকের ডকুমেন্ট যুক্ত করতে প্রোফাইল সম্পাদনা করুন।
                </p>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold cursor-pointer active:scale-95"
                >
                  ছবি / তথ্য যুক্ত করুন
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {student.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-surface border border-border rounded-3xl p-4 shadow-xs hover:border-[#1C7D5A]/40 transition-all group flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div
                        onClick={() => setPreviewDoc(doc)}
                        className="aspect-[4/3] rounded-2xl bg-background border border-border overflow-hidden flex items-center justify-center cursor-pointer relative"
                      >
                        <img
                          src={doc.url}
                          alt={doc.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <span className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-md">
                            <Eye className="w-3.5 h-3.5" /> দেখুন
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#1C7D5A] uppercase tracking-wider">
                          {doc.category}
                        </span>
                        <h4 className="text-sm font-black text-fg-main truncate">
                          {doc.name}
                        </h4>
                        {doc.date && (
                          <p className="text-[11px] text-fg-muted mt-0.5">
                            তারিখ: {formatDisplayDate(doc.date)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="flex-1 py-2 bg-background border border-border text-xs font-bold text-fg-main rounded-xl hover:border-[#1C7D5A]/40 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        দেখুন
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerDownload(doc.url, `${student.studentCode}-${doc.id}`)}
                        className="flex-1 py-2 bg-[#1C7D5A]/10 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 rounded-xl hover:bg-[#1C7D5A]/20 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Download className="w-3.5 h-3.5" />
                        ডাউনলোড
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {showEditModal && (
        <EditProfileModal
          student={student}
          classes={classes}
          sections={sections}
          onClose={() => setShowEditModal(false)}
          onSaved={() => {
            setShowEditModal(false);
            fetchStudentProfile(true);
          }}
        />
      )}

      {showIdCardModal && (
        <StudentIDCardModal
          student={student}
          madrasa={currentMadrasa}
          onClose={() => setShowIdCardModal(false)}
        />
      )}

      {previewDoc && (
        <DocumentPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onDownload={() =>
            triggerDownload(previewDoc.url, `${student.studentCode}-${previewDoc.id}`)
          }
        />
      )}

      {previewReceipt && (
        <ReceiptPreviewModal
          receipt={previewReceipt}
          student={student}
          madrasa={currentMadrasa}
          onClose={() => setPreviewReceipt(null)}
        />
      )}

      {/* Print Styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; color: black !important; }
        }
      `}</style>
    </div>
  );
};

const InfoField = ({ label, value, sub, highlight }) => (
  <div className="space-y-0.5 min-w-0">
    <p className="text-[11px] font-bold text-fg-muted">{label}</p>
    <p
      className={`text-sm font-black truncate ${highlight ? "text-rose-600 dark:text-rose-400" : "text-fg-main"
        }`}
    >
      {value || "—"}
    </p>
    {sub && <p className="text-[11px] font-semibold text-fg-muted">{sub}</p>}
  </div>
);

const EditProfileModal = ({ student, classes, sections, onClose, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    firstName: student.firstName || student.fullName || "",
    lastName: student.lastName || "",
    gender: student.gender || "Male",
    dateOfBirth: student.dateOfBirth
      ? new Date(student.dateOfBirth).toISOString().split("T")[0]
      : "",
    bloodGroup: student.bloodGroup || "",
    class_id: student.classId || "",
    section_id: student.sectionId || "",
    photo: student.photo || "",
    note: student.note || "",
  });

  const filteredSections = useMemo(() => {
    if (!formData.class_id) return sections;
    return sections.filter(
      (sec) =>
        sec.class_id?._id === formData.class_id ||
        sec.class_id === formData.class_id ||
        sec.classId?._id === formData.class_id ||
        sec.classId === formData.class_id
    );
  }, [sections, formData.class_id]);

  const handlePhotoUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.firstName.trim()) {
      toast.error("শিক্ষার্থীর নাম আবশ্যক");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth || undefined,
        bloodGroup: formData.bloodGroup,
        photo: formData.photo,
        note: formData.note,
      };
      if (formData.class_id) payload.class_id = formData.class_id;
      if (formData.section_id) payload.section_id = formData.section_id;

      const res = await axiosInstance.put(`/v1/students/${student.mongoId}`, payload);
      if (res.data?.success) {
        toast.success("শিক্ষার্থীর প্রোফাইল সফলভাবে আপডেট হয়েছে");
        onSaved();
      } else {
        toast.error(res.data?.message || "আপডেট করা যায়নি");
      }
    } catch (err) {
      console.error("Student update error:", err);
      toast.error(err.response?.data?.message || "তথ্য সংরক্ষণে সমস্যা হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[150] flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border rounded-t-3xl sm:rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 font-bangla"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-surface border-b border-border px-5 sm:px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-fg-main">
              প্রোফাইল সম্পাদনা
            </h2>
            <p className="text-xs font-medium text-fg-muted">
              ID: {student.studentCode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-background text-fg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* Photo Picker */}
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-background border border-border">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-emerald-500/10 border border-border flex items-center justify-center">
                {formData.photo ? (
                  <img
                    src={formData.photo}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-[#1C7D5A]" />
                )}
              </div>
              <label className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-lg bg-[#1C7D5A] text-white cursor-pointer shadow-md">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div>
              <p className="text-sm font-black text-fg-main">শিক্ষার্থীর ছবি</p>
              <p className="text-xs text-fg-muted">
                নতুন পাসপোর্ট সাইজ ছবি আপলোড করতে আইকনে চাপুন
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted">
                প্রথম নাম / পূর্ণ নাম *
              </label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, firstName: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted">শেষ নাম</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, lastName: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted">লিঙ্গ</label>
              <select
                value={formData.gender}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, gender: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
              >
                <option value="Male">ছাত্র (Male)</option>
                <option value="Female">ছাত্রী (Female)</option>
                <option value="Other">অন্যান্য</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted">জন্ম তারিখ</label>
              <input
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, dateOfBirth: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-fg-muted">রক্তের গ্রুপ</label>
              <select
                value={formData.bloodGroup}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, bloodGroup: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
              >
                <option value="">নির্বাচন করুন</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            {classes.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-fg-muted">শ্রেণি</label>
                <select
                  value={formData.class_id}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      class_id: e.target.value,
                      section_id: "",
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                >
                  <option value="">নির্বাচন করুন</option>
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filteredSections.length > 0 && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-fg-muted">শাখা</label>
                <select
                  value={formData.section_id}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, section_id: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                >
                  <option value="">নির্বাচন করুন</option>
                  {filteredSections.map((sec) => (
                    <option key={sec._id} value={sec._id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-fg-muted">
                অভ্যন্তরীণ নোট / মন্তব্য
              </label>
              <textarea
                rows={3}
                value={formData.note}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, note: e.target.value }))
                }
                placeholder="শিক্ষার্থী সম্পর্কে প্রয়োজনীয় নোট..."
                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-border text-xs sm:text-sm font-bold text-fg-muted hover:bg-background cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#156347] text-white text-xs sm:text-sm font-bold shadow-md disabled:opacity-60 cursor-pointer active:scale-95 transition-all"
            >
              {saving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StudentIDCardModal = ({ student, madrasa, onClose }) => (
  <div
    className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-surface border border-border rounded-3xl w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden font-bangla"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <h3 className="text-base font-black text-fg-main">শিক্ষার্থী আইডি কার্ড</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-background text-fg-muted cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6 flex flex-col items-center gap-5">
        <div className="w-full rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-6 text-white shadow-xl relative overflow-hidden text-center">
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-[#EAB33C]/20 blur-xl" />
          <p className="text-xs font-extrabold text-[#FDE68A] tracking-wide mb-4 relative z-10">
            {madrasa?.name || "মাদ্রাসা সেবা"}
          </p>

          <div className="w-24 h-24 rounded-2xl border-2 border-[#EAB33C]/60 mx-auto overflow-hidden bg-white/10 shadow-lg mb-3 relative z-10">
            <AvatarImage
              src={student.photo}
              alt={student.fullName}
              fallbackText={getInitials(student.fullName)}
              className="w-full h-full text-2xl text-[#EAB33C]"
            />
          </div>

          <h4 className="text-lg font-black relative z-10">{student.fullName}</h4>
          <p className="text-[11px] font-bold text-emerald-200 mb-4 relative z-10">
            ID: {student.studentCode}
          </p>

          <div className="space-y-2 pt-3 border-t border-white/15 text-xs relative z-10">
            <div className="flex justify-between">
              <span className="text-emerald-200/80">শ্রেণি</span>
              <span className="font-bold">
                {student.className}
                {student.sectionName ? ` (${student.sectionName})` : ""}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-200/80">রোল নম্বর</span>
              <span className="font-bold">{student.rollNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-200/80">রক্তের গ্রুপ</span>
              <span className="font-bold">{student.bloodGroup || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-200/80">অভিভাবক মোবাইল</span>
              <span className="font-bold">
                {student.guardian.father.phone || student.phone || "—"}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full py-3 rounded-2xl bg-[#1C7D5A] hover:bg-[#156347] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 transition-all"
        >
          <Printer className="w-4 h-4" />
          কার্ড প্রিন্ট করুন
        </button>
      </div>
    </div>
  </div>
);

const DocumentPreviewModal = ({ doc, onClose, onDownload }) => (
  <div
    className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[160] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-surface border border-border rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 font-bangla"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-fg-main">{doc.name}</h3>
          <p className="text-xs text-fg-muted">{doc.category}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDownload}
            className="px-3 py-1.5 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            ডাউনলোড
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-background text-fg-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="p-4 sm:p-6 bg-background flex items-center justify-center max-h-[75vh] overflow-auto">
        <img
          src={doc.url}
          alt={doc.name}
          className="max-w-full max-h-[65vh] rounded-2xl object-contain shadow-sm"
        />
      </div>
    </div>
  </div>
);

const ReceiptPreviewModal = ({ receipt, student, madrasa, onClose }) => (
  <div
    className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[160] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-surface border border-border rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 font-bangla"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1C7D5A]" />
          <h3 className="text-base font-black text-fg-main">ফি রশিদ বিবরণী</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-background text-fg-muted cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6 space-y-4">
        <div className="text-center pb-4 border-b border-dashed border-border">
          <p className="text-sm font-black text-[#1C7D5A]">
            {madrasa?.name || "মাদ্রাসা সেবা"}
          </p>
          <p className="text-xs text-fg-muted mt-0.5">রশিদ নং: {receipt.id}</p>
        </div>

        <div className="space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between">
            <span className="text-fg-muted">শিক্ষার্থী</span>
            <span className="font-bold text-fg-main">{student.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-fg-muted">আইডি / রোল</span>
            <span className="font-bold text-fg-main">
              {student.studentCode} (রোল {student.rollNo})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-fg-muted">তারিখ</span>
            <span className="font-bold text-fg-main">
              {formatDisplayDate(receipt.date)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-fg-muted">বিবরণ</span>
            <span className="font-bold text-fg-main">{receipt.type}</span>
          </div>
          {receipt.months && (
            <div className="flex justify-between">
              <span className="text-fg-muted">মাস</span>
              <span className="font-bold text-fg-main">{receipt.months}</span>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t border-border text-base font-black">
            <span className="text-fg-main">মোট পরিমাণ</span>
            <span className="text-[#1C7D5A]">{formatBDT(receipt.amount)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full py-2.5 rounded-xl bg-[#1C7D5A] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-95"
        >
          <Printer className="w-4 h-4" />
          রশিদ প্রিন্ট করুন
        </button>
      </div>
    </div>
  </div>
);

export default StudentProfile;
