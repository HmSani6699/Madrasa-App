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
  ArrowLeft,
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
  <div className="max-w-6xl mx-auto bg-white dark:bg-slate-900 md:rounded-2xl md:border md:border-slate-200/80 md:dark:border-slate-800 md:shadow-xs animate-pulse">
    {/* Header skeleton */}
    <div className="px-4 sm:px-6 pt-7 pb-4 md:py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-2">
          <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800" />
        <div className="h-9 w-20 rounded-lg bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>

    {/* Identity skeleton */}
    <div className="px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="space-y-2.5">
            <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-60 rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="flex gap-2">
              <div className="h-5 w-16 rounded-full bg-slate-100 dark:bg-slate-800" />
              <div className="h-5 w-20 rounded-full bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>

      {/* KPI strip skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        ))}
      </div>
    </div>

    {/* Tabs skeleton */}
    <div className="px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 flex gap-6 pb-3">
      {[1, 2, 3, 4, 5].map((n) => (
        <div key={n} className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>

    {/* Content skeleton */}
    <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 h-72 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
      <div className="h-72 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-8 sm:p-12 text-center max-w-lg mx-auto my-8 shadow-xs space-y-4 font-bangla">
        <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#123628] dark:text-white">
            শিক্ষার্থীর প্রোফাইল পাওয়া যায়নি
          </h2>
          <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
            প্রদত্ত আইডি ({id}) অনুযায়ী কোনো শিক্ষার্থীর রেকর্ড পাওয়া যায়নি অথবা মুছে ফেলা হয়েছে।
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => fetchStudentProfile(true)}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-fg-main text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700/70 active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            পুনরায় চেষ্টা করুন
          </button>
          <Link
            to="/admin/student/list"
            className="px-4 py-2 rounded-lg bg-[#1C7D5A] text-white text-xs font-bold shadow-xs hover:bg-[#123628] active:scale-95 transition-all"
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
    <div className="max-w-6xl mx-auto bg-white dark:bg-slate-900 md:rounded-2xl md:border md:border-slate-200/80 md:dark:border-slate-800 md:shadow-xs min-h-[calc(100vh-5rem)] animate-in fade-in duration-300 font-bangla pb-8">
      {/* 1. Clean White App Header with Overlapping Brand Waves */}
      <header className="sticky top-0 z-20 bg-white dark:bg-slate-900 md:rounded-t-2xl border-b border-slate-100 dark:border-slate-800/80 overflow-hidden">
        {/* Top Overlapping Brand Wave Design (2 translucent layers of brand primary) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 375 84"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
        >
          <path
            d="M0,0 L375,0 L375,54 C320,30 265,30 205,58 C145,82 70,22 0,44 Z"
            className="fill-[#1C7D5A]/[0.07] dark:fill-[#1C7D5A]/20"
          />
          <path
            d="M0,0 L375,0 L375,44 C315,72 250,24 170,56 C95,84 40,28 0,58 Z"
            className="fill-[#1C7D5A]/[0.07] dark:fill-[#1C7D5A]/15"
          />
        </svg>

        <div className="relative z-10 px-4 sm:px-6 pt-7 pb-3.5 md:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate("/admin/student/list")}
              aria-label="Back to Student List"
              className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#123628] dark:text-white hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer shrink-0 no-print"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[#123628] dark:text-white tracking-tight truncate leading-tight">
                শিক্ষার্থীর প্রোফাইল
              </h1>
              <button
                type="button"
                onClick={() => handleCopy(student.studentCode, "studentId", "Student ID")}
                title="Student ID কপি করুন"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 hover:opacity-80 active:scale-95 transition-all cursor-pointer mt-0.5 max-w-full"
              >
                <span className="truncate">ID: {student.studentCode}</span>
                {copiedKey === "studentId" ? (
                  <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                ) : (
                  <Copy className="w-3 h-3 opacity-75 shrink-0" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 no-print">
            <button
              type="button"
              onClick={() => fetchStudentProfile(true)}
              aria-label="Refresh profile"
              title="তথ্য রিফ্রেশ করুন"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#123628]/80 dark:text-slate-200 hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-[#1C7D5A]" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print profile"
              title="প্রিন্ট করুন"
              className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-[#123628]/80 dark:text-slate-200 hover:text-[#1C7D5A] hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              aria-label="Edit profile"
              title="তথ্য সম্পাদনা করুন"
              className="flex items-center gap-1.5 h-8 sm:h-9 px-3 sm:px-3.5 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>এডিট</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Clean Identity Summary Section */}
      <section className="px-4 sm:px-6 pt-5 pb-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Avatar + Primary Identity */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 border-[#1C7D5A]/20 bg-[#1C7D5A]/5 overflow-hidden">
                <AvatarImage
                  src={student.photo}
                  alt={student.fullName}
                  fallbackText={getInitials(student.fullName)}
                  className="w-full h-full text-xl sm:text-2xl text-[#1C7D5A] bg-[#1C7D5A]/8"
                />
              </div>
              <span
                title={isActive ? "সক্রিয় শিক্ষার্থী" : "নিষ্ক্রিয় শিক্ষার্থী"}
                className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 ${isActive ? "bg-emerald-500" : "bg-rose-500"
                  }`}
              />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#123628] dark:text-white tracking-tight leading-tight truncate">
                  {student.fullName}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${isActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                    }`}
                >
                  {isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#1C7D5A] shrink-0" />
                  {student.className}
                  {student.sectionName ? ` (${student.sectionName})` : ""}
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>রোল {student.rollNo}</span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>{student.academicYear}</span>
                {ageLabel && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span>{ageLabel}</span>
                  </>
                )}
              </div>

              {(student.bloodGroup || isBoarding || isTransport) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {student.bloodGroup && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300 text-[11px] font-semibold">
                      <Droplets className="w-3 h-3" />
                      {student.bloodGroup}
                    </span>
                  )}
                  {isBoarding && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                      <Utensils className="w-3 h-3" />
                      {student.boarding?.residential_type === "Lillah" ? "লিল্লাহ বোর্ডিং" : "আবাসিক"}
                    </span>
                  )}
                  {isTransport && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[11px] font-semibold">
                      <Bus className="w-3 h-3" />
                      ট্রান্সপোর্ট
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Clean Quick Actions */}
          <div className="flex items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => navigate("/admin/accounting/fees/collect")}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>ফি আদায়</span>
            </button>

            {primaryPhone ? (
              <a
                href={`tel:${primaryPhone}`}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] text-[#123628] dark:text-slate-100 text-xs sm:text-sm font-bold transition-colors active:scale-95"
              >
                <Phone className="w-4 h-4 text-[#1C7D5A]" />
                <span>কল</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-xs sm:text-sm font-bold cursor-not-allowed"
              >
                <Phone className="w-4 h-4" />
                <span>কল</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowIdCardModal(true)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] text-[#123628] dark:text-slate-100 text-xs sm:text-sm font-bold transition-colors active:scale-95 cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-[#1C7D5A]" />
              <span>আইডি কার্ড</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Metric Hairline Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-r sm:border-b-0 border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              উপস্থিতি হার
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-lg sm:text-xl font-extrabold text-[#123628] dark:text-white">
                {student.academic.attendance}%
              </p>
              <span
                className={`text-[10px] font-bold ${student.academic.attendance >= 80
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
                  }`}
              >
                {student.academic.attendance >= 80 ? "ভালো" : "নজর দিন"}
              </span>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              একাডেমিক মান
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-lg sm:text-xl font-extrabold text-[#123628] dark:text-white">
                {student.academic.avgGrade}
              </p>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                GPA {student.academic.lastGPA}
              </span>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 border-r border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              মোট পরিশোধিত
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
              {formatBDT(student.financial.paidFees)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("financial")}
            className="p-3.5 sm:p-4 text-left hover:bg-white dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              বর্তমান বকেয়া
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <p
                className={`text-lg sm:text-xl font-extrabold ${student.financial.pendingFees > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-700 dark:text-emerald-400"
                  }`}
              >
                {formatBDT(student.financial.pendingFees)}
              </p>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                {student.financial.pendingFees > 0 ? "বকেয়া" : "ক্লিয়ার"}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 3. Clean Underline Tabs */}
      <nav
        aria-label="Profile sections"
        className="border-y border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 overflow-x-auto no-scrollbar no-print"
      >
        <div className="flex items-center gap-1 sm:gap-2 min-w-max">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 px-3 py-3 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer border-b-2 -mb-px ${active
                  ? "border-[#1C7D5A] text-[#1C7D5A] dark:text-emerald-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-[#123628] dark:hover:text-white"
                  }`}
              >
                <tab.icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active
                      ? "bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300"
                      : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
                      }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {typeof tab.count === "number" && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active
                      ? "bg-[#1C7D5A]/10 text-[#1C7D5A] dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                      }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 4. Tab Content Panels */}
      <div className="p-4 sm:p-6 animate-in fade-in duration-200">
        {/* TAB: OVERVIEW (এক নজরে) */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-5">
              {/* Quick Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      সর্বশেষ পরীক্ষা
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#123628] dark:text-white truncate">
                      {student.academic.lastExam}
                    </p>
                    <p className="text-xs font-medium text-[#1C7D5A] dark:text-emerald-400">
                      GPA {student.academic.lastGPA} • গ্রেড {student.academic.avgGrade}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      ভর্তির তারিখ
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#123628] dark:text-white truncate">
                      {formatDisplayDate(student.admissionDate)}
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      শিক্ষাবর্ষ: {student.academicYear}
                    </p>
                  </div>
                </div>
              </div>

              {/* Marks Distribution */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#1C7D5A]" />
                    বিষয়ভিত্তিক নম্বর ও প্রগতি
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("academic")}
                    className="text-xs font-bold text-[#1C7D5A] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    বিস্তারিত
                  </button>
                </div>

                <div className="p-4 sm:p-5">
                  {student.academic.marks.length > 0 ? (
                    <div className="space-y-4">
                      {student.academic.marks.map((m, i) => {
                        const score = Math.min(100, Math.max(0, Number(m.marks) || 0));
                        return (
                          <div key={i} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs sm:text-sm">
                              <span className="font-semibold text-[#123628] dark:text-slate-100">
                                {m.subject}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-600 dark:text-slate-300">
                                  {score}/100
                                </span>
                                {m.grade && (
                                  <span className="px-2 py-0.5 rounded bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold">
                                    {m.grade}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#1C7D5A] rounded-full transition-all duration-700"
                                style={{ width: `${score}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center rounded-lg bg-slate-50/70 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-700">
                      <BookOpen className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                        এখনো কোনো পরীক্ষার নম্বর যুক্ত হয়নি
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Boarding, Transport & Internal Note */}
              {(isBoarding || isTransport || student.note) && (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#1C7D5A]" />
                      সুবিধা ও প্রশাসনিক নোট
                    </h3>
                  </div>
                  <div className="p-4 sm:p-5 space-y-3">
                    {(isBoarding || isTransport) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {isBoarding && (
                          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
                            <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-semibold text-xs">
                              <Utensils className="w-3.5 h-3.5" />
                              <span>আবাসিক / বোর্ডিং</span>
                            </div>
                            <p className="text-sm font-bold text-[#123628] dark:text-white">
                              {student.boarding?.residential_type || "আবাসিক"}
                              {student.boarding?.monthly_fee
                                ? ` • ${formatBDT(student.boarding.monthly_fee)}/মাস`
                                : ""}
                            </p>
                          </div>
                        )}
                        {isTransport && (
                          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
                            <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-semibold text-xs">
                              <Bus className="w-3.5 h-3.5" />
                              <span>যাতায়াত (ট্রান্সপোর্ট)</span>
                            </div>
                            <p className="text-sm font-bold text-[#123628] dark:text-white">
                              {student.transport?.route || "রুট নির্ধারিত"}
                              {student.transport?.stoppage ? ` (${student.transport.stoppage})` : ""}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    {student.note && (
                      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        <span className="font-bold text-[#123628] dark:text-white block mb-1">
                          অভ্যন্তরীণ নোট
                        </span>
                        {student.note}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar Column */}
            <div className="space-y-5">
              {/* Clean Financial Summary Card */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#123628] dark:text-white flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#1C7D5A]" />
                    আর্থিক সারসংক্ষেপ
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${student.financial.pendingFees > 0
                      ? "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
                      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      }`}
                  >
                    {student.financial.pendingFees > 0 ? "বকেয়া রয়েছে" : "ক্লিয়ার"}
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      বর্তমান বকেয়া ফি
                    </p>
                    <p
                      className={`text-2xl font-extrabold mt-0.5 ${student.financial.pendingFees > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-700 dark:text-emerald-400"
                        }`}
                    >
                      {formatBDT(student.financial.pendingFees)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3.5 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        পরিশোধিত
                      </p>
                      <p className="text-sm font-bold text-[#123628] dark:text-white mt-0.5">
                        {formatBDT(student.financial.paidFees)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        মোট রশিদ
                      </p>
                      <p className="text-sm font-bold text-[#123628] dark:text-white mt-0.5">
                        {student.financial.history.length} টি
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("financial")}
                    className="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] text-[#123628] dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer active:scale-95"
                  >
                    সকল লেনদেন দেখুন
                  </button>
                </div>
              </div>

              {/* Clean Quick Contacts */}
              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-[#123628] dark:text-white">
                    দ্রুত যোগাযোগ
                  </h3>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {student.guardian.father.phone && (
                    <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
                      <a
                        href={`tel:${student.guardian.father.phone}`}
                        className="flex items-center gap-3 min-w-0 flex-1 group"
                      >
                        <div className="w-8 h-8 rounded-full bg-[#1C7D5A]/10 flex items-center justify-center shrink-0">
                          <Phone className="w-3.5 h-3.5 text-[#1C7D5A]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            পিতার মোবাইল
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-[#123628] dark:text-white group-hover:text-[#1C7D5A] truncate">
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
                        className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-[#1C7D5A] cursor-pointer transition-colors"
                      >
                        {copiedKey === "fatherPhone" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  {student.guardian.mother.phone && (
                    <a
                      href={`tel:${student.guardian.mother.phone}`}
                      className="px-4 sm:px-5 py-3 flex items-center gap-3 group hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#1C7D5A]/10 flex items-center justify-center shrink-0">
                        <Phone className="w-3.5 h-3.5 text-[#1C7D5A]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          মাতার মোবাইল
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-[#123628] dark:text-white group-hover:text-[#1C7D5A] truncate">
                          {student.guardian.mother.phone}
                        </p>
                      </div>
                    </a>
                  )}

                  {student.email && (
                    <a
                      href={`mailto:${student.email}`}
                      className="px-4 sm:px-5 py-3 flex items-center gap-3 group hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#1C7D5A]/10 flex items-center justify-center shrink-0">
                        <Mail className="w-3.5 h-3.5 text-[#1C7D5A]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          ইমেইল
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-[#123628] dark:text-white group-hover:text-[#1C7D5A] truncate">
                          {student.email}
                        </p>
                      </div>
                    </a>
                  )}

                  <div className="px-4 sm:px-5 py-3 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#1C7D5A]/10 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1C7D5A]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        ঠিকানা
                      </p>
                      <p className="text-xs sm:text-sm font-medium text-[#123628] dark:text-slate-200 leading-relaxed">
                        {student.address}
                      </p>
                    </div>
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
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-[#1C7D5A]" />
                  ব্যক্তিগত তথ্য
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="text-xs font-bold text-[#1C7D5A] dark:text-emerald-400 hover:underline cursor-pointer no-print"
                >
                  তথ্য পরিবর্তন
                </button>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-2 gap-x-4 gap-y-5">
                <InfoField label="পূর্ণ নাম" value={student.fullName} />
                <InfoField
                  label="লিঙ্গ"
                  value={
                    student.gender === "Female"
                      ? "ছাত্রী (Female)"
                      : student.gender === "Other"
                        ? "অন্যান্য"
                        : "ছাত্র (Male)"
                  }
                />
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
                <div className="col-span-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <InfoField label="স্থায়ী / বর্তমান ঠিকানা" value={student.address} />
                </div>
              </div>
            </div>

            {/* Guardian Info Card */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#1C7D5A]" />
                  অভিভাবকের তথ্য
                </h3>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {/* Father Row */}
                <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AvatarImage
                      src={student.guardian.father.photo}
                      alt={student.guardian.father.name}
                      fallbackText={getInitials(student.guardian.father.name)}
                      className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-700 bg-[#1C7D5A]/10 text-[#1C7D5A] shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-[#1C7D5A] dark:text-emerald-400">
                        পিতা
                      </span>
                      <p className="font-bold text-[#123628] dark:text-white text-sm sm:text-base truncate">
                        {student.guardian.father.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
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
                      className="w-9 h-9 rounded-full bg-[#1C7D5A]/10 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white flex items-center justify-center shrink-0 transition-colors active:scale-95"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Mother Row */}
                <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AvatarImage
                      src={student.guardian.mother.photo}
                      alt={student.guardian.mother.name}
                      fallbackText={getInitials(student.guardian.mother.name)}
                      className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        মাতা
                      </span>
                      <p className="font-bold text-[#123628] dark:text-white text-sm sm:text-base truncate">
                        {student.guardian.mother.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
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
                      className="w-9 h-9 rounded-full bg-[#1C7D5A]/10 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white flex items-center justify-center shrink-0 transition-colors active:scale-95"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>

              {/* Fee Package Configuration Summary */}
              {student.feePackageEntries.length > 0 && (
                <div className="px-4 sm:px-5 py-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 bg-slate-50/50 dark:bg-slate-800/20 rounded-b-xl">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    নির্ধারিত মাসিক / ভর্তি ফি কাঠামো
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {student.feePackageEntries.map(([name, val]) => (
                      <span
                        key={name}
                        className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#123628] dark:text-slate-200"
                      >
                        {name}:{" "}
                        <span className="text-[#1C7D5A] dark:text-emerald-400 font-bold">
                          {formatBDT(val)}
                        </span>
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
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#1C7D5A]" />
                  পরীক্ষার ফলাফল ও নম্বরপত্র
                </h3>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="মার্কশিট প্রিন্ট করুন"
                  className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-[#1C7D5A] transition-colors cursor-pointer no-print"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-5">
                <div className="p-4 bg-[#1C7D5A]/[0.06] dark:bg-[#1C7D5A]/15 rounded-xl flex items-center justify-between border border-[#1C7D5A]/15">
                  <div>
                    <p className="text-sm sm:text-base font-bold text-[#123628] dark:text-emerald-100">
                      {student.academic.lastExam}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-emerald-200/75 mt-0.5">
                      সাম্প্রতিক একাডেমিক মূল্যায়ন
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg sm:text-xl font-extrabold text-[#123628] dark:text-white">
                      GPA {student.academic.lastGPA}
                    </p>
                    <span className="inline-block text-[10px] font-bold text-white bg-[#1C7D5A] px-2 py-0.5 rounded-full mt-0.5">
                      গ্রেড: {student.academic.avgGrade}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    বিষয়ভিত্তিক নম্বর বিবরণী
                  </p>
                  {student.academic.marks.length > 0 ? (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800 rounded-xl overflow-hidden">
                      {student.academic.marks.map((m, i) => {
                        const score = Math.min(100, Math.max(0, Number(m.marks) || 0));
                        return (
                          <div key={i} className="p-3.5 space-y-2 bg-white dark:bg-slate-900">
                            <div className="flex justify-between items-center text-xs sm:text-sm">
                              <span className="font-semibold text-[#123628] dark:text-slate-100">
                                {m.subject}
                              </span>
                              <div className="flex gap-2.5 items-center">
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  {score}/100
                                </span>
                                <span className="px-2 py-0.5 rounded bg-[#1C7D5A]/10 text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300">
                                  {m.grade || "—"}
                                </span>
                              </div>
                            </div>
                            <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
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
                    <div className="py-10 text-center rounded-lg bg-slate-50/70 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-700">
                      <BookOpen className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                        কোনো পরীক্ষার নম্বর এখনো পাওয়া যায়নি
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Attendance Pulse */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#1C7D5A]" />
                  উপস্থিতির পরিসংখ্যান
                </h3>
              </div>

              <div className="p-4 sm:p-6 flex flex-col items-center justify-center">
                <div className="relative w-40 h-40 sm:w-44 sm:h-44 my-4">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 192 192">
                    <circle
                      cx="96"
                      cy="96"
                      r="80"
                      stroke="currentColor"
                      strokeWidth="10"
                      fill="transparent"
                      className="text-slate-100 dark:text-slate-800"
                    />
                    <circle
                      cx="96"
                      cy="96"
                      r="80"
                      stroke="currentColor"
                      strokeWidth="10"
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
                    <p className="text-3xl sm:text-4xl font-extrabold text-[#123628] dark:text-white">
                      {student.academic.attendance}%
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                      মোট উপস্থিতি
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 w-full mt-2">
                  <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-emerald-500/20 text-center">
                    <p className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                      {student.academic.presentDays ?? "—"}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      উপস্থিত
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/50 dark:border-rose-500/20 text-center">
                    <p className="text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400">
                      {student.academic.absentDays ?? "—"}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      অনুপস্থিত
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/50 dark:border-amber-500/20 text-center">
                    <p className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400">
                      {student.academic.leaveDays ?? "—"}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      ছুটি
                    </p>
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                {
                  label: "মোট নির্ধারিত ফি",
                  value: formatBDT(student.financial.totalFees),
                  icon: Wallet,
                  color: "text-sky-600 dark:text-sky-400",
                  bg: "bg-sky-50 dark:bg-sky-500/10",
                },
                {
                  label: "মোট পরিশোধিত",
                  value: formatBDT(student.financial.paidFees),
                  icon: CheckCircle2,
                  color: "text-emerald-600 dark:text-emerald-400",
                  bg: "bg-emerald-50 dark:bg-emerald-500/10",
                },
                {
                  label: "বকেয়া ব্যালেন্স",
                  value: formatBDT(student.financial.pendingFees),
                  icon: AlertCircle,
                  color: "text-rose-600 dark:text-rose-400",
                  bg: "bg-rose-50 dark:bg-rose-500/10",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {item.label}
                    </p>
                    <p className="text-xl font-extrabold text-[#123628] dark:text-white mt-0.5">
                      {item.value}
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 ${item.bg} rounded-lg flex items-center justify-center shrink-0`}
                  >
                    <item.icon className={`w-5 h-5 ${item.color}`} />
                  </div>
                </div>
              ))}
            </div>

            {/* Transaction Ledger Container */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white">
                    লেনদেনের ইতিহাস
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    সর্বমোট {filteredTransactions.length} টি লেনদেন
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                    {[
                      { id: "all", label: "সব" },
                      { id: "paid", label: "পরিশোধিত" },
                      { id: "pending", label: "বকেয়া" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTxStatusFilter(opt.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${txStatusFilter === opt.id
                          ? "bg-white dark:bg-slate-700 text-[#123628] dark:text-white shadow-xs"
                          : "text-slate-500 dark:text-slate-400 hover:text-[#123628] dark:hover:text-white"
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={txRangeFilter}
                    onChange={(e) => setTxRangeFilter(e.target.value)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#123628] dark:text-white rounded-lg text-xs font-semibold outline-none focus:border-[#1C7D5A]"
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
                  <Receipt className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    কোনো লেনদেনের তথ্য পাওয়া যায়নি
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/admin/accounting/fees/collect")}
                    className="px-4 py-2 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                  >
                    ফি আদায় করুন
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile List */}
                  <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredTransactions.map((inv, i) => {
                      const isPaid = String(inv.status).toLowerCase() === "paid";
                      return (
                        <div key={i} className="p-4 flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-bold text-[#1C7D5A] dark:text-emerald-400">
                              {inv.id}
                            </p>
                            <p className="text-sm font-bold text-[#123628] dark:text-white truncate">
                              {inv.type}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatDisplayDate(inv.date)}
                              {inv.months ? ` • ${inv.months}` : ""}
                            </p>
                          </div>
                          <div className="text-right shrink-0 space-y-1.5">
                            <p className="text-sm font-extrabold text-[#123628] dark:text-white">
                              {formatBDT(inv.amount)}
                            </p>
                            <div className="flex items-center justify-end gap-1.5">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaid
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                  : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                  }`}
                              >
                                {isPaid ? "পরিশোধিত" : inv.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => setPreviewReceipt(inv)}
                                aria-label="রশিদ দেখুন"
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-[#1C7D5A] dark:text-emerald-400 active:scale-95 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800">
                          <th className="px-5 py-3 text-left text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            রশিদ / ইনভয়েস
                          </th>
                          <th className="px-5 py-3 text-left text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            তারিখ
                          </th>
                          <th className="px-5 py-3 text-left text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            বিবরণ
                          </th>
                          <th className="px-5 py-3 text-left text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            পরিমাণ
                          </th>
                          <th className="px-5 py-3 text-left text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            অবস্থা
                          </th>
                          <th className="px-5 py-3 text-right text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            অ্যাকশন
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredTransactions.map((inv, i) => {
                          const isPaid = String(inv.status).toLowerCase() === "paid";
                          return (
                            <tr
                              key={i}
                              className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors text-sm"
                            >
                              <td className="px-5 py-3.5 text-[#1C7D5A] dark:text-emerald-400 font-bold">
                                {inv.id}
                              </td>
                              <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300 font-medium">
                                {formatDisplayDate(inv.date)}
                              </td>
                              <td className="px-5 py-3.5 text-[#123628] dark:text-white font-semibold">
                                {inv.type}
                                {inv.months && (
                                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                                    মাস: {inv.months}
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-[#123628] dark:text-white font-bold">
                                {formatBDT(inv.amount)}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isPaid
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                    : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                    }`}
                                >
                                  {isPaid ? "পরিশোধিত" : inv.status}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setPreviewReceipt(inv)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-[#1C7D5A]/40 text-xs font-bold text-[#1C7D5A] dark:text-emerald-400 cursor-pointer active:scale-95 transition-all"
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
          <div>
            {student.documents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/30 p-10 text-center space-y-3">
                <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-[#123628] dark:text-white">
                  কোনো ডকুমেন্ট বা ছবি আপলোড করা নেই
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  শিক্ষার্থীর ছবি বা অভিভাবকের ডকুমেন্ট যুক্ত করতে প্রোফাইল সম্পাদনা করুন।
                </p>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="px-4 py-2 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold cursor-pointer active:scale-95 transition-colors"
                >
                  ছবি / তথ্য যুক্ত করুন
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {student.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-[#1C7D5A]/40 transition-colors group flex flex-col justify-between"
                  >
                    <div>
                      <div
                        onClick={() => setPreviewDoc(doc)}
                        className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center cursor-pointer relative"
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
                          <span className="px-3 py-1.5 rounded-md bg-white text-[#123628] text-xs font-bold flex items-center gap-1.5 shadow-sm">
                            <Eye className="w-3.5 h-3.5" /> দেখুন
                          </span>
                        </div>
                      </div>
                      <div className="p-3.5">
                        <span className="text-[10px] font-bold text-[#1C7D5A] dark:text-emerald-400">
                          {doc.category}
                        </span>
                        <h4 className="text-sm font-bold text-[#123628] dark:text-white truncate mt-0.5">
                          {doc.name}
                        </h4>
                        {doc.date && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            তারিখ: {formatDisplayDate(doc.date)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-3.5 pb-3.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="flex-1 py-1.5 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#123628] dark:text-slate-200 rounded-md hover:border-[#1C7D5A]/40 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        দেখুন
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerDownload(doc.url, `${student.studentCode}-${doc.id}`)}
                        className="flex-1 py-1.5 bg-[#1C7D5A]/10 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 rounded-md hover:bg-[#1C7D5A]/20 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-colors"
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
    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
    <p
      className={`text-sm font-bold truncate ${highlight
        ? "text-rose-600 dark:text-rose-400"
        : "text-[#123628] dark:text-white"
        }`}
    >
      {value || "—"}
    </p>
    {sub && <p className="text-[11px] text-slate-500 dark:text-slate-400">{sub}</p>}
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
      className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-[150] flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 font-bangla"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-5 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#123628] dark:text-white">
              প্রোফাইল সম্পাদনা
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ID: {student.studentCode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Photo Picker */}
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-[#1C7D5A]/10 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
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
              <label className="absolute -bottom-0.5 -right-0.5 p-1.5 rounded-full bg-[#1C7D5A] hover:bg-[#123628] text-white cursor-pointer shadow-sm transition-colors">
                <Upload className="w-3 h-3" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div>
              <p className="text-sm font-bold text-[#123628] dark:text-white">শিক্ষার্থীর ছবি</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                নতুন পাসপোর্ট সাইজ ছবি আপলোড করতে আইকনে চাপুন
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                প্রথম নাম / পূর্ণ নাম *
              </label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, firstName: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                শেষ নাম
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, lastName: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                লিঙ্গ
              </label>
              <select
                value={formData.gender}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, gender: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
              >
                <option value="Male">ছাত্র (Male)</option>
                <option value="Female">ছাত্রী (Female)</option>
                <option value="Other">অন্যান্য</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                জন্ম তারিখ
              </label>
              <input
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, dateOfBirth: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                রক্তের গ্রুপ
              </label>
              <select
                value={formData.bloodGroup}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, bloodGroup: e.target.value }))
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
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
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  শ্রেণি
                </label>
                <select
                  value={formData.class_id}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      class_id: e.target.value,
                      section_id: "",
                    }))
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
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
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  শাখা
                </label>
                <select
                  value={formData.section_id}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, section_id: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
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
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                অভ্যন্তরীণ নোট / মন্তব্য
              </label>
              <textarea
                rows={3}
                value={formData.note}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, note: e.target.value }))
                }
                placeholder="শিক্ষার্থী সম্পর্কে প্রয়োজনীয় নোট..."
                className="w-full px-3 py-2 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-[#123628] dark:text-white outline-none focus:border-[#1C7D5A] transition-colors"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold disabled:opacity-60 cursor-pointer active:scale-95 transition-colors"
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
    className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-[150] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200 overflow-hidden font-bangla"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white">
          শিক্ষার্থী আইডি কার্ড
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 flex flex-col items-center gap-4">
        <div className="w-full rounded-2xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-6 text-white shadow-lg relative overflow-hidden text-center">
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-[#EAB33C]/20 blur-xl" />
          <p className="text-xs font-bold text-[#FDE68A] tracking-wide mb-4 relative z-10">
            {madrasa?.name || "মাদ্রাসা সেবা"}
          </p>

          <div className="w-22 h-22 rounded-full border-2 border-[#EAB33C]/70 mx-auto overflow-hidden bg-white/10 shadow-md mb-3 relative z-10">
            <AvatarImage
              src={student.photo}
              alt={student.fullName}
              fallbackText={getInitials(student.fullName)}
              className="w-full h-full text-2xl text-[#EAB33C]"
            />
          </div>

          <h4 className="text-lg font-extrabold relative z-10">{student.fullName}</h4>
          <p className="text-[11px] font-semibold text-emerald-200 mb-4 relative z-10">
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
          className="w-full py-2.5 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-colors"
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
    className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-[160] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl animate-in zoom-in-95 duration-200 font-bangla"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white truncate">
            {doc.name}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{doc.category}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownload}
            className="px-3 py-1.5 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            ডাউনলোড
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-center max-h-[75vh] overflow-auto">
        <img
          src={doc.url}
          alt={doc.name}
          className="max-w-full max-h-[65vh] rounded-xl object-contain shadow-sm"
        />
      </div>
    </div>
  </div>
);

const ReceiptPreviewModal = ({ receipt, student, madrasa, onClose }) => (
  <div
    className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-[160] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-xl animate-in zoom-in-95 duration-200 font-bangla"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1C7D5A]" />
          <h3 className="text-sm sm:text-base font-bold text-[#123628] dark:text-white">
            ফি রশিদ বিবরণী
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        <div className="text-center pb-4 border-b border-dashed border-slate-200 dark:border-slate-700">
          <p className="text-sm font-extrabold text-[#1C7D5A] dark:text-emerald-400">
            {madrasa?.name || "মাদ্রাসা সেবা"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            রশিদ নং: {receipt.id}
          </p>
        </div>

        <div className="space-y-2.5 text-xs sm:text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">শিক্ষার্থী</span>
            <span className="font-bold text-[#123628] dark:text-white">{student.fullName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">আইডি / রোল</span>
            <span className="font-bold text-[#123628] dark:text-white">
              {student.studentCode} (রোল {student.rollNo})
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">তারিখ</span>
            <span className="font-bold text-[#123628] dark:text-white">
              {formatDisplayDate(receipt.date)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">বিবরণ</span>
            <span className="font-bold text-[#123628] dark:text-white">{receipt.type}</span>
          </div>
          {receipt.months && (
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">মাস</span>
              <span className="font-bold text-[#123628] dark:text-white">{receipt.months}</span>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-base font-extrabold">
            <span className="text-[#123628] dark:text-white">মোট পরিমাণ</span>
            <span className="text-[#1C7D5A] dark:text-emerald-400">
              {formatBDT(receipt.amount)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full py-2.5 rounded-lg bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-colors"
        >
          <Printer className="w-4 h-4" />
          রশিদ প্রিন্ট করুন
        </button>
      </div>
    </div>
  </div>
);

export default StudentProfile;
