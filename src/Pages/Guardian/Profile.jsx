import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  User,
  Users,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  ShieldCheck,
  Edit3,
  Save,
  X,
  Key,
  Eye,
  EyeOff,
  Building2,
  Globe,
  ExternalLink,
  Wallet,
  CheckCircle2,
  GraduationCap,
  CalendarCheck,
  BookOpen,
  Award,
  Upload,
  FileCheck,
  Loader2,
  Bus,
  Utensils,
  Bell,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import guardianService from "../../services/guardianService";

const GuardianProfile = () => {
  const { user, activeChild, selectChild, refreshUserSession } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("children");

  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState({ childrenCount: 0, combinedDue: 0, totalPaid: 0 });
  const [children, setChildren] = useState([]);
  const [madrasa, setMadrasa] = useState(null);

  const [formData, setFormData] = useState({
    fatherName: "",
    motherName: "",
    fatherOccupation: "",
    motherOccupation: "",
    motherContact: "",
    emergencyContact: "",
    email: "",
    address: "",
    fatherPhoto: "",
    motherPhoto: "",
    guardianNID: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const hydrateForm = (p) => {
    setFormData({
      fatherName: p?.fatherName || "",
      motherName: p?.motherName || "",
      fatherOccupation: p?.fatherOccupation || "",
      motherOccupation: p?.motherOccupation || "",
      motherContact: p?.motherContact || "",
      emergencyContact: p?.emergencyContact || "",
      email: p?.email || "",
      address: p?.address || "",
      fatherPhoto: p?.fatherPhoto || "",
      motherPhoto: p?.motherPhoto || "",
      guardianNID: p?.guardianNID || "",
    });
  };

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await guardianService.getProfile();
      if (res?.success) {
        setProfile(res.data.profile);
        setSummary(res.data.summary || { childrenCount: 0, combinedDue: 0, totalPaid: 0 });
        setChildren(res.data.children || []);
        setMadrasa(res.data.madrasa || null);
        hydrateForm(res.data.profile);
      }
    } catch (err) {
      console.error("Failed to load guardian profile:", err);
      toast.error("অভিভাবকের প্রোফাইল লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleImageUpload = (file, field) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("ছবির সাইজ ২ মেগাবাইটের কম হতে হবে");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, [field]: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e?.preventDefault();
    if (!formData.fatherName.trim()) {
      toast.error("পিতার/অভিভাবকের নাম খালি রাখা যাবে না");
      return;
    }
    try {
      setSaving(true);
      const res = await guardianService.updateProfile(formData);
      if (res?.success) {
        toast.success(res.message || "প্রোফাইল সফলভাবে সংরক্ষণ করা হয়েছে");
        setIsEditing(false);
        await Promise.all([fetchProfile(), refreshUserSession?.()]);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "প্রোফাইল আপডেট করতে সমস্যা হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      toast.error("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মিলছে না");
      return;
    }
    try {
      setChangingPassword(true);
      const res = await guardianService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (res?.success) {
        toast.success(res.message || "পাসওয়ার্ড পরিবর্তন সম্পন্ন হয়েছে");
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি");
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-fg-muted">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C7D5A]" />
        <p className="text-sm font-semibold">অভিভাবক প্রোফাইল লোড হচ্ছে...</p>
      </div>
    );
  }

  const displayName =
    profile?.fatherName || profile?.motherName || user?.name || "অভিভাবক";
  const avatarSrc = profile?.fatherPhoto || profile?.motherPhoto || user?.photo || "";
  const memberYear = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("bn-BD", {
        year: "numeric",
        month: "short",
      })
    : null;

  const tabs = [
    { id: "children", label: `সন্তানদের তালিকা (${children.length})`, icon: Users },
    { id: "family", label: "পারিবারিক ও যোগাযোগ তথ্য", icon: User },
    { id: "security", label: "নিরাপত্তা ও প্রতিষ্ঠান সহায়তা", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Main Profile Header Card (Matched with Main Institution Profile Theme) */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-[#123628] via-[#175740] to-[#1C7D5A] px-6 py-6 md:px-8 md:py-7 text-white relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#EAB33C]/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 md:gap-5">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white p-1 shadow-lg shrink-0 overflow-hidden border-2 border-[#EAB33C]/60">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={displayName}
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <div className="w-full h-full rounded-xl bg-[#e8f5f0] flex items-center justify-center text-[#123628] font-bold text-2xl">
                    {displayName.slice(0, 2)}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[#EAB33C] text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    ভেরিফায়েড অভিভাবক
                  </span>
                  {madrasa?.madrasa_code && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/20 text-emerald-100">
                      কোড: {madrasa.madrasa_code}
                    </span>
                  )}
                </div>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight truncate">
                  {displayName}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100/85 mt-1">
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#EAB33C]" />
                    {profile?.contact || user?.phone}
                  </span>
                  {madrasa?.name && (
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#EAB33C]" />
                      {madrasa.name}
                    </span>
                  )}
                  {memberYear && <span>নিবন্ধন: {memberYear}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {madrasa?.slug && (
                <Link
                  to={`/${madrasa.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold transition-colors"
                >
                  <Globe className="w-4 h-4 text-[#EAB33C]" />
                  মাদ্রাসা ওয়েবসাইট
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveTab("family");
                  if (isEditing) {
                    hydrateForm(profile);
                    setIsEditing(false);
                  } else {
                    setIsEditing(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                {isEditing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                {isEditing ? "বাতিল করুন" : "তথ্য সম্পাদনা"}
              </button>
            </div>
          </div>
        </div>

        {/* 4 Minimal KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border bg-surface">
          <div className="p-4 md:p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-fg-muted">সংযুক্ত সন্তান</p>
              <p className="text-base md:text-lg font-bold text-fg-main">
                {summary.childrenCount} জন শিক্ষার্থী
              </p>
            </div>
          </div>

          <div className="p-4 md:p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-fg-muted">সর্বমোট বকেয়া</p>
              <p className="text-base md:text-lg font-bold text-fg-main">
                ৳ {Number(summary.combinedDue || 0).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="p-4 md:p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-fg-muted">পেশা</p>
              <p className="text-sm md:text-base font-bold text-fg-main truncate">
                {profile?.fatherOccupation || profile?.motherOccupation || "উল্লেখ নেই"}
              </p>
            </div>
          </div>

          <div className="p-4 md:p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-fg-muted">পোর্টাল স্ট্যাটাস</p>
              <p className="text-sm md:text-base font-bold text-emerald-600 capitalize">
                {profile?.status === "inactive" ? "স্থগিত" : "সক্রিয় (Active)"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-surface border border-border p-1.5 rounded-2xl w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#1C7D5A] text-white shadow-xs"
                  : "text-fg-muted hover:text-fg-main hover:bg-background"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MY LINKED CHILDREN (Multi-Child Management) */}
      {activeTab === "children" && (
        <div className="space-y-4">
          {children.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl p-10 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-fg-main">কোনো শিক্ষার্থী সংযুক্ত নেই</h3>
              <p className="text-xs text-fg-muted max-w-md mx-auto">
                আপনার অভিভাবক অ্যাকাউন্টের সাথে এখনো কোনো শিক্ষার্থীর তথ্য যুক্ত করা হয়নি। মাদ্রাসা অফিসে যোগাযোগ করুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {children.map((child) => {
                const isSelected = activeChild?.id === child.id;
                return (
                  <div
                    key={child.id}
                    className={`bg-surface rounded-2xl border p-5 transition-all shadow-xs ${
                      isSelected
                        ? "border-[#1C7D5A] ring-2 ring-[#1C7D5A]/10"
                        : "border-border hover:border-[#1C7D5A]/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-14 h-14 rounded-2xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#123628] dark:text-emerald-100 font-bold text-lg flex items-center justify-center overflow-hidden shrink-0 border border-[#1C7D5A]/20">
                          {child.photo ? (
                            <img
                              src={child.photo}
                              alt={child.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            child.initials
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-fg-main truncate">
                              {child.name}
                            </h3>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                child.admissionStatus === "Inactive"
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-emerald-50 text-[#1C7D5A]"
                              }`}
                            >
                              {child.admissionStatus || "Active"}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#1C7D5A] mt-0.5">
                            {child.class || "শ্রেণি নির্ধারিত নয়"}
                            {child.section ? ` • শাখা: ${child.section}` : ""}
                            {child.roll ? ` • রোল: ${child.roll}` : ""}
                          </p>
                          <p className="text-[11px] text-fg-muted mt-0.5">
                            আইডি: {child.student_id || child.id.slice(-6).toUpperCase()}
                            {child.academicYear ? ` • শিক্ষাবর্ষ: ${child.academicYear}` : ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          selectChild(child);
                          toast.success(`${child.name}-কে সক্রিয় শিক্ষার্থী হিসেবে নির্বাচন করা হয়েছে`);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                          isSelected
                            ? "bg-[#123628] text-[#EAB33C]"
                            : "bg-[#e8f5f0] text-[#1C7D5A] hover:bg-[#1C7D5A] hover:text-white"
                        }`}
                      >
                        {isSelected ? "সক্রিয় ✓" : "নির্বাচন করুন"}
                      </button>
                    </div>

                    {/* Child Metadata Strip */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-border text-center">
                      <div className="p-2 rounded-xl bg-background">
                        <p className="text-[10px] text-fg-muted font-semibold">উপস্থিতি</p>
                        <p className="text-sm font-bold text-fg-main mt-0.5">
                          {child.attendanceRate !== null ? `${child.attendanceRate}%` : "তথ্য নেই"}
                        </p>
                      </div>
                      <div className="p-2 rounded-xl bg-background">
                        <p className="text-[10px] text-fg-muted font-semibold">বকেয়া</p>
                        <p
                          className={`text-sm font-bold mt-0.5 ${
                            child.pendingDue > 0 ? "text-rose-600" : "text-emerald-600"
                          }`}
                        >
                          ৳ {Number(child.pendingDue || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="p-2 rounded-xl bg-background">
                        <p className="text-[10px] text-fg-muted font-semibold">রক্তের গ্রুপ</p>
                        <p className="text-sm font-bold text-fg-main mt-0.5">
                          {child.bloodGroup || "—"}
                        </p>
                      </div>
                    </div>

                    {/* Boarding / Transport Badges */}
                    {(child.boarding?.enrolled || child.transport?.enrolled) && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {child.boarding?.enrolled && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-[11px] font-semibold border border-amber-200/60">
                            <Utensils className="w-3 h-3" />
                            বোর্ডিং: {child.boarding.residential_type || "আবাসিক"}
                          </span>
                        )}
                        {child.transport?.enrolled && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-[11px] font-semibold border border-blue-200/60">
                            <Bus className="w-3 h-3" />
                            পরিবহন: {child.transport.route_name || child.transport.stoppage || "সক্রিয়"}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Quick Links for This Child */}
                    <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-border">
                      {[
                        { label: "উপস্থিতি", to: "/guardian/attendance", icon: CalendarCheck },
                        { label: "ফি ও বকেয়া", to: "/guardian/finance/fees", icon: Wallet },
                        { label: "ফলাফল", to: "/guardian/examination/results", icon: Award },
                        { label: "হিফজ খাতা", to: "/guardian/hifz", icon: BookOpen },
                      ].map((link) => {
                        const LIcon = link.icon;
                        return (
                          <Link
                            key={link.to}
                            to={link.to}
                            onClick={() => selectChild(child)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background hover:bg-[#e8f5f0] hover:text-[#123628] border border-border text-xs font-semibold text-fg-muted transition-colors"
                          >
                            <LIcon className="w-3.5 h-3.5 text-[#1C7D5A]" />
                            {link.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FAMILY & CONTACT DOSSIER (Matched with Main Parent Schema) */}
      {activeTab === "family" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-surface border border-border rounded-2xl p-5 md:p-6 shadow-xs space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h2 className="text-base md:text-lg font-bold text-fg-main">
                অভিভাবকের পারিবারিক ও যোগাযোগ তথ্য
              </h2>
              <p className="text-xs text-fg-muted mt-0.5">
                মাদ্রাসার মূল রেকর্ডের সাথে সংযুক্ত পিতা-মাতা ও যোগাযোগের বিবরণ
              </p>
            </div>
            {isEditing ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    hydrateForm(profile);
                    setIsEditing(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-background border border-border text-xs font-semibold text-fg-muted hover:text-fg-main cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  সংরক্ষণ করুন
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e8f5f0] text-[#1C7D5A] hover:bg-[#1C7D5A] hover:text-white text-xs font-bold transition-colors cursor-pointer self-start"
              >
                <Edit3 className="w-3.5 h-3.5" />
                তথ্য পরিবর্তন করুন
              </button>
            )}
          </div>

          {/* Father & Mother Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">
                পিতার নাম <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={formData.fatherName}
                  onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">মাতার নাম</label>
              <div className="relative">
                <User className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={formData.motherName}
                  onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">পিতার পেশা</label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={formData.fatherOccupation}
                  onChange={(e) =>
                    setFormData({ ...formData, fatherOccupation: e.target.value })
                  }
                  placeholder="যেমন: ব্যবসা / চাকরিজীবী"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">মাতার পেশা</label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={formData.motherOccupation}
                  onChange={(e) =>
                    setFormData({ ...formData, motherOccupation: e.target.value })
                  }
                  placeholder="যেমন: গৃহিণী / শিক্ষিকা"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">
                প্রাথমিক মোবাইল (লগইন আইডি)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly
                  value={profile?.contact || ""}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/40 text-sm font-medium text-fg-muted cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">
                মাতার মোবাইল / বিকল্প নম্বর
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={formData.motherContact}
                  onChange={(e) =>
                    setFormData({ ...formData, motherContact: e.target.value })
                  }
                  placeholder="01XXXXXXXXX"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">জরুরি যোগাযোগ নম্বর</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  readOnly={!isEditing}
                  value={formData.emergencyContact}
                  onChange={(e) =>
                    setFormData({ ...formData, emergencyContact: e.target.value })
                  }
                  placeholder="জরুরি প্রয়োজনে যোগাযোগের নম্বর"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">ইমেইল ঠিকানা</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <input
                  type="email"
                  readOnly={!isEditing}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="parent@example.com"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-fg-muted block">বর্তমান ঠিকানা</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                <textarea
                  rows={2}
                  readOnly={!isEditing}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all resize-none ${
                    isEditing
                      ? "bg-background border-[#1C7D5A] text-fg-main"
                      : "bg-background/60 border-border text-fg-main cursor-default"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Photos & NID Documents (Matched with Admin ParentList schema) */}
          <div className="pt-4 border-t border-border">
            <h3 className="text-sm font-bold text-fg-main mb-3 flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[#1C7D5A]" />
              ছবি ও পরিচয়পত্র (NID / নথি)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { key: "fatherPhoto", label: "পিতার ছবি" },
                { key: "motherPhoto", label: "মাতার ছবি" },
                { key: "guardianNID", label: "অভিভাবকের NID" },
              ].map((doc) => (
                <div
                  key={doc.key}
                  className="p-4 rounded-2xl bg-background border border-border flex items-center gap-3.5"
                >
                  <div className="w-14 h-14 rounded-xl bg-surface border border-border flex items-center justify-center overflow-hidden shrink-0">
                    {formData[doc.key] ? (
                      <img
                        src={formData[doc.key]}
                        alt={doc.label}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-fg-main">{doc.label}</p>
                    <p className="text-[11px] text-fg-muted mt-0.5">
                      {formData[doc.key] ? "সংযুক্ত আছে" : "সংযুক্ত নেই"}
                    </p>
                    {isEditing && (
                      <label className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-bold text-[#1C7D5A] hover:underline cursor-pointer">
                        <Upload className="w-3 h-3" />
                        আপলোড করুন
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageUpload(e.target.files?.[0], doc.key)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: SECURITY & INSTITUTION SUPPORT */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Password Change Card */}
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-surface border border-border rounded-2xl p-5 md:p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-fg-main">পাসওয়ার্ড পরিবর্তন</h3>
                  <p className="text-xs text-fg-muted">
                    নিরাপত্তার জন্য নিয়মিত পাসওয়ার্ড হালনাগাদ রাখুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="p-2 rounded-lg text-fg-muted hover:text-fg-main hover:bg-background cursor-pointer"
                title={showPasswords ? "লুকান" : "দেখুন"}
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1">
                  বর্তমান পাসওয়ার্ড
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  placeholder="প্রথমবার হলে আপনার মোবাইল নম্বর দিন"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1">
                  নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-fg-muted block mb-1">
                  নতুন পাসওয়ার্ড নিশ্চিত করুন
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="w-full py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {changingPassword ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              পাসওয়ার্ড আপডেট করুন
            </button>
          </form>

          {/* Institution Helpline & Alert Info */}
          <div className="space-y-4">
            <div className="bg-surface border border-border rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-fg-main">প্রতিষ্ঠান যোগাযোগ ও সহায়তা</h3>
                  <p className="text-xs text-fg-muted">
                    সন্তানের তথ্য সংশোধন বা যেকোনো প্রয়োজনে মাদ্রাসা অফিসে যোগাযোগ করুন
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-xs text-fg-muted font-semibold">মাদ্রাসার নাম</span>
                  <span className="text-xs font-bold text-fg-main text-right">
                    {madrasa?.name || "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-xs text-fg-muted font-semibold">অফিস ফোন</span>
                  <span className="text-xs font-bold text-fg-main">
                    {madrasa?.phone || "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-xs text-fg-muted font-semibold">ইমেইল</span>
                  <span className="text-xs font-bold text-fg-main">
                    {madrasa?.email || "—"}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4 py-2">
                  <span className="text-xs text-fg-muted font-semibold shrink-0">ঠিকানা</span>
                  <span className="text-xs font-medium text-fg-main text-right">
                    {madrasa?.address || "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#e8f5f0] dark:bg-[#1C7D5A]/15 border border-[#1C7D5A]/20 rounded-2xl p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#123628] text-[#1C7D5A] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#123628] dark:text-emerald-100">
                  এসএমএস (SMS) নোটিফিকেশন
                </h4>
                <p className="text-xs text-[#123628]/80 dark:text-emerald-200/80 mt-1 leading-relaxed">
                  উপস্থিতি, ফি আদায় ও জরুরি বিজ্ঞপ্তির সকল SMS আপনার প্রাথমিক নম্বর{" "}
                  <span className="font-bold">{profile?.contact}</span>-এ পাঠানো হয়।
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuardianProfile;
