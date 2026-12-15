import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  User,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Printer,
  Calculator,
  Loader2,
  Calendar,
  Plus,
  Trash2,
  Receipt,
  RotateCcw,
  ArrowRight,
  Layers,
  ShieldAlert,
  FileText,
  Ban,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Users,
  Phone,
  RefreshCw,
  LayoutGrid,
  ListFilter,
  History,
  Wallet,
  Sparkles,
  Check,
  Banknote,
  Smartphone,
  Building2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Voucher from '../../components/Voucher';
import accountantService from '../../services/accountantService';

const ALL_MONTHS = [
  { name: 'January', bn: 'জানুয়ারি', short: 'Jan' },
  { name: 'February', bn: 'ফেব্রুয়ারি', short: 'Feb' },
  { name: 'March', bn: 'মার্চ', short: 'Mar' },
  { name: 'April', bn: 'এপ্রিল', short: 'Apr' },
  { name: 'May', bn: 'মে', short: 'May' },
  { name: 'June', bn: 'জুন', short: 'Jun' },
  { name: 'July', bn: 'জুলাই', short: 'Jul' },
  { name: 'August', bn: 'আগস্ট', short: 'Aug' },
  { name: 'September', bn: 'সেপ্টেম্বর', short: 'Sep' },
  { name: 'October', bn: 'অক্টোবর', short: 'Oct' },
  { name: 'November', bn: 'নভেম্বর', short: 'Nov' },
  { name: 'December', bn: 'ডিসেম্বর', short: 'Dec' },
];

const RECENT_STUDENTS_KEY = 'madrasa_app_fee_recent_students_v1';

const getStudentName = (s) =>
  `${s?.firstName || ''} ${s?.lastName || ''}`.trim() || s?.name || 'Student';

const getStudentInitials = (s) => {
  const name = getStudentName(s);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

const getStudentCode = (s) => s?.student_id || s?.id || s?._id || '';

const getStudentClassName = (s) =>
  s?.classInfo?.name || s?.class_name || s?.class || 'N/A';

const getStudentSectionName = (s) =>
  s?.sectionInfo?.name || s?.section_name || s?.section || '';

const getGuardianName = (s) => {
  if (!s) return 'N/A';
  if (s.guardian && typeof s.guardian === 'object') {
    return s.guardian.fatherName || s.guardian.motherName || s.father_name || s.fatherName || 'N/A';
  }
  if (typeof s.guardian === 'string' && s.guardian.trim()) return s.guardian;
  return s.father_name || s.fatherName || 'N/A';
};

const getGuardianPhone = (s) =>
  s?.guardian?.phone || s?.guardian?.contact || s?.contactNumber || '';

const PAYMENT_METHODS = [
  { value: 'Cash', labelBn: 'নগদ', labelEn: 'Cash', icon: Banknote },
  { value: 'bKash', labelBn: 'বিকাশ', labelEn: 'bKash', icon: Smartphone },
  { value: 'Nagad', labelBn: 'নগদ অ্যাপ', labelEn: 'Nagad', icon: Smartphone },
  { value: 'Rocket', labelBn: 'রকেট', labelEn: 'Rocket', icon: Smartphone },
  { value: 'Bank Transfer', labelBn: 'ব্যাংক', labelEn: 'Bank', icon: Building2 },
];

const FeeCollection = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBangla = t('fee_report.multiple_view') === 'মাল্টিপল ভিউ';

  // Dual Discovery Mode: 'search' | 'class'
  const [selectionMode, setSelectionMode] = useState('search');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [recentStudents, setRecentStudents] = useState(() => {
    try {
      const raw = localStorage.getItem(RECENT_STUDENTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Class-wise Filter & Student Directory State
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState('all'); // 'all' | class._id
  const [selectedSectionId, setSelectedSectionId] = useState('all');
  const [classStudents, setClassStudents] = useState([]);
  const [loadingClassStudents, setLoadingClassStudents] = useState(false);
  const [classStudentFilter, setClassStudentFilter] = useState('');
  const [classDueFilter, setClassDueFilter] = useState('all'); // 'all' | 'due' | 'clear'
  const [showClassGrid, setShowClassGrid] = useState(false);

  // Selected Student & Workspace Tab
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentHistory, setStudentHistory] = useState([]);
  const [loadingStudentProfile, setLoadingStudentProfile] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState('collect'); // 'collect' | 'history'

  const skipNextSearchRef = useRef(false);
  const paymentDeskRef = useRef(null);

  // System Fee Types & Accounts
  const [systemFeeTypes, setSystemFeeTypes] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentRemarks, setPaymentRemarks] = useState('');

  // Months & Advance Management
  const currentMonthIdx = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const [selectedMonths, setSelectedMonths] = useState([ALL_MONTHS[currentMonthIdx].name]);
  const [selectedBaseMonth, setSelectedBaseMonth] = useState(ALL_MONTHS[currentMonthIdx].name);
  const [selectedYear] = useState(currentYear.toString());
  const [advanceMonths, setAdvanceMonths] = useState([]);

  // Active Fee Items
  const [feeItems, setFeeItems] = useState([]);

  // Previous Due state
  const [previousDue, setPreviousDue] = useState(0);
  const [includePreviousDue, setIncludePreviousDue] = useState(true);
  const [customPreviousDue, setCustomPreviousDue] = useState('');

  // Calculations
  const [discount, setDiscount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Voucher Modal State
  const [voucherData, setVoucherData] = useState(null);
  const [showVoucher, setShowVoucher] = useState(false);

  // Void / Cancel Modal State
  const [voidTargetTx, setVoidTargetTx] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);

  // Initial Data Load
  useEffect(() => {
    fetchAccounts();
    fetchSystemFeeTypes();
    fetchClassesAndSections();
  }, []);

  const fetchAccounts = async () => {
    try {
      const res = await accountantService.getAccounts();
      if (res.success && res.data) {
        setAccounts(res.data);
        if (res.data.length > 0) {
          setSelectedAccount(res.data[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch accounts', err);
    }
  };

  const fetchSystemFeeTypes = async () => {
    try {
      const res = await accountantService.getFeeTypes();
      if (res.success && res.data) {
        setSystemFeeTypes(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch fee types', err);
    }
  };

  const fetchClassesAndSections = async () => {
    setLoadingClasses(true);
    try {
      const [classRes, sectionRes] = await Promise.all([
        accountantService.getClasses().catch(() => ({ data: [] })),
        accountantService.getSections().catch(() => ({ data: [] })),
      ]);
      const classList = Array.isArray(classRes?.data)
        ? classRes.data
        : Array.isArray(classRes)
          ? classRes
          : [];
      const sectionList = Array.isArray(sectionRes?.data)
        ? sectionRes.data
        : Array.isArray(sectionRes)
          ? sectionRes
          : [];
      setClasses(classList);
      setSections(sectionList);
    } catch (err) {
      console.error('Failed to fetch classes/sections', err);
    } finally {
      setLoadingClasses(false);
    }
  };

  // Sections belonging to selected class
  const classSections = useMemo(() => {
    if (!selectedClassId || selectedClassId === 'all') return [];
    const targetId = String(selectedClassId);
    return sections.filter((s) => {
      const secClassId = s.class_id?._id || s.class_id || s.classId?._id || s.classId;
      return secClassId && String(secClassId) === targetId;
    });
  }, [sections, selectedClassId]);

  const fetchStudentsByClass = useCallback(
    async (classId, sectionId = 'all') => {
      setLoadingClassStudents(true);
      try {
        const params = { limit: 500 };
        if (classId && classId !== 'all') {
          params.class_id = classId;
        }
        if (classId && classId !== 'all' && sectionId && sectionId !== 'all') {
          params.section_id = sectionId;
        }
        const res = await accountantService.getStudents(params);
        if (res?.success || res?.data) {
          setClassStudents(Array.isArray(res.data) ? res.data : []);
        } else {
          setClassStudents([]);
        }
      } catch (err) {
        console.error('Failed to fetch class students', err);
        toast.error(isBangla ? 'শিক্ষার্থী তালিকা লোড করা সম্ভব হয়নি' : 'Failed to load students');
        setClassStudents([]);
      } finally {
        setLoadingClassStudents(false);
      }
    },
    [isBangla]
  );

  // Fetch class students when in class mode or when class/section changes
  useEffect(() => {
    if (selectionMode === 'class') {
      fetchStudentsByClass(selectedClassId, selectedSectionId);
    }
  }, [selectionMode, selectedClassId, selectedSectionId, fetchStudentsByClass]);

  const handleSelectClass = (classId) => {
    setSelectedClassId(classId);
    setSelectedSectionId('all');
    setClassStudentFilter('');
    setShowClassGrid(false);
  };

  const sortedClassStudents = useMemo(() => {
    return [...classStudents].sort((a, b) => {
      const aActive = (a.admissionStatus || 'Active') === 'Active' ? 0 : 1;
      const bActive = (b.admissionStatus || 'Active') === 'Active' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;

      const rollA = String(a.roll_number || '');
      const rollB = String(b.roll_number || '');
      if (rollA && rollB) {
        const cmp = rollA.localeCompare(rollB, undefined, { numeric: true, sensitivity: 'base' });
        if (cmp !== 0) return cmp;
      } else if (rollA || rollB) {
        return rollA ? -1 : 1;
      }

      return getStudentName(a).localeCompare(getStudentName(b));
    });
  }, [classStudents]);

  const classDueStats = useMemo(() => {
    let dueCount = 0;
    let clearCount = 0;
    let totalDueSum = 0;
    for (const s of sortedClassStudents) {
      const due = Number(s.pendingDue) || 0;
      if (due > 0) {
        dueCount += 1;
        totalDueSum += due;
      } else {
        clearCount += 1;
      }
    }
    return {
      total: sortedClassStudents.length,
      dueCount,
      clearCount,
      totalDueSum,
    };
  }, [sortedClassStudents]);

  const filteredClassStudents = useMemo(() => {
    const q = classStudentFilter.trim().toLowerCase();
    return sortedClassStudents.filter((s) => {
      const due = Number(s.pendingDue) || 0;
      if (classDueFilter === 'due' && due <= 0) return false;
      if (classDueFilter === 'clear' && due > 0) return false;

      if (!q) return true;
      const fullName = getStudentName(s).toLowerCase();
      const studentCode = String(getStudentCode(s)).toLowerCase();
      const roll = String(s.roll_number || '').toLowerCase();
      const guardian = getGuardianName(s).toLowerCase();
      const phone = String(getGuardianPhone(s)).toLowerCase();
      const clsName = getStudentClassName(s).toLowerCase();
      return (
        fullName.includes(q) ||
        studentCode.includes(q) ||
        roll.includes(q) ||
        guardian.includes(q) ||
        phone.includes(q) ||
        clsName.includes(q)
      );
    });
  }, [sortedClassStudents, classStudentFilter, classDueFilter]);

  const selectedClassObj = useMemo(
    () => (selectedClassId === 'all' ? null : classes.find((c) => c._id === selectedClassId) || null),
    [classes, selectedClassId]
  );

  const selectedSectionObj = useMemo(
    () => classSections.find((s) => s._id === selectedSectionId) || null,
    [classSections, selectedSectionId]
  );

  const selectedClassStudentIdx = useMemo(() => {
    if (!selectedStudent || sortedClassStudents.length === 0) return -1;
    const targetId = String(selectedStudent._id || selectedStudent.student_id || '');
    return sortedClassStudents.findIndex(
      (s) => String(s._id || s.student_id || '') === targetId
    );
  }, [selectedStudent, sortedClassStudents]);

  const prevClassStudent =
    selectedClassStudentIdx > 0 ? sortedClassStudents[selectedClassStudentIdx - 1] : null;
  const nextClassStudent =
    selectedClassStudentIdx >= 0 && selectedClassStudentIdx < sortedClassStudents.length - 1
      ? sortedClassStudents[selectedClassStudentIdx + 1]
      : null;

  // Save recent student to localStorage
  const pushRecentStudent = useCallback((student) => {
    if (!student) return;
    const key = String(student._id || student.student_id || '');
    if (!key) return;
    setRecentStudents((prev) => {
      const next = [student, ...prev.filter((item) => String(item._id || item.student_id || '') !== key)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_STUDENTS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Auto-select student when navigated with ?student=...
  useEffect(() => {
    const studentQuery = searchParams.get('student');
    if (!studentQuery) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await accountantService.getStudents({ search: studentQuery, limit: 5 });
        const students = res?.data || [];
        if (!cancelled && students.length > 0) {
          selectStudent(students[0]);
        }
      } catch (err) {
        console.warn('Prefill student lookup failed:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Live Student Search (in Search mode)
  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const query = searchTerm.trim();
    if (!query) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await accountantService.getStudents({ search: query, limit: 30 });
        if (res.success || res.data) {
          setSearchResults(res.data || []);
          setHasSearched(true);
        }
      } catch (err) {
        console.error('Search error', err);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) {
      toast.error(
        isBangla ? 'অনুগ্রহ করে শিক্ষার্থী আইডি, নাম বা রোল লিখুন' : 'Please enter student ID, Name or Roll'
      );
      return;
    }

    setIsSearching(true);
    try {
      const res = await accountantService.getStudents({ search: searchTerm.trim(), limit: 30 });
      const students = res.data || [];
      setSearchResults(students);
      setHasSearched(true);
      if (students.length === 1) {
        selectStudent(students[0]);
      } else if (students.length === 0) {
        toast.error(isBangla ? 'কোন শিক্ষার্থী পাওয়া যায়নি' : 'Student not found');
      }
    } catch (err) {
      console.error('Search error', err);
      toast.error(isBangla ? 'সার্চ ব্যর্থ হয়েছে' : 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  // Get Payment Status for a specific month and year
  const getMonthPaymentStatus = (
    monthName,
    yearStr = selectedYear,
    transactions = studentHistory
  ) => {
    if (!transactions || transactions.length === 0) {
      return {
        status: 'Unpaid',
        paidAmount: 0,
        remainingDue: 0,
        receiptNo: null,
        date: null,
        transaction: null,
        headsPaid: [],
      };
    }

    const matchingTx = transactions.filter((tx) => {
      if (tx.status === 'Voided' || tx.is_voided) return false;
      const hasMonth =
        tx.months && tx.months.some((m) => m && m.toLowerCase() === monthName.toLowerCase());
      const hasDetail =
        tx.fee_details &&
        tx.fee_details.some((fd) => {
          const periodStr = (fd.period || fd.month || '').toLowerCase();
          return (
            periodStr.includes(monthName.toLowerCase()) &&
            (!yearStr || periodStr.includes(yearStr))
          );
        });

      const txYear = tx.year
        ? tx.year.toString()
        : tx.date
          ? new Date(tx.date).getFullYear().toString()
          : '';
      const yearMatch = !yearStr || !txYear || txYear === yearStr;

      return (hasMonth || hasDetail) && yearMatch;
    });

    if (matchingTx.length === 0) {
      return {
        status: 'Unpaid',
        paidAmount: 0,
        remainingDue: 0,
        receiptNo: null,
        date: null,
        transaction: null,
        headsPaid: [],
      };
    }

    const getTxTime = (tx) => {
      if (tx.created_at) {
        const t = new Date(tx.created_at).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      if (tx.date) {
        const t = new Date(tx.date).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      return 0;
    };

    const sortedMatching = [...matchingTx].sort((a, b) => getTxTime(b) - getTxTime(a));
    const latestTx = sortedMatching[0];
    const latestTxTime = getTxTime(latestTx);

    const headsPaid = [];
    matchingTx.forEach((tx) => {
      if (tx.fee_details && Array.isArray(tx.fee_details)) {
        tx.fee_details.forEach((fd) => {
          const periodStr = (fd.period || fd.month || '').toLowerCase();
          if (periodStr.includes(monthName.toLowerCase()) && !headsPaid.includes(fd.head)) {
            headsPaid.push(fd.head);
          }
        });
      }
    });

    let totalPaid = matchingTx.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    let remainingDue = Number(latestTx.remaining_due) || 0;

    const allChronTx = [...transactions]
      .filter((tx) => tx.status !== 'Voided' && !tx.is_voided)
      .sort((a, b) => getTxTime(a) - getTxTime(b));
    const latestOverallTx = allChronTx[allChronTx.length - 1];
    const currentOverallDue =
      latestOverallTx && latestOverallTx.remaining_due !== undefined
        ? Number(latestOverallTx.remaining_due)
        : previousDue !== undefined
          ? Number(previousDue)
          : 0;

    if (remainingDue > 0) {
      if (currentOverallDue === 0) {
        const originalBill =
          Number(latestTx.subtotal) || Number(latestTx.net_payable) || totalPaid + remainingDue;
        totalPaid = Math.max(totalPaid, originalBill);
        remainingDue = 0;
      } else {
        const subsequentTxs = allChronTx.filter((tx) => {
          const txTime = getTxTime(tx);
          if (txTime > latestTxTime) return true;
          if (txTime === latestTxTime && tx._id !== latestTx._id) {
            const idxSub = transactions.indexOf(tx);
            const idxLatest = transactions.indexOf(latestTx);
            return idxSub < idxLatest;
          }
          return false;
        });

        for (const subTx of subsequentTxs) {
          const subRemaining = Number(subTx.remaining_due) || 0;
          const subPrevDue = Number(subTx.previous_due) || 0;
          const subPaid = Number(subTx.amount) || 0;

          if (subRemaining === 0) {
            remainingDue = 0;
            break;
          }

          if (subPrevDue > 0) {
            if (subPaid >= subPrevDue) {
              remainingDue = 0;
              break;
            } else {
              const cleared = Math.min(remainingDue, Math.max(0, subPaid));
              remainingDue = Math.max(0, remainingDue - cleared);
            }
          }

          remainingDue = Math.min(remainingDue, subRemaining);
          if (remainingDue === 0) break;
        }

        remainingDue = Math.min(remainingDue, currentOverallDue);
        if (remainingDue === 0) {
          const originalBill =
            Number(latestTx.subtotal) ||
            Number(latestTx.net_payable) ||
            totalPaid + (Number(latestTx.remaining_due) || 0);
          totalPaid = Math.max(totalPaid, originalBill);
        }
      }
    }

    let status = 'Unpaid';
    if (
      remainingDue === 0 &&
      (totalPaid > 0 || Number(latestTx.net_payable) > 0 || Number(latestTx.discount) > 0)
    ) {
      status = 'Paid';
    } else if (remainingDue > 0 && totalPaid > 0) {
      status = 'Partial';
    } else if (remainingDue === 0 && Number(latestTx.net_payable) > 0) {
      status = 'Paid';
    } else if (remainingDue > 0) {
      status = 'Partial';
    }

    return {
      status,
      paidAmount: totalPaid,
      remainingDue,
      receiptNo: latestTx.receipt_no,
      date: latestTx.date || latestTx.created_at,
      transaction: latestTx,
      headsPaid,
    };
  };

  // Get Annual/One-time fees paid for this academic year
  const getAnnualFeesPaid = (yearStr = selectedYear, transactions = studentHistory) => {
    const paidHeads = {};
    if (!transactions || transactions.length === 0) return paidHeads;

    transactions.forEach((tx) => {
      if (tx.status === 'Voided' || tx.is_voided) return;
      const txYear = tx.year
        ? tx.year.toString()
        : tx.date
          ? new Date(tx.date).getFullYear().toString()
          : '';
      if (yearStr && txYear && txYear !== yearStr) return;

      if (tx.fee_details && Array.isArray(tx.fee_details)) {
        tx.fee_details.forEach((fd) => {
          const matchedType = systemFeeTypes.find(
            (typeItem) => typeItem.name.toLowerCase() === fd.head?.toLowerCase()
          );
          const isAnnualOrOneTime =
            matchedType?.pay_type === 'Annual' || matchedType?.pay_type === 'One-time';
          if (isAnnualOrOneTime && (Number(tx.amount) > 0 || Number(tx.remaining_due) === 0)) {
            paidHeads[fd.head] = {
              receiptNo: tx.receipt_no,
              date: tx.date || tx.created_at,
              amount: fd.amount,
              period: fd.period || fd.month || '',
              months: tx.months || [],
            };
          }
        });
      }
    });

    return paidHeads;
  };

  // Status of the currently selected base month
  const currentBaseMonthStatus = useMemo(() => {
    return getMonthPaymentStatus(selectedBaseMonth, selectedYear, studentHistory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBaseMonth, selectedYear, studentHistory, previousDue]);

  // Find the next unpaid month
  const nextUnpaidMonth = useMemo(() => {
    if (!selectedStudent) return null;
    const baseIdx = ALL_MONTHS.findIndex((m) => m.name === selectedBaseMonth);
    for (let i = 1; i < 12; i++) {
      const idx = (baseIdx + i) % 12;
      const mName = ALL_MONTHS[idx].name;
      const st = getMonthPaymentStatus(mName, selectedYear, studentHistory);
      if (st.status !== 'Paid') {
        return ALL_MONTHS[idx];
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudent, selectedBaseMonth, selectedYear, studentHistory, previousDue]);

  // Select Student and Load History & Assigned Fees
  const selectStudent = async (student) => {
    setSelectedStudent(student);
    setWorkspaceTab('collect');
    pushRecentStudent(student);
    skipNextSearchRef.current = true;
    setDiscount('');
    const initialMonth = ALL_MONTHS[currentMonthIdx].name;
    setSelectedMonths([initialMonth]);
    setSelectedBaseMonth(initialMonth);
    setAdvanceMonths([]);

    setLoadingStudentProfile(true);
    let transactions = [];
    let currentDue = 0;
    try {
      const historyRes = await accountantService.getStudentFeeHistory(
        student._id || student.student_id
      );
      if (historyRes.success && historyRes.data) {
        transactions = historyRes.data.transactions || [];
        setStudentHistory(transactions);
        currentDue = Number(historyRes.data.previous_due) || 0;
        setPreviousDue(currentDue);
        setCustomPreviousDue(currentDue.toString());
      } else {
        setStudentHistory([]);
        setPreviousDue(0);
        setCustomPreviousDue('0');
      }
    } catch (err) {
      console.warn('Could not fetch student fee history:', err);
      setStudentHistory([]);
      setPreviousDue(0);
      setCustomPreviousDue('0');
    } finally {
      setLoadingStudentProfile(false);
    }

    buildFeeItems(student, initialMonth, [], transactions, currentDue);
  };

  // Construct Fee Items based on student profile and selected months
  const buildFeeItems = (
    student,
    baseMonth,
    advMonths = [],
    transactions = studentHistory,
    currentDueOverride = undefined
  ) => {
    if (!student) return;

    if (!baseMonth && (!advMonths || advMonths.length === 0)) {
      setFeeItems([]);
      const effDue =
        currentDueOverride !== undefined
          ? includePreviousDue
            ? Math.max(0, Number(currentDueOverride) || 0)
            : 0
          : includePreviousDue
            ? Math.max(0, Number(previousDue) || 0)
            : 0;
      setPaidAmount(effDue > 0 ? effDue.toString() : '0');
      return;
    }

    const studentFees = student.fees || {};
    const items = [];
    let idCounter = 1;

    const baseMonthStatus = baseMonth
      ? getMonthPaymentStatus(baseMonth, selectedYear, transactions)
      : { status: 'Unpaid', headsPaid: [] };
    const annualPaidMap = getAnnualFeesPaid(selectedYear, transactions);

    const feeKeys = Object.keys(studentFees);
    if (baseMonth) {
      if (feeKeys.length > 0) {
        feeKeys.forEach((headName) => {
          const amount = parseFloat(studentFees[headName]) || 0;
          const matchedType = systemFeeTypes.find(
            (typeItem) => typeItem.name.toLowerCase() === headName.toLowerCase()
          );
          const payType = matchedType?.pay_type || 'Monthly';

          const isAnnual = payType === 'Annual' || payType === 'One-time';
          const annualPaidInfo = isAnnual
            ? annualPaidMap[headName] ||
              Object.entries(annualPaidMap).find(
                ([k]) => k.toLowerCase() === headName.toLowerCase()
              )?.[1]
            : null;
          const isAnnualAlreadyPaid = Boolean(annualPaidInfo);

          if (isAnnual && isAnnualAlreadyPaid) {
            const paidInBaseMonth =
              annualPaidInfo.months?.some(
                (m) => m && m.toLowerCase() === baseMonth.toLowerCase()
              ) || annualPaidInfo.period?.toLowerCase().includes(baseMonth.toLowerCase());

            if (!paidInBaseMonth) {
              return;
            }
          }

          const isMonthAlreadyPaid = baseMonthStatus.status === 'Paid';
          const isHeadInPaidMonth =
            baseMonthStatus.headsPaid &&
            baseMonthStatus.headsPaid.some(
              (h) => h && h.toLowerCase() === headName.toLowerCase()
            );

          const isItemPaid =
            isAnnualAlreadyPaid || (isMonthAlreadyPaid && isHeadInPaidMonth) || isMonthAlreadyPaid;

          items.push({
            id: `base-${idCounter++}`,
            head: headName,
            amount,
            type: payType,
            period: `${baseMonth} ${selectedYear}`,
            isAdvance: false,
            isPaid: isItemPaid,
            isAnnualPaid: isAnnualAlreadyPaid,
            paidStatus: isItemPaid
              ? 'Paid'
              : baseMonthStatus.status === 'Partial'
                ? 'Partial'
                : 'Unpaid',
            paidReceipt: isAnnualAlreadyPaid ? annualPaidInfo.receiptNo : baseMonthStatus.receiptNo,
            paidDate: isAnnualAlreadyPaid ? annualPaidInfo.date : baseMonthStatus.date,
            isSelected: !isItemPaid,
          });
        });
      } else {
        const isMonthAlreadyPaid = baseMonthStatus.status === 'Paid';
        items.push({
          id: `base-${idCounter++}`,
          head: isBangla ? 'মাসিক বেতন (Monthly Tuition)' : 'Monthly Tuition Fee',
          amount: 500,
          type: 'Monthly',
          period: `${baseMonth} ${selectedYear}`,
          isAdvance: false,
          isPaid: isMonthAlreadyPaid,
          paidStatus: isMonthAlreadyPaid ? 'Paid' : 'Unpaid',
          paidReceipt: baseMonthStatus.receiptNo,
          paidDate: baseMonthStatus.date,
          isSelected: !isMonthAlreadyPaid,
        });
      }
    }

    advMonths.forEach((advMonth) => {
      const advMonthStatus = getMonthPaymentStatus(advMonth, selectedYear, transactions);
      if (feeKeys.length > 0) {
        feeKeys.forEach((headName) => {
          const matchedType = systemFeeTypes.find(
            (typeItem) => typeItem.name.toLowerCase() === headName.toLowerCase()
          );
          const payType = matchedType?.pay_type || 'Monthly';

          if (payType === 'Monthly') {
            const amount = parseFloat(studentFees[headName]) || 0;
            const isAdvPaid = advMonthStatus.status === 'Paid';
            const isHeadInAdv =
              advMonthStatus.headsPaid &&
              advMonthStatus.headsPaid.some(
                (h) => h && h.toLowerCase() === headName.toLowerCase()
              );
            const isItemPaid = isAdvPaid || (advMonthStatus.status === 'Paid' && isHeadInAdv);

            items.push({
              id: `adv-${advMonth}-${idCounter++}`,
              head: headName,
              amount,
              type: payType,
              period: `${advMonth} ${selectedYear}`,
              isAdvance: true,
              isPaid: isItemPaid,
              paidStatus: isItemPaid
                ? 'Paid'
                : advMonthStatus.status === 'Partial'
                  ? 'Partial'
                  : 'Unpaid',
              paidReceipt: advMonthStatus.receiptNo,
              paidDate: advMonthStatus.date,
              isSelected: !isItemPaid,
            });
          }
        });
      } else {
        const isAdvPaid = advMonthStatus.status === 'Paid';
        items.push({
          id: `adv-${advMonth}-${idCounter++}`,
          head: isBangla ? 'মাসিক বেতন (Monthly Tuition)' : 'Monthly Tuition Fee',
          amount: 500,
          type: 'Monthly',
          period: `${advMonth} ${selectedYear}`,
          isAdvance: true,
          isPaid: isAdvPaid,
          paidStatus: isAdvPaid ? 'Paid' : 'Unpaid',
          paidReceipt: advMonthStatus.receiptNo,
          paidDate: advMonthStatus.date,
          isSelected: !isAdvPaid,
        });
      }
    });

    setFeeItems(items);

    const activeFees = items.filter((f) => f.isSelected);
    const activeSub = activeFees.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const effDue =
      currentDueOverride !== undefined
        ? includePreviousDue
          ? Math.max(0, Number(currentDueOverride) || 0)
          : 0
        : includePreviousDue
          ? Math.max(0, Number(previousDue) || 0)
          : 0;
    const activeGross = activeSub + effDue;
    setPaidAmount(activeGross > 0 ? activeGross.toString() : '0');
  };

  const handleQuickAdvancePreset = (numMonths) => {
    const startMonth =
      selectedMonths[0] || selectedBaseMonth || ALL_MONTHS[currentMonthIdx].name;
    const baseIdx = ALL_MONTHS.findIndex((m) => m.name === startMonth);
    const newSelected = [startMonth];
    for (let i = 1; i <= numMonths; i++) {
      const targetIdx = (baseIdx + i) % 12;
      const targetName = ALL_MONTHS[targetIdx].name;
      if (!newSelected.includes(targetName)) {
        newSelected.push(targetName);
      }
    }
    newSelected.sort((a, b) => {
      const idxA = ALL_MONTHS.findIndex((m) => m.name === a);
      const idxB = ALL_MONTHS.findIndex((m) => m.name === b);
      return idxA - idxB;
    });
    setSelectedMonths(newSelected);
    const base = newSelected[0] || '';
    const adv = newSelected.slice(1);
    setSelectedBaseMonth(base);
    setAdvanceMonths(adv);
    buildFeeItems(selectedStudent, base, adv, studentHistory);
  };

  const handleMonthToggle = (monthName) => {
    let updated;
    if (selectedMonths.includes(monthName)) {
      updated = selectedMonths.filter((m) => m !== monthName);
    } else {
      updated = [...selectedMonths, monthName];
    }

    updated.sort((a, b) => {
      const idxA = ALL_MONTHS.findIndex((m) => m.name === a);
      const idxB = ALL_MONTHS.findIndex((m) => m.name === b);
      return idxA - idxB;
    });

    setSelectedMonths(updated);
    const base = updated.length > 0 ? updated[0] : '';
    const adv = updated.length > 1 ? updated.slice(1) : [];
    setSelectedBaseMonth(base);
    setAdvanceMonths(adv);
    buildFeeItems(selectedStudent, base, adv, studentHistory);
  };

  const handleSelectAllUnpaidMonths = () => {
    const unpaid = ALL_MONTHS.filter((m) => {
      const st = getMonthPaymentStatus(m.name, selectedYear, studentHistory);
      return st.status !== 'Paid';
    }).map((m) => m.name);

    if (unpaid.length === 0) {
      toast.info(
        isBangla
          ? 'এই বছরের সকল মাসের ফি ইতিমধ্যে সম্পূর্ণ পরিশোধিত!'
          : 'All months for this year are already paid!'
      );
      return;
    }

    setSelectedMonths(unpaid);
    const base = unpaid[0] || '';
    const adv = unpaid.slice(1);
    setSelectedBaseMonth(base);
    setAdvanceMonths(adv);
    buildFeeItems(selectedStudent, base, adv, studentHistory);
  };

  const handleClearSelectedMonths = () => {
    setSelectedMonths([]);
    setSelectedBaseMonth('');
    setAdvanceMonths([]);
    buildFeeItems(selectedStudent, '', [], studentHistory);
  };

  const handleBaseMonthChange = (monthName) => {
    setSelectedMonths([monthName]);
    setSelectedBaseMonth(monthName);
    setAdvanceMonths([]);
    buildFeeItems(selectedStudent, monthName, [], studentHistory);
  };

  const toggleItemSelection = (id) => {
    setFeeItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isSelected: !item.isSelected } : item))
    );
  };

  const updateItemAmount = (id, newAmount) => {
    const val = Math.max(0, parseFloat(newAmount) || 0);
    setFeeItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, amount: val } : item))
    );
  };

  const removeItem = (id) => {
    setFeeItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddExtraFee = (feeTypeName) => {
    if (!feeTypeName) return;
    const newId = `custom-${Date.now()}`;
    const matched = systemFeeTypes.find((f) => f.name === feeTypeName);
    setFeeItems((prev) => [
      ...prev,
      {
        id: newId,
        head: feeTypeName,
        amount: 0,
        type: matched?.pay_type || 'One-time',
        period: `${selectedBaseMonth || ALL_MONTHS[currentMonthIdx].name} ${selectedYear}`,
        isAdvance: false,
        isPaid: false,
        paidStatus: 'Unpaid',
        isSelected: true,
      },
    ]);
  };

  // Calculations
  const selectedFees = useMemo(() => feeItems.filter((f) => f.isSelected), [feeItems]);
  const subTotal = useMemo(
    () => selectedFees.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0),
    [selectedFees]
  );
  const effectivePreviousDue = includePreviousDue ? Math.max(0, Number(previousDue) || 0) : 0;
  const grossTotal = subTotal + effectivePreviousDue;
  const discountVal = Math.min(grossTotal, Math.max(0, parseFloat(discount) || 0));
  const grandTotal = Math.max(0, grossTotal - discountVal);
  const paidVal = Math.max(0, parseFloat(paidAmount) || 0);
  const dueVal = Math.max(0, grandTotal - paidVal);

  useEffect(() => {
    if (grandTotal > 0 && paidAmount === '') {
      setPaidAmount(grandTotal.toString());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grandTotal]);

  const handleFullPay = () => {
    setPaidAmount(grandTotal.toString());
  };

  const handleBackToPicker = () => {
    setSelectedStudent(null);
    setStudentHistory([]);
    setPreviousDue(0);
    setCustomPreviousDue('0');
    setFeeItems([]);
    setDiscount('');
    setPaidAmount('');
  };

  const handleCollectPayment = async () => {
    if (!selectedStudent) {
      toast.error(isBangla ? 'অনুগ্রহ করে শিক্ষার্থী নির্বাচন করুন' : 'Please select a student');
      return;
    }

    if (selectedFees.length === 0 && effectivePreviousDue <= 0) {
      toast.error(
        isBangla ? 'কোন ফি বা বকেয়া নির্বাচিত নেই' : 'No fee items or previous dues selected'
      );
      return;
    }

    if (!selectedAccount) {
      toast.error(
        isBangla ? 'অনুগ্রহ করে একটি ডিপোজিট একাউন্ট নির্বাচন করুন' : 'Please select a deposit account'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const monthsCovered =
        selectedMonths.length > 0
          ? selectedMonths
          : Array.from(new Set([selectedBaseMonth, ...advanceMonths].filter(Boolean)));
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const generatedReceiptNo = `REC-${dateStr}-${randomNum}`;

      const effectivePaidVal =
        paidAmount !== '' ? Math.max(0, parseFloat(paidAmount) || 0) : grandTotal;
      const effectiveDueVal = Math.max(0, grandTotal - effectivePaidVal);

      const payload = {
        student_id: selectedStudent._id ? selectedStudent._id.toString() : selectedStudent.student_id,
        fee_ids: selectedFees.map((f) => f.id),
        paid_amount: effectivePaidVal,
        discount: discountVal,
        payment_method: paymentMethod,
        account_id: selectedAccount,
        receipt_no: generatedReceiptNo,
        months: monthsCovered,
        year: selectedYear,
        subtotal: subTotal,
        previous_due: effectivePreviousDue,
        advance_amount: selectedFees
          .filter((f) => f.isAdvance)
          .reduce((acc, curr) => acc + curr.amount, 0),
        net_payable: grandTotal,
        remaining_due: effectiveDueVal,
        remarks: paymentRemarks,
        date: paymentDate,
        is_simple_flow: true,
        fee_details: selectedFees.map((f) => ({
          head: f.head,
          month: f.period,
          period: f.period,
          amount: f.amount,
        })),
      };

      const res = await accountantService.collectFee(payload);

      if (res.success) {
        toast.success(isBangla ? 'ফি সফলভাবে গ্রহণ করা হয়েছে!' : 'Fee collected successfully!');

        const accountObj = accounts.find((a) => a._id === selectedAccount);
        const clsName = getStudentClassName(selectedStudent);
        const secName = getStudentSectionName(selectedStudent);
        const classFormatted = secName ? `${clsName} (${secName})` : `${clsName} (N/A)`;

        const receiptData = {
          receiptNo: res.receipt_no || generatedReceiptNo,
          date: paymentDate || new Date().toISOString().split('T')[0],
          studentName: getStudentName(selectedStudent),
          studentId: getStudentCode(selectedStudent),
          rollNumber: selectedStudent.roll_number || '',
          className: classFormatted,
          guardianName: getGuardianName(selectedStudent),
          year: selectedYear || new Date().getFullYear().toString(),
          academicYear: selectedYear || new Date().getFullYear().toString(),
          paymentMethod,
          accountName: accountObj?.name || 'Main Cash',
          feeDetails: selectedFees.map((f) => ({
            head: f.head,
            period: f.period,
            amount: f.amount,
          })),
          previousDue: effectivePreviousDue,
          subtotal: subTotal,
          discount: discountVal,
          netPayable: grandTotal,
          paidAmount: effectivePaidVal,
          amount: effectivePaidVal,
          remainingDue: effectiveDueVal,
        };

        setVoucherData(receiptData);
        setShowVoucher(true);

        fetchAccounts();
        await selectStudent(selectedStudent);
        if (selectionMode === 'class') {
          setClassStudents((prev) =>
            prev.map((s) =>
              (s._id || s.student_id) === (selectedStudent._id || selectedStudent.student_id)
                ? { ...s, pendingDue: effectiveDueVal }
                : s
            )
          );
        }
      }
    } catch (err) {
      console.error('Payment collection error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to process payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmVoid = async () => {
    if (!voidTargetTx) return;
    if (!voidReason.trim()) {
      toast.error(
        isBangla ? 'অনুগ্রহ করে বাতিলের কারণ উল্লেখ করুন' : 'Please provide a reason for cancellation'
      );
      return;
    }

    setIsVoiding(true);
    try {
      const res = await accountantService.voidTransaction(voidTargetTx._id, voidReason.trim());
      if (res.success) {
        toast.success(
          isBangla
            ? 'রশিদ ও ট্রানজেকশন সফলভাবে বাতিল করা হয়েছে!'
            : 'Transaction successfully voided!'
        );
        setVoidTargetTx(null);
        setVoidReason('');
        fetchAccounts();
        if (selectedStudent) {
          await selectStudent(selectedStudent);
        }
        if (selectionMode === 'class') {
          fetchStudentsByClass(selectedClassId, selectedSectionId);
        }
      }
    } catch (err) {
      console.error('Failed to void transaction', err);
      toast.error(
        err.response?.data?.message ||
          (isBangla ? 'ট্রানজেকশন বাতিল করা সম্ভব হয়নি' : 'Failed to void transaction')
      );
    } finally {
      setIsVoiding(false);
    }
  };

  const openTxReceipt = (tx) => {
    const isTxVoided = tx.status === 'Voided' || tx.is_voided;
    const cName = getStudentClassName(selectedStudent);
    const sName = getStudentSectionName(selectedStudent);
    const classFmt = sName ? `${cName} (${sName})` : `${cName} (N/A)`;
    const txDate = tx.date
      ? new Date(tx.date).toISOString().split('T')[0]
      : tx.created_at
        ? new Date(tx.created_at).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0];
    const txYear =
      tx.year ||
      selectedYear ||
      (tx.date ? new Date(tx.date).getFullYear().toString() : new Date().getFullYear().toString());

    setVoucherData({
      receiptNo: tx.receipt_no || `REC-${(tx._id || '').slice(-6)}`,
      date: txDate,
      studentName: tx.student_name || getStudentName(selectedStudent),
      studentId: tx.student_id || getStudentCode(selectedStudent),
      rollNumber: tx.student_roll || selectedStudent?.roll_number || '',
      className: classFmt,
      guardianName: getGuardianName(selectedStudent),
      year: txYear,
      academicYear: txYear,
      paymentMethod: tx.payment_method || 'Cash',
      accountName: tx.account_name || 'Main Cash',
      feeDetails: tx.fee_details || [],
      previousDue: tx.previous_due || 0,
      subtotal: tx.subtotal || tx.amount,
      discount: tx.discount || 0,
      netPayable: tx.net_payable || tx.amount,
      paidAmount: tx.amount,
      amount: tx.amount,
      remainingDue: tx.remaining_due || 0,
      isVoided: isTxVoided,
      status: tx.status,
      voidReason: tx.void_reason,
    });
    setShowVoucher(true);
  };

  // Reusable Student App Card (used in both Search Results, Recent Students, and Class-wise List)
  const renderStudentAppCard = (s, { showClassBadge = false } = {}) => {
    const dueAmt = Number(s.pendingDue) || 0;
    const phone = getGuardianPhone(s);
    const secName = getStudentSectionName(s);
    const clsName = getStudentClassName(s);
    const isInactive = s.admissionStatus && s.admissionStatus !== 'Active';

    return (
      <button
        key={s._id || s.student_id || s.id}
        type="button"
        onClick={() => selectStudent(s)}
        className="w-full text-left p-3.5 rounded-2xl bg-surface border border-border shadow-xs hover:border-[#1C7D5A]/45 active:scale-[0.985] transition-all cursor-pointer flex items-center justify-between gap-3 group"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Avatar / Roll Badge */}
          <div className="relative shrink-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1C7D5A]/15 to-emerald-500/10 border border-[#1C7D5A]/20 flex items-center justify-center text-[#1C7D5A] dark:text-emerald-300 font-extrabold text-sm overflow-hidden">
              {s.photo ? (
                <img src={s.photo} alt={getStudentName(s)} className="w-full h-full object-cover" />
              ) : (
                <span>{getStudentInitials(s)}</span>
              )}
            </div>
            {s.roll_number && (
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-[9px] font-extrabold tabular-nums shadow-xs">
                #{s.roll_number}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="font-bold text-fg-main text-sm truncate group-hover:text-[#1C7D5A] transition-colors">
                {getStudentName(s)}
              </h4>
              {isInactive && (
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-fg-muted">
                  {s.admissionStatus}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-fg-muted flex-wrap">
              <span className="font-mono font-bold text-[#1C7D5A] dark:text-emerald-300 bg-[#1C7D5A]/10 px-1.5 py-0.2 rounded-md">
                {getStudentCode(s)}
              </span>
              {(showClassBadge || clsName !== 'N/A') && (
                <span className="truncate font-medium">
                  {clsName}
                  {secName ? ` (${secName})` : ''}
                </span>
              )}
            </div>

            {phone && (
              <p className="text-[10px] text-fg-muted/80 mt-0.5 flex items-center gap-1 truncate">
                <Phone className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{getGuardianName(s)}</span>
                <span>•</span>
                <span className="tabular-nums">{phone}</span>
              </p>
            )}
          </div>
        </div>

        {/* Right Status + Chevron */}
        <div className="flex items-center gap-2 shrink-0">
          {dueAmt > 0 ? (
            <div className="text-right">
              <span className="inline-flex items-center px-2 py-1 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold tabular-nums">
                ৳{dueAmt.toLocaleString()}
              </span>
              <span className="block text-[9px] text-amber-600/80 dark:text-amber-400/80 font-bold mt-0.5 text-center">
                {isBangla ? 'বকেয়া' : 'Due'}
              </span>
            </div>
          ) : (
            <span className="inline-flex items-center px-2 py-1 rounded-xl bg-emerald-500/10 text-[#1C7D5A] dark:text-emerald-300 text-[10px] font-bold">
              {isBangla ? 'ফি নিন' : 'Collect'}
            </span>
          )}
          <ChevronRight className="w-4 h-4 text-fg-muted/60 group-hover:text-[#1C7D5A] group-hover:translate-x-0.5 transition-all" />
        </div>
      </button>
    );
  };

  return (
    <div
      className={`animate-in fade-in duration-300 max-w-5xl mx-auto font-bangla ${
        selectedStudent && workspaceTab === 'collect' ? 'pb-28 md:pb-10' : 'pb-12'
      }`}
    >
      {/* Native App Top Header */}
      <header className="sticky top-0 z-20 -mx-4 px-4 py-2.5 mb-4 bg-[#F8FAF9]/90 dark:bg-[#0f172a]/90 backdrop-blur-lg border-b border-border/60 md:static md:mx-0 md:px-0 md:py-0 md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none md:border-none">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (selectedStudent ? handleBackToPicker() : navigate(-1))}
            aria-label={isBangla ? 'পিছনে যান' : 'Go back'}
            className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-main hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center min-w-0 px-2 flex-1">
            <h1 className="text-base sm:text-lg font-extrabold text-fg-main tracking-tight truncate">
              {selectedStudent
                ? getStudentName(selectedStudent)
                : isBangla
                  ? 'ফি কালেকশন'
                  : 'Fee Collection'}
            </h1>
            <p className="text-[11px] text-fg-muted truncate">
              {selectedStudent
                ? `${getStudentClassName(selectedStudent)}${selectedStudent.roll_number ? ` • ${isBangla ? 'রোল' : 'Roll'} ${selectedStudent.roll_number}` : ''} • ${getStudentCode(selectedStudent)}`
                : isBangla
                  ? 'সার্চ বা ক্লাস অনুযায়ী শিক্ষার্থী নির্বাচন করুন'
                  : 'Find student via Search or Class-wise browse'}
            </p>
          </div>

          {selectedStudent ? (
            <button
              type="button"
              onClick={handleBackToPicker}
              aria-label={isBangla ? 'শিক্ষার্থী বদলান' : 'Switch Student'}
              title={isBangla ? 'অন্য শিক্ষার্থী' : 'Switch Student'}
              className="h-10 px-3 rounded-2xl bg-surface border border-border flex items-center justify-center gap-1.5 text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A]/10 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isBangla ? 'বদলান' : 'Switch'}
              </span>
            </button>
          ) : selectionMode === 'class' ? (
            <button
              type="button"
              onClick={() => fetchStudentsByClass(selectedClassId, selectedSectionId)}
              disabled={loadingClassStudents}
              aria-label={isBangla ? 'রিফ্রেশ' : 'Refresh'}
              className="w-10 h-10 rounded-2xl bg-surface border border-border flex items-center justify-center text-fg-muted hover:text-fg-main active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingClassStudents ? 'animate-spin text-[#1C7D5A]' : ''}`}
              />
            </button>
          ) : (
            <div className="w-10 shrink-0" />
          )}
        </div>
      </header>

      {/* ================================================================
          LEVEL 1: STUDENT PICKER HUB (TWO APP MODES: SEARCH & CLASS-WISE)
         ================================================================ */}
      {!selectedStudent && (
        <div className="space-y-4">
          {/* App Segmented Mode Switcher */}
          <div className="bg-surface border border-border rounded-2xl p-1.5 shadow-xs flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectionMode('search')}
              className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none ${
                selectionMode === 'search'
                  ? 'bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20'
                  : 'text-fg-muted hover:text-fg-main hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>{isBangla ? 'সার্চ করে খুঁজুন' : 'Search Student'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectionMode('class')}
              className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer select-none ${
                selectionMode === 'class'
                  ? 'bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white shadow-md shadow-[#1C7D5A]/20'
                  : 'text-fg-muted hover:text-fg-main hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>{isBangla ? 'ক্লাস ওয়াইজ তালিকা' : 'Class-wise List'}</span>
            </button>
          </div>

          {/* --------------------------------------------------------------
              MODE 1: APP SEARCH EXPERIENCE
             -------------------------------------------------------------- */}
          {selectionMode === 'search' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* App Search Input Card */}
              <form
                onSubmit={handleSearchSubmit}
                className="bg-surface border border-border rounded-3xl p-3 sm:p-4 shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#1C7D5A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      className="w-full h-12 pl-10 pr-9 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus:border-[#1C7D5A] focus:bg-white dark:focus:bg-slate-900 text-sm font-semibold text-fg-main placeholder:text-fg-muted/60 outline-none transition-all"
                      placeholder={
                        isBangla
                          ? 'আইডি (TS2548), নাম বা রোল লিখুন...'
                          : 'Enter Student ID, Name, or Roll...'
                      }
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && !isSearching && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm('');
                          setSearchResults([]);
                          setHasSearched(false);
                        }}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-fg-muted flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isSearching && (
                      <Loader2 className="w-4 h-4 text-[#1C7D5A] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSearching}
                    className="h-12 px-4 sm:px-5 rounded-2xl bg-[#1C7D5A] hover:bg-[#156347] active:scale-95 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {isBangla ? 'খুঁজুন' : 'Find'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Search Results List (In-flow App Cards, zero dropdown clipping) */}
              {searchTerm.trim() ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-fg-muted">
                      {isSearching
                        ? isBangla
                          ? 'শিক্ষার্থী খোঁজা হচ্ছে...'
                          : 'Searching...'
                        : isBangla
                          ? `পাওয়া গেছে ${searchResults.length} জন`
                          : `${searchResults.length} students found`}
                    </span>
                  </div>

                  {isSearching ? (
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className="h-20 rounded-2xl bg-surface border border-border p-3.5 flex items-center gap-3 animate-pulse"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-700 shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-3.5 w-36 bg-slate-200 dark:bg-slate-700 rounded-md" />
                            <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded-md" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {searchResults.map((s) =>
                        renderStudentAppCard(s, { showClassBadge: true })
                      )}
                    </div>
                  ) : (
                    hasSearched && (
                      <div className="rounded-3xl bg-surface border border-border p-8 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-fg-muted flex items-center justify-center mx-auto">
                          <User className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-fg-main">
                            {isBangla ? 'কোনো শিক্ষার্থী পাওয়া যায়নি' : 'No matching students'}
                          </p>
                          <p className="text-xs text-fg-muted mt-1">
                            {isBangla
                              ? 'সঠিক আইডি, নাম বা রোল দিয়ে চেষ্টা করুন অথবা ক্লাস তালিকা থেকে বেছে নিন।'
                              : 'Try another ID, name, roll or switch to Class-wise Browse.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectionMode('class')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer"
                        >
                          <GraduationCap className="w-4 h-4" />
                          {isBangla ? 'ক্লাস তালিকা দেখুন' : 'Browse by Class'}
                        </button>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Recent Students Quick Access */}
                  {recentStudents.length > 0 && (
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <h2 className="text-xs font-bold text-fg-muted flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-[#1C7D5A]" />
                          {isBangla ? 'সাম্প্রতিক শিক্ষার্থী' : 'Recent Students'}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setRecentStudents([]);
                            try {
                              localStorage.removeItem(RECENT_STUDENTS_KEY);
                            } catch {
                              // ignore
                            }
                          }}
                          className="text-[11px] font-semibold text-fg-muted hover:text-rose-500 cursor-pointer"
                        >
                          {isBangla ? 'মুছুন' : 'Clear'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {recentStudents.map((s) =>
                          renderStudentAppCard(s, { showClassBadge: true })
                        )}
                      </div>
                    </section>
                  )}

                  {/* App Search Empty Guide + Quick Jump to Class-wise */}
                  <div className="rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-5 text-white shadow-lg relative overflow-hidden">
                    <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-[#FDE68A]">
                          <Sparkles className="w-3 h-3" />
                          {isBangla ? 'দ্রুত ফি কালেকশন' : 'Fast Collection'}
                        </span>
                        <h3 className="text-base font-extrabold">
                          {isBangla
                            ? 'নাম না জানলে ক্লাস অনুযায়ী খুঁজুন'
                            : "Don't know the ID? Browse by Class"}
                        </h3>
                        <p className="text-xs text-emerald-100/80">
                          {isBangla
                            ? 'যেকোনো ক্লাস বা শাখার সকল শিক্ষার্থী ও তাদের বকেয়ার তালিকা একসাথে দেখুন।'
                            : 'Filter all students by class, section & due status with 1 tap.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectionMode('class')}
                        className="px-4 py-2.5 rounded-2xl bg-[#EAB33C] hover:bg-[#d9a22b] text-[#123628] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer shrink-0"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>{isBangla ? 'ক্লাস ওয়াইজ দেখুন' : 'Open Class List'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* --------------------------------------------------------------
              MODE 2: APP CLASS-WISE STUDENT DIRECTORY
             -------------------------------------------------------------- */}
          {selectionMode === 'class' && (
            <div className="space-y-3.5 animate-in fade-in duration-200">
              {/* Class Selector Strip + Expandable Grid Toggle */}
              <div className="bg-surface border border-border rounded-3xl p-3.5 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#1C7D5A]/12 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-sm font-extrabold text-fg-main truncate">
                        {selectedClassObj
                          ? `${selectedClassObj.name}${selectedSectionObj ? ` (${selectedSectionObj.name})` : ''}`
                          : isBangla
                            ? 'সকল ক্লাসের শিক্ষার্থী'
                            : 'All Classes'}
                      </h2>
                      <p className="text-[10px] text-fg-muted">
                        {isBangla
                          ? 'ক্লাস ও শাখা নির্বাচন করে ফিল্টার করুন'
                          : 'Tap a class pill to filter students'}
                      </p>
                    </div>
                  </div>

                  {classes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowClassGrid((prev) => !prev)}
                      className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
                        showClassGrid
                          ? 'bg-[#1C7D5A] text-white border-[#1C7D5A]'
                          : 'bg-background border-border text-fg-muted hover:text-fg-main'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>{isBangla ? 'সব ক্লাস' : 'Grid'}</span>
                    </button>
                  )}
                </div>

                {/* Loading Classes */}
                {loadingClasses ? (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-9 w-24 rounded-2xl bg-slate-200 dark:bg-slate-700 animate-pulse shrink-0"
                      />
                    ))}
                  </div>
                ) : showClassGrid ? (
                  /* Expanded 2-Col / 4-Col App Class Directory Grid */
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSelectClass('all')}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 flex items-center gap-2.5 ${
                        selectedClassId === 'all'
                          ? 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-md shadow-[#1C7D5A]/20'
                          : 'bg-background border-border text-fg-main hover:border-[#1C7D5A]/40'
                      }`}
                    >
                      <Users className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-extrabold truncate">
                        {isBangla ? 'সকল ক্লাস' : 'All Classes'}
                      </span>
                    </button>
                    {classes.map((cls) => {
                      const active = selectedClassId === cls._id;
                      return (
                        <button
                          key={cls._id}
                          type="button"
                          onClick={() => handleSelectClass(cls._id)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 flex items-center gap-2.5 ${
                            active
                              ? 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-md shadow-[#1C7D5A]/20'
                              : 'bg-background border-border text-fg-main hover:border-[#1C7D5A]/40'
                          }`}
                        >
                          <GraduationCap className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-extrabold truncate">{cls.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* Horizontal Scrollable App Class Pill Rail */
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => handleSelectClass('all')}
                      className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 border shrink-0 flex items-center gap-1.5 ${
                        selectedClassId === 'all'
                          ? 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm'
                          : 'bg-background text-fg-muted border-border hover:text-fg-main'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{isBangla ? 'সকল ক্লাস' : 'All Classes'}</span>
                    </button>

                    {classes.map((cls) => {
                      const active = selectedClassId === cls._id;
                      return (
                        <button
                          key={cls._id}
                          type="button"
                          onClick={() => handleSelectClass(cls._id)}
                          className={`px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer active:scale-95 border shrink-0 ${
                            active
                              ? 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm'
                              : 'bg-background text-fg-muted border-border hover:text-fg-main'
                          }`}
                        >
                          {cls.name}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Section Filter Rail (when selected class has sections) */}
                {selectedClassId !== 'all' && classSections.length > 0 && (
                  <div className="pt-2.5 border-t border-border/70 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <span className="text-[10px] font-bold text-fg-muted uppercase tracking-wider mr-1 shrink-0">
                      {isBangla ? 'শাখা:' : 'Sec:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSectionId('all')}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                        selectedSectionId === 'all'
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                          : 'bg-background text-fg-muted border-border'
                      }`}
                    >
                      {isBangla ? 'সকল শাখা' : 'All'}
                    </button>
                    {classSections.map((sec) => {
                      const active = selectedSectionId === sec._id;
                      return (
                        <button
                          key={sec._id}
                          type="button"
                          onClick={() => setSelectedSectionId(sec._id)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                            active
                              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                              : 'bg-background text-fg-muted border-border'
                          }`}
                        >
                          {sec.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Inline Filter Bar + Due Summary Chips */}
              <div className="bg-surface border border-border rounded-2xl p-3 shadow-xs space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={classStudentFilter}
                    onChange={(e) => setClassStudentFilter(e.target.value)}
                    placeholder={
                      isBangla
                        ? 'এই ক্লাসে নাম, রোল, আইডি বা ফোন দিয়ে খুঁজুন...'
                        : 'Filter in list by name, roll, ID or phone...'
                    }
                    className="w-full h-10 pl-9 pr-8 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 text-xs font-semibold text-fg-main placeholder:text-fg-muted/60 outline-none focus:ring-2 focus:ring-[#1C7D5A]/25"
                  />
                  {classStudentFilter && (
                    <button
                      type="button"
                      onClick={() => setClassStudentFilter('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-main cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Status Filter Chips + Total Due Summary */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setClassDueFilter('all')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                        classDueFilter === 'all'
                          ? 'bg-[#1C7D5A]/15 text-[#1C7D5A] dark:text-emerald-300 border border-[#1C7D5A]/30'
                          : 'bg-slate-100/70 dark:bg-slate-800 text-fg-muted border border-transparent'
                      }`}
                    >
                      {isBangla ? `সকল (${classDueStats.total})` : `All (${classDueStats.total})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassDueFilter('due')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                        classDueFilter === 'due'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                          : 'bg-slate-100/70 dark:bg-slate-800 text-fg-muted border border-transparent'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {isBangla
                        ? `বকেয়া (${classDueStats.dueCount})`
                        : `Has Due (${classDueStats.dueCount})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassDueFilter('clear')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                        classDueFilter === 'clear'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-100/70 dark:bg-slate-800 text-fg-muted border border-transparent'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {isBangla
                        ? `ক্লিয়ার (${classDueStats.clearCount})`
                        : `Clear (${classDueStats.clearCount})`}
                    </button>
                  </div>

                  {classDueStats.totalDueSum > 0 && (
                    <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-xl tabular-nums">
                      {isBangla ? 'মোট বকেয়া:' : 'Due:'} ৳
                      {classDueStats.totalDueSum.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Class Student List */}
              {loadingClassStudents ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div
                      key={idx}
                      className="h-20 rounded-2xl bg-surface border border-border p-3.5 flex items-center gap-3 animate-pulse"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-700 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-36 bg-slate-200 dark:bg-slate-700 rounded-md" />
                        <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded-md" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredClassStudents.length === 0 ? (
                <div className="rounded-3xl bg-surface border border-border p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-fg-muted flex items-center justify-center mx-auto">
                    <ListFilter className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-fg-main">
                      {isBangla ? 'কোনো শিক্ষার্থী পাওয়া যায়নি' : 'No students found'}
                    </p>
                    <p className="text-xs text-fg-muted mt-1">
                      {classStudentFilter || classDueFilter !== 'all'
                        ? isBangla
                          ? 'ফিল্টারের সাথে কোনো শিক্ষার্থী মেলেনি।'
                          : 'No students match your current filter.'
                        : isBangla
                          ? 'এই ক্লাসে এখনো কোনো শিক্ষার্থী যুক্ত নেই।'
                          : 'No students enrolled in this class yet.'}
                    </p>
                  </div>
                  {(classStudentFilter || classDueFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setClassStudentFilter('');
                        setClassDueFilter('all');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {isBangla ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {filteredClassStudents.map((s) =>
                    renderStudentAppCard(s, { showClassBadge: selectedClassId === 'all' })
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          LEVEL 2: SELECTED STUDENT APP WORKSPACE
         ================================================================ */}
      {selectedStudent && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Class-wise Quick Prev/Next Queue Bar (when browsing a class) */}
          {selectionMode === 'class' && sortedClassStudents.length > 1 && selectedClassStudentIdx >= 0 && (
            <div className="bg-surface border border-border rounded-2xl px-3 py-2 shadow-xs flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!prevClassStudent}
                onClick={() => prevClassStudent && selectStudent(prevClassStudent)}
                className="px-2.5 py-1.5 rounded-xl bg-background border border-border text-fg-main disabled:opacity-35 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed active:scale-95 transition-all"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{isBangla ? 'পূর্ববর্তী' : 'Prev'}</span>
              </button>

              <button
                type="button"
                onClick={handleBackToPicker}
                className="px-3 py-1 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>
                  {selectedClassObj?.name || (isBangla ? 'সকল' : 'All')}
                  {selectedSectionObj ? ` (${selectedSectionObj.name})` : ''} •{' '}
                  {selectedClassStudentIdx + 1}/{sortedClassStudents.length}
                </span>
              </button>

              <button
                type="button"
                disabled={!nextClassStudent}
                onClick={() => nextClassStudent && selectStudent(nextClassStudent)}
                className="px-2.5 py-1.5 rounded-xl bg-background border border-border text-fg-main disabled:opacity-35 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed active:scale-95 transition-all"
              >
                <span>{isBangla ? 'পরবর্তী' : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Emerald Student Wallet Hero Card */}
          <section className="relative rounded-3xl bg-gradient-to-br from-[#022c22] via-[#0f3d2e] to-[#1C7D5A] p-4 sm:p-5 text-white shadow-xl shadow-emerald-950/15 overflow-hidden">
            <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#EAB33C]/15 blur-2xl pointer-events-none" />
            <div className="absolute -left-10 -bottom-12 w-32 h-32 rounded-full bg-white/8 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex items-start gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 overflow-hidden shrink-0 flex items-center justify-center shadow-md">
                {selectedStudent.photo ? (
                  <img
                    src={selectedStudent.photo}
                    alt={getStudentName(selectedStudent)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-extrabold text-white">
                    {getStudentInitials(selectedStudent)}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-mono font-bold text-[#FDE68A]">
                    {getStudentCode(selectedStudent)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[10px] font-bold text-emerald-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
                    {selectedStudent.admissionStatus || 'Active'}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight truncate mt-1">
                  {getStudentName(selectedStudent)}
                </h2>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-emerald-100/85">
                  <span className="font-semibold">
                    {getStudentClassName(selectedStudent)}
                    {getStudentSectionName(selectedStudent)
                      ? ` (${getStudentSectionName(selectedStudent)})`
                      : ''}
                    {selectedStudent.roll_number ? ` • ${isBangla ? 'রোল' : 'Roll'}: ${selectedStudent.roll_number}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3 h-3 text-emerald-200/80" />
                    {getGuardianName(selectedStudent)}
                  </span>
                  {getGuardianPhone(selectedStudent) && (
                    <a
                      href={`tel:${getGuardianPhone(selectedStudent)}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold transition-colors"
                    >
                      <Phone className="w-2.5 h-2.5" />
                      {getGuardianPhone(selectedStudent)}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Embedded Glass Balance Strip */}
            <div className="relative z-10 mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3">
                <span className="text-[10px] text-emerald-100/80 block">
                  {isBangla ? 'পূর্বের বকেয়া' : 'Previous Due'}
                </span>
                {loadingStudentProfile ? (
                  <div className="h-5 w-16 bg-white/20 rounded animate-pulse mt-1" />
                ) : (
                  <span
                    className={`text-base sm:text-lg font-extrabold tabular-nums mt-0.5 block ${
                      previousDue > 0 ? 'text-[#FDE68A]' : 'text-white'
                    }`}
                  >
                    ৳ {previousDue.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3">
                <span className="text-[10px] text-emerald-100/80 block">
                  {isBangla ? 'বর্তমান প্রদেয়' : 'Current Payable'}
                </span>
                <span className="text-base sm:text-lg font-extrabold text-white tabular-nums mt-0.5 block">
                  ৳ {grandTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </section>

          {/* App Workspace Segmented Tabs: Collect vs Payment History */}
          <div className="bg-surface border border-border rounded-2xl p-1 shadow-xs flex items-center gap-1">
            <button
              type="button"
              onClick={() => setWorkspaceTab('collect')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                workspaceTab === 'collect'
                  ? 'bg-[#1C7D5A] text-white shadow-sm'
                  : 'text-fg-muted hover:text-fg-main'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isBangla ? 'ফি আদায় ও বিল' : 'Collect Fees'}</span>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceTab('history')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                workspaceTab === 'history'
                  ? 'bg-[#1C7D5A] text-white shadow-sm'
                  : 'text-fg-muted hover:text-fg-main'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isBangla ? 'পেমেন্ট হিস্ট্রি' : 'History'}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${
                  workspaceTab === 'history'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-fg-main'
                }`}
              >
                {studentHistory.length}
              </span>
            </button>
          </div>

          {/* ==============================================================
              TAB 1: COLLECT FEES
             ============================================================== */}
          {workspaceTab === 'collect' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5 items-start">
              {/* Left 2 Columns: Month Chips & Fee Items */}
              <div className="lg:col-span-2 space-y-4">
                {/* Month Selection App Card */}
                <div className="bg-surface rounded-3xl border border-border shadow-xs p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300 flex items-center justify-center">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-fg-main">
                          {isBangla ? 'মাস নির্বাচন' : 'Select Months'} ({selectedYear})
                        </h3>
                        <p className="text-[10px] text-fg-muted">
                          {selectedMonths.length > 0
                            ? `${selectedMonths.length} ${isBangla ? 'টি মাস নির্বাচিত' : 'selected'}`
                            : isBangla
                              ? 'অগ্রিম বা বকেয়া মাস ট্যাপ করুন'
                              : 'Tap months to bill'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSelectAllUnpaidMonths}
                      className="text-[11px] font-bold text-[#1C7D5A] dark:text-emerald-300 bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/15 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                    >
                      {isBangla ? 'সব বকেয়া নিন' : 'All Unpaid'}
                    </button>
                  </div>

                  {/* Quick Advance Preset Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => handleQuickAdvancePreset(0)}
                      className={`text-[11px] font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                        selectedMonths.length <= 1
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                          : 'bg-background text-fg-muted border-border'
                      }`}
                    >
                      {isBangla ? '১ মাস' : '1 Month'}
                    </button>
                    {[1, 2, 3].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleQuickAdvancePreset(num)}
                        className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-background text-fg-muted border border-border hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] transition-all cursor-pointer shrink-0"
                      >
                        +{num} {isBangla ? 'মাস' : 'M'}
                      </button>
                    ))}
                    {selectedMonths.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearSelectedMonths}
                        className="text-[11px] font-bold text-rose-600 bg-rose-500/10 hover:bg-rose-500/15 px-3 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0 ml-auto"
                      >
                        {isBangla ? 'মুছুন' : 'Clear'}
                      </button>
                    )}
                  </div>

                  {/* 12 Months Tactile Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {ALL_MONTHS.map((m) => {
                      const isSelected = selectedMonths.includes(m.name);
                      const mStatus = getMonthPaymentStatus(m.name, selectedYear, studentHistory);
                      const isPaid = mStatus.status === 'Paid';
                      const isPartial = mStatus.status === 'Partial';

                      let chipClasses =
                        'bg-background text-fg-main border-border hover:border-slate-300 dark:hover:border-slate-600';
                      if (isSelected) {
                        chipClasses = isPaid
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : isPartial
                            ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                            : 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-sm';
                      } else if (isPaid) {
                        chipClasses =
                          'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/25';
                      } else if (isPartial) {
                        chipClasses =
                          'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30';
                      }

                      return (
                        <button
                          key={m.name}
                          type="button"
                          onClick={() => handleMonthToggle(m.name)}
                          className={`px-2 py-2.5 rounded-2xl text-xs transition-all cursor-pointer active:scale-95 flex flex-col items-center justify-center border text-center select-none ${chipClasses}`}
                        >
                          <span className="font-bold flex items-center gap-1">
                            {isSelected && <CheckCircle className="w-3 h-3 shrink-0" />}
                            {isBangla ? m.bn : m.short}
                          </span>
                          <span
                            className={`text-[10px] mt-0.5 font-semibold ${
                              isSelected
                                ? 'text-white/85'
                                : isPaid
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : isPartial
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-fg-muted/70'
                            }`}
                          >
                            {isPaid
                              ? isBangla
                                ? 'পেইড'
                                : 'Paid'
                              : isPartial
                                ? `৳${mStatus.remainingDue}`
                                : isBangla
                                  ? 'বকেয়া'
                                  : 'Due'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Slim Status Strip for Selected Base Month */}
                  {selectedMonths.length <= 1 && currentBaseMonthStatus.status === 'Paid' && (
                    <div className="px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          <strong>
                            {isBangla
                              ? ALL_MONTHS.find((m) => m.name === selectedBaseMonth)?.bn ||
                                selectedBaseMonth
                              : selectedBaseMonth}
                          </strong>{' '}
                          {isBangla ? 'পরিশোধিত' : 'already paid'}
                          {currentBaseMonthStatus.receiptNo && (
                            <span className="font-mono ml-1.5 opacity-80">
                              ({currentBaseMonthStatus.receiptNo})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {currentBaseMonthStatus.transaction && (
                          <button
                            type="button"
                            onClick={() => openTxReceipt(currentBaseMonthStatus.transaction)}
                            className="px-2.5 py-1.5 bg-surface text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-xl font-bold hover:bg-emerald-500/10 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            {isBangla ? 'রশিদ' : 'Receipt'}
                          </button>
                        )}
                        {nextUnpaidMonth && (
                          <button
                            type="button"
                            onClick={() => handleBaseMonthChange(nextUnpaidMonth.name)}
                            className="px-3 py-1.5 bg-[#1C7D5A] text-white rounded-xl font-bold hover:bg-[#156347] transition-colors cursor-pointer"
                          >
                            {isBangla
                              ? `পরবর্তী (${nextUnpaidMonth.bn}) →`
                              : `Next (${nextUnpaidMonth.short}) →`}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedMonths.length <= 1 && currentBaseMonthStatus.status === 'Partial' && (
                    <div className="px-3.5 py-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          <strong>
                            {isBangla
                              ? ALL_MONTHS.find((m) => m.name === selectedBaseMonth)?.bn ||
                                selectedBaseMonth
                              : selectedBaseMonth}
                          </strong>{' '}
                          {isBangla ? 'আংশিক পরিশোধিত' : 'partially paid'} •{' '}
                          {isBangla ? 'বকেয়া:' : 'Due:'}{' '}
                          <strong className="tabular-nums">
                            ৳{currentBaseMonthStatus.remainingDue}
                          </strong>
                        </span>
                      </div>
                      {currentBaseMonthStatus.receiptNo && (
                        <span className="font-mono text-[11px] opacity-80">
                          {currentBaseMonthStatus.receiptNo}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Fee Breakdown App Card */}
                <div className="bg-surface rounded-3xl border border-border shadow-xs overflow-hidden">
                  <div className="px-4 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const allChecked =
                          (feeItems.length > 0 ? feeItems.every((f) => f.isSelected) : true) &&
                          (previousDue > 0 ? includePreviousDue : true) &&
                          (feeItems.length > 0 || previousDue > 0);
                        const nextState = !allChecked;
                        setFeeItems((prev) => prev.map((f) => ({ ...f, isSelected: nextState })));
                        if (previousDue > 0) setIncludePreviousDue(nextState);
                      }}
                      className="flex items-center gap-2.5 cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-colors ${
                          (feeItems.length > 0 ? feeItems.every((f) => f.isSelected) : true) &&
                          (previousDue > 0 ? includePreviousDue : true) &&
                          (feeItems.length > 0 || previousDue > 0)
                            ? 'bg-[#1C7D5A] border-[#1C7D5A] text-white'
                            : 'bg-background border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {(feeItems.length > 0 ? feeItems.every((f) => f.isSelected) : true) &&
                          (previousDue > 0 ? includePreviousDue : true) &&
                          (feeItems.length > 0 || previousDue > 0) && (
                            <Check className="w-3.5 h-3.5" />
                          )}
                      </span>
                      <Layers className="w-4 h-4 text-[#1C7D5A]" />
                      <span className="font-extrabold text-fg-main text-sm">
                        {isBangla ? 'ফি বিবরণী' : 'Fee Breakdown'}
                      </span>
                    </button>

                    <select
                      className="px-3 py-1.5 bg-background border border-border rounded-xl text-xs font-bold text-fg-main outline-none focus:border-[#1C7D5A] cursor-pointer"
                      onChange={(e) => {
                        handleAddExtraFee(e.target.value);
                        e.target.value = '';
                      }}
                    >
                      <option value="">
                        + {isBangla ? 'অন্যান্য ফি যোগ' : 'Add Extra Fee'}
                      </option>
                      {systemFeeTypes.map((type) => (
                        <option key={type._id} value={type.name}>
                          {type.name} ({type.pay_type})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3 sm:p-4 space-y-2.5">
                    {/* Previous Due Card */}
                    {previousDue > 0 && (
                      <div
                        className={`rounded-2xl border p-3 transition-all flex items-center justify-between gap-3 ${
                          includePreviousDue
                            ? 'bg-amber-500/10 border-amber-500/30'
                            : 'bg-background border-border opacity-55'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setIncludePreviousDue(!includePreviousDue)}
                          className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 mt-0.5 rounded-lg flex items-center justify-center border shrink-0 transition-colors ${
                              includePreviousDue
                                ? 'bg-amber-600 border-amber-600 text-white'
                                : 'bg-surface border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {includePreviousDue && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-amber-900 dark:text-amber-200 text-sm">
                                {isBangla ? 'পূর্বের বকেয়া' : 'Previous Due'}
                              </span>
                              <span className="text-[10px] font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 rounded-md">
                                {isBangla ? 'বকেয়া' : 'Due'}
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-700/80 dark:text-amber-300/75 mt-0.5">
                              {isBangla ? 'বিগত কিস্তির অনাদায়ী অর্থ' : 'Unpaid past balance'}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="inline-flex items-center gap-1 bg-surface border border-amber-500/40 rounded-xl px-2.5 py-1.5">
                            <span className="text-amber-600 text-xs font-bold">৳</span>
                            <input
                              type="number"
                              min="0"
                              className="w-16 sm:w-20 text-right bg-transparent text-xs font-extrabold text-fg-main tabular-nums focus:outline-none"
                              value={customPreviousDue !== '' ? customPreviousDue : previousDue}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCustomPreviousDue(val);
                                const num = Math.max(0, parseFloat(val) || 0);
                                setPreviousDue(num);
                              }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setIncludePreviousDue(!includePreviousDue)}
                            className="p-1.5 rounded-xl text-fg-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            {includePreviousDue ? (
                              <Trash2 className="w-4 h-4" />
                            ) : (
                              <Plus className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Fee Item Cards */}
                    {feeItems.map((fee) => (
                      <div
                        key={fee.id}
                        className={`rounded-2xl border p-3 transition-all flex items-center justify-between gap-3 ${
                          fee.isPaid
                            ? 'bg-emerald-500/8 border-emerald-500/25'
                            : fee.isSelected
                              ? 'bg-background border-border'
                              : 'bg-background border-border opacity-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleItemSelection(fee.id)}
                          className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 mt-0.5 rounded-lg flex items-center justify-center border shrink-0 transition-colors ${
                              fee.isSelected
                                ? 'bg-[#1C7D5A] border-[#1C7D5A] text-white'
                                : 'bg-surface border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {fee.isSelected && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-fg-main text-sm leading-snug">
                                {fee.head}
                              </span>
                              {fee.isAdvance && (
                                <span className="text-[10px] font-bold bg-sky-500/12 text-sky-700 dark:text-sky-300 px-1.5 py-0.2 rounded-md">
                                  {isBangla ? 'অগ্রিম' : 'Advance'}
                                </span>
                              )}
                              {fee.isPaid && (
                                <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 rounded-md inline-flex items-center gap-1">
                                  <CheckCircle className="w-2.5 h-2.5" />
                                  {fee.isAnnualPaid
                                    ? isBangla
                                      ? 'বার্ষিক পেইড'
                                      : 'Annual Paid'
                                    : isBangla
                                      ? 'পেইড'
                                      : 'Paid'}
                                </span>
                              )}
                              {!fee.isPaid && fee.paidStatus === 'Partial' && (
                                <span className="text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 px-1.5 py-0.2 rounded-md">
                                  {isBangla ? 'আংশিক' : 'Partial'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-fg-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold">{fee.period}</span>
                              <span>•</span>
                              <span>{fee.type}</span>
                              {fee.paidReceipt && fee.isPaid && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono text-[#1C7D5A] dark:text-emerald-300">
                                    {fee.paidReceipt}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div
                            className={`inline-flex items-center gap-1 bg-surface border rounded-xl px-2.5 py-1.5 focus-within:border-[#1C7D5A] ${
                              fee.isPaid ? 'border-emerald-500/35' : 'border-border'
                            }`}
                          >
                            <span className="text-fg-muted text-xs font-bold">৳</span>
                            <input
                              type="number"
                              min="0"
                              className="w-16 sm:w-20 text-right bg-transparent text-xs font-extrabold text-fg-main tabular-nums focus:outline-none"
                              value={fee.amount}
                              onChange={(e) => updateItemAmount(fee.id, e.target.value)}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(fee.id)}
                            className="p-1.5 rounded-xl text-fg-muted/60 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {feeItems.length === 0 && previousDue <= 0 && (
                      <div className="py-8 text-center text-xs text-fg-muted font-medium">
                        {isBangla ? 'কোন ফি পাওয়া যায়নি' : 'No fee items selected.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: App Payment Desk */}
              <div ref={paymentDeskRef}>
                <div className="bg-surface rounded-3xl border border-border shadow-xs p-4 sm:p-5 lg:sticky lg:top-4 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <h3 className="font-extrabold text-fg-main text-sm flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-[#1C7D5A]" />
                      {isBangla ? 'পেমেন্ট সারসংক্ষেপ' : 'Payment Summary'}
                    </h3>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300">
                      Cashier
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center text-fg-muted">
                      <span>{isBangla ? 'ফি সাবটোটাল' : 'Fee Subtotal'}</span>
                      <span className="font-extrabold text-sm text-fg-main tabular-nums">
                        ৳ {subTotal.toLocaleString()}
                      </span>
                    </div>

                    {previousDue > 0 && (
                      <div className="flex justify-between items-center text-fg-muted">
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          {isBangla ? 'পূর্বের বকেয়া' : 'Previous Due'}
                        </span>
                        <span
                          className={`font-extrabold text-sm tabular-nums ${
                            includePreviousDue
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-fg-muted/50 line-through'
                          }`}
                        >
                          ৳ {effectivePreviousDue.toLocaleString()}
                        </span>
                      </div>
                    )}

                    {/* Discount / Waiver */}
                    <div className="pt-1">
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="font-bold text-fg-muted">
                          {isBangla ? 'মওকুফ / ডিসকাউন্ট (৳)' : 'Discount (৳)'}
                        </label>
                        <div className="flex gap-1">
                          {['100', '200', '500'].map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setDiscount(amt)}
                              className="text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2 py-0.5 rounded-lg font-bold text-fg-main cursor-pointer transition-colors"
                            >
                              {amt}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-fg-muted">
                          ৳
                        </span>
                        <input
                          type="number"
                          min="0"
                          className="w-full h-10 pl-7 pr-3 bg-background border border-border rounded-xl font-extrabold text-fg-main tabular-nums focus:outline-none focus:border-[#1C7D5A]"
                          placeholder="0"
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Net Payable Highlight */}
                    <div className="p-3.5 rounded-2xl bg-[#1C7D5A]/10 border border-[#1C7D5A]/20">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-fg-muted">
                          {isBangla ? 'সর্বমোট নিট প্রদেয়' : 'Net Payable'}
                        </span>
                        <button
                          type="button"
                          onClick={handleFullPay}
                          className="text-[11px] font-extrabold text-[#1C7D5A] dark:text-emerald-300 hover:underline cursor-pointer"
                        >
                          {isBangla ? 'পুরোটা দিন' : 'Full Pay'}
                        </button>
                      </div>
                      <div className="text-2xl font-extrabold text-[#1C7D5A] dark:text-emerald-300 tabular-nums mt-0.5">
                        ৳ {grandTotal.toLocaleString()}
                      </div>
                    </div>

                    {/* Paid Amount Input */}
                    <div>
                      <label className="font-bold text-fg-main block mb-1.5">
                        {isBangla ? 'জমার পরিমাণ (৳) *' : 'Amount Received (৳) *'}
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-extrabold text-fg-muted text-sm">
                          ৳
                        </span>
                        <input
                          type="number"
                          min="0"
                          className={`w-full h-12 pl-8 pr-3 bg-background border rounded-2xl font-extrabold text-lg tabular-nums focus:outline-none transition-colors ${
                            paidVal < grandTotal && paidVal > 0
                              ? 'border-amber-400 text-amber-700 dark:text-amber-300 focus:border-amber-500'
                              : 'border-border text-fg-main focus:border-[#1C7D5A]'
                          }`}
                          value={paidAmount}
                          onChange={(e) => setPaidAmount(e.target.value)}
                        />
                      </div>
                      {grandTotal > 0 && (
                        <div
                          className={`mt-2 px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-between ${
                            dueVal > 0
                              ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          <span>
                            {dueVal > 0
                              ? isBangla
                                ? 'অবশিষ্ট বকেয়া থাকবে'
                                : 'Remaining Due'
                              : isBangla
                                ? 'সম্পূর্ণ পরিশোধিত'
                                : 'Fully Paid'}
                          </span>
                          <span className="font-extrabold tabular-nums">
                            ৳ {dueVal.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Visual Payment Method App Chips */}
                    <div className="pt-2 border-t border-border">
                      <label className="font-bold text-fg-muted block mb-1.5">
                        {isBangla ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {PAYMENT_METHODS.map((pm) => {
                          const Icon = pm.icon;
                          const active = paymentMethod === pm.value;
                          return (
                            <button
                              key={pm.value}
                              type="button"
                              onClick={() => setPaymentMethod(pm.value)}
                              className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
                                active
                                  ? 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs'
                                  : 'bg-background text-fg-muted border-border hover:text-fg-main'
                              }`}
                            >
                              <Icon className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {isBangla ? pm.labelBn : pm.labelEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Deposit Account */}
                    <div>
                      <label className="font-bold text-fg-muted block mb-1">
                        {isBangla ? 'জমা একাউন্ট' : 'Deposit Account'}
                      </label>
                      <select
                        className="w-full h-10 px-3 bg-background border border-border rounded-xl font-bold text-fg-main outline-none focus:border-[#1C7D5A] cursor-pointer"
                        value={selectedAccount}
                        onChange={(e) => setSelectedAccount(e.target.value)}
                      >
                        {accounts.length > 0 ? (
                          accounts.map((acc) => (
                            <option key={acc._id} value={acc._id}>
                              {acc.name} (৳{Number(acc.balance || 0).toLocaleString()})
                            </option>
                          ))
                        ) : (
                          <option value="default-cash">Main Cash</option>
                        )}
                      </select>
                    </div>

                    {/* Date & Remarks */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-fg-muted block mb-1">
                          {isBangla ? 'তারিখ' : 'Date'}
                        </label>
                        <input
                          type="date"
                          className="w-full h-9 px-2.5 bg-background border border-border rounded-xl font-semibold text-fg-main text-xs outline-none focus:border-[#1C7D5A]"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="font-bold text-fg-muted block mb-1">
                          {isBangla ? 'মন্তব্য' : 'Remarks'}
                        </label>
                        <input
                          type="text"
                          placeholder={isBangla ? 'ঐচ্ছিক...' : 'Optional...'}
                          className="w-full h-9 px-2.5 bg-background border border-border rounded-xl font-medium text-fg-main text-xs outline-none focus:border-[#1C7D5A]"
                          value={paymentRemarks}
                          onChange={(e) => setPaymentRemarks(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Desktop / Inline Checkout Button */}
                    <button
                      type="button"
                      onClick={handleCollectPayment}
                      disabled={
                        isSubmitting ||
                        !selectedStudent ||
                        (selectedFees.length === 0 && effectivePreviousDue <= 0)
                      }
                      className="w-full mt-2 py-3.5 bg-gradient-to-r from-[#123628] to-[#1C7D5A] hover:opacity-95 active:scale-[0.99] text-white font-extrabold rounded-2xl shadow-lg shadow-[#1C7D5A]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Printer className="w-4 h-4" />
                      )}
                      {selectedFees.length === 0 &&
                      effectivePreviousDue <= 0 &&
                      currentBaseMonthStatus.status === 'Paid'
                        ? isBangla
                          ? 'সকল ফি পরিশোধিত'
                          : 'All Fees Paid'
                        : dueVal > 0 && paidVal > 0
                          ? isBangla
                            ? 'আংশিক পেমেন্ট ও রশিদ'
                            : 'Confirm Partial & Print'
                          : isBangla
                            ? 'পেমেন্ট নিশ্চিত ও রশিদ প্রিন্ট'
                            : 'Confirm & Print Receipt'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 2: PAYMENT HISTORY TIMELINE
             ============================================================== */}
          {workspaceTab === 'history' && (
            <div className="bg-surface rounded-3xl border border-border shadow-xs overflow-hidden">
              <div className="px-4 py-3.5 border-b border-border flex items-center justify-between">
                <h3 className="font-extrabold text-fg-main text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#1C7D5A]" />
                  {isBangla ? 'পূর্ববর্তী পেমেন্ট হিস্ট্রি' : 'Payment History'}
                </h3>
                <span className="text-xs font-bold text-fg-muted bg-background border border-border px-2.5 py-0.5 rounded-full">
                  {studentHistory.length} {isBangla ? 'টি রশিদ' : 'records'}
                </span>
              </div>

              {studentHistory.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Receipt className="w-10 h-10 text-fg-muted/40 mx-auto" />
                  <p className="text-sm font-bold text-fg-main">
                    {isBangla ? 'কোনো পূর্ববর্তী পেমেন্ট পাওয়া যায়নি' : 'No payment records yet'}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {isBangla
                      ? 'এই শিক্ষার্থীর প্রথম ফি গ্রহণ করতে ফি আদায় ট্যাবে যান।'
                      : 'Switch to Collect Fees tab to record a payment.'}
                  </p>
                </div>
              ) : (
                <div className="p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {studentHistory.map((tx) => {
                    const isTxVoided = tx.status === 'Voided' || tx.is_voided;
                    const remDue = Number(tx.remaining_due || 0);
                    const disc = Number(tx.discount || 0);
                    return (
                      <div
                        key={tx._id}
                        className={`rounded-2xl border p-3.5 transition-colors flex flex-col justify-between gap-3 ${
                          isTxVoided
                            ? 'bg-rose-500/5 border-rose-500/25 opacity-70'
                            : 'bg-background border-border'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`font-mono text-xs font-extrabold ${
                                  isTxVoided
                                    ? 'text-fg-muted line-through'
                                    : 'text-[#1C7D5A] dark:text-emerald-300'
                                }`}
                              >
                                {tx.receipt_no || `#${(tx._id || '').slice(-6)}`}
                              </span>
                              {isTxVoided && (
                                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300">
                                  {isBangla ? 'বাতিল' : 'Void'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-fg-muted mt-0.5">
                              {new Date(tx.date || tx.created_at).toLocaleDateString()} •{' '}
                              {tx.payment_method || 'Cash'}
                              {tx.account_name ? ` (${tx.account_name})` : ''}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <div
                              className={`text-sm font-extrabold tabular-nums ${
                                isTxVoided
                                  ? 'line-through text-fg-muted'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              ৳ {Number(tx.amount || 0).toLocaleString()}
                            </div>
                            {!isTxVoided && remDue > 0 && (
                              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-500/12 px-1.5 py-0.2 rounded-md inline-block mt-0.5 tabular-nums">
                                {isBangla ? 'বকেয়া:' : 'Due:'} ৳{remDue.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-xs flex items-center justify-between gap-2 pt-2.5 border-t border-border">
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate font-semibold ${
                                isTxVoided ? 'line-through text-fg-muted' : 'text-fg-main'
                              }`}
                            >
                              {tx.months && tx.months.length > 0
                                ? tx.months.join(', ')
                                : tx.description || 'Fees'}
                            </p>
                            {disc > 0 && (
                              <span className="text-[11px] text-fg-muted tabular-nums">
                                {isBangla ? 'মওকুফ:' : 'Discount:'} ৳{disc.toLocaleString()}
                              </span>
                            )}
                            {isTxVoided && tx.void_reason && (
                              <span className="text-[10px] text-rose-600 dark:text-rose-400 block mt-0.5">
                                {isBangla ? 'কারণ:' : 'Reason:'} {tx.void_reason}
                              </span>
                            )}
                          </div>

                          <div className="inline-flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openTxReceipt(tx)}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-surface border border-border hover:bg-[#1C7D5A] hover:text-white hover:border-[#1C7D5A] text-fg-main transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              {isBangla ? 'রশিদ' : 'Receipt'}
                            </button>

                            {!isTxVoided && (
                              <button
                                type="button"
                                onClick={() => {
                                  setVoidTargetTx(tx);
                                  setVoidReason('');
                                }}
                                className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-300 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                {isBangla ? 'বাতিল' : 'Void'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          MOBILE STICKY FLOATING CHECKOUT BAR (App Native UX)
         ================================================================ */}
      {selectedStudent && workspaceTab === 'collect' && (
        <div
          className="md:hidden fixed left-0 right-0 z-20 px-3 py-2.5 bg-surface/95 backdrop-blur-lg border-t border-border shadow-[0_-6px_24px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3"
          style={{ bottom: 'calc(4rem + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={() => paymentDeskRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="text-left min-w-0 cursor-pointer"
          >
            <span className="text-[10px] font-bold text-fg-muted block">
              {isBangla ? 'জমার পরিমাণ' : 'Payable'}
              {dueVal > 0 ? ` • ${isBangla ? 'বকেয়া' : 'Due'} ৳${dueVal.toLocaleString()}` : ''}
            </span>
            <span className="text-lg font-extrabold text-[#1C7D5A] dark:text-emerald-300 tabular-nums leading-tight">
              ৳ {paidVal.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCollectPayment}
            disabled={
              isSubmitting ||
              !selectedStudent ||
              (selectedFees.length === 0 && effectivePreviousDue <= 0)
            }
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white text-xs font-extrabold shadow-lg shadow-[#1C7D5A]/25 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Printer className="w-4 h-4" />
            )}
            <span>{isBangla ? 'কনফার্ম ও রশিদ' : 'Confirm & Print'}</span>
          </button>
        </div>
      )}

      {/* ================================================================
          VOID / CANCEL TRANSACTION BOTTOM SHEET MODAL
         ================================================================ */}
      {voidTargetTx && (
        <div className="fixed inset-0 z-[220] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-surface w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-border animate-in zoom-in-95 duration-200">
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-rose-500/10">
              <span className="w-10 h-1 rounded-full bg-rose-300/60" />
            </div>

            <div className="p-4 bg-rose-500/10 border-b border-rose-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-sm">
                  <Ban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-fg-main">
                    {isBangla ? 'রশিদ ও ট্রানজেকশন বাতিলকরণ' : 'Void / Cancel Transaction'}
                  </h3>
                  <p className="text-[11px] text-rose-600 dark:text-rose-300 font-medium">
                    {isBangla
                      ? 'অর্থ ও বকেয়া স্বয়ংক্রিয়ভাবে রোলব্যাক হবে'
                      : 'Accounts and student dues will auto-rollback'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVoidTargetTx(null)}
                className="p-1.5 text-fg-muted hover:text-fg-main rounded-xl hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-fg-main">
              <div className="p-3.5 bg-background border border-border rounded-2xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-fg-muted">{isBangla ? 'রশিদ নং:' : 'Receipt No:'}</span>
                  <span className="font-mono font-extrabold text-[#1C7D5A] dark:text-emerald-300">
                    {voidTargetTx.receipt_no || `#${(voidTargetTx._id || '').slice(-6)}`}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-fg-muted">{isBangla ? 'শিক্ষার্থী:' : 'Student:'}</span>
                  <span className="font-bold">
                    {voidTargetTx.student_name || getStudentName(selectedStudent)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-fg-muted">
                    {isBangla ? 'ফেরতযোগ্য পরিমাণ:' : 'Amount to Rollback:'}
                  </span>
                  <span className="font-extrabold text-rose-600 dark:text-rose-400 text-sm tabular-nums">
                    ৳ {Number(voidTargetTx.amount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-fg-muted">{isBangla ? 'অ্যাকাউন্ট:' : 'Account:'}</span>
                  <span className="font-bold">{voidTargetTx.account_name || 'Main Cash'}</span>
                </div>
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-2xl text-amber-800 dark:text-amber-200 text-[11px] leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {isBangla
                    ? `সতর্কতা: বাতিল নিশ্চিত করলে ${voidTargetTx.account_name || 'ডিপোজিট একাউন্ট'} থেকে ৳${Number(voidTargetTx.amount || 0).toLocaleString()} মাইনাস হবে এবং শিক্ষার্থীর বকেয়া পূর্বের অবস্থায় ফিরবে।`
                    : `Warning: Confirming will deduct ৳${Number(voidTargetTx.amount || 0).toLocaleString()} from ${voidTargetTx.account_name || 'account'} and restore the student's due balance.`}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-fg-main mb-1.5">
                  {isBangla ? 'বাতিলের কারণ লিখুন *' : 'Reason for Cancellation *'}
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-fg-main placeholder:text-fg-muted/60 focus:outline-none focus:border-rose-500 transition-all resize-none"
                  placeholder={
                    isBangla
                      ? 'যেমন: ভুল শিক্ষার্থী নির্বাচন / ভুল পরিমাণ...'
                      : 'e.g. Wrong student selected / Incorrect amount...'
                  }
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                />
                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  {[
                    { bn: 'ভুল শিক্ষার্থী নির্বাচন', en: 'Wrong Student' },
                    { bn: 'ভুল টাকার পরিমাণ', en: 'Wrong Amount' },
                    { bn: 'ভুল মাস নির্বাচন', en: 'Wrong Month' },
                    { bn: 'অভিভাবকের অনুরোধ', en: 'Parent Request' },
                  ].map((chip) => (
                    <button
                      key={chip.en}
                      type="button"
                      onClick={() => setVoidReason(isBangla ? chip.bn : chip.en)}
                      className="text-[10px] font-bold px-2.5 py-1 bg-background hover:bg-rose-500/10 hover:text-rose-600 text-fg-muted rounded-xl border border-border transition-colors cursor-pointer"
                    >
                      {isBangla ? chip.bn : chip.en}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-background border-t border-border flex items-center justify-end gap-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4">
              <button
                type="button"
                onClick={() => setVoidTargetTx(null)}
                disabled={isVoiding}
                className="px-4 py-2.5 bg-surface border border-border text-fg-muted text-xs font-bold rounded-xl cursor-pointer"
              >
                {isBangla ? 'ফিরে যান' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                disabled={isVoiding || !voidReason.trim()}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold rounded-xl shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                {isVoiding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isBangla ? 'হ্যাঁ, বাতিল করুন' : 'Confirm Void'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Money Receipt / Voucher Modal */}
      {showVoucher && voucherData && (
        <Voucher data={voucherData} onClose={() => setShowVoucher(false)} />
      )}
    </div>
  );
};

export default FeeCollection;
