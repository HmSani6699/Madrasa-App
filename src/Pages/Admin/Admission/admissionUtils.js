export const DEFAULT_TRANSPORT = {
  required: false,
  route_id: "",
  route: "",
  stoppage: "",
  trip_type: "Both",
  monthly_fee: 0,
  waiver_percent: 0,
};

export const DEFAULT_BOARDING = {
  enrolled: false,
  residential_type: "Residential",
  meal_plan_id: "full_3_meals",
  monthly_fee: 3500,
  waiver_percent: 0,
  billing_mode: "Fixed",
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const ACADEMIC_YEARS = ["2025-2026", "2026-2027"];

export const isBoardingFeeName = (name) =>
  /boarding|hostel|বোর্ডিং|খোরাকি|হোস্টেল|আবাসিক/i.test(name || "");

export const computeTransportNetFee = (transport) => {
  if (!transport?.required) return 0;
  const fee = Math.max(0, Number(transport.monthly_fee) || 0);
  const waiver = Math.min(100, Math.max(0, Number(transport.waiver_percent) || 0));
  return Math.max(0, Math.round(fee * (1 - waiver / 100)));
};

export const computeBoardingNetFee = (boarding) => {
  if (
    !boarding?.enrolled ||
    boarding.residential_type === "Lillah" ||
    boarding.meal_plan_id === "lillah_free"
  ) {
    return 0;
  }
  const fee = Math.max(0, Number(boarding.monthly_fee) || 0);
  const waiver = Math.min(100, Math.max(0, Number(boarding.waiver_percent) || 0));
  return Math.max(0, Math.round(fee * (1 - waiver / 100)));
};

export const createEmptyStudent = (seed = Date.now()) => ({
  id: seed,
  firstName: "",
  gender: "Male",
  dateOfBirth: "",
  bloodGroup: "",
  class_id: "",
  section_id: "",
  photo: "",
  password: "password",
  transport: { ...DEFAULT_TRANSPORT },
  hostel: {
    required: false,
    roomType: "",
  },
  boarding: { ...DEFAULT_BOARDING },
  fees: {},
  note: "",
  student_id: `TS${Math.random().toString(10).slice(2, 6)}`,
});

export const createEmptyFormData = () => ({
  academicYear: "2025-2026",
  admissionDate: new Date().toISOString().split("T")[0],
  position: "New",
  examinerName: "",
  admissionTestResult: "",
  students: [createEmptyStudent()],
  guardian: {
    fatherName: "",
    motherName: "",
    fatherOccupation: "",
    motherOccupation: "",
    contact: "",
    motherContact: "",
    localGuardianName: "",
    localGuardianRelation: "",
    localGuardianContact: "",
    email: "",
    address: "",
    permanentAddress: "",
    fatherPhoto: "",
    motherPhoto: "",
    guardianNID: "",
  },
  guardian_id: null,
});

export const getInitials = (name, fallback = "S") => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return fallback;
};

/** Shared clean white-card input classes aligned with Madrasa Sheba brand theme */
export const FIELD_INPUT_CLASS =
  "w-full h-11 px-3.5 bg-white dark:bg-slate-800/95 border border-slate-200/80 dark:border-slate-700 rounded-xl text-sm font-semibold text-fg-main placeholder:text-fg-muted/45 shadow-[0_1px_2px_rgba(18,54,40,0.04)] outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/12 transition-all";

export const FIELD_LABEL_CLASS =
  "block text-[11px] font-bold text-fg-main/85 dark:text-slate-300 mb-1.5 leading-tight";
