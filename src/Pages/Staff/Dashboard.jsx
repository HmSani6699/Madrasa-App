import { UserCircle, Building2, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const StaffDashboard = () => {
  const { user, currentMadrasa, logout } = useAuth();

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl overflow-hidden">
        <div className="flex items-center gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <UserCircle className="w-7 h-7 text-[#EAB33C]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-emerald-100/80 font-bangla">
              {currentMadrasa?.name || "মাদ্রাসা সেবা • স্টাফ পোর্টাল"}
            </p>
            <h1 className="text-xl font-bold truncate font-bangla">
              {user?.name || "সম্মানিত স্টাফ"}
            </h1>
            <p className="text-[11px] text-emerald-200 uppercase tracking-wider">
              {user?.role?.replace("_", " ") || "Staff"}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-surface border border-border rounded-3xl p-5 shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-fg-main font-bangla">প্রতিষ্ঠানের তথ্য</h2>
          <p className="text-xs text-fg-muted font-bangla">
            {currentMadrasa?.name || "আপনার মাদ্রাসা অ্যাকাউন্ট সক্রিয় রয়েছে।"}
          </p>
        </div>

        <div className="bg-surface border border-border rounded-3xl p-5 shadow-xs space-y-2">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-fg-main font-bangla">অ্যাকাউন্ট স্ট্যাটাস</h2>
          <p className="text-xs text-fg-muted font-bangla">
            {user?.email || user?.phone || "অ্যাকাউন্ট ভেরিফায়েড ও সচল"}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={logout}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 border border-rose-200/70 dark:border-rose-900/40 text-sm font-bold active:scale-98 transition-transform cursor-pointer font-bangla"
      >
        <LogOut className="w-4 h-4" />
        <span>লগআউট করুন</span>
      </button>
    </div>
  );
};

export default StaffDashboard;
