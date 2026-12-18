import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Check } from "lucide-react";
import AcademicPageHeader from "./AcademicPageHeader";
import ClassSubjectAssign from "../ClassSubjectAssign";
import ClassList from "../ClassList";
import SectionList from "../SectionList";
import SubjectTypeList from "../SubjectTypeList";

const SETUP_STEPS = [
  { num: 1, key: "assigned", title: "তৈরিকৃত ক্লাস" },
  { num: 2, key: "class", title: "ক্লাস" },
  { num: 3, key: "section", title: "সেকশন" },
  { num: 4, key: "subject", title: "বিষয়" },
];

const ClassSetupPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeKey = useMemo(() => {
    const param = searchParams.get("tab");
    return SETUP_STEPS.some((s) => s.key === param) ? param : "assigned";
  }, [searchParams]);

  const currentStep = useMemo(
    () => SETUP_STEPS.find((s) => s.key === activeKey) || SETUP_STEPS[0],
    [activeKey]
  );

  const goToStep = (key) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", key);
    setSearchParams(next, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const progressPercent = `${(currentStep.num / SETUP_STEPS.length) * 100}%`;

  const renderActiveContent = () => {
    switch (activeKey) {
      case "class":
        return <ClassList key="class" embedded />;
      case "section":
        return <SectionList key="section" embedded />;
      case "subject":
        return <SubjectTypeList key="subject" embedded />;
      case "assigned":
      default:
        return <ClassSubjectAssign key="assigned" embedded />;
    }
  };

  return (
    <div className="animate-in fade-in duration-500 space-y-4 min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 rounded-none md:rounded-3xl overflow-x-hidden px-4 sm:px-6 pb-8 font-bangla">
      <AcademicPageHeader title="ক্লাস তৈরি" showTabs={false} />

      {/* 4-Step Horizontal Progress Track (matches CreateAdmission.jsx) */}
      <div className="px-1 sm:px-2 pt-1 pb-2">
        {/* Step Labels */}
        <div className="grid grid-cols-4 text-center mb-2 gap-1">
          {SETUP_STEPS.map((step) => {
            const isCurrent = currentStep.num === step.num;
            const isPassed = currentStep.num > step.num;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => goToStep(step.key)}
                className={`text-[11px] sm:text-sm transition-colors cursor-pointer select-none py-0.5 leading-tight truncate ${
                  isCurrent
                    ? "font-extrabold text-[#123628] dark:text-emerald-300"
                    : isPassed
                      ? "font-bold text-[#1C7D5A] dark:text-emerald-400"
                      : "font-semibold text-fg-muted"
                }`}
              >
                {step.title}
              </button>
            );
          })}
        </div>

        {/* Continuous Progress Bar + Checkmark Dots */}
        <div className="relative h-5 flex items-center">
          <div className="w-full h-2 rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#123628] to-[#1C7D5A] transition-all duration-300"
              style={{ width: progressPercent }}
            />
          </div>

          <div className="absolute inset-0 grid grid-cols-4 items-center pointer-events-none">
            {SETUP_STEPS.map((step) => {
              const isCurrent = currentStep.num === step.num;
              const isDone = currentStep.num > step.num;
              const highlighted = isCurrent || isDone;
              return (
                <div key={step.key} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => goToStep(step.key)}
                    aria-label={step.title}
                    className={`pointer-events-auto w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                      isCurrent
                        ? "bg-[#1C7D5A] text-white ring-3 ring-[#EAB33C]/45 scale-110"
                        : isDone
                          ? "bg-[#123628] text-white"
                          : "bg-white dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600 text-transparent"
                    }`}
                  >
                    {highlighted && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Step Content */}
      {renderActiveContent()}
    </div>
  );
};

export default ClassSetupPage;
