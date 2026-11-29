import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { User, Lock, ArrowRight, Loader2, Eye, EyeOff, AlertCircle, Globe } from "lucide-react";
import { getDashboardPathByRole } from "../../utils/roleRedirect";

const Login = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // If user is already signed in, go straight to their role dashboard
  if (user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { identifier, password } = formData;
      const userData = await login(identifier.trim(), password);
      const redirectPath = getDashboardPathByRole(userData?.role);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "লগইন ব্যর্থ হয়েছে। আপনার ইমেইল/মোবাইল নম্বর ও পাসওয়ার্ড যাচাই করুন।"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-xl shadow-emerald-950/10 border border-emerald-950/5">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-[#123628] mb-1 font-bangla">
          স্বাগতম! লগইন করুন
        </h1>
        <p className="text-sm text-slate-500 font-bangla">
          আপনার মাদ্রাসা, শিক্ষক, অভিভাবক বা শিক্ষার্থী অ্যাকাউন্ট দিয়ে প্রবেশ করুন
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5 font-bangla">
            ইমেইল অথবা মোবাইল নম্বর
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              required
              autoComplete="username"
              className="w-full pl-11 pr-4 py-3.5 text-base rounded-2xl border border-slate-200 focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/20 outline-none transition-all bg-slate-50/70 text-slate-800"
              placeholder="Email অথবা 01XXXXXXXXX"
              value={formData.identifier}
              onChange={(e) =>
                setFormData({ ...formData, identifier: e.target.value })
              }
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5 font-bangla">
            পাসওয়ার্ড
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              className="w-full pl-11 pr-12 py-3.5 text-base rounded-2xl border border-slate-200 focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/20 outline-none transition-all bg-slate-50/70 text-slate-800"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 text-red-700 text-sm rounded-2xl border border-red-200/80 flex items-start gap-2.5 font-bangla">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#1C7D5A] hover:bg-[#123628] active:scale-[0.99] text-white font-semibold py-3.5 px-6 rounded-2xl transition-all shadow-lg shadow-[#1C7D5A]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed font-bangla text-base"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>লগইন হচ্ছে...</span>
            </>
          ) : (
            <>
              <span>লগইন করুন</span>
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col items-center gap-2.5 text-center text-sm text-slate-500 font-bangla">
        <div>
          নতুন মাদ্রাসা যুক্ত করতে চান?{" "}
          <Link to="/free-demo" className="text-[#1C7D5A] font-semibold hover:underline">
            ফ্রি ডেমো নিন
          </Link>
        </div>
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#1C7D5A] font-medium transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>ওয়েবসাইট ভিজিট করুন</span>
        </Link>
      </div>
    </div>
  );
};

export default Login;
