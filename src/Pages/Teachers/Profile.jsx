import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  User,
  Phone,
  Mail,
  MapPin,
  Award,
  BookOpen,
  Calendar,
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
  Upload,
  Loader2,
  Wallet,
  CreditCard,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import teacherService from "../../services/teacherService";

const TeacherProfile = () => {
  const { user, refreshUserSession } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ assignedClasses: 0, assignedSubjects: 0, totalSalary: 0 });
  const [madrasa, setMadrasa] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    bloodGroup: "",
    dob: "",
    qualification: "",
    totalExperience: "",
    photo: "",
    facebook: "",
    twitter: "",
    linkedin: "",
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
      name: p?.name || "",
      phone: p?.phone || "",
      email: p?.email || "",
      address: p?.address || "",
      bloodGroup: p?.bloodGroup || "",
      dob: p?.dob ? new Date(p.dob).toISOString().split("T")[0] : "",
      qualification: p?.qualification || "",
      totalExperience: p?.totalExperience || "",
      photo: p?.photo || "",
      facebook: p?.socialLinks?.facebook || "",
      twitter: p?.socialLinks?.twitter || "",
      linkedin: p?.socialLinks?.linkedin || "",
    });
  };

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teacherService.getProfile();
      if (res?.success) {
        setProfile(res.data.profile);
        setStats(res.data.stats || { assignedClasses: 0, assignedSubjects: 0, totalSalary: 0 });
        setMadrasa(res.data.madrasa || null);
        hydrateForm(res.data.profile);
      }
    } catch (err) {
      console.error("Failed to fetch teacher profile:", err);
      toast.error("শিক্ষক প্রোফাইল লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handlePhotoUpload = (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("ছবির সাইজ ২ মেগাবাইটের কম হতে হবে");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e?.preventDefault();
    if (!formData.name.trim()) {
      toast.error("নাম খালি রাখা যাবে না");
      return;
    }
    try {
      setSaving(true);
      const res = await teacherService.updateProfile(formData);
      if (res?.success) {
        toast.success(res.message || "প্রোফাইল হালনাগাদ হয়েছে");
        setIsEditing(false);
        await Promise.all([fetchProfile(), refreshUserSession?.()]);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "প্রোফাইল আপডেট ব্যর্থ হয়েছে");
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
      toast.error("নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড মিলছে না");
      return;
    }
    try {
      setChangingPassword(true);
      const res = await teacherService.changePassword({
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
        <p className="text-sm font-semibold">শিক্ষক প্রোফাইল লোড হচ্ছে...</p>
      </div>
    );
  }

  const displayName = profile?.name || user?.name || "সম্মানিত শিক্ষক";
  const avatarSrc = formData.photo || profile?.photo || user?.avatar || "";
  const joinYear = profile?.joinDate
    ? new Date(profile.joinDate).toLocaleDateString("bn-BD", {
        year: "numeric",
        month: "short",
      })
    : null;

  const tabs = [
    { id: "personal", label: "ব্যক্তিগত ও যোগাযোগ তথ্য", icon: User },
    { id: "professional", label: "পেশাগত ও ব্যাংক তথ্য", icon: Award },
    { id: "security", label: "নিরাপত্তা ও প্রতিষ্ঠান", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 pb-10 animate-in fade-in duration-500">
      {/* Main Profile Header Card */}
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
                    {profile?.designation || "শিক্ষক"}
                  </span>
                  {profile?.employeeID && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/20 text-emerald-100">
                      আইডি: {profile.employeeID}
                    </span>
                  )}
                </div>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight truncate">
                  {displayName}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100/85 mt-1">
                  {(profile?.phone || user?.phone) && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#EAB33C]" />
                      {profile?.phone || user?.phone}
                    </span>
                  )}
                  {madrasa?.name && (
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#EAB33C]" />
                      {madrasa.name}
                    </span>
                  )}
                  {joinYear && <span>যোগদান: {joinYear}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("personal");
                    setIsEditing(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  তথ্য সম্পাদনা
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      hydrateForm(profile);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    বাতিল
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    সংরক্ষণ করুন
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border bg-surface">
          <div className="px-6 py-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-fg-muted">নির্ধারিত শ্রেণি ও বিষয়</p>
              <p className="text-base font-bold text-fg-main mt-0.5">
                {stats.assignedClasses} শ্রেণি • {stats.assignedSubjects} বিষয়
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="px-6 py-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-fg-muted">অভিজ্ঞতা ও বিভাগ</p>
              <p className="text-base font-bold text-fg-main mt-0.5">
                {profile?.totalExperience || "—"} • {profile?.department || "একাডেমিক"}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <Link
            to="/teacher/finance/salary"
            className="px-6 py-4 flex items-center justify-between hover:bg-background/60 transition-colors"
          >
            <div>
              <p className="text-[11px] font-semibold text-fg-muted">নির্ধারিত মাসিক বেতন</p>
              <p className="text-base font-bold text-[#1C7D5A] mt-0.5">
                ৳ {Number(stats.totalSalary || 0).toLocaleString()}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </Link>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-[#1C7D5A] text-white shadow-xs"
                  : "bg-surface border border-border text-fg-muted hover:text-fg-main hover:border-[#1C7D5A]/40"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Personal & Contact */}
      {activeTab === "personal" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-surface border border-border rounded-2xl p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-fg-main">ব্যক্তিগত ও যোগাযোগ তথ্য</h2>
              <p className="text-xs text-fg-muted">
                আপনার ব্যক্তিগত তথ্য, ইমেইল ও ঠিকানা এখান থেকে হালনাগাদ করতে পারবেন
              </p>
            </div>

            {isEditing && (
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#e8f5f0] text-[#1C7D5A] text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                ছবি পরিবর্তন
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: "পূর্ণ নাম", key: "name", type: "text", icon: User },
              { label: "মোবাইল নম্বর", key: "phone", type: "text", icon: Phone },
              { label: "ইমেইল", key: "email", type: "email", icon: Mail },
              { label: "শিক্ষাগত যোগ্যতা", key: "qualification", type: "text", icon: Award },
              { label: "মোট অভিজ্ঞতা", key: "totalExperience", type: "text", icon: Calendar },
              { label: "রক্তের গ্রুপ", key: "bloodGroup", type: "text", icon: User },
              { label: "জন্ম তারিখ", key: "dob", type: "date", icon: Calendar },
              { label: "ঠিকানা", key: "address", type: "text", icon: MapPin },
            ].map((field) => {
              const Icon = field.icon;
              return (
                <div key={field.key}>
                  <label className="text-xs font-semibold text-fg-muted block mb-1">
                    {field.label}
                  </label>
                  <div className="relative">
                    <Icon className="w-4 h-4 text-fg-muted absolute left-3.5 top-3" />
                    <input
                      type={field.type}
                      readOnly={!isEditing}
                      value={formData[field.key]}
                      onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-medium outline-none transition-colors ${
                        isEditing
                          ? "bg-background border-border text-fg-main focus:border-[#1C7D5A]"
                          : "bg-background/50 border-border/60 text-fg-main"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {isEditing && (
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                পরিবর্তন সংরক্ষণ করুন
              </button>
            </div>
          )}
        </form>
      )}

      {/* Tab 2: Professional & Payment Details */}
      {activeTab === "professional" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-surface border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-fg-main pb-3 border-b border-border flex items-center gap-2">
              <Award className="w-4 h-4 text-[#1C7D5A]" />
              প্রাতিষ্ঠানিক ও পেশাগত তথ্য
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-border/60">
                <span className="text-fg-muted">কর্মী আইডি</span>
                <span className="font-bold text-fg-main">{profile?.employeeID || "—"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/60">
                <span className="text-fg-muted">পদবি</span>
                <span className="font-bold text-fg-main">{profile?.designation || "—"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/60">
                <span className="text-fg-muted">বিভাগ</span>
                <span className="font-bold text-fg-main">{profile?.department || "—"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/60">
                <span className="text-fg-muted">যোগ্যতা</span>
                <span className="font-bold text-fg-main">{profile?.qualification || "—"}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-fg-muted">যোগদানের তারিখ</span>
                <span className="font-bold text-fg-main">
                  {profile?.joinDate ? new Date(profile.joinDate).toLocaleDateString("bn-BD") : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-fg-main pb-3 border-b border-border flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#1C7D5A]" />
              বেতন গ্রহণের মাধ্যম
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-border/60">
                <span className="text-fg-muted">মাধ্যম</span>
                <span className="font-bold text-fg-main">
                  {profile?.paymentDetails?.method || "নির্ধারিত নয়"}
                </span>
              </div>
              {profile?.paymentDetails?.bankName && (
                <div className="flex justify-between py-2 border-b border-border/60">
                  <span className="text-fg-muted">ব্যাংকের নাম</span>
                  <span className="font-bold text-fg-main">{profile.paymentDetails.bankName}</span>
                </div>
              )}
              {profile?.paymentDetails?.accountNo && (
                <div className="flex justify-between py-2 border-b border-border/60">
                  <span className="text-fg-muted">অ্যাকাউন্ট নম্বর</span>
                  <span className="font-bold text-fg-main">{profile.paymentDetails.accountNo}</span>
                </div>
              )}
              {profile?.paymentDetails?.mobileNumber && (
                <div className="flex justify-between py-2">
                  <span className="text-fg-muted">মোবাইল ব্যাংকিং নম্বর</span>
                  <span className="font-bold text-fg-main">
                    {profile.paymentDetails.mobileNumber}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Security & Madrasa Info */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-surface border border-border rounded-2xl p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-[#1C7D5A]" />
                <h2 className="text-base font-bold text-fg-main">পাসওয়ার্ড পরিবর্তন</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="text-xs font-semibold text-fg-muted hover:text-fg-main flex items-center gap-1 cursor-pointer"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPasswords ? "লুকান" : "দেখুন"}
              </button>
            </div>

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
                minLength={6}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-fg-main outline-none focus:border-[#1C7D5A]"
              />
            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="w-full py-2.5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {changingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
              পাসওয়ার্ড পরিবর্তন করুন
            </button>
          </form>

          <div className="bg-surface border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              {madrasa?.logo ? (
                <img
                  src={madrasa.logo}
                  alt={madrasa.name}
                  className="w-12 h-12 rounded-xl object-contain bg-[#e8f5f0] p-1"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#e8f5f0] flex items-center justify-center text-[#1C7D5A]">
                  <Building2 className="w-6 h-6" />
                </div>
              )}
              <div>
                <h2 className="text-base font-bold text-fg-main">
                  {madrasa?.name || "মাদ্রাসা তথ্য"}
                </h2>
                {madrasa?.madrasa_code && (
                  <p className="text-xs text-[#1C7D5A] font-semibold">কোড: {madrasa.madrasa_code}</p>
                )}
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              {madrasa?.address && (
                <p className="flex items-start gap-2.5 text-fg-muted">
                  <MapPin className="w-4 h-4 text-[#1C7D5A] shrink-0 mt-0.5" />
                  <span>{madrasa.address}</span>
                </p>
              )}
              {madrasa?.phone && (
                <p className="flex items-center gap-2.5 text-fg-muted">
                  <Phone className="w-4 h-4 text-[#1C7D5A] shrink-0" />
                  <span>{madrasa.phone}</span>
                </p>
              )}
              {madrasa?.email && (
                <p className="flex items-center gap-2.5 text-fg-muted">
                  <Mail className="w-4 h-4 text-[#1C7D5A] shrink-0" />
                  <span>{madrasa.email}</span>
                </p>
              )}
            </div>

            {madrasa?.slug && (
              <Link
                to={`/${madrasa.slug}`}
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#e8f5f0] hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold transition-colors"
              >
                <Globe className="w-4 h-4" />
                মাদ্রাসার ওয়েব পোর্টাল দেখুন
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherProfile;
