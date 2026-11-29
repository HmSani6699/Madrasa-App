import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getDashboardPathByRole } from "../../utils/roleRedirect";
import AppSplashLoader from "../../components/AppSplashLoader";

/**
 * Mobile app entry route: routes authenticated users straight to their role dashboard
 * and unauthenticated users to the mobile login screen.
 */
const AppEntry = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <AppSplashLoader />;
  }

  if (user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return <Navigate to="/login" replace />;
};

export default AppEntry;
