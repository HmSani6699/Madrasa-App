import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  User,
  Users,
  MapPin,
  Calendar,
  Phone,
  Mail,
  X,
  Upload,
  Search,
  UserPlus,
  UserCheck,
  Calculator,
  Plus,
  Trash2,
  CheckCircle2,
  Bus,
  Utensils,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Camera,
  Sparkles,
  GraduationCap,
  Check,
  AlertTriangle,
  Loader2,
  FileText,
  Droplets,
  ShieldAlert,
  ArrowRight,
  Receipt,
  Briefcase,
  Home,
} from "lucide-react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import VoucherModal from "../../components/VoucherModal/VoucherModal";
import { MEAL_PLANS, formatCurrency } from "./Boarding/boardingConstants";

const DEFAULT_TRANSPORT = {
  required: false,
  route_id: "",
  route: "",
  stoppage: "",
  trip_type: "Both",
  monthly_fee: 0,
  waiver_percent: 0,
};

const DEFAULT_BOARDING = {
  enrolled: false,
  residential_type: "Residential",
  meal_plan_id: "full_3_meals",
  monthly_fee: 3500,
  waiver_percent: 0,
  billing_mode: "Fixed",
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const ACADEMIC_YEARS = ["2025-2026", "2026-2027"];

const isBoardingFeeName = (name) =>
  /boarding|hostel|বোর্ডিং|খোরাকি|হোস্টেল|আবাসিক/i.test(name || "");

const computeTransportNetFee = (transport) => {
  if (!transport?.required) return 0;
  const fee = Math.max(0, Number(transport.monthly_fee) || 0);
  const waiver = Math.min(100, Math.max(0, Number(transport.waiver_percent) || 0));
  return Math.max(0, Math.round(fee * (1 - waiver / 100)));
};

const computeBoardingNetFee = (boarding) => {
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

const createEmptyStudent = (seed = Date.now()) => ({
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

const createEmptyFormData = () => ({
  academicYear: "2025-2026",
  admissionDate: new Date().toISOString().split("T")[0],
  position: "New",
  students: [createEmptyStudent()],
  guardian: {
    fatherName: "",
    motherName: "",
    fatherOccupation: "",
    motherOccupation: "",
    contact: "",
    motherContact: "",
    email: "",
    address: "",
    fatherPhoto: "",
    motherPhoto: "",
    guardianNID: "",
  },
  guardian_id: null,
});

const getInitials = (name, fallback = "S") => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return fallback;
};

const CreateAdmission = () => {
  const { i18n } = useTranslation();
  const isBangla = i18n?.language ? i18n.language.startsWith("bn") : true;

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const topRef = useRef(null);

  const isEdit = searchParams.get("edit") === "true";
  const editId = searchParams.get("id");
  const guardianIdParam = searchParams.get("guardianId");

  // App Wizard Step: 1 = Guardian & Session, 2 = Students & Class, 3 = Boarding, Transport & Fees
  const [activeStep, setActiveStep] = useState(1);
  const [activeStudentIdx, setActiveStudentIdx] = useState(0);
  const [showGuardianDocs, setShowGuardianDocs] = useState(false);

  const [useExistingGuardian, setUseExistingGuardian] = useState(false);
  const [guardianSearchTerm, setGuardianSearchTerm] = useState("");

  const [showVoucher, setShowVoucher] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [guardians, setGuardians] = useState([]);
  const [subscriptionLimitError, setSubscriptionLimitError] = useState(null);
  const [classes, setClasses] = useState([]);
  const [allSections, setAllSections] = useState([]);
  const [feeTypes, setFeeTypes] = useState([]);
  const [transportRoutes, setTransportRoutes] = useState([]);

  const [formData, setFormData] = useState(createEmptyFormData);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToStep = (step) => {
    setActiveStep(step);
    scrollToTop();
  };

  const fetchData = useCallback(async () => {
    try {
      const [parentsRes, classesRes, sectionsRes, feeTypesRes, routesRes] = await Promise.all([
        axiosInstance.get("/v1/parents"),
        axiosInstance.get("/v1/classes"),
        axiosInstance.get("/v1/sections"),
        axiosInstance.get("/fee-type/v1"),
        axiosInstance.get("/transport/v1/routes").catch(() => ({ data: { success: false } })),
      ]);

      if (parentsRes.data?.success) setGuardians(parentsRes.data.data || []);
      if (classesRes.data?.success) setClasses(classesRes.data.data || []);
      if (sectionsRes.data?.success) setAllSections(sectionsRes.data.data || []);
      if (feeTypesRes.data?.success) setFeeTypes(feeTypesRes.data.data || []);
      if (routesRes.data?.success) setTransportRoutes(routesRes.data.data || []);
    } catch (err) {
      console.error("Error fetching admission data:", err);
    }
  }, []);

  const fetchEditData = useCallback(async () => {
    if (!isEdit || !editId) return;
    setInitialLoading(true);
    try {
      const res = await axiosInstance.get(`/v1/students/${editId}`);
      if (res.data?.success) {
        const studentData = res.data.data;
        const guardianData = studentData.guardian;

        setFormData({
          academicYear: studentData.academicYear || "2025-2026",
          admissionDate: studentData.admissionDate
            ? new Date(studentData.admissionDate).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
          position: studentData.position || "Old",
          students: [
            {
              id: studentData._id || Date.now(),
              _id: studentData._id,
              firstName: studentData.firstName || "",
              gender: studentData.gender || "Male",
              dateOfBirth: studentData.dateOfBirth
                ? new Date(studentData.dateOfBirth).toISOString().split("T")[0]
                : "",
              bloodGroup: studentData.bloodGroup || "",
              class_id: studentData.class_id?._id || studentData.class_id || "",
              section_id: studentData.section_id?._id || studentData.section_id || "",
              photo: studentData.photo || "",
              transport: studentData.transport
                ? { ...DEFAULT_TRANSPORT, ...studentData.transport }
                : { ...DEFAULT_TRANSPORT },
              hostel: studentData.hostel || { required: false, roomType: "" },
              boarding: studentData.boarding || {
                ...DEFAULT_BOARDING,
                enrolled: Boolean(studentData.hostel?.required),
              },
              fees: studentData.fees || {},
              note: studentData.note || "",
              student_id: studentData.student_id,
            },
          ],
          guardian: {
            fatherName: guardianData?.fatherName || "",
            motherName: guardianData?.motherName || "",
            fatherOccupation: guardianData?.fatherOccupation || "",
            motherOccupation: guardianData?.motherOccupation || "",
            contact: guardianData?.contact || "",
            motherContact: guardianData?.motherContact || "",
            email: guardianData?.email || "",
            address: guardianData?.address || "",
            fatherPhoto: guardianData?.fatherPhoto || "",
            motherPhoto: guardianData?.motherPhoto || "",
            guardianNID: guardianData?.guardianNID || "",
          },
          guardian_id: guardianData?._id || guardianIdParam || null,
        });

        if (
          guardianData?.fatherPhoto ||
          guardianData?.motherPhoto ||
          guardianData?.guardianNID
        ) {
          setShowGuardianDocs(true);
        }
      }
    } catch (err) {
      console.error("Error fetching edit data:", err);
      toast.error(
        isBangla ? "সম্পাদনার তথ্য লোড করা যায়নি" : "Failed to load admission details"
      );
    } finally {
      setInitialLoading(false);
    }
  }, [isEdit, editId, guardianIdParam, isBangla]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (isEdit) fetchEditData();
  }, [isEdit, fetchEditData]);

  // Handle Pre-fill from Online Admission
  useEffect(() => {
    if (location.state?.preFill && location.state?.applicationData) {
      const app = location.state.applicationData;
      setFormData((prev) => ({
        ...prev,
        guardian: {
          ...prev.guardian,
          fatherName: app.guardian?.fatherName || "",
          motherName: app.guardian?.motherName || "",
          fatherOccupation: app.guardian?.fatherOccupation || "",
          motherOccupation: app.guardian?.motherOccupation || "",
          contact: app.guardian?.fatherContact || "",
          motherContact: app.guardian?.motherContact || "",
          email: app.guardian?.email || "",
          address: app.guardian?.address?.present || app.guardian?.address || "",
          fatherPhoto: app.guardian?.fatherPhoto || app.guardian?.fatherNID || "",
          motherPhoto: app.guardian?.motherPhoto || app.guardian?.motherNID || "",
          guardianNID: app.guardian?.guardianNID || "",
        },
        students:
          app.students?.map((s, idx) => ({
            ...createEmptyStudent(Date.now() + idx),
            firstName: s.name || s.firstName || "",
            gender:
              s.gender === "male"
                ? "Male"
                : s.gender === "female"
                  ? "Female"
                  : s.gender || "Male",
            dateOfBirth: s.dob || s.dateOfBirth || "",
            bloodGroup: s.bloodGroup || "",
            class_id: s.appliedClass || s.class_id || "",
            section_id: s.section || s.section_id || "",
            photo: s.photo || "",
            note: s.note || "",
          })) || prev.students,
      }));
      toast.success(
        isBangla ? "আবেদন থেকে তথ্যগুলো লোড করা হয়েছে" : "Pre-filled from online application"
      );
    }
  }, [location.state, isBangla]);

  // Map pre-filled class name to class _id if classes load after preFill
  useEffect(() => {
    if (classes.length === 0) return;
    setFormData((prev) => {
      let changed = false;
      const updated = prev.students.map((s) => {
        if (!s.class_id) return s;
        const alreadyId = classes.some((c) => c._id === s.class_id);
        if (alreadyId) return s;
        const matchedByName = classes.find(
          (c) => c.name?.toLowerCase() === String(s.class_id).toLowerCase()
        );
        if (matchedByName) {
          changed = true;
          return { ...s, class_id: matchedByName._id };
        }
        return s;
      });
      return changed ? { ...prev, students: updated } : prev;
    });
  }, [classes]);

  // Keep activeStudentIdx in bounds when students are removed or reset
  useEffect(() => {
    if (activeStudentIdx >= formData.students.length) {
      setActiveStudentIdx(Math.max(0, formData.students.length - 1));
    }
  }, [formData.students.length, activeStudentIdx]);

  const handleInputChange = (section, field, value) => {
    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleStudentChange = (index, field, value, subSection = null) => {
    setFormData((prev) => {
      const updatedStudents = prev.students.map((stu, idx) => {
        if (idx !== index) return stu;
        if (subSection) {
          return {
            ...stu,
            [subSection]: {
              ...stu[subSection],
              [field]: value,
            },
          };
        }
        if (field === "class_id") {
          const validSec = allSections.some(
            (sec) =>
              sec._id === stu.section_id &&
              (sec.class_id?._id === value ||
                sec.class_id === value ||
                sec.classId?._id === value ||
                sec.classId === value)
          );
          return {
            ...stu,
            class_id: value,
            section_id: validSec ? stu.section_id : "",
          };
        }
        return { ...stu, [field]: value };
      });
      return { ...prev, students: updatedStudents };
    });
  };

  const handleBoardingPreset = (index, presetKey) => {
    setFormData((prev) => {
      const updatedStudents = [...prev.students];
      const current = updatedStudents[index];
      let nextBoarding;
      let hostelRequired = false;

      if (presetKey === "none") {
        nextBoarding = { ...DEFAULT_BOARDING, enrolled: false };
      } else if (presetKey === "Lillah") {
        nextBoarding = {
          ...DEFAULT_BOARDING,
          enrolled: true,
          residential_type: "Lillah",
          meal_plan_id: "lillah_free",
          monthly_fee: 0,
          waiver_percent: 100,
        };
        hostelRequired = true;
      } else if (presetKey === "Non-Residential") {
        nextBoarding = {
          ...DEFAULT_BOARDING,
          enrolled: true,
          residential_type: "Non-Residential",
          meal_plan_id: "daycare_lunch",
          monthly_fee: 1500,
          waiver_percent: 0,
        };
      } else {
        nextBoarding = {
          ...DEFAULT_BOARDING,
          enrolled: true,
          residential_type: "Residential",
          meal_plan_id: "full_3_meals",
          monthly_fee: 3500,
          waiver_percent: 0,
        };
        hostelRequired = true;
      }

      updatedStudents[index] = {
        ...current,
        boarding: nextBoarding,
        hostel: { ...(current.hostel || {}), required: hostelRequired },
      };
      return { ...prev, students: updatedStudents };
    });
  };

  const handleBoardingPlanChange = (index, planId) => {
    const plan = MEAL_PLANS.find((p) => p.id === planId) || MEAL_PLANS[0];
    setFormData((prev) => {
      const updatedStudents = [...prev.students];
      const current = updatedStudents[index];
      const isLillah = planId === "lillah_free";
      const nextResidential = isLillah
        ? "Lillah"
        : current.boarding?.residential_type === "Lillah"
          ? "Residential"
          : current.boarding?.residential_type || "Residential";

      updatedStudents[index] = {
        ...current,
        boarding: {
          ...(current.boarding || DEFAULT_BOARDING),
          enrolled: true,
          residential_type: nextResidential,
          meal_plan_id: planId,
          monthly_fee: plan.default_fee,
          waiver_percent: isLillah ? 100 : current.boarding?.waiver_percent || 0,
        },
        hostel: {
          ...(current.hostel || {}),
          required: nextResidential !== "Non-Residential",
        },
      };
      return { ...prev, students: updatedStudents };
    });
  };

  const addStudent = () => {
    if (isEdit) {
      toast.error(
        isBangla
          ? "সম্পাদনা মোডে নতুন শিক্ষার্থী যোগ করা যাবে না"
          : "Cannot add students in edit mode"
      );
      return;
    }
    const nextIdx = formData.students.length;
    setFormData((prev) => ({
      ...prev,
      students: [...prev.students, createEmptyStudent(Date.now() + nextIdx)],
    }));
    setActiveStudentIdx(nextIdx);
  };

  const removeStudent = (indexToRemove) => {
    if (formData.students.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      students: prev.students.filter((_, idx) => idx !== indexToRemove),
    }));
    setActiveStudentIdx((prevIdx) =>
      prevIdx >= indexToRemove ? Math.max(0, prevIdx - 1) : prevIdx
    );
  };

  const handleImageUpload = (file, section, field, index = null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (index !== null) {
        handleStudentChange(index, field, reader.result);
      } else {
        handleInputChange(section, field, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const selectGuardian = (guardian) => {
    setFormData((prev) => ({
      ...prev,
      guardian: {
        fatherName: guardian.fatherName || "",
        motherName: guardian.motherName || "",
        fatherOccupation: guardian.fatherOccupation || "",
        motherOccupation: guardian.motherOccupation || "",
        contact: guardian.contact || "",
        motherContact: guardian.motherContact || "",
        email: guardian.email || "",
        address: guardian.address || "",
        fatherPhoto: guardian.fatherPhoto || "",
        motherPhoto: guardian.motherPhoto || "",
        guardianNID: guardian.guardianNID || "",
      },
      guardian_id: guardian._id,
    }));
    setUseExistingGuardian(false);
    setGuardianSearchTerm("");
    toast.success(isBangla ? "অভিভাবকের তথ্য লোড হয়েছে" : "Guardian loaded!");
  };

  const clearSelectedGuardian = () => {
    setFormData((prev) => ({
      ...prev,
      guardian_id: null,
      guardian: createEmptyFormData().guardian,
    }));
  };

  const filteredGuardians = useMemo(() => {
    const search = guardianSearchTerm.trim().toLowerCase();
    if (!search) return guardians.slice(0, 20);
    return guardians.filter((g) => {
      const fatherName = g.fatherName?.toLowerCase() || "";
      const motherName = g.motherName?.toLowerCase() || "";
      const contact = g.contact || "";
      const email = g.email?.toLowerCase() || "";
      return (
        fatherName.includes(search) ||
        motherName.includes(search) ||
        contact.includes(search) ||
        email.includes(search)
      );
    });
  }, [guardians, guardianSearchTerm]);

  // Validation Helpers
  const isStep1Valid = useMemo(() => {
    const g = formData.guardian;
    return Boolean(
      formData.academicYear &&
        formData.admissionDate &&
        g.fatherName?.trim() &&
        g.motherName?.trim() &&
        g.contact?.trim() &&
        g.address?.trim()
    );
  }, [formData.academicYear, formData.admissionDate, formData.guardian]);

  const isStudentComplete = useCallback(
    (stu) => Boolean(stu?.firstName?.trim() && stu?.dateOfBirth && stu?.class_id),
    []
  );

  const isStep2Valid = useMemo(
    () => formData.students.length > 0 && formData.students.every(isStudentComplete),
    [formData.students, isStudentComplete]
  );

  // Totals across all students
  const summaryStats = useMemo(() => {
    let admissionFeesTotal = 0;
    let monthlyFacilitiesTotal = 0;

    for (const s of formData.students) {
      const feeVals = Object.values(s.fees || {}).reduce(
        (acc, v) => acc + (Number(v) || 0),
        0
      );
      admissionFeesTotal += feeVals;
      monthlyFacilitiesTotal +=
        computeBoardingNetFee(s.boarding) + computeTransportNetFee(s.transport);
    }

    return {
      studentCount: formData.students.length,
      admissionFeesTotal,
      monthlyFacilitiesTotal,
      grandTotal: admissionFeesTotal + monthlyFacilitiesTotal,
    };
  }, [formData.students]);

  const validateStep1 = () => {
    const g = formData.guardian;
    if (!formData.academicYear) {
      toast.error(isBangla ? "শিক্ষাবর্ষ নির্বাচন করুন" : "Select academic year");
      return false;
    }
    if (!formData.admissionDate) {
      toast.error(isBangla ? "ভর্তির তারিখ দিন" : "Select admission date");
      return false;
    }
    if (!g.fatherName?.trim()) {
      toast.error(isBangla ? "পিতার নাম লিখুন" : "Enter father's name");
      return false;
    }
    if (!g.motherName?.trim()) {
      toast.error(isBangla ? "মাতার নাম লিখুন" : "Enter mother's name");
      return false;
    }
    if (!g.contact?.trim()) {
      toast.error(isBangla ? "পিতার মোবাইল নম্বর লিখুন" : "Enter contact number");
      return false;
    }
    if (!g.address?.trim()) {
      toast.error(isBangla ? "বর্তমান ঠিকানা লিখুন" : "Enter guardian address");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    for (let i = 0; i < formData.students.length; i++) {
      const s = formData.students[i];
      const label = s.firstName?.trim() || (isBangla ? `শিক্ষার্থী ${i + 1}` : `Student ${i + 1}`);
      if (!s.firstName?.trim()) {
        setActiveStudentIdx(i);
        toast.error(
          isBangla
            ? `শিক্ষার্থী ${i + 1}-এর পূর্ণ নাম লিখুন`
            : `Enter full name for Student ${i + 1}`
        );
        return false;
      }
      if (!s.dateOfBirth) {
        setActiveStudentIdx(i);
        toast.error(
          isBangla ? `${label}-এর জন্ম তারিখ দিন` : `Enter date of birth for ${label}`
        );
        return false;
      }
      if (!s.class_id) {
        setActiveStudentIdx(i);
        toast.error(isBangla ? `${label}-এর শ্রেণি নির্বাচন করুন` : `Select class for ${label}`);
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (activeStep === 1) {
      if (!validateStep1()) return;
      goToStep(2);
    } else if (activeStep === 2) {
      if (!validateStep2()) return;
      goToStep(3);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateStep1()) {
      goToStep(1);
      return;
    }
    if (!validateStep2()) {
      goToStep(2);
      return;
    }

    setLoading(true);
    try {
      let response;
      if (isEdit) {
        const payload = {
          ...formData,
          guardianId: guardianIdParam,
        };
        response = await axiosInstance.put("/v1/admission", payload);
      } else {
        response = await axiosInstance.post("/v1/admission", formData);
      }

      if (response.data?.success) {
        toast.success(
          isEdit
            ? isBangla
              ? "ভর্তি তথ্য সফলভাবে আপডেট হয়েছে"
              : "Admission updated successfully!"
            : isBangla
              ? "নতুন ভর্তি সফলভাবে সম্পন্ন হয়েছে!"
              : "Admission created successfully!"
        );

        if (!isEdit && location.state?.preFill && location.state?.applicationData?._id) {
          try {
            await axiosInstance.put(
              `/v1/online-admission/${location.state.applicationData._id}/status`,
              { status: "approved" }
            );
          } catch (statusErr) {
            console.error("Failed to update original application status:", statusErr);
          }
        }

        if (isEdit) {
          navigate("/admin/admission/report");
        } else {
          setShowVoucher(true);
        }
      }
    } catch (err) {
      console.error("Admission error:", err);
      if (
        err.response?.status === 403 &&
        err.response?.data?.message?.includes("capacity")
      ) {
        const msg = err.response.data.message;
        const limitMatch = msg.match(/allows up to (\d+)/);
        const currentMatch = msg.match(/currently have (\d+)/);
        const addMatch = msg.match(/tried to add (\d+)/);
        setSubscriptionLimitError({
          limit: limitMatch ? limitMatch[1] : "?",
          current: currentMatch ? currentMatch[1] : "?",
          adding: addMatch ? addMatch[1] : "?",
        });
      } else {
        toast.error(
          err.response?.data?.message ||
            err.response?.data?.error ||
            (isBangla ? "ভর্তি প্রক্রিয়া সম্পন্ন করা যায়নি" : "Failed to process admission")
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const resetFormState = (askConfirm = true) => {
    if (
      askConfirm &&
      !window.confirm(
        isBangla
          ? "আপনি কি ফর্মের সকল তথ্য মুছে নতুন করে শুরু করতে চান?"
          : "Reset all form fields?"
      )
    ) {
      return;
    }
    setFormData(createEmptyFormData());
    setUseExistingGuardian(false);
    setGuardianSearchTerm("");
    setActiveStudentIdx(0);
    setActiveStep(1);
    scrollToTop();
  };

  // Enrich class & section names for VoucherModal without mutating API payload
  const voucherFormData = useMemo(() => {
    return {
      ...formData,
      students: formData.students.map((s) => {
        const clsObj = classes.find((c) => c._id === s.class_id);
        const secObj = allSections.find((sec) => sec._id === s.section_id);
        return {
          ...s,
          class: clsObj?.name || s.class || "N/A",
          section: secObj?.name || s.section || "N/A",
        };
      }),
    };
  }, [formData, classes, allSections]);

  const currentStudent = formData.students[activeStudentIdx] || formData.students[0];
  const currentStudentSections = useMemo(() => {
    if (!currentStudent?.class_id) return [];
    return allSections.filter(
      (sec) =>
        sec.class_id?._id === currentStudent.class_id ||
        sec.class_id === currentStudent.class_id ||
        sec.classId?._id === currentStudent.class_id ||
        sec.classId === currentStudent.class_id
    );
  }, [allSections, currentStudent?.class_id]);

  const academicYearOptions = useMemo(() => {
    if (
      formData.academicYear &&
      !ACADEMIC_YEARS.includes(formData.academicYear)
    ) {
      return [formData.academicYear, ...ACADEMIC_YEARS];
    }
    return ACADEMIC_YEARS;
  }, [formData.academicYear]);

  const stepConfig = [
    {
      num: 1,
      title: isBangla ? "অভিভাবক" : "Guardian",
      sub: isBangla ? "সেশন ও পরিবার" : "Session",
      complete: isStep1Valid,
    },
    {
      num: 2,
      title: isBangla ? "শিক্ষার্থী" : "Student",
      sub: isBangla ? `${formData.students.length} জন • শ্রেণি` : `${formData.students.length} • Class`,
      complete: isStep2Valid,
    },
    {
      num: 3,
      title: isBangla ? "সুবিধা ও ফি" : "Fees",
      sub:
        summaryStats.grandTotal > 0
          ? `৳${summaryStats.grandTotal.toLocaleString()}`
          : isBangla
            ? "বোর্ডিং ও ফি"
            : "Setup",
      complete: isStep1Valid && isStep2Valid,
    },
  ];

  const renderStudentSwitcherRail = () => (
    <div className="bg-surface border border-border rounded-2xl p-2 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {formData.students.map((stu, idx) => {
        const isActive = idx === activeStudentIdx;
        const done = isStudentComplete(stu);
        return (
          <button
            key={stu.id || stu._id || idx}
            type="button"
            onClick={() => setActiveStudentIdx(idx)}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 active:scale-95 ${
              isActive
                ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-sm"
                : "bg-background text-fg-muted border border-border hover:text-fg-main"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-lg text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                isActive
                  ? "bg-white/20 text-white"
                  : done
                    ? "bg-emerald-500/15 text-[#1C7D5A] dark:text-emerald-300"
                    : "bg-slate-200 dark:bg-slate-700 text-fg-muted"
              }`}
            >
              {done ? <Check className="w-3 h-3" /> : idx + 1}
            </span>
            <span className="max-w-[120px] truncate">
              {stu.firstName?.trim() || (isBangla ? `শিক্ষার্থী ${idx + 1}` : `Student ${idx + 1}`)}
            </span>
          </button>
        );
      })}

      {!isEdit && (
        <button
          type="button"
          onClick={addStudent}
          className="px-3 py-2 rounded-xl border border-dashed border-[#1C7D5A]/50 bg-[#1C7D5A]/8 hover:bg-[#1C7D5A]/15 text-[#1C7D5A] dark:text-emerald-300 text-xs font-extrabold whitespace-nowrap flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isBangla ? "আরেকজন" : "Add Sibling"}</span>
        </button>
      )}
    </div>
  );

  return (
    <div
      ref={topRef}
      className="animate-in fade-in duration-300 max-w-4xl mx-auto font-bangla pb-32 md:pb-12"
    >
      {/* ── Subscription Limit Exceeded Bottom-Sheet / Modal ── */}
      {subscriptionLimitError && (
        <div
          className="fixed inset-0 z-[220] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSubscriptionLimitError(null)}
        >
          <div
            className="bg-surface w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-border animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-rose-500/10">
              <span className="w-10 h-1 rounded-full bg-rose-300/60" />
            </div>

            <div className="p-5 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-fg-main">
                  {isBangla ? "শিক্ষার্থী ধারণক্ষমতা পূর্ণ" : "Student Capacity Reached"}
                </h3>
                <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
                  আপনার বর্তমান প্ল্যানে সর্বোচ্চ{" "}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {subscriptionLimitError.limit} জন
                  </strong>{" "}
                  শিক্ষার্থী যোগ করা যাবে। বর্তমানে{" "}
                  <strong className="text-fg-main">
                    {subscriptionLimitError.current} জন
                  </strong>{" "}
                  নিবন্ধিত আছে।
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#1C7D5A]/10 border border-[#1C7D5A]/20 text-left flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#1C7D5A] shrink-0 mt-0.5" />
                <p className="text-xs text-fg-main leading-relaxed">
                  আরও শিক্ষার্থী যোগ করতে <strong>সুপার অ্যাডমিনের</strong> সাথে যোগাযোগ করে
                  আপনার প্ল্যান আপগ্রেড করুন।
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-1 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-0">
                <button
                  type="button"
                  onClick={() => setSubscriptionLimitError(null)}
                  className="flex-1 py-3 rounded-2xl border border-border bg-background text-fg-main text-xs font-bold cursor-pointer"
                >
                  ঠিক আছে
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubscriptionLimitError(null);
                    navigate("/admin/support");
                  }}
                  className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs font-extrabold shadow-md shadow-[#1C7D5A]/20 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>আপগ্রেড করুন</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          NATIVE APP STICKY HEADER
         ================================================================ */}
      <header className="sticky top-0 z-20 -mx-4 px-4 py-2.5 mb-4 bg-[#F8FAF9]/90 dark:bg-[#0f172a]/90 backdrop-blur-lg border-b border-border/60 md:static md:mx-0 md:px-0 md:py-0 md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none md:border-none">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (activeStep > 1 ? goToStep(activeStep - 1) : navigate(-1))}
            aria-label={isBangla ? "পিছনে যান" : "Go back"}
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center min-w-0 px-2 flex-1">
            <h1 className="text-base sm:text-lg font-extrabold text-fg-main tracking-tight truncate">
              {isEdit
                ? isBangla
                  ? "ভর্তি তথ্য সম্পাদনা"
                  : "Edit Admission"
                : isBangla
                  ? "নতুন শিক্ষার্থী ভর্তি"
                  : "New Admission"}
            </h1>
            <p className="text-[11px] text-fg-muted truncate">
              {location.state?.preFill
                ? isBangla
                  ? "অনলাইন আবেদন থেকে তথ্য লোড করা হয়েছে"
                  : "Pre-filled from online application"
                : isBangla
                  ? `ধাপ ${activeStep}/৩ • ${stepConfig[activeStep - 1].title}`
                  : `Step ${activeStep}/3 • ${stepConfig[activeStep - 1].title}`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isEdit && (
              <button
                type="button"
                onClick={() => resetFormState(true)}
                title={isBangla ? "ফর্ম রিসেট করুন" : "Reset Form"}
                className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-rose-500 active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <Link
              to="/admin/student/list"
              className="h-10 px-3 rounded-2xl bg-surface border border-border flex items-center justify-center gap-1.5 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A]/10 active:scale-95 transition-all shadow-xs"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isBangla ? "সকল শিক্ষার্থী" : "Students"}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* ================================================================
          3-STEP APP PROGRESS RAIL (Tap any step to jump)
         ================================================================ */}
      <div className="bg-surface border border-border rounded-2xl p-1.5 shadow-xs mb-4 grid grid-cols-3 gap-1.5">
        {stepConfig.map((step) => {
          const isCurrent = activeStep === step.num;
          return (
            <button
              key={step.num}
              type="button"
              onClick={() => goToStep(step.num)}
              className={`px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer flex items-center gap-2 select-none ${
                isCurrent
                  ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                  : "hover:bg-slate-100/70 dark:hover:bg-slate-800/60 text-fg-main"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? "bg-white/20 text-white"
                    : step.complete
                      ? "bg-emerald-500/15 text-[#1C7D5A] dark:text-emerald-300"
                      : "bg-slate-100 dark:bg-slate-800 text-fg-muted"
                }`}
              >
                {step.complete && !isCurrent ? <Check className="w-3.5 h-3.5" /> : step.num}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] sm:text-xs font-extrabold truncate leading-tight">
                  {step.title}
                </div>
                <div
                  className={`text-[10px] truncate leading-tight mt-0.5 ${
                    isCurrent ? "text-emerald-100/90" : "text-fg-muted"
                  }`}
                >
                  {step.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Loading Skeleton in Edit Mode */}
      {initialLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 rounded-3xl bg-surface border border-border p-4 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ============================================================
              STEP 1: SESSION & GUARDIAN
             ============================================================ */}
          {activeStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Academic Session Quick Card */}
              <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-fg-main">
                        {isBangla ? "একাডেমিক সেশন ও তারিখ" : "Academic Session"}
                      </h2>
                      <p className="text-[11px] text-fg-muted">
                        {isBangla
                          ? "শিক্ষাবর্ষ, ভর্তির তারিখ ও ধরন নির্বাচন করুন"
                          : "Select academic year, date & student type"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Position Segmented Toggle */}
                  <div>
                    <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                      {isBangla ? "শিক্ষার্থীর ধরন" : "Student Type"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="bg-background border border-border rounded-2xl p-1 grid grid-cols-2 gap-1">
                      {[
                        { value: "New", label: isBangla ? "নতুন (New)" : "New" },
                        { value: "Old", label: isBangla ? "পুরাতন (Old)" : "Old" },
                      ].map((opt) => {
                        const active =
                          formData.position === opt.value ||
                          (opt.value === "Old" && formData.position === "Existing");
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleInputChange(null, "position", opt.value)}
                            className={`h-10 rounded-xl text-xs font-extrabold transition-all cursor-pointer active:scale-95 ${
                              active
                                ? "bg-[#1C7D5A] text-white shadow-xs"
                                : "text-fg-muted hover:text-fg-main"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Academic Year Pill Selector */}
                  <div>
                    <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                      {isBangla ? "শিক্ষাবর্ষ" : "Academic Year"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="bg-background border border-border rounded-2xl p-1 flex items-center gap-1">
                      {academicYearOptions.map((yr) => {
                        const active = formData.academicYear === yr;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => handleInputChange(null, "academicYear", yr)}
                            className={`flex-1 h-10 rounded-xl text-xs font-extrabold tabular-nums transition-all cursor-pointer active:scale-95 ${
                              active
                                ? "bg-[#1C7D5A] text-white shadow-xs"
                                : "text-fg-muted hover:text-fg-main"
                            }`}
                          >
                            {yr}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Admission Date */}
                  <div>
                    <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                      {isBangla ? "ভর্তির তারিখ" : "Admission Date"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.admissionDate}
                      onChange={(e) =>
                        handleInputChange(null, "admissionDate", e.target.value)
                      }
                      className="w-full h-12 px-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
                    />
                  </div>
                </div>
              </section>

              {/* Guardian Mode Segmented Control */}
              {!isEdit && (
                <div className="bg-surface border border-border rounded-2xl p-1.5 shadow-xs flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setUseExistingGuardian(false)}
                    className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none ${
                      !useExistingGuardian
                        ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                        : "text-fg-muted hover:text-fg-main"
                    }`}
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>{isBangla ? "নতুন অভিভাবক" : "New Guardian"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUseExistingGuardian(true)}
                    className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none ${
                      useExistingGuardian
                        ? "bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20"
                        : "text-fg-muted hover:text-fg-main"
                    }`}
                  >
                    <Search className="w-4 h-4 shrink-0" />
                    <span>
                      {isBangla
                        ? `পূর্বের অভিভাবক (${guardians.length})`
                        : `Existing (${guardians.length})`}
                    </span>
                  </button>
                </div>
              )}

              {/* Existing Guardian Search List */}
              {useExistingGuardian ? (
                <section className="bg-surface border border-border rounded-3xl p-4 shadow-xs space-y-3 animate-in fade-in duration-200">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#1C7D5A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={guardianSearchTerm}
                      onChange={(e) => setGuardianSearchTerm(e.target.value)}
                      placeholder={
                        isBangla
                          ? "পিতা/মাতার নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
                          : "Search by father, mother or phone..."
                      }
                      className="w-full h-12 pl-10 pr-9 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus:border-[#1C7D5A] focus:bg-white dark:focus:bg-slate-900 text-base sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/60 outline-none transition-all"
                    />
                    {guardianSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setGuardianSearchTerm("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-fg-muted flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-0.5">
                    {filteredGuardians.length > 0 ? (
                      filteredGuardians.map((g) => (
                        <button
                          key={g._id}
                          type="button"
                          onClick={() => selectGuardian(g)}
                          className="w-full text-left p-3.5 rounded-2xl bg-background border border-border hover:border-[#1C7D5A]/50 active:scale-[0.985] transition-all cursor-pointer flex items-center justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-2xl bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 font-extrabold text-sm flex items-center justify-center shrink-0">
                              {getInitials(g.fatherName, "G")}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-extrabold text-sm text-fg-main truncate group-hover:text-[#1C7D5A]">
                                  {g.fatherName || "N/A"}
                                </span>
                                {g.motherName && (
                                  <span className="text-[11px] text-fg-muted truncate">
                                    • {g.motherName}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-1 text-[11px] text-fg-muted flex-wrap">
                                <span className="inline-flex items-center gap-1 font-bold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                                  <Phone className="w-3 h-3" />
                                  {g.contact || "N/A"}
                                </span>
                                {g.address && (
                                  <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                                    <MapPin className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{g.address}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-fg-muted group-hover:text-[#1C7D5A] shrink-0" />
                        </button>
                      ))
                    ) : (
                      <div className="py-10 text-center space-y-2 rounded-2xl border border-dashed border-border">
                        <Users className="w-9 h-9 text-fg-muted/40 mx-auto" />
                        <p className="text-xs font-bold text-fg-muted">
                          {guardianSearchTerm
                            ? isBangla
                              ? "কোনো অভিভাবক পাওয়া যায়নি"
                              : "No matching guardians found"
                            : isBangla
                              ? "তালিকায় কোনো অভিভাবক নেই"
                              : "No guardians available"}
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              ) : formData.guardian_id && !isEdit ? (
                /* Selected Existing Guardian Hero Card */
                <section className="rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-4 sm:p-5 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
                  <div className="relative z-10 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-extrabold text-base shrink-0">
                          {getInitials(formData.guardian.fatherName, "G")}
                        </div>
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-[#FDE68A] mb-1">
                            <UserCheck className="w-3 h-3" />
                            {isBangla ? "নির্বাচিত অভিভাবক" : "Selected Guardian"}
                          </span>
                          <h3 className="text-base font-extrabold truncate">
                            {formData.guardian.fatherName}
                          </h3>
                          <p className="text-xs text-emerald-100/80 truncate">
                            {isBangla ? "মাতা:" : "Mother:"} {formData.guardian.motherName}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={clearSelectedGuardian}
                        className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{isBangla ? "বদলান" : "Change"}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-white/15 text-xs">
                      <div className="flex items-center gap-2 text-emerald-50">
                        <Phone className="w-3.5 h-3.5 text-[#EAB33C] shrink-0" />
                        <span className="font-bold tabular-nums">
                          {formData.guardian.contact || "N/A"}
                        </span>
                      </div>
                      {formData.guardian.email && (
                        <div className="flex items-center gap-2 text-emerald-50 truncate">
                          <Mail className="w-3.5 h-3.5 text-[#EAB33C] shrink-0" />
                          <span className="truncate">{formData.guardian.email}</span>
                        </div>
                      )}
                      <div className="sm:col-span-2 flex items-start gap-2 text-emerald-50/90">
                        <MapPin className="w-3.5 h-3.5 text-[#EAB33C] shrink-0 mt-0.5" />
                        <span>{formData.guardian.address || "N/A"}</span>
                      </div>
                    </div>
                  </div>
                </section>
              ) : (
                /* New Guardian Form Card */
                <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-fg-main">
                        {isBangla ? "অভিভাবকের তথ্য" : "Guardian Details"}
                      </h2>
                      <p className="text-[11px] text-fg-muted">
                        {isBangla
                          ? "পিতা-মাতার নাম, মোবাইল ও ঠিকানা দিন"
                          : "Enter parents name, phone & address"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "পিতার নাম" : "Father's Name"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.guardian.fatherName}
                        onChange={(e) =>
                          handleInputChange("guardian", "fatherName", e.target.value)
                        }
                        placeholder={isBangla ? "পিতার পূর্ণ নাম লিখুন" : "Enter father's name"}
                        className="w-full h-12 px-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "মাতার নাম" : "Mother's Name"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.guardian.motherName}
                        onChange={(e) =>
                          handleInputChange("guardian", "motherName", e.target.value)
                        }
                        placeholder={isBangla ? "মাতার পূর্ণ নাম লিখুন" : "Enter mother's name"}
                        className="w-full h-12 px-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "মোবাইল নম্বর (পিতা)" : "Father's Phone"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={formData.guardian.contact}
                          onChange={(e) =>
                            handleInputChange("guardian", "contact", e.target.value)
                          }
                          placeholder="01XXXXXXXXX"
                          className="w-full h-12 pl-10 pr-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-bold tabular-nums text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "মোবাইল নম্বর (মাতা)" : "Mother's Phone"}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={formData.guardian.motherContact || ""}
                          onChange={(e) =>
                            handleInputChange("guardian", "motherContact", e.target.value)
                          }
                          placeholder="01XXXXXXXXX"
                          className="w-full h-12 pl-10 pr-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-bold tabular-nums text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "পিতার পেশা" : "Father's Occupation"}
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={formData.guardian.fatherOccupation}
                          onChange={(e) =>
                            handleInputChange(
                              "guardian",
                              "fatherOccupation",
                              e.target.value
                            )
                          }
                          placeholder={isBangla ? "যেমন: ব্যবসা / চাকরি" : "Occupation"}
                          className="w-full h-12 pl-10 pr-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "মাতার পেশা" : "Mother's Occupation"}
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={formData.guardian.motherOccupation}
                          onChange={(e) =>
                            handleInputChange(
                              "guardian",
                              "motherOccupation",
                              e.target.value
                            )
                          }
                          placeholder={isBangla ? "যেমন: গৃহিণী / শিক্ষিকা" : "Occupation"}
                          className="w-full h-12 pl-10 pr-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                        {isBangla ? "বর্তমান ঠিকানা" : "Present Address"}{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        value={formData.guardian.address}
                        onChange={(e) =>
                          handleInputChange("guardian", "address", e.target.value)
                        }
                        placeholder={
                          isBangla
                            ? "গ্রাম/মহল্লা, ডাকঘর, উপজেলা, জেলা লিখুন..."
                            : "Enter full address..."
                        }
                        className="w-full px-3.5 py-3 bg-background border border-border rounded-2xl text-base sm:text-sm font-semibold text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors resize-none"
                      />
                    </div>
                  </div>

                  {/* Collapsible Compact NID / Document Uploads */}
                  <div className="pt-2 border-t border-border">
                    <button
                      type="button"
                      onClick={() => setShowGuardianDocs((prev) => !prev)}
                      className="w-full py-2 flex items-center justify-between text-xs font-extrabold text-[#1C7D5A] dark:text-emerald-300 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Upload className="w-4 h-4" />
                        {isBangla
                          ? "এনআইডি ও ডকুমেন্ট ছবি যুক্ত করুন (ঐচ্ছিক)"
                          : "Attach NID / Document Photos (Optional)"}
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
                      <div className="grid grid-cols-3 gap-2.5 pt-3 animate-in fade-in duration-200">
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
                          const imgSrc = formData.guardian[doc.field];
                          return (
                            <div
                              key={doc.field}
                              className="relative rounded-2xl border border-dashed border-border bg-background p-2.5 flex flex-col items-center justify-center gap-1.5 text-center"
                            >
                              {imgSrc ? (
                                <>
                                  <img
                                    src={imgSrc}
                                    alt={doc.label}
                                    className="w-14 h-14 rounded-xl object-cover border border-border"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleInputChange("guardian", doc.field, "")
                                    }
                                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </>
                              ) : (
                                <label className="w-full py-2 flex flex-col items-center justify-center gap-1 cursor-pointer">
                                  <div className="w-10 h-10 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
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
                                      handleImageUpload(
                                        e.target.files?.[0],
                                        "guardian",
                                        doc.field
                                      )
                                    }
                                  />
                                </label>
                              )}
                              {imgSrc && (
                                <span className="text-[10px] font-bold text-[#1C7D5A] truncate max-w-full">
                                  {doc.label}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ============================================================
              STEP 2: STUDENTS & CLASS
             ============================================================ */}
          {activeStep === 2 && currentStudent && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {renderStudentSwitcherRail()}

              <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-5">
                {/* Student Card Header with Avatar Upload + Name */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Tap-to-upload Avatar */}
                    <div className="relative shrink-0">
                      <label className="block cursor-pointer group">
                        {currentStudent.photo ? (
                          <img
                            src={currentStudent.photo}
                            alt="Student"
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#1C7D5A]/30 shadow-sm"
                          />
                        ) : (
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#1C7D5A]/15 to-emerald-500/10 border border-dashed border-[#1C7D5A]/40 flex flex-col items-center justify-center text-[#1C7D5A] dark:text-emerald-300">
                            <User className="w-6 h-6" />
                            <span className="text-[9px] font-extrabold mt-0.5">
                              {isBangla ? "ছবি" : "Photo"}
                            </span>
                          </div>
                        )}
                        <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-xl bg-[#1C7D5A] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                          <Camera className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(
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
                          onClick={() =>
                            handleStudentChange(activeStudentIdx, "photo", "")
                          }
                          className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-xs cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300">
                          ID: {currentStudent.student_id || "NEW"}
                        </span>
                        <span className="text-[11px] font-bold text-fg-muted">
                          {isBangla
                            ? `শিক্ষার্থী ${activeStudentIdx + 1}`
                            : `Student ${activeStudentIdx + 1}`}
                        </span>
                      </div>

                      <input
                        type="text"
                        value={currentStudent.firstName}
                        onChange={(e) =>
                          handleStudentChange(
                            activeStudentIdx,
                            "firstName",
                            e.target.value
                          )
                        }
                        placeholder={
                          isBangla
                            ? "শিক্ষার্থীর পূর্ণ নাম লিখুন *"
                            : "Enter student full name *"
                        }
                        className="w-full h-11 px-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-bold text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] transition-colors"
                      />
                    </div>
                  </div>

                  {formData.students.length > 1 && !isEdit && (
                    <button
                      type="button"
                      onClick={() => removeStudent(activeStudentIdx)}
                      title={isBangla ? "শিক্ষার্থী বাদ দিন" : "Remove Student"}
                      className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Gender Segmented Toggle & DOB */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                      {isBangla ? "লিঙ্গ" : "Gender"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="bg-background border border-border rounded-2xl p-1 grid grid-cols-2 gap-1">
                      {[
                        { value: "Male", label: isBangla ? "ছেলে (Male)" : "Male" },
                        { value: "Female", label: isBangla ? "মেয়ে (Female)" : "Female" },
                      ].map((gOpt) => {
                        const active = currentStudent.gender === gOpt.value;
                        return (
                          <button
                            key={gOpt.value}
                            type="button"
                            onClick={() =>
                              handleStudentChange(
                                activeStudentIdx,
                                "gender",
                                gOpt.value
                              )
                            }
                            className={`h-10 rounded-xl text-xs font-extrabold transition-all cursor-pointer active:scale-95 ${
                              active
                                ? "bg-[#1C7D5A] text-white shadow-xs"
                                : "text-fg-muted hover:text-fg-main"
                            }`}
                          >
                            {gOpt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                      {isBangla ? "জন্ম তারিখ" : "Date of Birth"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={currentStudent.dateOfBirth}
                      onChange={(e) =>
                        handleStudentChange(
                          activeStudentIdx,
                          "dateOfBirth",
                          e.target.value
                        )
                      }
                      className="w-full h-12 px-3.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-bold text-fg-main outline-none focus:border-[#1C7D5A] transition-colors"
                    />
                  </div>
                </div>

                {/* Blood Group Tactile Pills */}
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-2 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-rose-500" />
                    <span>{isBangla ? "রক্তের গ্রুপ (ঐচ্ছিক)" : "Blood Group (Optional)"}</span>
                  </label>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {BLOOD_GROUPS.map((bg) => {
                      const active = currentStudent.bloodGroup === bg;
                      return (
                        <button
                          key={bg}
                          type="button"
                          onClick={() =>
                            handleStudentChange(
                              activeStudentIdx,
                              "bloodGroup",
                              active ? "" : bg
                            )
                          }
                          className={`min-w-[46px] h-10 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer shrink-0 active:scale-95 ${
                            active
                              ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                              : "bg-background text-fg-muted border-border hover:text-fg-main"
                          }`}
                        >
                          {bg}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Class Selector Chips */}
                <div className="pt-2 border-t border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-fg-main flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#1C7D5A]" />
                      <span>
                        {isBangla ? "ভর্তির শ্রেণি / জামাত নির্বাচন করুন" : "Select Class"}
                      </span>
                      <span className="text-rose-500">*</span>
                    </label>
                  </div>

                  {classes.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {classes.map((cls) => {
                        const active = currentStudent.class_id === cls._id;
                        return (
                          <button
                            key={cls._id}
                            type="button"
                            onClick={() =>
                              handleStudentChange(
                                activeStudentIdx,
                                "class_id",
                                cls._id
                              )
                            }
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 flex items-center justify-between gap-2 ${
                              active
                                ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-md shadow-[#1C7D5A]/20"
                                : "bg-background border-border text-fg-main hover:border-[#1C7D5A]/45"
                            }`}
                          >
                            <span className="text-xs font-extrabold truncate">
                              {cls.name}
                            </span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-background border border-border text-xs text-fg-muted text-center">
                      {isBangla ? "কোনো শ্রেণি পাওয়া যায়নি" : "No classes found"}
                    </div>
                  )}

                  {/* Section Chips (auto-shown when selected class has sections) */}
                  {currentStudent.class_id && currentStudentSections.length > 0 && (
                    <div className="pt-2 animate-in fade-in duration-200">
                      <label className="text-xs font-bold text-fg-muted mb-2 block">
                        {isBangla ? "শাখা / সেকশন (ঐচ্ছিক)" : "Section (Optional)"}
                      </label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {currentStudentSections.map((sec) => {
                          const active = currentStudent.section_id === sec._id;
                          return (
                            <button
                              key={sec._id}
                              type="button"
                              onClick={() =>
                                handleStudentChange(
                                  activeStudentIdx,
                                  "section_id",
                                  active ? "" : sec._id
                                )
                              }
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                                active
                                  ? "bg-[#123628] text-white border-[#123628]"
                                  : "bg-background text-fg-muted border-border hover:text-fg-main"
                              }`}
                            >
                              {sec.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================
              STEP 3: BOARDING, TRANSPORT, FEES & REVIEW
             ============================================================ */}
          {activeStep === 3 && currentStudent && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {formData.students.length > 1 && renderStudentSwitcherRail()}

              {/* 1. Boarding & Residential Setup */}
              <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-emerald-500/12 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Utensils className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-fg-main">
                        {isBangla ? "আবাসিক ও বোর্ডিং" : "Boarding & Meal"}
                      </h2>
                      <p className="text-[11px] text-fg-muted">
                        {isBangla
                          ? "থাকা-খাওয়া ও মিল প্যাকেজ সেট করুন"
                          : "Residential type & meal plan"}
                      </p>
                    </div>
                  </div>
                  {currentStudent.boarding?.enrolled && (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#1C7D5A] text-white tabular-nums">
                      {formatCurrency(computeBoardingNetFee(currentStudent.boarding))}/মাস
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    {
                      key: "none",
                      label: "বোর্ডিং নয়",
                      sub: "শুধু একাডেমিক",
                      active: !currentStudent.boarding?.enrolled,
                    },
                    {
                      key: "Residential",
                      label: "আবাসিক",
                      sub: "পূর্ণ বোর্ডিং (৩ বেলা)",
                      active:
                        currentStudent.boarding?.enrolled &&
                        currentStudent.boarding?.residential_type === "Residential",
                    },
                    {
                      key: "Lillah",
                      label: "লিল্লাহ / ফ্রি",
                      sub: "০৳ ফি (১০০% ছাড়)",
                      active:
                        currentStudent.boarding?.enrolled &&
                        currentStudent.boarding?.residential_type === "Lillah",
                    },
                    {
                      key: "Non-Residential",
                      label: "অনাবাসিক মিল",
                      sub: "ডে-কেয়ার / দুপুর",
                      active:
                        currentStudent.boarding?.enrolled &&
                        currentStudent.boarding?.residential_type === "Non-Residential",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleBoardingPreset(activeStudentIdx, opt.key)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 ${
                        opt.active
                          ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-md shadow-[#1C7D5A]/20"
                          : "bg-background text-fg-main border-border hover:border-[#1C7D5A]/45"
                      }`}
                    >
                      <div className="text-xs font-extrabold">{opt.label}</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          opt.active ? "text-emerald-100/90" : "text-fg-muted"
                        }`}
                      >
                        {opt.sub}
                      </div>
                    </button>
                  ))}
                </div>

                {currentStudent.boarding?.enrolled && (
                  <div className="pt-3 border-t border-border space-y-3 animate-in fade-in duration-200">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          মিল প্যাকেজ
                        </label>
                        <select
                          value={currentStudent.boarding?.meal_plan_id || "full_3_meals"}
                          onChange={(e) =>
                            handleBoardingPlanChange(activeStudentIdx, e.target.value)
                          }
                          className="w-full h-11 px-3 bg-background border border-border rounded-xl text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                        >
                          {MEAL_PLANS.map((plan) => (
                            <option key={plan.id} value={plan.id}>
                              {plan.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          মাসিক ফি (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          disabled={currentStudent.boarding?.residential_type === "Lillah"}
                          value={currentStudent.boarding?.monthly_fee ?? 0}
                          onChange={(e) =>
                            handleStudentChange(
                              activeStudentIdx,
                              "monthly_fee",
                              Number(e.target.value) || 0,
                              "boarding"
                            )
                          }
                          className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-extrabold tabular-nums text-fg-main outline-none focus:border-[#1C7D5A] disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          ছাড় / Waiver (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={currentStudent.boarding?.residential_type === "Lillah"}
                          value={currentStudent.boarding?.waiver_percent ?? 0}
                          onChange={(e) =>
                            handleStudentChange(
                              activeStudentIdx,
                              "waiver_percent",
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              "boarding"
                            )
                          }
                          className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-extrabold tabular-nums text-fg-main outline-none focus:border-[#1C7D5A] disabled:opacity-50"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          বিলিং মোড
                        </label>
                        <select
                          value={currentStudent.boarding?.billing_mode || "Fixed"}
                          onChange={(e) =>
                            handleStudentChange(
                              activeStudentIdx,
                              "billing_mode",
                              e.target.value,
                              "boarding"
                            )
                          }
                          className="w-full h-11 px-3 bg-background border border-border rounded-xl text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                        >
                          <option value="Fixed">ফিক্সড মাসিক ফি</option>
                          <option value="MealRate">মিল-রেট অনুযায়ী</option>
                        </select>
                      </div>
                    </div>

                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-xl font-medium">
                      ভর্তি সম্পন্ন হলেই শিক্ষার্থী অটোমেটিক বোর্ডিং রোস্টার ও মাসিক বিলিংয়ে যুক্ত হবে।
                    </p>
                  </div>
                )}
              </section>

              {/* 2. Transport Setup */}
              <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <Bus className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-fg-main">
                        {isBangla ? "পরিবহন / গাড়ি সুবিধা" : "Transport"}
                      </h2>
                      <p className="text-[11px] text-fg-muted">
                        {currentStudent.transport?.required
                          ? `নিট: ${formatCurrency(computeTransportNetFee(currentStudent.transport))}/মাস`
                          : isBangla
                            ? "গাড়ি প্রয়োজন হলে চালু করুন"
                            : "Toggle on if transport is needed"}
                      </p>
                    </div>
                  </div>

                  {/* Native App Switch */}
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={Boolean(currentStudent.transport?.required)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const firstRoute =
                          transportRoutes.find((r) => r.status === "Active") ||
                          transportRoutes[0];
                        const firstStop = firstRoute?.stops?.[0];
                        setFormData((prev) => {
                          const updatedStudents = prev.students.map((stu, idx) => {
                            if (idx !== activeStudentIdx) return stu;
                            return {
                              ...stu,
                              transport: checked
                                ? {
                                    ...DEFAULT_TRANSPORT,
                                    required: true,
                                    route_id: stu.transport?.route_id || firstRoute?._id || "",
                                    route: stu.transport?.route || firstRoute?.route_name || "",
                                    stoppage:
                                      stu.transport?.stoppage || firstStop?.stop_name || "",
                                    monthly_fee:
                                      stu.transport?.monthly_fee ||
                                      firstStop?.monthly_fee ||
                                      firstRoute?.default_fee ||
                                      0,
                                  }
                                : { ...DEFAULT_TRANSPORT, required: false },
                            };
                          });
                          return { ...prev, students: updatedStudents };
                        });
                      }}
                    />
                    <div className="w-12 h-7 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-[#1C7D5A] transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:w-[22px] after:h-[22px] after:bg-white after:rounded-full after:shadow-xs after:transition-transform peer-checked:after:translate-x-5" />
                  </label>
                </div>

                {currentStudent.transport?.required && (
                  <div className="pt-3 border-t border-border space-y-3 animate-in fade-in duration-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          রুট নির্বাচন
                        </label>
                        {transportRoutes.length > 0 ? (
                          <select
                            value={currentStudent.transport?.route_id || ""}
                            onChange={(e) => {
                              const r = transportRoutes.find(
                                (rt) => rt._id === e.target.value
                              );
                              const firstStop = r?.stops?.[0];
                              setFormData((prev) => ({
                                ...prev,
                                students: prev.students.map((stu, idx) =>
                                  idx !== activeStudentIdx
                                    ? stu
                                    : {
                                        ...stu,
                                        transport: {
                                          ...stu.transport,
                                          route_id: e.target.value,
                                          route: r?.route_name || "",
                                          stoppage: firstStop?.stop_name || "",
                                          monthly_fee:
                                            firstStop?.monthly_fee ?? r?.default_fee ?? 0,
                                        },
                                      }
                                ),
                              }));
                            }}
                            className="w-full h-11 px-3 bg-background border border-border rounded-xl text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                          >
                            <option value="">রুট বেছে নিন</option>
                            {transportRoutes.map((r) => (
                              <option key={r._id} value={r._id}>
                                {r.route_name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            value={currentStudent.transport?.route || ""}
                            onChange={(e) =>
                              handleStudentChange(
                                activeStudentIdx,
                                "route",
                                e.target.value,
                                "transport"
                              )
                            }
                            placeholder="রুটের নাম লিখুন"
                            className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                          />
                        )}
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          স্টপেজ
                        </label>
                        {(() => {
                          const matchedRoute = transportRoutes.find(
                            (r) => r._id === currentStudent.transport?.route_id
                          );
                          if (matchedRoute?.stops?.length > 0) {
                            return (
                              <select
                                value={currentStudent.transport?.stoppage || ""}
                                onChange={(e) => {
                                  const st = matchedRoute.stops.find(
                                    (s) => s.stop_name === e.target.value
                                  );
                                  setFormData((prev) => ({
                                    ...prev,
                                    students: prev.students.map((stu, idx) =>
                                      idx !== activeStudentIdx
                                        ? stu
                                        : {
                                            ...stu,
                                            transport: {
                                              ...stu.transport,
                                              stoppage: e.target.value,
                                              monthly_fee:
                                                st?.monthly_fee ??
                                                matchedRoute.default_fee ??
                                                0,
                                            },
                                          }
                                    ),
                                  }));
                                }}
                                className="w-full h-11 px-3 bg-background border border-border rounded-xl text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A]"
                              >
                                <option value="">স্টপেজ বেছে নিন</option>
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
                              value={currentStudent.transport?.stoppage || ""}
                              onChange={(e) =>
                                handleStudentChange(
                                  activeStudentIdx,
                                  "stoppage",
                                  e.target.value,
                                  "transport"
                                )
                              }
                              placeholder="স্টপেজের নাম"
                              className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A]"
                            />
                          );
                        })()}
                      </div>
                    </div>

                    {/* Trip Type Pills */}
                    <div>
                      <label className="text-[11px] font-bold text-fg-muted mb-1.5 block">
                        ট্রিপ ধরন
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 bg-background border border-border rounded-xl p-1">
                        {[
                          { value: "Both", label: "আসা + যাওয়া" },
                          { value: "Pickup", label: "শুধু আসা" },
                          { value: "Drop", label: "শুধু যাওয়া" },
                        ].map((trip) => {
                          const active =
                            (currentStudent.transport?.trip_type || "Both") === trip.value;
                          return (
                            <button
                              key={trip.value}
                              type="button"
                              onClick={() =>
                                handleStudentChange(
                                  activeStudentIdx,
                                  "trip_type",
                                  trip.value,
                                  "transport"
                                )
                              }
                              className={`h-9 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                                active
                                  ? "bg-[#1C7D5A] text-white shadow-xs"
                                  : "text-fg-muted hover:text-fg-main"
                              }`}
                            >
                              {trip.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          মাসিক ফি (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={currentStudent.transport?.monthly_fee ?? 0}
                          onChange={(e) =>
                            handleStudentChange(
                              activeStudentIdx,
                              "monthly_fee",
                              Number(e.target.value) || 0,
                              "transport"
                            )
                          }
                          className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-extrabold tabular-nums text-fg-main outline-none focus:border-[#1C7D5A]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-fg-muted mb-1 block">
                          ছাড় / Waiver (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={currentStudent.transport?.waiver_percent ?? 0}
                          onChange={(e) =>
                            handleStudentChange(
                              activeStudentIdx,
                              "waiver_percent",
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              "transport"
                            )
                          }
                          className="w-full h-11 px-3 bg-background border border-border rounded-xl text-sm font-extrabold tabular-nums text-fg-main outline-none focus:border-[#1C7D5A]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* 3. Academic & Admission Fee Setup */}
              {feeTypes?.length > 0 && (
                <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Calculator className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-extrabold text-fg-main">
                          {isBangla ? "ভর্তি ও একাডেমিক ফি সেটআপ" : "Fee Setup"}
                        </h2>
                        <p className="text-[11px] text-fg-muted">
                          {isBangla
                            ? "প্রয়োজনীয় ফি খাত চালু করে পরিমাণ লিখুন"
                            : "Enable fee heads and enter amounts"}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                      ৳{" "}
                      {Object.values(currentStudent.fees || {})
                        .reduce((a, b) => a + (Number(b) || 0), 0)
                        .toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {feeTypes.map((type, i) => {
                      const isChecked = currentStudent.fees?.[type.name] !== undefined;
                      return (
                        <div
                          key={type._id || i}
                          className={`p-3.5 rounded-2xl border transition-all ${
                            isChecked
                              ? "bg-[#1C7D5A]/6 border-[#1C7D5A]/40"
                              : "bg-background border-border"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                  isChecked
                                    ? "bg-[#1C7D5A] text-white"
                                    : "bg-slate-100 dark:bg-slate-800 text-fg-muted"
                                }`}
                              >
                                <Home className="w-4 h-4" />
                              </div>
                              <span className="text-xs sm:text-sm font-bold text-fg-main truncate">
                                {type?.name}
                              </span>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={isChecked}
                                onChange={(e) => {
                                  const currentFees = { ...(currentStudent.fees || {}) };
                                  if (e.target.checked) {
                                    currentFees[type.name] = "0";
                                    if (
                                      isBoardingFeeName(type.name) &&
                                      !currentStudent.boarding?.enrolled
                                    ) {
                                      handleBoardingPreset(activeStudentIdx, "Residential");
                                    }
                                  } else {
                                    delete currentFees[type.name];
                                  }
                                  handleStudentChange(
                                    activeStudentIdx,
                                    "fees",
                                    currentFees
                                  );
                                }}
                              />
                              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-[#1C7D5A] transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:w-5 after:h-5 after:bg-white after:rounded-full after:shadow-xs after:transition-transform peer-checked:after:translate-x-5" />
                            </label>
                          </div>

                          {isChecked && (
                            <div className="mt-2.5 relative animate-in fade-in duration-150">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#1C7D5A]">
                                ৳
                              </span>
                              <input
                                type="number"
                                min={0}
                                value={currentStudent.fees[type.name]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const currentFees = { ...(currentStudent.fees || {}) };
                                  currentFees[type.name] = val;
                                  handleStudentChange(
                                    activeStudentIdx,
                                    "fees",
                                    currentFees
                                  );
                                  if (
                                    isBoardingFeeName(type.name) &&
                                    currentStudent.boarding?.enrolled &&
                                    currentStudent.boarding?.residential_type !== "Lillah"
                                  ) {
                                    handleStudentChange(
                                      activeStudentIdx,
                                      "monthly_fee",
                                      Number(val) || 0,
                                      "boarding"
                                    );
                                  }
                                }}
                                placeholder="0"
                                className="w-full h-10 pl-7 pr-3 bg-surface border border-[#1C7D5A]/30 rounded-xl text-sm font-extrabold tabular-nums text-fg-main outline-none focus:border-[#1C7D5A]"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 4. Optional Note */}
              <section className="bg-surface border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-2">
                <label className="text-xs font-extrabold text-fg-main flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#1C7D5A]" />
                  <span>{isBangla ? "বিশেষ নোট / মন্তব্য (ঐচ্ছিক)" : "Note (Optional)"}</span>
                </label>
                <textarea
                  rows={2}
                  value={currentStudent.note}
                  onChange={(e) =>
                    handleStudentChange(activeStudentIdx, "note", e.target.value)
                  }
                  placeholder={
                    isBangla
                      ? "শিক্ষার্থী সম্পর্কে বিশেষ কোনো তথ্য থাকলে লিখুন..."
                      : "Any special notes about the student..."
                  }
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-base sm:text-sm font-medium text-fg-main placeholder:text-fg-muted/50 outline-none focus:border-[#1C7D5A] resize-none"
                />
              </section>

              {/* 5. Live Admission Summary Card */}
              <section className="rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-4 sm:p-5 text-white shadow-lg relative overflow-hidden">
                <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-[#FDE68A]">
                      <Sparkles className="w-3 h-3" />
                      {isBangla ? "ভর্তি সারসংক্ষেপ" : "Admission Summary"}
                    </span>
                    <span className="text-xs font-bold text-emerald-100">
                      {formData.academicYear} • {summaryStats.studentCount}{" "}
                      {isBangla ? "জন" : "Student(s)"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2.5 rounded-2xl bg-white/10 border border-white/10">
                      <span className="text-[10px] text-emerald-100/80 block">
                        {isBangla ? "ভর্তি/অন্যান্য ফি" : "Admission Fees"}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold tabular-nums">
                        ৳ {summaryStats.admissionFeesTotal.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-white/10 border border-white/10">
                      <span className="text-[10px] text-emerald-100/80 block">
                        {isBangla ? "মাসিক সুবিধা" : "Monthly Facilities"}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold tabular-nums">
                        ৳ {summaryStats.monthlyFacilitiesTotal.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-[#EAB33C]/20 border border-[#EAB33C]/40">
                      <span className="text-[10px] text-[#FDE68A] block font-bold">
                        {isBangla ? "মোট হিসাব" : "Total"}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-[#FDE68A] tabular-nums">
                        ৳ {summaryStats.grandTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-emerald-100/90 pt-2 border-t border-white/15">
                    <span className="truncate">
                      {isBangla ? "অভিভাবক:" : "Guardian:"}{" "}
                      <strong>{formData.guardian.fatherName || "---"}</strong>
                    </span>
                    <span className="tabular-nums shrink-0 font-bold">
                      {formData.guardian.contact || "---"}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================
              DESKTOP INLINE ACTION BAR
             ============================================================ */}
          <div className="hidden md:flex items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              {activeStep > 1 && (
                <button
                  type="button"
                  onClick={() => goToStep(activeStep - 1)}
                  className="px-4 py-3 rounded-2xl bg-surface border border-border text-fg-main text-xs font-extrabold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{isBangla ? "পূর্ববর্তী ধাপ" : "Previous"}</span>
                </button>
              )}
              {!isEdit && (
                <button
                  type="button"
                  onClick={() => resetFormState(true)}
                  className="px-4 py-3 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/20 cursor-pointer transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isBangla ? "রিসেট" : "Reset"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {isEdit && activeStep < 3 && (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-3 rounded-2xl bg-surface border border-[#1C7D5A]/40 text-[#1C7D5A] dark:text-emerald-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer hover:bg-[#1C7D5A]/10"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{isBangla ? "সরাসরি আপডেট করুন" : "Save Changes"}</span>
                </button>
              )}

              {activeStep < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-sm font-extrabold shadow-lg shadow-[#1C7D5A]/20 flex items-center gap-2 cursor-pointer hover:opacity-95 active:scale-95 transition-all"
                >
                  <span>{isBangla ? "পরবর্তী ধাপ" : "Next Step"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-sm font-extrabold shadow-lg shadow-[#1C7D5A]/20 flex items-center gap-2 cursor-pointer hover:opacity-95 active:scale-95 transition-all disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    {isEdit
                      ? isBangla
                        ? "আপডেট সম্পন্ন করুন"
                        : "Update Admission"
                      : isBangla
                        ? "ভর্তি সম্পন্ন ও ভাউচার"
                        : "Complete Admission"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* ================================================================
          MOBILE STICKY THUMB-ZONE ACTION BAR (Above MobileBottomNav)
         ================================================================ */}
      {!initialLoading && (
        <div
          className="md:hidden fixed left-0 right-0 z-20 px-3 py-2.5 bg-surface/95 backdrop-blur-lg border-t border-border shadow-[0_-6px_24px_rgba(0,0,0,0.08)] flex items-center justify-between gap-2.5"
          style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}
        >
          {activeStep > 1 ? (
            <button
              type="button"
              onClick={() => goToStep(activeStep - 1)}
              className="h-11 px-3.5 rounded-2xl bg-background border border-border text-fg-main text-xs font-extrabold flex items-center gap-1 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{isBangla ? "পূর্ববর্তী" : "Back"}</span>
            </button>
          ) : (
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-fg-muted block">
                {isBangla ? "মোট শিক্ষার্থী" : "Students"}
              </span>
              <span className="text-sm font-extrabold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                {formData.students.length} {isBangla ? "জন" : "Student"}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 flex-1 justify-end">
            {activeStep === 3 && (
              <div className="text-right mr-1 hidden xs:block">
                <span className="text-[10px] font-bold text-fg-muted block">
                  {isBangla ? "মোট" : "Total"}
                </span>
                <span className="text-sm font-extrabold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                  ৳{summaryStats.grandTotal.toLocaleString()}
                </span>
              </div>
            )}

            {activeStep < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="flex-1 sm:flex-none h-11 px-5 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs font-extrabold shadow-lg shadow-[#1C7D5A]/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{isBangla ? "পরবর্তী ধাপ" : "Next Step"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={loading}
                className="flex-1 sm:flex-none h-11 px-5 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs font-extrabold shadow-lg shadow-[#1C7D5A]/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Receipt className="w-4 h-4" />
                )}
                <span>
                  {isEdit
                    ? isBangla
                      ? "আপডেট করুন"
                      : "Update"
                    : isBangla
                      ? "ভর্তি সম্পন্ন করুন"
                      : "Complete Admission"}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Voucher Modal */}
      {showVoucher && (
        <VoucherModal
          formData={voucherFormData}
          onClose={() => {
            setShowVoucher(false);
            resetFormState(false);
          }}
        />
      )}
    </div>
  );
};

export default CreateAdmission;
