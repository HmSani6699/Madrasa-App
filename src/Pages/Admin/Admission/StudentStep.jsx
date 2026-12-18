import {
  Camera,
  X,
  Plus,
  Trash2,
  Check,
  Bus,
  Utensils,
  Wallet,
} from "lucide-react";
import { MEAL_PLANS, formatCurrency } from "../Boarding/boardingConstants";
import {
  BLOOD_GROUPS,
  DEFAULT_TRANSPORT,
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  computeBoardingNetFee,
  computeTransportNetFee,
  isBoardingFeeName,
} from "./admissionUtils";

const BrandSwitch = ({ checked, onChange, ariaLabel }) => (
  <label className="relative inline-flex items-center cursor-pointer shrink-0">
    <input
      type="checkbox"
      aria-label={ariaLabel}
      className="sr-only peer"
      checked={Boolean(checked)}
      onChange={(e) => onChange(e.target.checked)}
    />
    <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-[#1C7D5A] transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:w-4 after:h-4 after:bg-white after:rounded-full after:shadow-xs after:transition-transform peer-checked:after:translate-x-[18px]" />
  </label>
);

const StudentStep = ({
  isBangla,
  isEdit,
  students,
  activeStudentIdx,
  setActiveStudentIdx,
  currentStudent,
  classes,
  currentStudentSections,
  feeTypes,
  transportRoutes,
  isStudentComplete,
  onStudentChange,
  onImageUpload,
  onAddStudent,
  onRemoveStudent,
  onBoardingPreset,
  onBoardingPlanChange,
  onTransportToggle,
  onTransportRouteSelect,
  onTransportStopSelect,
}) => {
  if (!currentStudent) return null;

  const studentFeesTotal = Object.values(currentStudent.fees || {}).reduce(
    (sum, val) => sum + (Number(val) || 0),
    0
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Multi-student switcher rail (shown when 2+ students) */}
      {students.length > 1 && (
        <div className="bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-1.5 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {students.map((stu, idx) => {
            const isActive = idx === activeStudentIdx;
            const done = isStudentComplete(stu);
            return (
              <div key={stu.id || stu._id || idx} className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveStudentIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-xs"
                      : "bg-slate-100/80 dark:bg-slate-900/60 text-fg-muted hover:text-fg-main"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : done
                          ? "bg-[#1C7D5A]/15 text-[#1C7D5A] dark:text-emerald-300"
                          : "bg-slate-200 dark:bg-slate-700 text-fg-muted"
                    }`}
                  >
                    {done ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                  </span>
                  <span className="max-w-[110px] truncate">
                    {stu.firstName?.trim() ||
                      (isBangla ? `শিক্ষার্থী ${idx + 1}` : `Student ${idx + 1}`)}
                  </span>
                </button>
              </div>
            );
          })}

          {!isEdit && (
            <button
              type="button"
              onClick={onAddStudent}
              className="px-2.5 py-1.5 rounded-xl border border-dashed border-[#1C7D5A]/50 bg-[#1C7D5A]/8 hover:bg-[#1C7D5A]/15 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBangla ? "যোগ করুন" : "Add"}</span>
            </button>
          )}
        </div>
      )}

      {/* Profile Picture Row (matching clean template) */}
      <div className="flex items-center justify-between gap-3 pt-1 pb-2">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <label className="block cursor-pointer group">
              {currentStudent.photo ? (
                <img
                  src={currentStudent.photo}
                  alt="Student"
                  className="w-20 h-20 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:text-[#1C7D5A] transition-colors">
                  <Camera className="w-7 h-7 stroke-[1.75]" />
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  onImageUpload(
                    e.target.files?.[0],
                    "student",
                    "photo",
                    activeStudentIdx
                  )
                }
              />
            </label>

            {currentStudent.photo && (
              <button
                type="button"
                onClick={() => onStudentChange(activeStudentIdx, "photo", "")}
                aria-label="Remove photo"
                className="absolute -top-0.5 -right-0.5 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-sm cursor-pointer hover:bg-rose-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-all">
              <span>
                {currentStudent.photo
                  ? isBangla
                    ? "ছবি পরিবর্তন করুন"
                    : "Change Picture"
                  : isBangla
                    ? "ছবি আপলোড করুন"
                    : "Upload Photo"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  onImageUpload(
                    e.target.files?.[0],
                    "student",
                    "photo",
                    activeStudentIdx
                  )
                }
              />
            </label>
            <div className="flex items-center gap-2 pl-1">
              <span className="text-[10px] font-mono font-bold text-[#1C7D5A] dark:text-emerald-300">
                ID: {currentStudent.student_id || "NEW"}
              </span>
              {students.length > 1 && (
                <span className="text-[11px] font-semibold text-slate-500">
                  • {isBangla
                    ? `শিক্ষার্থী ${activeStudentIdx + 1}/${students.length}`
                    : `Student ${activeStudentIdx + 1}/${students.length}`}
                </span>
              )}
            </div>
          </div>
        </div>

        {students.length > 1 && !isEdit && (
          <button
            type="button"
            onClick={() => onRemoveStudent(activeStudentIdx)}
            title={isBangla ? "এই শিক্ষার্থী বাদ দিন" : "Remove student"}
            className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isBangla ? "বাদ দিন" : "Remove"}
            </span>
          </button>
        )}
      </div>

      {/* Primary Student Fields */}
      <div className="space-y-4">
        {/* Full Name */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "পূর্ণ নাম" : "Full Name"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={currentStudent.firstName}
            onChange={(e) =>
              onStudentChange(activeStudentIdx, "firstName", e.target.value)
            }
            placeholder={
              isBangla ? "শিক্ষার্থীর পূর্ণ নাম লিখুন" : "Enter full name"
            }
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Date of Birth */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "জন্ম তারিখ" : "Date of Birth"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            value={currentStudent.dateOfBirth}
            onChange={(e) =>
              onStudentChange(activeStudentIdx, "dateOfBirth", e.target.value)
            }
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Gender Radio Buttons (matching clean template with brand color) */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "লিঙ্গ" : "Gender"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <div className="flex items-center gap-6 py-1">
            {[
              { value: "Male", label: isBangla ? "ছাত্র (Male)" : "Male" },
              { value: "Female", label: isBangla ? "ছাত্রী (Female)" : "Female" },
            ].map((opt) => {
              const selected = currentStudent.gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    onStudentChange(activeStudentIdx, "gender", opt.value)
                  }
                  className="inline-flex items-center gap-2 cursor-pointer group"
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                      selected
                        ? "border-[#1C7D5A]"
                        : "border-slate-300 dark:border-slate-600 group-hover:border-[#1C7D5A]/60"
                    }`}
                  >
                    {selected && (
                      <span className="w-2 h-2 rounded-full bg-[#1C7D5A]" />
                    )}
                  </span>
                  <span
                    className={`text-sm font-semibold transition-colors ${
                      selected
                        ? "text-[#1C7D5A] dark:text-emerald-300"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Blood Group */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "রক্তের গ্রুপ" : "Blood Group"}
          </label>
          <select
            value={currentStudent.bloodGroup || ""}
            onChange={(e) =>
              onStudentChange(activeStudentIdx, "bloodGroup", e.target.value)
            }
            className={FIELD_INPUT_CLASS}
          >
            <option value="">
              {isBangla ? "নির্বাচন করুন (ঐচ্ছিক)" : "Select blood group (Optional)"}
            </option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>

        {/* Class & Section Row */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "ভর্তিকৃত শ্রেণি" : "Admitted Class"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <select
              value={currentStudent.class_id || ""}
              onChange={(e) =>
                onStudentChange(activeStudentIdx, "class_id", e.target.value)
              }
              className={FIELD_INPUT_CLASS}
            >
              <option value="">
                {isBangla ? "শ্রেণি নির্বাচন" : "Select class"}
              </option>
              {classes.map((cls) => (
                <option key={cls._id} value={cls._id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "শাখা / সেকশন" : "Section"}
            </label>
            <select
              value={currentStudent.section_id || ""}
              disabled={!currentStudent.class_id || currentStudentSections.length === 0}
              onChange={(e) =>
                onStudentChange(activeStudentIdx, "section_id", e.target.value)
              }
              className={`${FIELD_INPUT_CLASS} disabled:opacity-60`}
            >
              <option value="">
                {!currentStudent.class_id
                  ? isBangla
                    ? "আগে শ্রেণি দিন"
                    : "Select class first"
                  : currentStudentSections.length === 0
                    ? isBangla
                      ? "শাখা নেই"
                      : "No sections"
                    : isBangla
                      ? "শাখা নির্বাচন"
                      : "Select section"}
              </option>
              {currentStudentSections.map((sec) => (
                <option key={sec._id} value={sec._id}>
                  {sec.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Fee Setup Section (2-column toggle + input grid matching template) */}
      {feeTypes?.length > 0 && (
        <section className="pt-2 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#1C7D5A]" />
              <h3 className="text-xs sm:text-sm font-extrabold text-fg-main">
                {isBangla ? "ফি সেটআপ" : "Fee Setup"}
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
              ৳ {studentFeesTotal.toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {feeTypes.map((type, idx) => {
              const isChecked = currentStudent.fees?.[type.name] !== undefined;
              return (
                <div key={type._id || idx} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-fg-main/85 dark:text-slate-300 truncate">
                      {type?.name}
                    </span>
                    <BrandSwitch
                      checked={isChecked}
                      ariaLabel={type?.name}
                      onChange={(checked) => {
                        const nextFees = { ...(currentStudent.fees || {}) };
                        if (checked) {
                          nextFees[type.name] = "0";
                          if (
                            isBoardingFeeName(type.name) &&
                            !currentStudent.boarding?.enrolled
                          ) {
                            onBoardingPreset(activeStudentIdx, "Residential");
                          }
                        } else {
                          delete nextFees[type.name];
                        }
                        onStudentChange(activeStudentIdx, "fees", nextFees);
                      }}
                    />
                  </div>

                  <div className="relative">
                    <span
                      className={`absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold ${
                        isChecked ? "text-[#1C7D5A]" : "text-fg-muted/40"
                      }`}
                    >
                      ৳
                    </span>
                    <input
                      type="number"
                      min={0}
                      disabled={!isChecked}
                      value={isChecked ? currentStudent.fees[type.name] : ""}
                      placeholder="0"
                      onChange={(e) => {
                        const val = e.target.value;
                        const nextFees = { ...(currentStudent.fees || {}) };
                        nextFees[type.name] = val;
                        onStudentChange(activeStudentIdx, "fees", nextFees);

                        if (
                          isBoardingFeeName(type.name) &&
                          currentStudent.boarding?.enrolled &&
                          currentStudent.boarding?.residential_type !== "Lillah"
                        ) {
                          onStudentChange(
                            activeStudentIdx,
                            "monthly_fee",
                            Number(val) || 0,
                            "boarding"
                          );
                        }
                      }}
                      className={`${FIELD_INPUT_CLASS} h-10 pl-7 tabular-nums font-bold ${
                        !isChecked ? "opacity-55 cursor-not-allowed" : ""
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Boarding & Residential Setup (Clean Toggle + Expandable) */}
      <section className="pt-2 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Utensils className="w-4 h-4 text-[#1C7D5A] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-fg-main truncate">
                {isBangla ? "আবাসিক / বোর্ডিং সেটআপ" : "Boarding Setup"}
              </h3>
            </div>
            {currentStudent.boarding?.enrolled && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 tabular-nums shrink-0">
                {formatCurrency(computeBoardingNetFee(currentStudent.boarding))}/মাস
              </span>
            )}
          </div>

          <BrandSwitch
            checked={Boolean(currentStudent.boarding?.enrolled)}
            ariaLabel={isBangla ? "বোর্ডিং চালু করুন" : "Toggle Boarding"}
            onChange={(checked) =>
              onBoardingPreset(activeStudentIdx, checked ? "Residential" : "none")
            }
          />
        </div>

        {currentStudent.boarding?.enrolled && (
          <div className="space-y-3 pt-1 animate-in fade-in duration-150">
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "Residential", label: "আবাসিক" },
                { key: "Lillah", label: "লিল্লাহ (ফ্রি)" },
                { key: "Non-Residential", label: "অনাবাসিক মিল" },
              ].map((opt) => {
                const active =
                  currentStudent.boarding?.residential_type === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onBoardingPreset(activeStudentIdx, opt.key)}
                    className={`h-9 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                      active
                        ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                        : "bg-white dark:bg-slate-800 text-fg-main border-slate-200/80 dark:border-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={FIELD_LABEL_CLASS}>মিল প্যাকেজ</label>
                <select
                  value={currentStudent.boarding?.meal_plan_id || "full_3_meals"}
                  onChange={(e) =>
                    onBoardingPlanChange(activeStudentIdx, e.target.value)
                  }
                  className={FIELD_INPUT_CLASS}
                >
                  {MEAL_PLANS.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={FIELD_LABEL_CLASS}>বিলিং মোড</label>
                <select
                  value={currentStudent.boarding?.billing_mode || "Fixed"}
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "billing_mode",
                      e.target.value,
                      "boarding"
                    )
                  }
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="Fixed">ফিক্সড মাসিক ফি</option>
                  <option value="MealRate">মিল-রেট অনুযায়ী</option>
                </select>
              </div>

              <div>
                <label className={FIELD_LABEL_CLASS}>মাসিক ফি (৳)</label>
                <input
                  type="number"
                  min={0}
                  disabled={currentStudent.boarding?.residential_type === "Lillah"}
                  value={currentStudent.boarding?.monthly_fee ?? 0}
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "monthly_fee",
                      Number(e.target.value) || 0,
                      "boarding"
                    )
                  }
                  className={`${FIELD_INPUT_CLASS} tabular-nums disabled:opacity-55`}
                />
              </div>

              <div>
                <label className={FIELD_LABEL_CLASS}>ছাড় / Waiver (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={currentStudent.boarding?.residential_type === "Lillah"}
                  value={currentStudent.boarding?.waiver_percent ?? 0}
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "waiver_percent",
                      Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      "boarding"
                    )
                  }
                  className={`${FIELD_INPUT_CLASS} tabular-nums disabled:opacity-55`}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Transport / Vehicle Setup (matching template) */}
      <section className="pt-2 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bus className="w-4 h-4 text-[#1C7D5A] shrink-0" />
            <h3 className="text-xs sm:text-sm font-extrabold text-fg-main truncate">
              {isBangla ? "ট্রান্সপোর্ট / গাড়ি সেটআপ" : "Transport Setup"}
            </h3>
            {currentStudent.transport?.required && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 tabular-nums shrink-0">
                {formatCurrency(computeTransportNetFee(currentStudent.transport))}/মাস
              </span>
            )}
          </div>

          <BrandSwitch
            checked={Boolean(currentStudent.transport?.required)}
            ariaLabel={isBangla ? "ট্রান্সপোর্ট চালু করুন" : "Toggle Transport"}
            onChange={onTransportToggle}
          />
        </div>

        {currentStudent.transport?.required && (
          <div className="space-y-3 pt-1 animate-in fade-in duration-150">
            {/* Route Select */}
            <div>
              <label className={FIELD_LABEL_CLASS}>
                {isBangla ? "রুট নির্বাচন" : "Select Route"}
              </label>
              {transportRoutes.length > 0 ? (
                <select
                  value={currentStudent.transport?.route_id || ""}
                  onChange={(e) => onTransportRouteSelect(e.target.value)}
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="">
                    {isBangla ? "রুট বেছে নিন" : "Choose a route"}
                  </option>
                  {transportRoutes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.route_name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={currentStudent.transport?.route || ""}
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "route",
                      e.target.value,
                      "transport"
                    )
                  }
                  placeholder={isBangla ? "রুটের নাম লিখুন" : "Enter route name"}
                  className={FIELD_INPUT_CLASS}
                />
              )}
            </div>

            {/* Stoppage + Trip Type 2-column row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={FIELD_LABEL_CLASS}>
                  {isBangla ? "স্টপেজ" : "Stoppage"}
                </label>
                {(() => {
                  const matchedRoute = transportRoutes.find(
                    (r) => r._id === currentStudent.transport?.route_id
                  );
                  if (matchedRoute?.stops?.length > 0) {
                    return (
                      <select
                        value={currentStudent.transport?.stoppage || ""}
                        onChange={(e) =>
                          onTransportStopSelect(matchedRoute, e.target.value)
                        }
                        className={FIELD_INPUT_CLASS}
                      >
                        <option value="">
                          {isBangla ? "স্টপেজ বেছে নিন" : "Select stop"}
                        </option>
                        {matchedRoute.stops.map((s, sIdx) => (
                          <option key={sIdx} value={s.stop_name}>
                            {s.stop_name} ({formatCurrency(s.monthly_fee)})
                          </option>
                        ))}
                      </select>
                    );
                  }
                  return (
                    <input
                      type="text"
                      value={currentStudent.transport?.stoppage || ""}
                      onChange={(e) =>
                        onStudentChange(
                          activeStudentIdx,
                          "stoppage",
                          e.target.value,
                          "transport"
                        )
                      }
                      placeholder={isBangla ? "স্টপেজের নাম" : "Stop name"}
                      className={FIELD_INPUT_CLASS}
                    />
                  );
                })()}
              </div>

              <div>
                <label className={FIELD_LABEL_CLASS}>
                  {isBangla ? "ট্রিপের ধরন" : "Trip Type"}
                </label>
                <select
                  value={currentStudent.transport?.trip_type || "Both"}
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "trip_type",
                      e.target.value,
                      "transport"
                    )
                  }
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="Both">আসা + যাওয়া</option>
                  <option value="Pickup">শুধু আসা</option>
                  <option value="Drop">শুধু যাওয়া</option>
                </select>
              </div>
            </div>

            {/* Monthly Transport Fee + Waiver */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={FIELD_LABEL_CLASS}>
                  {isBangla ? "মাসিক পরিবহন ফি (৳)" : "Monthly Fee (৳)"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={
                    currentStudent.transport?.monthly_fee ??
                    DEFAULT_TRANSPORT.monthly_fee
                  }
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "monthly_fee",
                      Number(e.target.value) || 0,
                      "transport"
                    )
                  }
                  className={`${FIELD_INPUT_CLASS} tabular-nums font-bold`}
                />
              </div>

              <div>
                <label className={FIELD_LABEL_CLASS}>
                  {isBangla ? "ছাড় / Waiver (%)" : "Waiver (%)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={currentStudent.transport?.waiver_percent ?? 0}
                  onChange={(e) =>
                    onStudentChange(
                      activeStudentIdx,
                      "waiver_percent",
                      Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      "transport"
                    )
                  }
                  className={`${FIELD_INPUT_CLASS} tabular-nums font-bold`}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Remarks / Note */}
      <div className="pt-1">
        <label className={FIELD_LABEL_CLASS}>
          {isBangla ? "মন্তব্য / নোট" : "Remarks / Note"}
        </label>
        <textarea
          rows={3}
          value={currentStudent.note}
          onChange={(e) =>
            onStudentChange(activeStudentIdx, "note", e.target.value)
          }
          placeholder={
            isBangla
              ? "শিক্ষার্থী সম্পর্কে বিশেষ কোনো তথ্য থাকলে লিখুন..."
              : "Any special notes about the student..."
          }
          className="w-full p-3.5 bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-[6px] text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15 resize-none transition-all"
        />
      </div>

      {/* Add More Students pill button (right-aligned, matching template) */}
      {!isEdit && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onAddStudent}
            className="px-4 py-2 rounded-full bg-[#1C7D5A]/10 hover:bg-[#1C7D5A] text-[#1C7D5A] hover:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {isBangla ? "আরো ছাত্র ছাত্রী যুক্ত করুন" : "Add More Student"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default StudentStep;
