import { Sparkles, CheckCircle2, User, Phone } from "lucide-react";
import {
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  computeBoardingNetFee,
  computeTransportNetFee,
} from "./admissionUtils";

const AcademicStep = ({
  isBangla,
  formData,
  academicYearOptions,
  classes,
  allSections,
  summaryStats,
  onInputChange,
}) => {
  const positionValue =
    formData.position === "Existing" ? "Old" : formData.position || "New";

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Clean Academic Fields (matching Screen 4) */}
      <div className="space-y-3.5">
        {/* Academic Year */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "শিক্ষাবর্ষ" : "Academic Year"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <select
            value={formData.academicYear}
            onChange={(e) =>
              onInputChange(null, "academicYear", e.target.value)
            }
            className={`${FIELD_INPUT_CLASS} tabular-nums`}
          >
            {academicYearOptions.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        {/* Admission Date + Student Type */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "ভর্তির তারিখ" : "Admission Date"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={formData.admissionDate}
              onChange={(e) =>
                onInputChange(null, "admissionDate", e.target.value)
              }
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "শিক্ষার্থীর ধরন" : "Student Type"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <select
              value={positionValue}
              onChange={(e) => onInputChange(null, "position", e.target.value)}
              className={FIELD_INPUT_CLASS}
            >
              <option value="New">
                {isBangla ? "নতুন (New)" : "New"}
              </option>
              <option value="Old">
                {isBangla ? "পুরাতন (Old)" : "Old"}
              </option>
            </select>
          </div>
        </div>

        {/* Admission Examiner Name + Admission Test Result */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "ভর্তি পরীক্ষকের নাম" : "Examiner Name"}
            </label>
            <input
              type="text"
              value={formData.examinerName || ""}
              onChange={(e) =>
                onInputChange(null, "examinerName", e.target.value)
              }
              placeholder={
                isBangla ? "পরীক্ষকের নাম (ঐচ্ছিক)" : "Examiner name"
              }
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "ভর্তি পরীক্ষার ফলাফল" : "Test Result"}
            </label>
            <input
              type="text"
              value={formData.admissionTestResult || ""}
              onChange={(e) =>
                onInputChange(null, "admissionTestResult", e.target.value)
              }
              placeholder={
                isBangla ? "যেমন: উত্তীর্ণ / ৮৫%" : "e.g. Passed / 85%"
              }
              className={FIELD_INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      {/* Branded Live Summary Card */}
      <section className="rounded-2xl bg-gradient-to-br from-[#123628] via-[#154b37] to-[#1C7D5A] p-4 sm:p-5 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#EAB33C]/18 blur-2xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-[#FDE68A]">
              <Sparkles className="w-3 h-3" />
              {isBangla ? "ভর্তি সারসংক্ষেপ" : "Admission Summary"}
            </span>
            <span className="text-xs font-bold text-emerald-100 tabular-nums">
              {formData.academicYear} • {summaryStats.studentCount}{" "}
              {isBangla ? "জন" : "Student(s)"}
            </span>
          </div>

          {/* Student Breakdown */}
          <div className="space-y-1.5">
            {formData.students.map((stu, idx) => {
              const clsName =
                classes.find((c) => c._id === stu.class_id)?.name ||
                (isBangla ? "শ্রেণি অনির্বাচিত" : "No Class");
              const secName = allSections.find(
                (s) => s._id === stu.section_id
              )?.name;
              const feeSum = Object.values(stu.fees || {}).reduce(
                (a, b) => a + (Number(b) || 0),
                0
              );
              const facilitySum =
                computeBoardingNetFee(stu.boarding) +
                computeTransportNetFee(stu.transport);

              return (
                <div
                  key={stu.id || stu._id || idx}
                  className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB33C] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-extrabold truncate">
                        {stu.firstName?.trim() ||
                          (isBangla
                            ? `শিক্ষার্থী ${idx + 1}`
                            : `Student ${idx + 1}`)}
                      </p>
                      <p className="text-[10px] text-emerald-100/80 truncate">
                        {clsName}
                        {secName ? ` • ${secName}` : ""}
                        {stu.boarding?.enrolled ? " • বোর্ডিং" : ""}
                        {stu.transport?.required ? " • পরিবহন" : ""}
                      </p>
                    </div>
                  </div>
                  <span className="font-extrabold tabular-nums text-[#FDE68A] shrink-0">
                    ৳ {(feeSum + facilitySum).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Totals Grid */}
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
              <span className="text-[10px] text-emerald-100/80 block">
                {isBangla ? "ভর্তি/অন্যান্য ফি" : "Admission Fees"}
              </span>
              <span className="text-sm font-extrabold tabular-nums">
                ৳ {summaryStats.admissionFeesTotal.toLocaleString()}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
              <span className="text-[10px] text-emerald-100/80 block">
                {isBangla ? "মাসিক সুবিধা" : "Facilities"}
              </span>
              <span className="text-sm font-extrabold tabular-nums">
                ৳ {summaryStats.monthlyFacilitiesTotal.toLocaleString()}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#EAB33C]/20 border border-[#EAB33C]/45">
              <span className="text-[10px] text-[#FDE68A] block font-bold">
                {isBangla ? "মোট হিসাব" : "Grand Total"}
              </span>
              <span className="text-sm font-extrabold text-[#FDE68A] tabular-nums">
                ৳ {summaryStats.grandTotal.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Guardian Footer */}
          <div className="flex items-center justify-between text-[11px] text-emerald-100/90 pt-2 border-t border-white/15 gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <User className="w-3.5 h-3.5 text-[#EAB33C] shrink-0" />
              <strong className="truncate">
                {formData.guardian.fatherName || "---"}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums shrink-0 font-bold">
              <Phone className="w-3 h-3 text-[#EAB33C]" />
              {formData.guardian.contact || "---"}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AcademicStep;
