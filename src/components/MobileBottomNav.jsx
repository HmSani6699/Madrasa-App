import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Wallet,
  Menu,
  CalendarDays,
  UserCheck,
  BookOpen,
  CreditCard,
  PenTool,
  Trophy,
  Banknote,
  FilePieChart,
  Building2,
  Settings,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ROLE_TABS = {
  admin: [
    { label: "হোম", path: "/admin", icon: LayoutDashboard, exact: true },
    { label: "শিক্ষার্থী", path: "/admin/student/list", icon: Users },
    { label: "হাজিরা", path: "/admin/attendance/student", icon: CalendarCheck },
    { label: "ফি আদায়", path: "/admin/accounting/fees/collect", icon: Wallet },
  ],
  mohtamim: [
    { label: "হোম", path: "/admin", icon: LayoutDashboard, exact: true },
    { label: "শিক্ষার্থী", path: "/admin/student/list", icon: Users },
    { label: "হাজিরা", path: "/admin/attendance/student", icon: CalendarCheck },
    { label: "ফি আদায়", path: "/admin/accounting/fees/collect", icon: Wallet },
  ],
  teacher: [
    { label: "হোম", path: "/teacher", icon: LayoutDashboard, exact: true },
    { label: "রুটিন", path: "/teacher/academic/schedule", icon: CalendarDays },
    { label: "হাজিরা", path: "/teacher/attendance/daily", icon: UserCheck },
    { label: "হিফজ", path: "/teacher/hifz/daily-entry", icon: BookOpen },
  ],
  guardian: [
    { label: "হোম", path: "/guardian/dashboard", icon: LayoutDashboard, exact: true },
    { label: "হাজিরা", path: "/guardian/attendance", icon: CalendarCheck },
    { label: "হিফজ", path: "/guardian/hifz", icon: BookOpen },
    { label: "ফি ও বকেয়া", path: "/guardian/finance/fees", icon: CreditCard },
  ],
  student: [
    { label: "হোম", path: "/student/dashboard", icon: LayoutDashboard, exact: true },
    { label: "রুটিন", path: "/student/academic/schedule", icon: CalendarDays },
    { label: "কাজ", path: "/student/homework/pending", icon: PenTool },
    { label: "রেজাল্ট", path: "/student/exam/results", icon: Trophy },
  ],
  talimat: [
    { label: "হোম", path: "/talimat", icon: LayoutDashboard, exact: true },
    { label: "রুটিন", path: "/admin/academic/schedule/class", icon: CalendarDays },
    { label: "হিফজ", path: "/admin/hifz/dashboard", icon: BookOpen },
    { label: "নম্বর", path: "/teacher/exam/marks", icon: PenTool },
  ],
  accountant: [
    { label: "হোম", path: "/accounting", icon: LayoutDashboard, exact: true },
    { label: "ফি আদায়", path: "/admin/accounting/fees/collect", icon: Wallet },
    { label: "পে-রোল", path: "/admin/accounting/payroll/monthly", icon: Banknote },
    { label: "রিপোর্ট", path: "/admin/accounting/report/income-expense", icon: FilePieChart },
  ],
  super_admin: [
    { label: "হোম", path: "/super-admin", icon: LayoutDashboard, exact: true },
    { label: "মাদ্রাসা", path: "/super-admin/madrasas", icon: Building2 },
    { label: "বিলিং", path: "/super-admin/billing", icon: Wallet },
    { label: "সেটিংস", path: "/super-admin/settings", icon: Settings },
  ],
  staff: [
    { label: "হোম", path: "/staff", icon: LayoutDashboard, exact: true },
  ],
};

/**
 * Fixed mobile bottom navigation bar tailored per user role, with a Menu trigger
 * that opens the full sidebar drawer on small screens.
 */
const MobileBottomNav = ({ onOpenMenu, isMenuOpen }) => {
  const { user } = useAuth();
  const location = useLocation();
  const tabs = ROLE_TABS[user?.role] || ROLE_TABS.staff;

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-lg border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-stretch justify-around h-16 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isRouteActive = tab.exact
            ? location.pathname === tab.path
            : location.pathname.startsWith(tab.path);

          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              end={tab.exact}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-colors relative select-none"
            >
              <div
                className={`p-1.5 rounded-xl transition-all duration-200 ${
                  isRouteActive && !isMenuOpen
                    ? "bg-[#1C7D5A]/15 text-[#1C7D5A] dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "text-fg-muted"
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-[10px] leading-none font-bangla truncate max-w-full ${
                  isRouteActive && !isMenuOpen
                    ? "font-bold text-[#1C7D5A] dark:text-emerald-300"
                    : "font-medium text-fg-muted"
                }`}
              >
                {tab.label}
              </span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex-1 flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-colors select-none cursor-pointer"
        >
          <div
            className={`p-1.5 rounded-xl transition-all duration-200 ${
              isMenuOpen
                ? "bg-[#1C7D5A]/15 text-[#1C7D5A] dark:bg-emerald-500/20 dark:text-emerald-300"
                : "text-fg-muted"
            }`}
          >
            <Menu className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] leading-none font-bangla ${
              isMenuOpen
                ? "font-bold text-[#1C7D5A] dark:text-emerald-300"
                : "font-medium text-fg-muted"
            }`}
          >
            মেনু
          </span>
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
