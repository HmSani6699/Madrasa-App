import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Users,
  Wallet,
  TrendingUp,
  Plus,
  Bell,
  Calendar,
  Package,
  MessageSquare,
  Settings,
  Sparkles,
} from "lucide-react";
import StatCard from "../../components/StatCard";
import RecentTenants from "../../components/RecentTenants";
import AddMadrasaModal from "../../components/AddMadrasaModal";
import { useAuth } from "../../context/AuthContext";

const SuperAdminDashboard = () => {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const revenueData = [40, 70, 45, 90, 65, 85, 105];

  const shortcuts = [
    { label: "সব মাদ্রাসা", to: "/super-admin/madrasas", icon: Building2, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
    { label: "বিলিং", to: "/super-admin/billing", icon: Wallet, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "প্যাকেজ প্ল্যান", to: "/super-admin/plans", icon: Package, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
    { label: "SMS সেটিংস", to: "/super-admin/sms", icon: MessageSquare, tone: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
    { label: "ডেমো রিকোয়েস্ট", to: "/super-admin/demo-requests", icon: Sparkles, tone: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
    { label: "যোগাযোগ বার্তা", to: "/super-admin/contact-messages", icon: Bell, tone: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
    { label: "সেটিংস", to: "/super-admin/settings", icon: Settings, tone: "bg-slate-500/15 text-slate-700 dark:text-slate-300" },
    { label: "নতুন মাদ্রাসা", action: () => setIsModalOpen(true), icon: Plus, tone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Native Emerald Super Admin Hero */}
      <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 sm:p-6 text-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-[#FDE68A] mb-1 font-bangla">
              সুপার অ্যাডমিন প্যানেল
            </span>
            <h1 className="text-lg sm:text-2xl font-bold truncate font-bangla">
              স্বাগতম, {user?.name || "Super Admin"}
            </h1>
            <p className="text-xs text-emerald-100/80 mt-0.5 font-bangla">
              মাদ্রাসা সেবা SaaS প্ল্যাটফর্ম নিয়ন্ত্রণ কেন্দ্র
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="shrink-0 bg-[#EAB33C] hover:bg-[#d9a22e] text-[#123628] px-3.5 py-2.5 rounded-2xl text-xs font-bold shadow-md flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer font-bangla"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন মাদ্রাসা</span>
          </button>
        </div>
      </section>

      {/* Quick Shortcuts Grid */}
      <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs">
        <h2 className="text-sm font-bold text-fg-main mb-3 font-bangla">দ্রুত অ্যাক্সেস</h2>
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {shortcuts.map((item, idx) => {
            const Icon = item.icon;
            const inner = (
              <>
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${item.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold text-fg-main leading-tight line-clamp-1 font-bangla">
                  {item.label}
                </span>
              </>
            );
            return item.to ? (
              <Link
                key={idx}
                to={item.to}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-background/80 border border-border/60 active:scale-95 transition-all text-center"
              >
                {inner}
              </Link>
            ) : (
              <button
                key={idx}
                type="button"
                onClick={item.action}
                className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-background/80 border border-border/60 active:scale-95 transition-all text-center cursor-pointer"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      {/* Stats Grid (2x2 on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <StatCard
          title="Total Madrasas"
          value="124"
          icon={Building2}
          trend="+12%"
          isPositive={true}
          color="text-blue-600"
          bgGradient="bg-blue-400"
        />
        <StatCard
          title="Active Students"
          value="45,231"
          icon={Users}
          trend="+5%"
          isPositive={true}
          color="text-emerald-600"
          bgGradient="bg-emerald-400"
        />
        <StatCard
          title="Total Revenue"
          value="$125,430"
          icon={Wallet}
          trend="+18%"
          isPositive={true}
          color="text-amber-600"
          bgGradient="bg-amber-400"
        />
        <StatCard
          title="Growth Rate"
          value="24.5%"
          icon={TrendingUp}
          trend="+2%"
          isPositive={true}
          color="text-purple-600"
          bgGradient="bg-purple-400"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <RecentTenants />
        </div>

        <div className="bg-gradient-to-br from-gray-900 to-[#123628] p-5 sm:p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-base">Revenue Analytics</h3>
              <p className="text-gray-400 text-xs">Weekly overview</p>
            </div>
            <Link to="/super-admin/billing" className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
              <Calendar className="w-4 h-4 text-white" />
            </Link>
          </div>

          <div className="h-44 flex items-end justify-between gap-2.5">
            {revenueData.map((height, idx) => (
              <div key={idx} className="w-full h-full bg-white/5 rounded-t-xl relative">
                <div
                  className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-[#1C7D5A] to-emerald-400 rounded-t-xl transition-all duration-500"
                  style={{ height: `${Math.min(height, 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-3 text-xs text-gray-400 font-medium px-1">
            <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
          </div>
        </div>
      </div>

      <AddMadrasaModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};

export default SuperAdminDashboard;
