import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Loader2,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../api/axiosInstance";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

const toBanglaDigits = (val) => {
  if (val === null || val === undefined || val === "") return "";
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
};

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name || "ছ").slice(0, 2).toUpperCase();
};

const getStudentFullName = (student) => {
  const combined = `${student?.firstName || ""} ${student?.lastName || ""}`.trim();
  return combined || student?.name || student?.student_name || "নাম উল্লেখ নেই";
};

const sortStudentsByRoll = (list) => {
  return [...list].sort((a, b) => {
    const ra = Number(a?.roll_number ?? a?.roll);
    const rb = Number(b?.roll_number ?? b?.roll);
    const aValid =
      !Number.isNaN(ra) &&
      a?.roll_number !== "" &&
      a?.roll_number !== null &&
      a?.roll_number !== undefined;
    const bValid =
      !Number.isNaN(rb) &&
      b?.roll_number !== "" &&
      b?.roll_number !== null &&
      b?.roll_number !== undefined;
    if (aValid && bValid) return ra - rb;
    if (aValid) return -1;
    if (bValid) return 1;
    return getStudentFullName(a).localeCompare(getStudentFullName(b), "bn");
  });
};

const MarkEntries = () => {
  const navigate = useNavigate();

  // Metadata
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  // Active Committed Context
  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [totalMarks, setTotalMarks] = useState(100);
  const [originalTotalMarks, setOriginalTotalMarks] = useState(100);

  // Filter Modal & Draft Context
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [draftExam, setDraftExam] = useState("");
  const [draftClass, setDraftClass] = useState("");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftTotalMarks, setDraftTotalMarks] = useState(100);
  const [modalSubjects, setModalSubjects] = useState([]);
  const [loadingModalSubjects, setLoadingModalSubjects] = useState(false);

  // Students & Marks
  const [students, setStudents] = useState([]);
  const [marksData, setMarksData] = useState({});
  const [originalMarksData, setOriginalMarksData] = useState({});

  // UI states
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch initial exams and classes
  useEffect(() => {
    let active = true;
    const fetchInitialData = async () => {
      setLoadingMeta(true);
      try {
        const [examNamesRes, classesRes] = await Promise.all([
          axiosInstance.get("/v1/exam-names"),
          axiosInstance.get("/v1/classes"),
        ]);

        if (!active) return;

        if (examNamesRes.data?.success) {
          setExams(
            (examNamesRes.data.data || []).map((ex) => ({
              value: ex._id,
              label: ex.name || "অজানা পরীক্ষা",
            }))
          );
        }
        if (classesRes.data?.success) {
          setClasses(
            (classesRes.data.data || []).map((c) => ({
              value: c._id,
              label: c.name || "অজানা শ্রেণি",
              subjects: c.subjects || [],
              section_id: c.section_id || null,
            }))
          );
        }
      } catch (err) {
        console.error(err);
        if (active) toast.error("প্রাথমিক তথ্য লোড করা যায়নি");
      } finally {
        if (active) setLoadingMeta(false);
      }
    };

    fetchInitialData();
    return () => {
      active = false;
    };
  }, []);

  // Load subjects inside modal whenever draftClass changes (supports direct class_id & ClassAssign mappings)
  useEffect(() => {
    if (!isFilterModalOpen || !draftClass) {
      if (!draftClass) setModalSubjects([]);
      return;
    }

    let active = true;
    const formatSubjectItem = (s) => ({
      value: String(s._id),
      label: s.name || "অজানা বিষয়",
      total_marks: s.total_marks,
      pass_marks: s.pass_marks,
    });

    const extractList = (res) => {
      if (!res?.data) return [];
      if (Array.isArray(res.data.data)) return res.data.data;
      if (Array.isArray(res.data)) return res.data;
      return [];
    };

    const fetchModalSubjects = async () => {
      setLoadingModalSubjects(true);
      try {
        const directRes = await axiosInstance.get("/v1/subjects", {
          params: { class_id: draftClass },
        });
        if (!active) return;

        const directList = extractList(directRes);
        if (directList.length > 0) {
          setModalSubjects(directList.map(formatSubjectItem));
          return;
        }

        // Fallback: resolve from /v1/subjects (all), class.subjects, and section.subjects
        const [allSubjectsRes, sectionsRes] = await Promise.all([
          axiosInstance.get("/v1/subjects").catch(() => null),
          axiosInstance.get("/v1/sections").catch(() => null),
        ]);
        if (!active) return;

        const allSubjects = extractList(allSubjectsRes);
        const allSections = extractList(sectionsRes);
        const selectedClsObj = classes.find((c) => String(c.value) === String(draftClass));

        const assignedIds = new Set();
        const populatedMap = new Map();

        const collectSubjects = (arr) => {
          if (!Array.isArray(arr)) return;
          arr.forEach((item) => {
            if (!item) return;
            if (typeof item === "object" && item._id) {
              assignedIds.add(String(item._id));
              if (item.name) populatedMap.set(String(item._id), item);
            } else {
              assignedIds.add(String(item));
            }
          });
        };

        collectSubjects(selectedClsObj?.subjects);

        allSections.forEach((sec) => {
          const secClassId = String(
            sec.class_id?._id || sec.class_id || sec.classId?._id || sec.classId || ""
          );
          const matchesClass =
            secClassId === String(draftClass) ||
            (selectedClsObj?.section_id &&
              String(selectedClsObj.section_id?._id || selectedClsObj.section_id) ===
                String(sec._id));
          if (matchesClass) {
            collectSubjects(sec.subjects);
          }
        });

        allSubjects.forEach((sub) => {
          const subId = String(sub._id);
          const subClassId = String(
            sub.class_id?._id ||
              sub.class_id ||
              sub.classId?._id ||
              sub.classId ||
              sub.class?._id ||
              sub.class ||
              ""
          );
          if (subClassId === String(draftClass) || assignedIds.has(subId)) {
            populatedMap.set(subId, sub);
          }
        });

        setModalSubjects(Array.from(populatedMap.values()).map(formatSubjectItem));
      } catch (error) {
        console.error(error);
        if (active) toast.error("বিষয়ের তালিকা লোড করা যায়নি");
      } finally {
        if (active) setLoadingModalSubjects(false);
      }
    };

    fetchModalSubjects();
    return () => {
      active = false;
    };
  }, [isFilterModalOpen, draftClass, classes]);

  const openFilterModal = () => {
    setDraftExam(selectedExam);
    setDraftClass(selectedClass);
    setDraftSubject(selectedSubject);
    setDraftTotalMarks(totalMarks);
    if (selectedClass && subjects.length > 0) {
      setModalSubjects(subjects);
    }
    setIsFilterModalOpen(true);
  };

  const handleApplyModalFilters = () => {
    if (!draftExam || !draftClass || !draftSubject) {
      toast.error("অনুগ্রহ করে পরীক্ষা, শ্রেণি ও বিষয় নির্বাচন করুন");
      return;
    }
    setSubjects(modalSubjects);
    setSelectedExam(draftExam);
    setSelectedClass(draftClass);
    setSelectedSubject(draftSubject);
    setTotalMarks(Number(draftTotalMarks) > 0 ? Number(draftTotalMarks) : 100);
    setIsFilterModalOpen(false);
  };

  const handleResetFilters = () => {
    setSelectedExam("");
    setSelectedClass("");
    setSelectedSubject("");
    setSubjects([]);
    setTotalMarks(100);
    setOriginalTotalMarks(100);
    setSearchTerm("");
    setStudents([]);
    setMarksData({});
    setOriginalMarksData({});
    toast.success("ফিল্টার রিসেট করা হয়েছে");
  };

  const fetchStudentsAndMarks = useCallback(async () => {
    if (!selectedExam || !selectedClass || !selectedSubject) {
      setStudents([]);
      setMarksData({});
      setOriginalMarksData({});
      return;
    }

    setLoading(true);
    try {
      const [studentsRes, resultsRes] = await Promise.all([
        axiosInstance.get(`/v1/students?class_id=${selectedClass}`),
        axiosInstance.get(
          `/v1/results?exam_id=${selectedExam}&class_id=${selectedClass}&subject_id=${selectedSubject}`
        ),
      ]);

      const rawStudents = studentsRes.data?.success ? studentsRes.data.data || [] : [];
      const fetchedResults = resultsRes.data?.success ? resultsRes.data.data || [] : [];
      const sortedStudents = sortStudentsByRoll(rawStudents);

      setStudents(sortedStudents);

      const firstResultWithTotal = fetchedResults.find((r) => Number(r.total_marks) > 0);
      if (firstResultWithTotal) {
        const savedTotal = Number(firstResultWithTotal.total_marks);
        setTotalMarks(savedTotal);
        setOriginalTotalMarks(savedTotal);
      } else {
        const subjectMeta = subjects.find((s) => s.value === selectedSubject);
        const fallbackTotal = Number(subjectMeta?.total_marks);
        if (fallbackTotal > 0) {
          setTotalMarks(fallbackTotal);
          setOriginalTotalMarks(fallbackTotal);
        }
      }

      const initialMarksData = {};
      sortedStudents.forEach((student) => {
        const existingResult = fetchedResults.find(
          (r) => r.student_id === student._id || r.student_id?._id === student._id
        );
        if (existingResult) {
          initialMarksData[student._id] = {
            result_id: existingResult._id,
            marks_obtained:
              existingResult.marks_obtained !== undefined &&
              existingResult.marks_obtained !== null
                ? String(existingResult.marks_obtained)
                : "",
            isNew: false,
          };
        } else {
          initialMarksData[student._id] = {
            result_id: null,
            marks_obtained: "",
            isNew: true,
          };
        }
      });

      setMarksData(initialMarksData);
      setOriginalMarksData(initialMarksData);
    } catch (err) {
      console.error(err);
      toast.error("শিক্ষার্থী ও নম্বর লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [selectedExam, selectedClass, selectedSubject, subjects]);

  useEffect(() => {
    if (selectedExam && selectedClass && selectedSubject) {
      fetchStudentsAndMarks();
    } else {
      setStudents([]);
      setMarksData({});
      setOriginalMarksData({});
    }
  }, [selectedExam, selectedClass, selectedSubject, fetchStudentsAndMarks]);

  const handleMarkChange = (studentId, rawValue) => {
    if (rawValue === "") {
      setMarksData((prev) => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          marks_obtained: "",
        },
      }));
      return;
    }

    const numeric = Number(rawValue);
    if (Number.isNaN(numeric)) return;
    if (numeric < 0 || numeric > Number(totalMarks)) {
      toast.error(
        `প্রাপ্ত নম্বর ০ থেকে ${toBanglaDigits(totalMarks)}-এর মধ্যে হতে হবে`,
        { id: "mark-range-warn" }
      );
      return;
    }

    setMarksData((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        marks_obtained: String(rawValue),
      },
    }));
  };

  const handleInputKeyDown = (e, index) => {
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextInput = document.querySelector(`[data-mark-index="${index + 1}"]`);
      if (nextInput) nextInput.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevInput = document.querySelector(`[data-mark-index="${index - 1}"]`);
      if (prevInput) prevInput.focus();
    }
  };

  const isRowDirty = useCallback(
    (studentId) => {
      const currentVal = String(marksData[studentId]?.marks_obtained ?? "");
      const originalVal = String(originalMarksData[studentId]?.marks_obtained ?? "");
      if (currentVal !== originalVal) return true;
      if (Number(totalMarks) !== Number(originalTotalMarks) && currentVal !== "") {
        return true;
      }
      return false;
    },
    [marksData, originalMarksData, totalMarks, originalTotalMarks]
  );

  const dirtyStudents = useMemo(() => {
    return students.filter((st) => {
      const markInfo = marksData[st._id];
      return markInfo && markInfo.marks_obtained !== "" && isRowDirty(st._id);
    });
  }, [students, marksData, isRowDirty]);

  const handleSaveChanges = useCallback(async () => {
    if (!selectedExam || !selectedClass || !selectedSubject) {
      toast.error("অনুগ্রহ করে পরীক্ষা, শ্রেণি ও বিষয় নির্বাচন করুন");
      return;
    }

    if (dirtyStudents.length === 0) {
      toast("সংরক্ষণ করার মতো কোনো নতুন পরিবর্তন নেই", { icon: "ℹ️" });
      return;
    }

    setIsSaving(true);
    let successCount = 0;
    let failCount = 0;

    try {
      const promises = dirtyStudents.map((student) => {
        const markInfo = marksData[student._id];
        const payload = {
          student_id: student._id,
          exam_id: selectedExam,
          class_id: selectedClass,
          subject_id: selectedSubject,
          marks_obtained: Number(markInfo.marks_obtained),
          total_marks: Number(totalMarks) || 100,
        };

        if (markInfo.isNew || !markInfo.result_id) {
          return axiosInstance
            .post("/v1/results", payload)
            .then(() => {
              successCount++;
            })
            .catch(() => {
              failCount++;
            });
        }

        return axiosInstance
          .put(`/v1/results/${markInfo.result_id}`, payload)
          .then(() => {
            successCount++;
          })
          .catch(() => {
            failCount++;
          });
      });

      await Promise.all(promises);

      if (successCount > 0) {
        toast.success(
          `${toBanglaDigits(successCount)} জন শিক্ষার্থীর নম্বর সফলভাবে সংরক্ষণ করা হয়েছে`
        );
      }
      if (failCount > 0) {
        toast.error(
          `${toBanglaDigits(failCount)} জন শিক্ষার্থীর নম্বর সংরক্ষণ ব্যর্থ হয়েছে`
        );
      }

      if (successCount > 0) {
        await fetchStudentsAndMarks();
      }
    } catch (err) {
      console.error(err);
      toast.error("নম্বর সংরক্ষণ করার সময় একটি ত্রুটি ঘটেছে");
    } finally {
      setIsSaving(false);
    }
  }, [
    selectedExam,
    selectedClass,
    selectedSubject,
    dirtyStudents,
    marksData,
    totalMarks,
    fetchStudentsAndMarks,
  ]);

  // Ctrl+S / Cmd+S keyboard shortcut to save & Escape to close modal
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!isSaving && dirtyStudents.length > 0) {
          handleSaveChanges();
        }
      } else if (e.key === "Escape" && isFilterModalOpen) {
        setIsFilterModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSaving, dirtyStudents.length, handleSaveChanges, isFilterModalOpen]);

  // Filtered students list
  const filteredStudents = useMemo(() => {
    const q = (searchTerm || "").trim().toLowerCase();
    if (!q) return students;
    return students.filter((student) => {
      const fullName = getStudentFullName(student).toLowerCase();
      const roll = String(student.roll_number ?? student.roll ?? "").toLowerCase();
      const code = String(
        student.student_code ?? student._id?.slice(-6) ?? ""
      ).toLowerCase();
      return fullName.includes(q) || roll.includes(q) || code.includes(q);
    });
  }, [students, searchTerm]);

  const selectedClassLabel = classes.find((c) => c.value === selectedClass)?.label;
  const selectedSubjectLabel = subjects.find((s) => s.value === selectedSubject)?.label;
  const filtersReady = Boolean(selectedExam && selectedClass && selectedSubject);

  const draftPassMark = useMemo(() => {
    const max = Number(draftTotalMarks) || 100;
    const meta = modalSubjects.find((s) => s.value === draftSubject);
    return Number(meta?.pass_marks) || Math.ceil(max * 0.33);
  }, [draftTotalMarks, modalSubjects, draftSubject]);

  return (
    <div className="max-w-3xl mx-auto space-y-4 font-bangla pb-4 animate-in fade-in duration-300">
      {/* Clean Curved Hero Header */}
      <section className="relative rounded-b-3xl md:rounded-3xl bg-gradient-to-br from-[#0F2D21] via-[#176447] to-[#1C7D5A] text-white shadow-[0_12px_30px_rgba(18,54,40,0.16)] overflow-hidden">
        <div className="absolute -right-12 -top-14 w-52 h-52 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute right-20 -bottom-20 w-40 h-40 rounded-full bg-[#EAB33C]/15 pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-32 h-32 rounded-full bg-white/5 pointer-events-none" />

        <div className="relative z-10 p-5 sm:p-6">
          <div className="flex items-start gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="পেছনে যান"
              className="mt-1 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer backdrop-blur-sm"
            >
              <ArrowLeft className="w-4 h-4 text-white" />
            </button>

            <div className="min-w-0">
              {filtersReady && (
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#EAB33C]/20 border border-[#EAB33C]/40 text-[11px] font-extrabold text-[#FDE68A] mb-1.5">
                  {selectedClassLabel} • {selectedSubjectLabel}
                </span>
              )}

              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-snug">
                পরীক্ষার নম্বর এন্ট্রি স্টুডিও
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/85 mt-1 max-w-xl leading-relaxed">
                পরীক্ষা, শ্রেণি ও বিষয় অনুযায়ী শিক্ষার্থীদের প্রাপ্ত নম্বর নিবন্ধন ও হালনাগাদ করুন
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Search + Filter Row */}
      <div className="px-4 md:px-0 flex items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="নাম, রোল বা আইডি খুঁজুন..."
            className="w-full h-11 pl-10 pr-9 rounded-full bg-slate-200/75 dark:bg-slate-800/90 border border-transparent focus:border-[#1C7D5A] focus:bg-surface focus:ring-2 focus:ring-[#1C7D5A]/15 text-xs sm:text-sm font-medium text-fg-main placeholder:text-fg-muted/70 outline-none transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="খোঁজা মুছুন"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-main cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openFilterModal}
          className="h-11 px-4 rounded-xl bg-slate-200/80 hover:bg-slate-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-fg-main text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition-all active:scale-95 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#1C7D5A] dark:text-emerald-400" />
          <span>ফিল্টার</span>
        </button>
      </div>

      {/* Main Student List Workspace */}
      <div className="px-4 md:px-0">
        {!filtersReady ? (
          <div className="bg-surface border border-border rounded-2xl py-12 px-6 text-center space-y-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="text-base font-extrabold text-fg-main">
                পরীক্ষা, শ্রেণি ও বিষয় নির্বাচন করুন
              </h3>
              <p className="text-xs sm:text-sm text-fg-muted leading-relaxed">
                শিক্ষার্থীদের নম্বর এন্ট্রি শুরু করতে ফিল্টার থেকে পরীক্ষা ও বিষয় নির্বাচন করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={openFilterModal}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#176447] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>ফিল্টার নির্বাচন করুন</span>
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-surface border border-border rounded-2xl px-3.5 py-3 animate-pulse flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-200/80 dark:bg-slate-700/60" />
                  <div className="space-y-1.5">
                    <div className="w-36 h-3.5 rounded bg-slate-200/80 dark:bg-slate-700/60" />
                    <div className="w-24 h-2.5 rounded bg-slate-200/60 dark:bg-slate-700/40" />
                  </div>
                </div>
                <div className="w-20 sm:w-24 h-10 rounded-xl bg-slate-200/70 dark:bg-slate-700/50" />
              </div>
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="bg-surface border border-border rounded-2xl py-12 px-6 text-center space-y-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-fg-main">
              এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি
            </h3>
            <p className="text-xs text-fg-muted max-w-sm mx-auto">
              নির্বাচিত শ্রেণিতে এখনো কোনো শিক্ষার্থী নিবন্ধিত নেই।
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="bg-surface border border-border rounded-2xl py-10 px-4 text-center space-y-1.5">
            <p className="text-sm font-bold text-fg-main">কোনো মিল খুঁজে পাওয়া যায়নি</p>
            <p className="text-xs text-fg-muted">
              &ldquo;{searchTerm}&rdquo; দিয়ে কোনো শিক্ষার্থী পাওয়া যায়নি।
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredStudents.map((student, idx) => {
              const markInfo = marksData[student._id] || {};
              const fullName = getStudentFullName(student);
              const roll = student.roll_number ?? student.roll;
              const isInactive = student.status === "inactive";
              const dirty = isRowDirty(student._id);

              return (
                <div
                  key={student._id}
                  className={`bg-surface rounded-2xl px-3.5 py-3 border transition-all flex items-center justify-between gap-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)] ${
                    dirty
                      ? "border-[#1C7D5A]/50 ring-1 ring-[#1C7D5A]/15"
                      : "border-border hover:border-slate-200 dark:hover:border-slate-700"
                  }`}
                >
                  {/* Student Avatar & Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#1C7D5A]/10 dark:bg-[#1C7D5A]/25 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center font-extrabold text-xs shrink-0 overflow-hidden">
                      {student.photo ? (
                        <img
                          src={student.photo}
                          alt={fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{getInitials(fullName)}</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm sm:text-[15px] font-extrabold text-fg-main truncate">
                        {fullName}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-fg-muted mt-0.5 truncate">
                        <span className="text-[#1C7D5A] dark:text-emerald-400 font-bold tabular-nums">
                          রোল: {roll ? toBanglaDigits(roll) : "—"}
                        </span>
                        <span>•</span>
                        <span className="tabular-nums truncate">
                          আইডি: {student.student_code || student._id?.slice(-6)}
                        </span>
                        {isInactive && (
                          <span className="text-[10px] font-bold text-rose-500 ml-1">
                            (নিষ্ক্রিয়)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clean Mark Input */}
                  <div className="shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={totalMarks}
                      disabled={isInactive}
                      data-mark-index={idx}
                      aria-label={`${fullName} এর প্রাপ্ত নম্বর (পূর্ণমান ${toBanglaDigits(totalMarks)})`}
                      title={`পূর্ণমান: ${toBanglaDigits(totalMarks)}`}
                      value={
                        markInfo.marks_obtained !== undefined
                          ? markInfo.marks_obtained
                          : ""
                      }
                      onChange={(e) => handleMarkChange(student._id, e.target.value)}
                      onKeyDown={(e) => handleInputKeyDown(e, idx)}
                      placeholder="নম্বর"
                      className={`w-20 sm:w-24 h-10 px-2.5 rounded-xl text-sm font-extrabold text-center outline-none transition-all tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-slate-400 placeholder:font-semibold placeholder:text-xs ${
                        isInactive
                          ? "bg-slate-100 dark:bg-slate-800/50 text-fg-muted opacity-45 cursor-not-allowed"
                          : dirty
                            ? "bg-emerald-50/70 dark:bg-emerald-950/30 border border-[#1C7D5A] text-[#123628] dark:text-emerald-200 ring-2 ring-[#1C7D5A]/15"
                            : "bg-slate-100/90 dark:bg-slate-800/90 border border-transparent text-fg-main focus:bg-surface focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Minimal Sticky Bottom Action Row */}
      {(filtersReady || searchTerm) && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 z-20 px-4 md:px-0 pt-1">
          <div className="bg-surface/95 backdrop-blur-md border border-border rounded-2xl p-2 shadow-[0_6px_24px_rgba(15,23,42,0.08)] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={isSaving}
              className="h-11 px-4 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ফিল্টার রিসেট</span>
            </button>

            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={
                isSaving ||
                !filtersReady ||
                students.length === 0 ||
                dirtyStudents.length === 0
              }
              className={`h-11 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                isSaving ||
                !filtersReady ||
                students.length === 0 ||
                dirtyStudents.length === 0
                  ? "bg-[#176447]/45 text-white/80 cursor-not-allowed"
                  : "bg-[#176447] hover:bg-[#123628] text-white shadow-sm cursor-pointer"
              }`}
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{isSaving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}</span>
              {dirtyStudents.length > 0 && !isSaving && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-black tabular-nums">
                  {toBanglaDigits(dirtyStudents.length)}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Filter Selection Modal */}
      {isFilterModalOpen && (
        <div
          onClick={() => setIsFilterModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-border"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F2D21] to-[#1C7D5A] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4 text-[#EAB33C]" />
                </div>
                <h2 className="text-base font-black truncate">
                  পরীক্ষা ও বিষয় নির্বাচন
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleApplyModalFilters();
              }}
            >
              <div className="p-5 space-y-4">
                {/* 1. Exam Select */}
                <div>
                  <label
                    htmlFor="mark-filter-exam"
                    className="text-xs font-extrabold text-fg-main mb-1.5 flex items-center gap-1.5"
                  >
                    <span>পরীক্ষার নাম</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="mark-filter-exam"
                    required
                    value={draftExam}
                    onChange={(e) => setDraftExam(e.target.value)}
                    disabled={loadingMeta}
                    className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <option value="">
                      {loadingMeta ? "লোড হচ্ছে..." : "-- পরীক্ষা নির্বাচন করুন --"}
                    </option>
                    {exams.map((ex) => (
                      <option key={ex.value} value={ex.value}>
                        {ex.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Class Select */}
                <div>
                  <label
                    htmlFor="mark-filter-class"
                    className="text-xs font-extrabold text-fg-main mb-1.5 flex items-center gap-1.5"
                  >
                    <span>শ্রেণি</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="mark-filter-class"
                    required
                    value={draftClass}
                    onChange={(e) => {
                      const nextClass = e.target.value;
                      if (draftClass !== nextClass) {
                        setDraftClass(nextClass);
                        setDraftSubject("");
                      }
                    }}
                    disabled={loadingMeta}
                    className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <option value="">
                      {loadingMeta ? "লোড হচ্ছে..." : "-- শ্রেণি নির্বাচন করুন --"}
                    </option>
                    {classes.map((cls) => (
                      <option key={cls.value} value={cls.value}>
                        {cls.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Subject Select */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="mark-filter-subject"
                      className="text-xs font-extrabold text-fg-main flex items-center gap-1.5"
                    >
                      <span>বিষয়</span>
                      <span className="text-rose-500">*</span>
                    </label>
                    {loadingModalSubjects && (
                      <span className="text-[11px] font-semibold text-[#1C7D5A] flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" /> লোড হচ্ছে...
                      </span>
                    )}
                  </div>
                  <select
                    id="mark-filter-subject"
                    required
                    value={draftSubject}
                    onChange={(e) => {
                      const nextSub = e.target.value;
                      setDraftSubject(nextSub);
                      const subMeta = modalSubjects.find((s) => s.value === nextSub);
                      if (Number(subMeta?.total_marks) > 0) {
                        setDraftTotalMarks(Number(subMeta.total_marks));
                      }
                    }}
                    disabled={!draftClass || loadingModalSubjects}
                    className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm font-semibold text-fg-main outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {!draftClass
                        ? "-- আগে শ্রেণি নির্বাচন করুন --"
                        : loadingModalSubjects
                          ? "বিষয় লোড হচ্ছে..."
                          : modalSubjects.length === 0
                            ? "এই শ্রেণিতে কোনো বিষয় নেই"
                            : "-- বিষয় নির্বাচন করুন --"}
                    </option>
                    {modalSubjects.map((sub) => (
                      <option key={sub.value} value={sub.value}>
                        {sub.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 4. Total Marks Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="mark-filter-total"
                      className="text-xs font-extrabold text-fg-main"
                    >
                      পূর্ণমান (সর্বোচ্চ নম্বর)
                    </label>
                    <span className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                      পাস নম্বর: {toBanglaDigits(draftPassMark)}
                    </span>
                  </div>
                  <input
                    id="mark-filter-total"
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={draftTotalMarks}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setDraftTotalMarks(v > 0 ? Math.min(1000, v) : 100);
                    }}
                    placeholder="100"
                    className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm font-extrabold text-fg-main outline-none focus:border-[#1C7D5A] focus:ring-2 focus:ring-[#1C7D5A]/15 transition-all tabular-nums"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3.5 bg-background/60 border-t border-border flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFilterModalOpen(false)}
                  className="h-10 px-4 rounded-xl bg-surface border border-border text-xs font-bold text-fg-main hover:bg-background cursor-pointer transition-colors"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={!draftExam || !draftClass || !draftSubject}
                  className="h-10 px-5 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-extrabold disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>তালিকা লোড করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarkEntries;
