import { Outlet } from "react-router-dom";

const AuthLayout = () => {
  return (
    <div
      className="min-h-screen w-full flex flex-col bg-[#f8fafc] relative overflow-x-hidden"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      {/* Top Native Emerald Header */}
      <div className="bg-gradient-to-br from-[#022c22] via-[#0d3b2b] to-[#123628] pt-10 pb-16 px-6 text-center relative overflow-hidden shrink-0">
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-[#EAB33C]/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center">
          <img
            src="/whitelogo.png"
            alt="Madrasa Sheba"
            className="h-12 sm:h-14 w-auto object-contain mb-3 drop-shadow"
          />
          <p className="text-emerald-100/85 text-xs sm:text-sm font-medium font-bangla">
            আধুনিক মাদ্রাসা ব্যবস্থাপনা মোবাইল অ্যাপ
          </p>
        </div>
      </div>

      {/* Main Auth Card Container overlapping header */}
      <div className="flex-1 flex flex-col items-center px-4 -mt-8 pb-8 relative z-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
