import {
  Search,
  X,
  UserPlus,
  UserCheck,
  Users,
  Upload,
  Camera,
  Check,
  Phone,
  MapPin,
} from "lucide-react";
import {
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  getInitials,
} from "./admissionUtils";

const GuardianStep = ({
  isBangla,
  isEdit,
  guardianMode,
  setGuardianMode,
  guardianSearchTerm,
  setGuardianSearchTerm,
  filteredGuardians,
  totalGuardiansCount,
  guardian,
  guardianId,
  showGuardianDocs,
  setShowGuardianDocs,
  onSelectGuardian,
  onClearGuardian,
  onInputChange,
  onImageUpload,
}) => {
  const showSearchView = !isEdit && guardianMode === "search";

  if (showSearchView) {
    return (
      <div className="space-y-3.5 animate-in fade-in duration-200">
        {/* Search Bar + New Guardian Button Row (matching Screen 2) */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#1C7D5A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={guardianSearchTerm}
              onChange={(e) => setGuardianSearchTerm(e.target.value)}
              placeholder={
                isBangla
                  ? "নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
                  : "Search by name or phone..."
              }
              className="w-full h-11 pl-10 pr-8 bg-white dark:bg-slate-800/95 border border-slate-200/80 dark:border-slate-700 rounded-xl text-sm font-semibold text-fg-main placeholder:text-fg-muted/50 shadow-[0_1px_2px_rgba(18,54,40,0.04)] outline-none focus:border-[#1C7D5A] transition-all"
            />
            {guardianSearchTerm && (
              <button
                type="button"
                onClick={() => setGuardianSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-fg-muted flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (guardianId) onClearGuardian();
              setGuardianMode("form");
            }}
            className="h-11 px-3.5 rounded-xl bg-[#123628] hover:bg-[#1C7D5A] text-white text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0 active:scale-95 transition-all"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isBangla ? "নতুন অভিভাবক" : "New Guardian"}</span>
          </button>
        </div>

        {/* Selected Guardian Mini Indicator if already chosen */}
        {guardianId && (
          <div className="rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4 text-[#EAB33C]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-[#FDE68A] leading-tight">
                  {isBangla ? "নির্বাচিত অভিভাবক" : "Selected Guardian"}
                </p>
                <p className="text-xs font-extrabold truncate">
                  {guardian.fatherName} • {guardian.contact}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuardianMode("form")}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer shrink-0"
            >
              {isBangla ? "তথ্য দেখুন" : "View"}
            </button>
          </div>
        )}

        {/* Existing Guardian Cards List (matching Screen 2) */}
        <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-0.5">
          {filteredGuardians.length > 0 ? (
            filteredGuardians.map((g) => {
              const isSelected = guardianId === g._id;
              const avatar = g.fatherPhoto || g.motherPhoto;
              return (
                <div
                  key={g._id}
                  className={`rounded-2xl bg-white dark:bg-slate-800/95 border p-2.5 sm:p-3 shadow-[0_1px_4px_rgba(18,54,40,0.05)] flex items-center justify-between gap-3 transition-all ${
                    isSelected
                      ? "border-[#1C7D5A] ring-2 ring-[#1C7D5A]/15"
                      : "border-slate-200/80 dark:border-slate-700 hover:border-[#1C7D5A]/45"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={g.fatherName || "Guardian"}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] dark:text-emerald-300 font-extrabold text-sm flex items-center justify-center shrink-0">
                        {getInitials(g.fatherName, "G")}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-extrabold text-fg-main truncate leading-snug">
                        {g.fatherName || "N/A"}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-fg-muted mt-0.5">
                        <span className="inline-flex items-center gap-1 font-bold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                          <Phone className="w-3 h-3" />
                          {g.contact || "N/A"}
                        </span>
                        {g.address && (
                          <span className="hidden sm:inline-flex items-center gap-1 truncate max-w-[180px]">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{g.address}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectGuardian(g)}
                    className={`px-3 py-2 rounded-xl text-[11px] font-extrabold whitespace-nowrap cursor-pointer shrink-0 active:scale-95 transition-all flex items-center gap-1 ${
                      isSelected
                        ? "bg-[#EAB33C] text-[#123628] shadow-xs"
                        : "bg-[#1C7D5A] hover:bg-[#123628] text-white shadow-xs"
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    <span>
                      {isSelected
                        ? isBangla
                          ? "নির্বাচিত"
                          : "Selected"
                        : isBangla
                          ? "নির্বাচন করুন"
                          : "Select"}
                    </span>
                  </button>
                </div>
              );
            })
          ) : (
            <div className="py-10 px-4 text-center space-y-2.5 rounded-2xl bg-white/80 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700">
              <Users className="w-9 h-9 text-[#1C7D5A]/45 mx-auto" />
              <p className="text-xs font-bold text-fg-muted">
                {guardianSearchTerm
                  ? isBangla
                    ? "কোনো অভিভাবক পাওয়া যায়নি"
                    : "No matching guardians found"
                  : isBangla
                    ? "তালিকায় কোনো অভিভাবক নেই"
                    : "No guardians available yet"}
              </p>
              <button
                type="button"
                onClick={() => setGuardianMode("form")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A] text-white text-xs font-extrabold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isBangla ? "নতুন অভিভাবক যোগ করুন" : "Add New Guardian"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* Screen 3: New / Selected Guardian Form */
  return (
    <div className="space-y-3.5 animate-in fade-in duration-200">
      {/* Top Switcher Bar back to Existing Guardian List */}
      {!isEdit && (
        <div className="flex items-center justify-between gap-2">
          {guardianId ? (
            <div className="flex-1 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="w-4 h-4 text-[#EAB33C] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-[#FDE68A] block leading-tight">
                    {isBangla ? "নির্বাচিত পূর্বের অভিভাবক" : "Existing Guardian Selected"}
                  </span>
                  <span className="text-xs font-extrabold truncate block">
                    {guardian.fatherName} ({guardian.contact})
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setGuardianMode("search")}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
                >
                  {isBangla ? "বদলান" : "Change"}
                </button>
                <button
                  type="button"
                  onClick={onClearGuardian}
                  className="px-2.5 py-1 rounded-lg bg-[#EAB33C] text-[#123628] text-[11px] font-extrabold cursor-pointer"
                >
                  {isBangla ? "নতুন" : "New"}
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#123628] dark:text-emerald-300">
                {isBangla ? "নতুন অভিভাবকের তথ্য" : "New Guardian Details"}
              </span>
              {totalGuardiansCount > 0 && (
                <button
                  type="button"
                  onClick={() => setGuardianMode("search")}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#1C7D5A]/30 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer hover:bg-[#e8f5f0] transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>
                    {isBangla
                      ? `পূর্বের অভিভাবক (${totalGuardiansCount})`
                      : `Existing (${totalGuardiansCount})`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Clean Guardian Form Fields (matching Screen 3) */}
      <div className="space-y-3">
        {/* Father's Name */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "পিতার নাম" : "Father's Name"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={guardian.fatherName}
            onChange={(e) =>
              onInputChange("guardian", "fatherName", e.target.value)
            }
            placeholder={isBangla ? "পিতার পূর্ণ নাম লিখুন" : "Enter father's name"}
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Father Occupation + Father Phone */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "পিতার পেশা" : "Father's Occupation"}
            </label>
            <input
              type="text"
              value={guardian.fatherOccupation}
              onChange={(e) =>
                onInputChange("guardian", "fatherOccupation", e.target.value)
              }
              placeholder={isBangla ? "যেমন: ব্যবসা" : "Occupation"}
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "মোবাইল নম্বর (পিতা)" : "Phone (Father)"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={guardian.contact}
              onChange={(e) =>
                onInputChange("guardian", "contact", e.target.value)
              }
              placeholder="01XXXXXXXXX"
              className={`${FIELD_INPUT_CLASS} tabular-nums font-bold`}
            />
          </div>
        </div>

        {/* Mother's Name */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "মাতার নাম" : "Mother's Name"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={guardian.motherName}
            onChange={(e) =>
              onInputChange("guardian", "motherName", e.target.value)
            }
            placeholder={isBangla ? "মাতার পূর্ণ নাম লিখুন" : "Enter mother's name"}
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Mother Occupation + Mother Phone */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "মাতার পেশা" : "Mother's Occupation"}
            </label>
            <input
              type="text"
              value={guardian.motherOccupation}
              onChange={(e) =>
                onInputChange("guardian", "motherOccupation", e.target.value)
              }
              placeholder={isBangla ? "যেমন: গৃহিণী" : "Occupation"}
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "মোবাইল নম্বর (মাতা)" : "Phone (Mother)"}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={guardian.motherContact || ""}
              onChange={(e) =>
                onInputChange("guardian", "motherContact", e.target.value)
              }
              placeholder="01XXXXXXXXX"
              className={`${FIELD_INPUT_CLASS} tabular-nums font-bold`}
            />
          </div>
        </div>

        {/* Local Guardian */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "স্থানীয় অভিভাবক" : "Local Guardian"}
          </label>
          <input
            type="text"
            value={guardian.localGuardianName || ""}
            onChange={(e) =>
              onInputChange("guardian", "localGuardianName", e.target.value)
            }
            placeholder={
              isBangla
                ? "স্থানীয় অভিভাবকের নাম (যদি থাকে)"
                : "Local guardian name (optional)"
            }
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Relation + Local Guardian Phone */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "সম্পর্ক" : "Relation"}
            </label>
            <input
              type="text"
              value={guardian.localGuardianRelation || ""}
              onChange={(e) =>
                onInputChange("guardian", "localGuardianRelation", e.target.value)
              }
              placeholder={isBangla ? "যেমন: চাচা / মামা" : "Relation"}
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>
              {isBangla ? "মোবাইল নম্বর (অভিভাবক)" : "Phone (Guardian)"}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={guardian.localGuardianContact || ""}
              onChange={(e) =>
                onInputChange("guardian", "localGuardianContact", e.target.value)
              }
              placeholder="01XXXXXXXXX"
              className={`${FIELD_INPUT_CLASS} tabular-nums font-bold`}
            />
          </div>
        </div>

        {/* Present Address */}
        <div>
          <label className={FIELD_LABEL_CLASS}>
            {isBangla ? "বর্তমান ঠিকানা" : "Present Address"}{" "}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={guardian.address}
            onChange={(e) =>
              onInputChange("guardian", "address", e.target.value)
            }
            placeholder={
              isBangla
                ? "গ্রাম/মহল্লা, ডাকঘর, উপজেলা, জেলা"
                : "Enter present address"
            }
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Permanent Address */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label className="text-[11px] font-bold text-fg-main/85 dark:text-slate-300 leading-tight">
              {isBangla ? "স্থায়ী ঠিকানা" : "Permanent Address"}
            </label>
            {guardian.address && (
              <button
                type="button"
                onClick={() =>
                  onInputChange("guardian", "permanentAddress", guardian.address)
                }
                className="text-[10px] font-bold text-[#1C7D5A] dark:text-emerald-300 hover:underline cursor-pointer"
              >
                {isBangla ? "বর্তমান ঠিকানার অনুরূপ" : "Same as present"}
              </button>
            )}
          </div>
          <input
            type="text"
            value={guardian.permanentAddress || ""}
            onChange={(e) =>
              onInputChange("guardian", "permanentAddress", e.target.value)
            }
            placeholder={
              isBangla ? "স্থায়ী ঠিকানা লিখুন (ঐচ্ছিক)" : "Enter permanent address"
            }
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Collapsible Email & NID Documents */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowGuardianDocs((prev) => !prev)}
            className="w-full py-2.5 px-3.5 rounded-xl bg-white/80 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Upload className="w-3.5 h-3.5" />
              {isBangla
                ? "ইমেইল ও এনআইডি ডকুমেন্ট ছবি (ঐচ্ছিক)"
                : "Email & NID Documents (Optional)"}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[10px]">
              {showGuardianDocs
                ? isBangla
                  ? "লুকান"
                  : "Hide"
                : isBangla
                  ? "খুলুন"
                  : "Open"}
            </span>
          </button>

          {showGuardianDocs && (
            <div className="mt-2.5 space-y-3 animate-in fade-in duration-150">
              <div>
                <label className={FIELD_LABEL_CLASS}>
                  {isBangla ? "ইমেইল" : "Email"}
                </label>
                <input
                  type="email"
                  value={guardian.email || ""}
                  onChange={(e) =>
                    onInputChange("guardian", "email", e.target.value)
                  }
                  placeholder="example@email.com"
                  className={FIELD_INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    field: "fatherPhoto",
                    label: isBangla ? "পিতার NID" : "Father NID",
                  },
                  {
                    field: "motherPhoto",
                    label: isBangla ? "মাতার NID" : "Mother NID",
                  },
                  {
                    field: "guardianNID",
                    label: isBangla ? "অভিভাবক NID" : "Guardian NID",
                  },
                ].map((doc) => {
                  const imgSrc = guardian[doc.field];
                  return (
                    <div
                      key={doc.field}
                      className="relative rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 p-2.5 flex flex-col items-center justify-center gap-1 text-center"
                    >
                      {imgSrc ? (
                        <>
                          <img
                            src={imgSrc}
                            alt={doc.label}
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onInputChange("guardian", doc.field, "")
                            }
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <span className="text-[10px] font-bold text-[#1C7D5A] truncate max-w-full">
                            {doc.label}
                          </span>
                        </>
                      ) : (
                        <label className="w-full py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer">
                          <div className="w-8 h-8 rounded-lg bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
                            <Camera className="w-4 h-4" />
                          </div>
                          <span className="text-[10px] font-bold text-fg-main leading-tight">
                            {doc.label}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              onImageUpload(
                                e.target.files?.[0],
                                "guardian",
                                doc.field
                              )
                            }
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GuardianStep;
