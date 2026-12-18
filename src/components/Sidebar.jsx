import { useState, useMemo, useRef } from "react";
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
  X,
  Sparkles,
  FileText,
  Video,
  Languages,
  Moon,
  Sun,
  Check,
  Users,
  Search
} from "lucide-react";
import { adminNavigation } from "../navigation/adminNavigation";
import { teacherNavigation } from "../navigation/teacherNavigation";
import { studentNavigation } from "../navigation/studentNavigation";
import { guardianNavigation } from "../navigation/guardianNavigation";
import { talimatNavigation } from "../navigation/talimatNavigation";
import { accountingNavigation } from "../navigation/accountingNavigation";
import { useTranslation } from "react-i18next";
import CopyableMadrasaId from "./CopyableMadrasaId";

const SidebarItem = ({ item, level = 0, onNavigate, forceExpand = false }) => {
  const [userToggled, setUserToggled] = useState(null);
  const location = useLocation();
  const { t } = useTranslation();
  const hasChildren = item.children && item.children.length > 0;

  // Helper to generate translation keys from English names
  const getTransKey = (name) => {
    const key = name.toLowerCase().replace(/ /g, "_").replace(/&/g, "").replace(/_+/g, "_");
    return `sidebar.${key}`;
  };

  const isChildActive = (children) => {
    if (!children) return false;
    return children.some(
      (child) => (child.path && location.pathname === child.path) || isChildActive(child.children)
    );
  };

  const activeChild = isChildActive(item.children);
  const expanded = forceExpand ? true : userToggled !== null ? userToggled : activeChild;

  if (hasChildren) {
    return (
      <div className="mb-0.5">
        <button
          type="button"
          onClick={() => setUserToggled(!expanded)}
          aria-expanded={expanded}
          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-all duration-200 group text-[13.5px] cursor-pointer active:scale-[0.98] ${
            activeChild
              ? "bg-white/10 font-semibold text-white border border-white/10 shadow-sm"
              : "text-white/80 hover:bg-white/[0.07] hover:text-white"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {item.icon ? (
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                  activeChild
                    ? "bg-[#1C7D5A] text-[#EAB33C] shadow-sm"
                    : "bg-white/[0.06] text-white/80 group-hover:bg-white/12 group-hover:text-white"
                }`}
              >
                <item.icon className="w-[17px] h-[17px]" />
              </div>
            ) : (
              <div className="w-8 shrink-0" />
            )}
            <span className="truncate font-medium">{t(getTransKey(item.name), item.name)}</span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-white/60 group-hover:text-white shrink-0 transition-transform duration-300 ${
              expanded ? "rotate-180 text-[#EAB33C]" : "rotate-0"
            }`}
          />
        </button>

        {/* Smooth CSS Grid Accordion */}
        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-out ${
            expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-1 ml-6 pl-2.5 border-l border-white/15 space-y-0.5 py-0.5">
              {item.children.map((child, index) => (
                <SidebarItem
                  key={child.path || child.name || index}
                  item={child}
                  level={level + 1}
                  onNavigate={onNavigate}
                  forceExpand={forceExpand}
                />
              ))}
            </div>
          </div>
        </div>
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
        `relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all duration-200 group text-[13.5px] active:scale-[0.98] ${
          isActive
            ? "bg-gradient-to-r from-[#1C7D5A] to-[#16684A] text-white font-semibold shadow-md shadow-black/20"
            : "text-white/80 hover:bg-white/[0.07] hover:text-white"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#EAB33C]" />
          )}
          {item.icon ? (
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                isActive
                  ? "bg-white/15 text-[#EAB33C] shadow-inner"
                  : "bg-white/[0.06] text-white/75 group-hover:bg-white/12 group-hover:text-white"
              }`}
            >
              <item.icon className="w-[17px] h-[17px]" />
            </div>
          ) : level > 0 ? (
            <div className="w-5 h-5 flex items-center justify-center shrink-0">
              <div
                className={`w-[6px] h-[6px] rounded-full transition-all duration-300 ${
                  isActive
                    ? "bg-[#EAB33C] scale-125 ring-4 ring-[#EAB33C]/20"
                    : "bg-white/35 group-hover:bg-[#EAB33C]"
                }`}
              />
            </div>
          ) : (
            <div className="w-8 shrink-0" />
          )}
          <span className="truncate font-medium">{t(getTransKey(item.name), item.name)}</span>
        </>
      )}
    </NavLink>
  );
};

const Sidebar = ({ isMobileOpen, closeMobile }) => {
  const { user, logout, currentMadrasa, guardianChildren, activeChild, selectChild } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const [searchQuery, setSearchQuery] = useState("");
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartRef = useRef(null);

  const handleCloseMobile = () => {
    setSearchQuery("");
    setDragOffset(0);
    setIsDragging(false);
    closeMobile?.();
  };

  const superAdminLinks = useMemo(
    () => [
      {
        title: "Main",
        links: [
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
          { name: "SMS Settings", path: "/super-admin/sms", icon: MessageSquare }
        ]
      },
      {
        title: "Settings",
        links: [{ name: "Settings", path: "/super-admin/settings", icon: Settings }]
      }
    ],
    []
  );

  const sections = useMemo(() => {
    switch (user?.role) {
      case "super_admin":
        return superAdminLinks;
      case "admin":
      case "mohtamim":
        return [
          { title: "Main", links: adminNavigation.slice(0, 1) },
          { title: "Academic", links: adminNavigation.slice(1, 10) },
          { title: "Management", links: adminNavigation.slice(10) }
        ];
      case "teacher":
        return [
          { title: "Main", links: teacherNavigation.slice(0, 1) },
          { title: "Academic", links: teacherNavigation.slice(1, 6) },
          { title: "Others", links: teacherNavigation.slice(6) }
        ];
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
  }, [user?.role, superAdminLinks]);

  // Filter sections & items when searching
  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;

    const getLabel = (name) => {
      const key = `sidebar.${name.toLowerCase().replace(/ /g, "_").replace(/&/g, "").replace(/_+/g, "_")}`;
      return `${name} ${t(key, name)}`.toLowerCase();
    };

    const filterItems = (items) =>
      items
        .map((item) => {
          const selfMatch = getLabel(item.name).includes(q);
          if (item.children?.length) {
            const matchedChildren = filterItems(item.children);
            if (selfMatch || matchedChildren.length > 0) {
              return {
                ...item,
                children: matchedChildren.length > 0 ? matchedChildren : item.children
              };
            }
            return null;
          }
          return selfMatch ? item : null;
        })
        .filter(Boolean);

    return sections
      .map((sec) => ({ ...sec, links: filterItems(sec.links) }))
      .filter((sec) => sec.links.length > 0);
  }, [sections, searchQuery, t]);

  // Swipe-left to close gesture handlers (mobile only)
  const handleTouchStart = (e) => {
    if (window.innerWidth >= 768 || !isMobileOpen) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  };

  const handleTouchMove = (e) => {
    if (!touchStartRef.current || window.innerWidth >= 768) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    // Only engage horizontal drag if it's clearly leftward and horizontal
    if (!isDragging && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2 && dx < 0) {
      setIsDragging(true);
    }

    if (isDragging || (dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.2)) {
      setDragOffset(Math.min(0, dx));
    }
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current) return;
    const elapsed = Math.max(1, Date.now() - touchStartRef.current.time);
    const velocity = Math.abs(dragOffset) / elapsed;

    if (dragOffset < -75 || (dragOffset < -30 && velocity > 0.45)) {
      handleCloseMobile();
    } else {
      setDragOffset(0);
      setIsDragging(false);
    }
    touchStartRef.current = null;
  };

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

  const userInitials = (user?.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      aria-label="Sidebar Navigation"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`
        fixed inset-y-0 left-0 z-50 w-[82vw] max-w-[300px] md:w-72
        bg-gradient-to-b from-[#0e2d21] via-[#123628] to-[#0b2319]
        text-white border-r border-white/10 flex flex-col
        rounded-r-3xl md:rounded-none
        md:translate-x-0 md:visible md:shadow-2xl
        ${isDragging ? "" : isMobileOpen ? "drawer-enter" : "drawer-exit"}
        ${
          isMobileOpen
            ? "translate-x-0 visible shadow-[16px_0_48px_rgba(0,0,0,0.4)]"
            : "-translate-x-full invisible shadow-[0_0_0_rgba(0,0,0,0)]"
        }
      `}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        ...(isDragging ? { transform: `translateX(${dragOffset}px)`, transition: "none" } : {})
      }}
    >
      {/* Modern Horizontal Brand Header */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-2.5 border-b border-white/10 bg-[#0a2118]/70 backdrop-blur-md rounded-tr-3xl md:rounded-none">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-2xl bg-white/10 ring-1 ring-[#EAB33C]/40 p-0.5 flex items-center justify-center shrink-0 shadow-md overflow-hidden">
            <img
              src={currentMadrasa?.logo || "/madrasa-sheba-logo.png"}
              alt={currentMadrasa?.name || "Madrasa Sheba"}
              className="w-full h-full rounded-[14px] object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-bold text-[15px] text-white tracking-tight leading-snug truncate">
              {user?.role === "super_admin" ? "মাদ্রাসা সেবা" : currentMadrasa?.name || "মাদ্রাসা সেবা"}
            </h1>
            {user?.role === "super_admin" ? (
              <span className="inline-block text-[11px] font-semibold text-[#EAB33C] tracking-wide mt-0.5">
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
          type="button"
          onClick={handleCloseMobile}
          aria-label="Close menu"
          className="md:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-all active:scale-90 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Menu Search */}
      <div className="px-3.5 pt-3 pb-1">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={i18n.language === "en" ? "Search menu..." : "মেনু খুঁজুন..."}
            className="w-full pl-8 pr-7 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.1] focus:bg-white/[0.12] border border-white/10 focus:border-[#EAB33C]/50 text-xs text-white placeholder:text-white/45 outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 p-0.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Guardian Child Switcher on Mobile (since top navbar is hidden on mobile) */}
      {user?.role === "guardian" && guardianChildren?.length > 1 && (
        <div className="md:hidden mx-3.5 mt-2 p-2.5 rounded-2xl border border-white/10 bg-white/[0.05]">
          <p className="text-[10px] font-bold text-[#EAB33C] uppercase tracking-wider mb-1.5 flex items-center gap-1.5 px-1">
            <Users className="w-3.5 h-3.5" />
            <span>সন্তান পরিবর্তন ({guardianChildren.length})</span>
          </p>
          <div className="space-y-1 max-h-28 overflow-y-auto sidebar-scrollbar">
            {guardianChildren.map((child) => {
              const isActive = activeChild?.id === child.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => {
                    selectChild(child);
                    handleCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs transition-all cursor-pointer active:scale-[0.98] ${
                    isActive
                      ? "bg-[#1C7D5A] text-white font-semibold shadow-sm"
                      : "text-white/80 hover:bg-white/10"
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

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-3.5 sidebar-scrollbar space-y-5">
        {filteredSections.length > 0 ? (
          filteredSections.map((section, sIndex) => (
            <div key={section.title || sIndex}>
              <div className="flex items-center gap-2.5 px-2.5 mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#EAB33C]/80" />
                <span className="text-[10.5px] font-bold text-[#EAB33C] uppercase tracking-wider">
                  {t(`sidebar.${section.title.toLowerCase().replace(/ /g, "_")}`, section.title)}
                </span>
                <div className="h-[1px] flex-1 bg-white/10" />
              </div>
              <div className="space-y-0.5">
                {section.links.map((link, index) => (
                  <SidebarItem
                    key={link.path || link.name || index}
                    item={link}
                    onNavigate={handleCloseMobile}
                    forceExpand={Boolean(searchQuery.trim())}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 px-4">
            <p className="text-xs text-white/50 font-bangla">
              {i18n.language === "en" ? "No menu items found" : "কোনো মেনু পাওয়া যায়নি"}
            </p>
          </div>
        )}
      </nav>

      {/* Mobile Profile & Quick Actions Footer */}
      <div className="md:hidden p-3 m-3 mt-1 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1C7D5A] to-[#0f5139] ring-1 ring-[#EAB33C]/40 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user?.name || "User"}</p>
              <p className="text-[10px] text-emerald-200/70 uppercase tracking-wider truncate">
                {user?.role?.replace("_", " ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => i18n.changeLanguage(i18n.language === "en" ? "bn" : "en")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 text-white text-[11px] font-semibold transition-all cursor-pointer"
              title="Switch Language"
            >
              <Languages className="w-3.5 h-3.5 text-[#EAB33C]" />
              <span>{i18n.language === "en" ? "বাংলা" : "EN"}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 text-white transition-all cursor-pointer"
              title="Toggle Theme"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-[#EAB33C]" />
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            handleCloseMobile();
            logout();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-red-200 bg-red-500/15 hover:bg-red-500/25 active:scale-[0.98] rounded-xl transition-all border border-red-400/20 cursor-pointer font-bangla"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t("navbar.sign_out", "লগআউট করুন")}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
