import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  LayoutDashboard,
  Settings,
  LogOut,
  Building2,
  Package,
  Wallet,
  MessageSquare,
  Mail,
  ChevronDown,
  ChevronRight,
  Circle,
  X,
  Sparkles,
  FileText,
  Video,
  Languages,
  Moon,
  Sun,
  Check,
  Users
} from "lucide-react";
import { adminNavigation } from "../navigation/adminNavigation";
import { teacherNavigation } from "../navigation/teacherNavigation";
import { studentNavigation } from "../navigation/studentNavigation";
import { guardianNavigation } from "../navigation/guardianNavigation";
import { talimatNavigation } from "../navigation/talimatNavigation";
import { accountingNavigation } from "../navigation/accountingNavigation";
import { useTranslation } from "react-i18next";
import MadrasaSwitcher from "./MadrasaSwitcher";
import CopyableMadrasaId from "./CopyableMadrasaId";


import mlogo from "../../public/mlogo.jpg";

const SidebarItem = ({ item, level = 0, onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();
  const hasChildren = item.children && item.children.length > 0;
  const isActive = item.path && location.pathname === item.path;

  // Helper to generate translation keys from English names
  const getTransKey = (name) => {
    const key = name.toLowerCase().replace(/ /g, '_').replace(/&/g, '').replace(/_+/g, '_');
    return `sidebar.${key}`;
  };

  const isChildActive = (children) => {
    if (!children) return false;
    return children.some(child =>
      (child.path && location.pathname === child.path) || isChildActive(child.children)
    );
  };

  const activeChild = isChildActive(item.children);

  useEffect(() => {
    if (hasChildren && activeChild) {
      setIsOpen(true);
    }
  }, [hasChildren, activeChild]);

  if (hasChildren) {
    return (
      <div className="mb-1">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center justify-between px-3 py-[6px] rounded-[8px] transition-all duration-200 group text-[14px] ${activeChild
            ? "bg-[#1C7D5A] font-semibold text-white shadow-sm border-l-[3px] border-[#EAB33C]"
            : "text-white/85 hover:bg-white/10 hover:text-white"
            }`}
        >
          <div className="flex items-center gap-3">
            {item.icon ? (
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${activeChild
                ? "bg-white/20 text-[#EAB33C] shadow-sm"
                : "text-white/85 group-hover:bg-white/10 group-hover:text-white"
                }`}>
                <item.icon className="w-[18px] h-[18px]" />
              </div>
            ) : (
              <div className="w-8" />
            )}
            <span className="truncate font-medium">{t(getTransKey(item.name), item.name)}</span>
          </div>
          {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-white/80 group-hover:text-white" /> : <ChevronRight className="w-3.5 h-3.5 text-white/80 group-hover:text-white" />}
        </button>
        {isOpen && (
          <div className="mt-1 space-y-1 animate-fade-in-down origin-top overflow-hidden pl-4">
            {item.children.map((child, index) => (
              <SidebarItem key={index} item={child} level={level + 1} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink
      to={item.path}
      end
      onClick={() => {
        if (window.innerWidth < 768 && onNavigate) {
          onNavigate();
        }
      }}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-[6px] rounded-[8px] transition-all duration-200 group text-[14px] ${isActive
          ? "bg-[#1C7D5A] text-white font-semibold shadow-sm border-l-[3px] border-[#EAB33C]"
          : level > 0
            ? "text-white/85 hover:bg-white/10 hover:text-white ml-5"
            : "text-white/85 hover:bg-white/10 hover:text-white"
        }`
      }
    >
      {item.icon ? (
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${location.pathname === item.path
          ? "bg-white/20 text-[#EAB33C] shadow-sm"
          : "text-white/85 group-hover:bg-white/10 group-hover:text-white"
          }`}>
          <item.icon className="w-[18px] h-[18px]" />
        </div>
      ) : level > 0 ? (
        <div className="flex items-center gap-3">
          <div className={`w-[6px] h-[6px] rounded-full transition-all duration-300 ${location.pathname === item.path ? "bg-[#EAB33C] scale-125 ring-4 ring-[#EAB33C]/20" : "bg-white/40 group-hover:bg-[#EAB33C] group-hover:ring-4 group-hover:ring-[#EAB33C]/20"}`} />
        </div>
      ) : (
        <div className="w-8" />
      )}
      <span className="truncate font-medium">{t(getTransKey(item.name), item.name)}</span>
    </NavLink>
  );
};

const Sidebar = ({ isMobileOpen, closeMobile }) => {
  const { user, logout, currentMadrasa, guardianChildren, activeChild, selectChild } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const superAdminLinks = [
    {
      title: "Main", links: [
        { name: "Dashboard", path: "/super-admin", icon: LayoutDashboard },
        {
          name: "Demo Requests",
          icon: Sparkles,
          children: [
            { name: "Demo Requests List", path: "/super-admin/demo-requests", icon: FileText },
            { name: "Demo Video Settings", path: "/super-admin/demo-video", icon: Video }
          ]
        },
        { name: "Contact Messages", path: "/super-admin/contact-messages", icon: Mail },
        { name: "Madrasas", path: "/super-admin/madrasas", icon: Building2 },
        { name: "Subscription Plans", path: "/super-admin/plans", icon: Package },
        { name: "Video Reviews", path: "/super-admin/reviews", icon: Video },
        { name: "Additional Services", path: "/super-admin/additional-services", icon: Sparkles },
        { name: "Billing & Payments", path: "/super-admin/billing", icon: Wallet },
        { name: "SMS Settings", path: "/super-admin/sms", icon: MessageSquare },
      ]
    },
    {
      title: "Settings", links: [
        { name: "Settings", path: "/super-admin/settings", icon: Settings },
      ]
    }
  ];

  const adminLinks = [
    { title: "Main", links: adminNavigation.slice(0, 1) },
    { title: "Academic", links: adminNavigation.slice(1, 10) },
    { title: "Management", links: adminNavigation.slice(10) }
  ];

  const teacherLinks = [
    { title: "Main", links: teacherNavigation.slice(0, 1) },
    { title: "Academic", links: teacherNavigation.slice(1, 6) },
    { title: "Others", links: teacherNavigation.slice(6) }
  ];

  const getLinks = () => {
    switch (user?.role) {
      case "super_admin":
        return superAdminLinks;
      case "admin":
      case "mohtamim":
        return adminLinks;
      case "teacher":
        return teacherLinks;
      case "student":
        return [{ title: "Student Portal", links: studentNavigation }];
      case "guardian":
        return [{ title: "Guardian Portal", links: guardianNavigation }];
      case "talimat":
        return [{ title: "Education Secretary", links: talimatNavigation }];
      case "accountant":
        return [{ title: "Accountant Portal", links: accountingNavigation }];
      default:
        return [{ title: "Main", links: [{ name: "Dashboard", path: "/teacher", icon: LayoutDashboard }] }];
    }
  };

  const sections = getLinks();

  const sidebarClasses = `
    fixed inset-y-0 left-0 z-50 w-72 bg-[#123628] text-white border-r border-[#1C7D5A]/20 flex flex-col transform transition-all duration-300 ease-in-out md:translate-x-0 shadow-2xl
    ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
  `;

  const getRoleBadge = () => {
    switch (user?.role) {
      case "super_admin":
        return "সুপার অ্যাডমিন প্যানেল";
      case "admin":
      case "mohtamim":
        return "অ্যাডমিন প্যানেল";
      case "teacher":
        return "টিচার প্যানেল";
      case "student":
        return "শিক্ষার্থী পোর্টাল";
      case "guardian":
        return "অভিভাবক পোর্টাল";
      case "talimat":
        return "তালিমাত প্যানেল";
      case "accountant":
        return "হিসাবরক্ষণ প্যানেল";
      default:
        return "মাদ্রাসার প্যানেল";
    }
  };

  return (
    <aside
      className={sidebarClasses}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-white/10 bg-[#0d271d]">
        <div className="text-center w-full">
          <div className=" p-1 flex items-center justify-center shadow-md shrink-0">
            {currentMadrasa?.logo ? (
              <div>
                <img src={currentMadrasa.logo} alt="Logo" className="h-[70px] w-[70px]  rounded-full  object-contain rounded-full" />

              </div>
            ) : (
              <img src="/madrasa-sheba-logo.png" alt="Madrasa Sheba" className="h-[70px] w-[70px]  rounded-full object-contain rounded-full" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-bold text-[18px] text-white tracking-tight leading-tight truncate">
              {user?.role === "super_admin" ? "মাদ্রাসা সেবা" : (currentMadrasa?.name || "মাদ্রাসা সেবা")}
            </h1>
            {user?.role === "super_admin" ? (
              <span className="inline-block text-[13px] font-semibold text-[#EAB33C] tracking-wide mt-0.5">
                {getRoleBadge()}
              </span>
            ) : (
              <CopyableMadrasaId
                code={currentMadrasa?.madrasa_code || user?.madrasa_code}
                variant="sidebar"
              />
            )}
          </div>
        </div>
        <button
          onClick={closeMobile}
          className="lg:hidden md:hidden p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-all ml-2"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Organization Card */}
      {/* {user?.role !== "teacher" && (
        <div className="px-5 mb-6">
          <MadrasaSwitcher />
        </div>
      )} */}

      {/* Guardian Child Switcher on Mobile (since top navbar is hidden on mobile) */}
      {user?.role === "guardian" && guardianChildren?.length > 1 && (
        <div className="md:hidden px-4 py-3 border-b border-white/10 bg-[#0d271d]/60">
          <p className="text-[10px] font-bold text-[#EAB33C] uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>সন্তান পরিবর্তন ({guardianChildren.length})</span>
          </p>
          <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
            {guardianChildren.map((child) => {
              const isActive = activeChild?.id === child.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => {
                    selectChild(child);
                    closeMobile?.();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    isActive ? "bg-[#1C7D5A] text-white font-semibold" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <span className="truncate">{child.name}</span>
                  {isActive && <Check className="w-3.5 h-3.5 text-[#EAB33C] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className={`flex-1 overflow-y-auto px-4 py-6 custom-scrollbar space-y-6 ${user?.role === "teacher" ? "mt-2" : ""}`}>
        {sections.map((section, sIndex) => (
          <div key={sIndex}>
            <div className="flex items-center gap-3 px-3 mb-2.5">
              <span className="text-[11px] font-bold text-[#EAB33C] uppercase tracking-wider">{t(`sidebar.${section.title.toLowerCase().replace(/ /g, '_')}`, section.title)}</span>
              <div className="h-[1px] flex-1 bg-white/15" />
            </div>
            <div className="space-y-1">
              {section.links.map((link, index) => (
                <SidebarItem key={index} item={link} onNavigate={closeMobile} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Mobile Quick Actions & Sign Out Footer (replaces hidden mobile top navbar controls) */}
      <div className="md:hidden p-4 border-t border-white/10 bg-[#0d271d] mt-auto space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name || "User"}</p>
            <p className="text-[10px] text-emerald-200/70 uppercase tracking-wider truncate">
              {user?.role?.replace("_", " ")}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => i18n.changeLanguage(i18n.language === "en" ? "bn" : "en")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              title="Switch Language"
            >
              <Languages className="w-3.5 h-3.5 text-[#EAB33C]" />
              <span>{i18n.language === "en" ? "বাংলা" : "EN"}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer"
              title="Toggle Theme"
            >
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#EAB33C]" />}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            closeMobile?.();
            logout();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-200 bg-red-500/15 hover:bg-red-500/25 rounded-xl transition-all border border-red-400/20 cursor-pointer font-bangla"
        >
          <LogOut className="w-4 h-4" />
          <span>{t("navbar.sign_out", "লগআউট করুন")}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
