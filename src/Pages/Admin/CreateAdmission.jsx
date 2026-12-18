import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Users,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  AlertTriangle,
  Loader2,
  ShieldAlert,
  ArrowRight,
  Receipt,
  CheckCircle2,
  FileCheck2,
} from "lucide-react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import axiosInstance from "../../api/axiosInstance";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import VoucherModal from "../../components/VoucherModal/VoucherModal";
import { MEAL_PLANS } from "./Boarding/boardingConstants";
import StudentStep from "./Admission/StudentStep";
import GuardianStep from "./Admission/GuardianStep";
import AcademicStep from "./Admission/AcademicStep";
import {
  ACADEMIC_YEARS,
  DEFAULT_BOARDING,
  DEFAULT_TRANSPORT,
  computeBoardingNetFee,
  computeTransportNetFee,
  createEmptyFormData,
  createEmptyStudent,
} from "./Admission/admissionUtils";

const CreateAdmission = () => {
  const { i18n } = useTranslation();
  const isBangla = i18n?.language ? i18n.language.startsWith("bn") : true;
  const { currentMadrasa } = useAuth();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const topRef = useRef(null);

  const isEdit = searchParams.get("edit") === "true";
  const editId = searchParams.get("id");
  const guardianIdParam = searchParams.get("guardianId");

  // Step 1 = শিক্ষার্থী (Student), Step 2 = অভিভাবক (Guardian), Step 3 = একাডেমিক (Academic)
  const [activeStep, setActiveStep] = useState(1);
  const [activeStudentIdx, setActiveStudentIdx] = useState(0);

  // Guardian mode in Step 2: "search" (Screen 2) or "form" (Screen 3)
  const [guardianMode, setGuardianMode] = useState(() =>
    searchParams.get("edit") === "true" || location.state?.preFill
      ? "form"
      : "search"
  );
  const [showGuardianDocs, setShowGuardianDocs] = useState(false);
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
      const [parentsRes, classesRes, sectionsRes, feeTypesRes, routesRes] =
        await Promise.all([
          axiosInstance.get("/v1/parents"),
          axiosInstance.get("/v1/classes"),
          axiosInstance.get("/v1/sections"),
          axiosInstance.get("/fee-type/v1"),
          axiosInstance
            .get("/transport/v1/routes")
            .catch(() => ({ data: { success: false } })),
        ]);

      if (parentsRes.data?.success) {
        const list = parentsRes.data.data || [];
        setGuardians(list);
        if (list.length === 0 && !isEdit && !location.state?.preFill) {
          setGuardianMode("form");
        }
      }
      if (classesRes.data?.success) setClasses(classesRes.data.data || []);
      if (sectionsRes.data?.success) setAllSections(sectionsRes.data.data || []);
      if (feeTypesRes.data?.success) setFeeTypes(feeTypesRes.data.data || []);
      if (routesRes.data?.success) setTransportRoutes(routesRes.data.data || []);
    } catch (err) {
      console.error("Error fetching admission data:", err);
    }
  }, [isEdit, location.state?.preFill]);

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
          examinerName: studentData.examinerName || "",
          admissionTestResult: studentData.admissionTestResult || "",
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
              section_id:
                studentData.section_id?._id || studentData.section_id || "",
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
            localGuardianName: guardianData?.localGuardianName || "",
            localGuardianRelation: guardianData?.localGuardianRelation || "",
            localGuardianContact: guardianData?.localGuardianContact || "",
            email: guardianData?.email || "",
            address: guardianData?.address || "",
            permanentAddress: guardianData?.permanentAddress || "",
            fatherPhoto: guardianData?.fatherPhoto || "",
            motherPhoto: guardianData?.motherPhoto || "",
            guardianNID: guardianData?.guardianNID || "",
          },
          guardian_id: guardianData?._id || guardianIdParam || null,
        });

        setGuardianMode("form");

        if (
          guardianData?.fatherPhoto ||
          guardianData?.motherPhoto ||
          guardianData?.guardianNID ||
          guardianData?.email
        ) {
          setShowGuardianDocs(true);
        }
      }
    } catch (err) {
      console.error("Error fetching edit data:", err);
      toast.error(
        isBangla
          ? "সম্পাদনার তথ্য লোড করা যায়নি"
          : "Failed to load admission details"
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
          address:
            app.guardian?.address?.present || app.guardian?.address || "",
          permanentAddress: app.guardian?.address?.permanent || "",
          fatherPhoto:
            app.guardian?.fatherPhoto || app.guardian?.fatherNID || "",
          motherPhoto:
            app.guardian?.motherPhoto || app.guardian?.motherNID || "",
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
      setGuardianMode("form");
      toast.success(
        isBangla
          ? "আবেদন থেকে তথ্যগুলো লোড করা হয়েছে"
          : "Pre-filled from online application"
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

  const handleTransportToggle = (checked) => {
    const firstRoute =
      transportRoutes.find((r) => r.status === "Active") || transportRoutes[0];
    const firstStop = firstRoute?.stops?.[0];

    setFormData((prev) => ({
      ...prev,
      students: prev.students.map((stu, idx) => {
        if (idx !== activeStudentIdx) return stu;
        return {
          ...stu,
          transport: checked
            ? {
                ...DEFAULT_TRANSPORT,
                required: true,
                route_id: stu.transport?.route_id || firstRoute?._id || "",
                route: stu.transport?.route || firstRoute?.route_name || "",
                stoppage: stu.transport?.stoppage || firstStop?.stop_name || "",
                monthly_fee:
                  stu.transport?.monthly_fee ||
                  firstStop?.monthly_fee ||
                  firstRoute?.default_fee ||
                  0,
              }
            : { ...DEFAULT_TRANSPORT, required: false },
        };
      }),
    }));
  };

  const handleTransportRouteSelect = (routeId) => {
    const r = transportRoutes.find((rt) => rt._id === routeId);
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
                route_id: routeId,
                route: r?.route_name || "",
                stoppage: firstStop?.stop_name || "",
                monthly_fee: firstStop?.monthly_fee ?? r?.default_fee ?? 0,
              },
            }
      ),
    }));
  };

  const handleTransportStopSelect = (matchedRoute, stopName) => {
    const st = matchedRoute.stops.find((s) => s.stop_name === stopName);
    setFormData((prev) => ({
      ...prev,
      students: prev.students.map((stu, idx) =>
        idx !== activeStudentIdx
          ? stu
          : {
              ...stu,
              transport: {
                ...stu.transport,
                stoppage: stopName,
                monthly_fee:
                  st?.monthly_fee ?? matchedRoute.default_fee ?? 0,
              },
            }
      ),
    }));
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
    scrollToTop();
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
        localGuardianName: guardian.localGuardianName || "",
        localGuardianRelation: guardian.localGuardianRelation || "",
        localGuardianContact: guardian.localGuardianContact || "",
        email: guardian.email || "",
        address: guardian.address || "",
        permanentAddress: guardian.permanentAddress || "",
        fatherPhoto: guardian.fatherPhoto || "",
        motherPhoto: guardian.motherPhoto || "",
        guardianNID: guardian.guardianNID || "",
      },
      guardian_id: guardian._id,
    }));
    setGuardianSearchTerm("");
    toast.success(isBangla ? "অভিভাবকের তথ্য নির্বাচিত হয়েছে" : "Guardian selected!");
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
    if (!search) return guardians.slice(0, 30);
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

  // Step Completion Status
  const isStudentComplete = useCallback(
    (stu) => Boolean(stu?.firstName?.trim() && stu?.dateOfBirth && stu?.class_id),
    []
  );

  const isStudentStepValid = useMemo(
    () =>
      formData.students.length > 0 && formData.students.every(isStudentComplete),
    [formData.students, isStudentComplete]
  );

  const isGuardianStepValid = useMemo(() => {
    const g = formData.guardian;
    return Boolean(
      g.fatherName?.trim() &&
        g.motherName?.trim() &&
        g.contact?.trim() &&
        g.address?.trim()
    );
  }, [formData.guardian]);

  const isAcademicStepValid = useMemo(
    () => Boolean(formData.academicYear && formData.admissionDate),
    [formData.academicYear, formData.admissionDate]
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

  const validateStudentStep = () => {
    for (let i = 0; i < formData.students.length; i++) {
      const s = formData.students[i];
      const label =
        s.firstName?.trim() ||
        (isBangla ? `শিক্ষার্থী ${i + 1}` : `Student ${i + 1}`);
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
          isBangla
            ? `${label}-এর জন্ম তারিখ দিন`
            : `Enter date of birth for ${label}`
        );
        return false;
      }
      if (!s.class_id) {
        setActiveStudentIdx(i);
        toast.error(
          isBangla
            ? `${label}-এর শ্রেণি নির্বাচন করুন`
            : `Select class for ${label}`
        );
        return false;
      }
    }
    return true;
  };

  const validateGuardianStep = () => {
    const g = formData.guardian;
    if (!g.fatherName?.trim()) {
      setGuardianMode("form");
      toast.error(
        isBangla ? "পিতার নাম লিখুন বা অভিভাবক নির্বাচন করুন" : "Enter father's name"
      );
      return false;
    }
    if (!g.motherName?.trim()) {
      setGuardianMode("form");
      toast.error(isBangla ? "মাতার নাম লিখুন" : "Enter mother's name");
      return false;
    }
    if (!g.contact?.trim()) {
      setGuardianMode("form");
      toast.error(
        isBangla ? "পিতার মোবাইল নম্বর লিখুন" : "Enter contact number"
      );
      return false;
    }
    if (!g.address?.trim()) {
      setGuardianMode("form");
      toast.error(
        isBangla ? "বর্তমান ঠিকানা লিখুন" : "Enter present address"
      );
      return false;
    }
    return true;
  };

  const validateAcademicStep = () => {
    if (!formData.academicYear) {
      toast.error(
        isBangla ? "শিক্ষাবর্ষ নির্বাচন করুন" : "Select academic year"
      );
      return false;
    }
    if (!formData.admissionDate) {
      toast.error(isBangla ? "ভর্তির তারিখ দিন" : "Select admission date");
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (activeStep === 1) {
      if (!validateStudentStep()) return;
      goToStep(2);
    } else if (activeStep === 2) {
      if (!validateGuardianStep()) return;
      goToStep(3);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateStudentStep()) {
      goToStep(1);
      return;
    }
    if (!validateGuardianStep()) {
      goToStep(2);
      return;
    }
    if (!validateAcademicStep()) {
      goToStep(3);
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

        if (
          !isEdit &&
          location.state?.preFill &&
          location.state?.applicationData?._id
        ) {
          try {
            await axiosInstance.put(
              `/v1/online-admission/${location.state.applicationData._id}/status`,
              { status: "approved" }
            );
          } catch (statusErr) {
            console.error(
              "Failed to update original application status:",
              statusErr
            );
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
            (isBangla
              ? "ভর্তি প্রক্রিয়া সম্পন্ন করা যায়নি"
              : "Failed to process admission")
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
    setGuardianMode(guardians.length > 0 ? "search" : "form");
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

  const currentStudent =
    formData.students[activeStudentIdx] || formData.students[0];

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
      title: isBangla ? "শিক্ষার্থী" : "Student",
      complete: isStudentStepValid,
    },
    {
      num: 2,
      title: isBangla ? "অভিভাবক" : "Guardian",
      complete: isGuardianStepValid,
    },
    {
      num: 3,
      title: isBangla ? "একাডেমিক" : "Academic",
      complete: isAcademicStepValid && isStudentStepValid && isGuardianStepValid,
    },
  ];

  // Progress bar fill width matching the 3-column layout (16.6% -> 50% -> 83.3%)
  const progressPercent =
    activeStep === 1 ? "33.33%" : activeStep === 2 ? "66.66%" : "100%";

  const headerTitle = isEdit
    ? isBangla
      ? "ভর্তি তথ্য সম্পাদনা"
      : "Edit Admission"
    : currentMadrasa?.name ||
      (isBangla ? "নতুন শিক্ষার্থী ভর্তি" : "New Admission");

  return (
    <div
      ref={topRef}
      className="animate-in fade-in duration-300 max-w-2xl mx-auto font-bangla pb-36 md:pb-12 min-h-[calc(100vh-5rem)] rounded-none md:rounded-3xl overflow-x-hidden bg-[#F2F5F3] dark:bg-[#0f172a]"
      style={{
        backgroundImage:
          "radial-gradient(rgba(28, 125, 90, 0.11) 1.15px, transparent 1.15px)",
        backgroundSize: "18px 18px",
      }}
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
                  {isBangla
                    ? "শিক্ষার্থী ধারণক্ষমতা পূর্ণ"
                    : "Student Capacity Reached"}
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
                  আরও শিক্ষার্থী যোগ করতে <strong>সুপার অ্যাডমিনের</strong> সাথে
                  যোগাযোগ করে আপনার প্ল্যান আপগ্রেড করুন।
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
          CLEAN APP HEADER WITH BRAND TOP WAVE (matching template)
         ================================================================ */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 relative overflow-hidden">
        {/* Subtle Brand-Tinted Decorative Top Curve */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#e8f5f0]/90 via-[#fef8eb]/80 to-[#e8f5f0]/70 dark:from-[#123628]/45 dark:via-[#1C7D5A]/15 dark:to-[#123628]/30"
        />

        <div className="relative z-10 px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() =>
                activeStep > 1 ? goToStep(activeStep - 1) : navigate(-1)
              }
              aria-label={isBangla ? "পিছনে যান" : "Go back"}
              className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-fg-main hover:text-[#1C7D5A] active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#123628] dark:text-white tracking-tight truncate leading-tight">
                {headerTitle}
              </h1>
              <p className="text-[11px] font-semibold text-fg-muted truncate">
                {location.state?.preFill
                  ? isBangla
                    ? "অনলাইন আবেদন থেকে লোডকৃত"
                    : "Pre-filled from online application"
                  : isBangla
                    ? "শিক্ষার্থী ভর্তি ফর্ম"
                    : "Student Admission Form"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isEdit && (
              <button
                type="button"
                onClick={() => resetFormState(true)}
                title={isBangla ? "ফর্ম রিসেট করুন" : "Reset Form"}
                className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-fg-muted hover:text-rose-500 active:scale-95 transition-all cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <Link
              to="/admin/student/list"
              className="h-9 px-2.5 rounded-xl bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center gap-1.5 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#e8f5f0] active:scale-95 transition-all shadow-xs"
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
          3-STEP HORIZONTAL PROGRESS TRACK (শিক্ষার্থী • অভিভাবক • একাডেমিক)
         ================================================================ */}
      <div className="px-5 pt-4 pb-3">
        {/* Step Labels */}
        <div className="grid grid-cols-3 text-center mb-2">
          {stepConfig.map((step) => {
            const isCurrent = activeStep === step.num;
            const isPassed = activeStep > step.num || step.complete;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => goToStep(step.num)}
                className={`text-xs sm:text-sm transition-colors cursor-pointer select-none py-0.5 ${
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
          {/* Background Track */}
          <div className="w-full h-2 rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#123628] to-[#1C7D5A] transition-all duration-300"
              style={{ width: progressPercent }}
            />
          </div>

          {/* 3 Centered Checkmark Badges */}
          <div className="absolute inset-0 grid grid-cols-3 items-center pointer-events-none">
            {stepConfig.map((step) => {
              const isCurrent = activeStep === step.num;
              const isDone = activeStep > step.num || step.complete;
              const highlighted = isCurrent || isDone;
              return (
                <div key={step.num} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => goToStep(step.num)}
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

      {/* ================================================================
          MAIN STEP CONTENT
         ================================================================ */}
      {initialLoading ? (
        <div className="px-4 space-y-3.5 pt-2">
          <div className="w-22 h-22 rounded-full bg-white/80 dark:bg-slate-800 animate-pulse mx-auto" />
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 rounded-xl bg-white/80 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="px-4 sm:px-6 pt-1 space-y-4">
          {activeStep === 1 && (
            <StudentStep
              isBangla={isBangla}
              isEdit={isEdit}
              students={formData.students}
              activeStudentIdx={activeStudentIdx}
              setActiveStudentIdx={setActiveStudentIdx}
              currentStudent={currentStudent}
              classes={classes}
              currentStudentSections={currentStudentSections}
              feeTypes={feeTypes}
              transportRoutes={transportRoutes}
              isStudentComplete={isStudentComplete}
              onStudentChange={handleStudentChange}
              onImageUpload={handleImageUpload}
              onAddStudent={addStudent}
              onRemoveStudent={removeStudent}
              onBoardingPreset={handleBoardingPreset}
              onBoardingPlanChange={handleBoardingPlanChange}
              onTransportToggle={handleTransportToggle}
              onTransportRouteSelect={handleTransportRouteSelect}
              onTransportStopSelect={handleTransportStopSelect}
            />
          )}

          {activeStep === 2 && (
            <GuardianStep
              isBangla={isBangla}
              isEdit={isEdit}
              guardianMode={guardianMode}
              setGuardianMode={setGuardianMode}
              guardianSearchTerm={guardianSearchTerm}
              setGuardianSearchTerm={setGuardianSearchTerm}
              filteredGuardians={filteredGuardians}
              totalGuardiansCount={guardians.length}
              guardian={formData.guardian}
              guardianId={formData.guardian_id}
              showGuardianDocs={showGuardianDocs}
              setShowGuardianDocs={setShowGuardianDocs}
              onSelectGuardian={selectGuardian}
              onClearGuardian={clearSelectedGuardian}
              onInputChange={handleInputChange}
              onImageUpload={handleImageUpload}
            />
          )}

          {activeStep === 3 && (
            <AcademicStep
              isBangla={isBangla}
              formData={formData}
              academicYearOptions={academicYearOptions}
              classes={classes}
              allSections={allSections}
              summaryStats={summaryStats}
              onInputChange={handleInputChange}
            />
          )}

          {/* ============================================================
              DESKTOP ACTION BAR (matching template style)
             ============================================================ */}
          <div className="hidden md:flex items-center justify-between gap-3 pt-4 pb-2 border-t border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                activeStep > 1 ? goToStep(activeStep - 1) : navigate(-1)
              }
              className="px-3.5 py-2.5 rounded-full text-xs font-extrabold text-[#123628] dark:text-emerald-300 hover:bg-[#1C7D5A]/10 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{isBangla ? "পূর্ববর্তী" : "Previous"}</span>
            </button>

            <div className="flex items-center gap-2.5">
              {isEdit && activeStep < 3 && (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2.5 rounded-full bg-white dark:bg-slate-800 border border-[#1C7D5A]/40 text-[#1C7D5A] dark:text-emerald-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer hover:bg-[#e8f5f0]"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isBangla ? "সরাসরি আপডেট" : "Save Changes"}</span>
                </button>
              )}

              {activeStep < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="min-w-[190px] px-6 py-3 rounded-full bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs sm:text-sm font-extrabold shadow-md shadow-[#1C7D5A]/25 flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 active:scale-95 transition-all"
                >
                  <span>{isBangla ? "পরবর্তী ধাপ" : "Next Step"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="min-w-[210px] px-6 py-3 rounded-full bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs sm:text-sm font-extrabold shadow-md shadow-[#1C7D5A]/25 flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 active:scale-95 transition-all disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileCheck2 className="w-4 h-4 text-[#EAB33C]" />
                  )}
                  <span>
                    {isEdit
                      ? isBangla
                        ? "আপডেট সম্পন্ন করুন"
                        : "Update Admission"
                      : isBangla
                        ? "ভর্তি সম্পন্ন করুন"
                        : "Complete Admission"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* ================================================================
          MOBILE STICKY BOTTOM ACTION BAR (Above MobileBottomNav)
         ================================================================ */}
      {!initialLoading && (
        <div
          className="md:hidden fixed left-0 right-0 z-20 px-4 py-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 shadow-[0_-6px_22px_rgba(18,54,40,0.08)] flex items-center justify-between gap-3"
          style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}
        >
          <button
            type="button"
            onClick={() =>
              activeStep > 1 ? goToStep(activeStep - 1) : navigate(-1)
            }
            className="h-10 px-2.5 rounded-xl text-xs font-extrabold text-[#123628] dark:text-emerald-300 flex items-center gap-0.5 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{isBangla ? "পূর্ববর্তী" : "Previous"}</span>
          </button>

          {activeStep < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="flex-1 max-w-[240px] h-10 px-5 rounded-full bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs font-extrabold shadow-md shadow-[#1C7D5A]/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{isBangla ? "পরবর্তী ধাপ" : "Next Step"}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={loading}
              className="flex-1 max-w-[240px] h-10 px-5 rounded-full bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs font-extrabold shadow-md shadow-[#1C7D5A]/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Receipt className="w-4 h-4 text-[#EAB33C]" />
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
