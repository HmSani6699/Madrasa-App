const ROLE_DASHBOARD_PATHS = {
  super_admin: "/super-admin",
  admin: "/admin",
  mohtamim: "/admin",
  teacher: "/teacher",
  talimat: "/talimat",
  accountant: "/accounting",
  student: "/student/dashboard",
  guardian: "/guardian/dashboard",
  staff: "/staff",
};

/**
 * Returns the default dashboard path for a given user role.
 * Falls back to "/login" if the role is missing or unknown.
 */
export const getDashboardPathByRole = (role) => {
  return ROLE_DASHBOARD_PATHS[role] || "/login";
};

export default ROLE_DASHBOARD_PATHS;
