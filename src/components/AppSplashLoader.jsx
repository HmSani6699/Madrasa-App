import { Loader2 } from "lucide-react";

/**
 * Branded splash/loading view shown while checking persisted auth state on startup.
 */
const AppSplashLoader = ({ message = "লোড হচ্ছে..." }) => {
  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#022c22] via-[#0c3528] to-[#123628] flex flex-col items-center justify-center p-6 text-white select-none">
      <div className="flex flex-col items-center gap-6 animate-in fade-in duration-300">
        <img
          src="/whitelogo.png"
          alt="Madrasa Sheba"
          className="h-14 sm:h-16 w-auto object-contain drop-shadow-md"
        />
        <div className="flex items-center gap-2.5 text-emerald-100/90 text-sm font-medium font-bangla">
          <Loader2 className="w-4 h-4 animate-spin text-[#EAB33C]" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
};

export default AppSplashLoader;
