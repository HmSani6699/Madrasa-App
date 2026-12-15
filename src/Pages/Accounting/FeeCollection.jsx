import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Clock,
  Plus,
  Trash2,
  Receipt,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Layers,
  Banknote,
  ShieldAlert,
  FileText,
  Ban,
  AlertTriangle,
  X,
  ChevronLeft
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
  { name: 'December', bn: 'ডিসেম্বর', short: 'Dec' }
];

const FeeCollection = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBangla = t('fee_report.multiple_view') === 'মাল্টিপল ভিউ';

  // Search & Student State
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentHistory, setStudentHistory] = useState([]);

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
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());
  const [advanceMonths, setAdvanceMonths] = useState([]); // array of month names e.g. ["October", "November"]

  // Active Fee Items
  // Each item: { id, head, amount, type, period, isAdvance, isSelected }
  const [feeItems, setFeeItems] = useState([]);

  // Previous Due state
  const [previousDue, setPreviousDue] = useState(0);
  const [includePreviousDue, setIncludePreviousDue] = useState(true);
  const [isEditingPreviousDue, setIsEditingPreviousDue] = useState(false);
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

  const searchContainerRef = useRef(null);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initial Data Load
  useEffect(() => {
    fetchAccounts();
    fetchSystemFeeTypes();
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
  }, [searchParams]);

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

  // Live Student Search
  useEffect(() => {
    const query = searchTerm.trim();
    if (!query) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await accountantService.getStudents({ search: query, limit: 15 });
        if (res.success || res.data) {
          const list = res.data || [];
          setSearchResults(list);
          setShowSearchDropdown(true);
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
      toast.error(isBangla ? 'অনুগ্রহ করে শিক্ষার্থী আইডি, নাম বা রোল লিখুন' : 'Please enter student ID, Name or Roll');
      return;
    }

    setIsSearching(true);
    try {
      const res = await accountantService.getStudents({ search: searchTerm.trim(), limit: 10 });
      const students = res.data || [];
      if (students.length > 0) {
        // If exact match or single result, select immediately
        selectStudent(students[0]);
        setShowSearchDropdown(false);
      } else {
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
  const getMonthPaymentStatus = (monthName, yearStr = selectedYear, transactions = studentHistory) => {
    if (!transactions || transactions.length === 0) {
      return { status: 'Unpaid', paidAmount: 0, remainingDue: 0, receiptNo: null, date: null, transaction: null, headsPaid: [] };
    }

    const matchingTx = transactions.filter(tx => {
      if (tx.status === 'Voided' || tx.is_voided) return false;
      const hasMonth = tx.months && tx.months.some(m => m && m.toLowerCase() === monthName.toLowerCase());
      const hasDetail = tx.fee_details && tx.fee_details.some(fd => {
        const periodStr = (fd.period || fd.month || '').toLowerCase();
        return periodStr.includes(monthName.toLowerCase()) && (!yearStr || periodStr.includes(yearStr));
      });

      const txYear = tx.year ? tx.year.toString() : (tx.date ? new Date(tx.date).getFullYear().toString() : '');
      const yearMatch = !yearStr || !txYear || txYear === yearStr;

      return (hasMonth || hasDetail) && yearMatch;
    });

    if (matchingTx.length === 0) {
      return { status: 'Unpaid', paidAmount: 0, remainingDue: 0, receiptNo: null, date: null, transaction: null, headsPaid: [] };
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
    matchingTx.forEach(tx => {
      if (tx.fee_details && Array.isArray(tx.fee_details)) {
        tx.fee_details.forEach(fd => {
          const periodStr = (fd.period || fd.month || '').toLowerCase();
          if (periodStr.includes(monthName.toLowerCase()) && !headsPaid.includes(fd.head)) {
            headsPaid.push(fd.head);
          }
        });
      }
    });

    let totalPaid = matchingTx.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    let remainingDue = Number(latestTx.remaining_due) || 0;

    // Sort all active transactions chronologically (oldest to newest)
    const allChronTx = [...transactions]
      .filter(tx => tx.status !== 'Voided' && !tx.is_voided)
      .sort((a, b) => getTxTime(a) - getTxTime(b));
    const latestOverallTx = allChronTx[allChronTx.length - 1];
    const currentOverallDue = latestOverallTx && latestOverallTx.remaining_due !== undefined
      ? Number(latestOverallTx.remaining_due)
      : (previousDue !== undefined ? Number(previousDue) : 0);

    // If remaining due was left after latestTx, check subsequent transactions
    if (remainingDue > 0) {
      if (currentOverallDue === 0) {
        // If overall student due is currently 0, all past dues have been 100% paid and cleared
        const originalBill = Number(latestTx.subtotal) || Number(latestTx.net_payable) || (totalPaid + remainingDue);
        totalPaid = Math.max(totalPaid, originalBill);
        remainingDue = 0;
      } else {
        // Check subsequent transactions strictly occurring after latestTx
        const subsequentTxs = allChronTx.filter(tx => {
          const txTime = getTxTime(tx);
          if (txTime > latestTxTime) return true;
          if (txTime === latestTxTime && tx._id !== latestTx._id) {
            const idxSub = transactions.indexOf(tx);
            const idxLatest = transactions.indexOf(latestTx);
            return idxSub < idxLatest; // smaller index in API response means newer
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
          const originalBill = Number(latestTx.subtotal) || Number(latestTx.net_payable) || (totalPaid + (Number(latestTx.remaining_due) || 0));
          totalPaid = Math.max(totalPaid, originalBill);
        }
      }
    }

    let status = 'Unpaid';
    if (remainingDue === 0 && (totalPaid > 0 || Number(latestTx.net_payable) > 0 || Number(latestTx.discount) > 0)) {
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
      headsPaid
    };
  };

  // Get Annual/One-time fees paid for this academic year
  const getAnnualFeesPaid = (yearStr = selectedYear, transactions = studentHistory) => {
    const paidHeads = {};
    if (!transactions || transactions.length === 0) return paidHeads;

    transactions.forEach(tx => {
      if (tx.status === 'Voided' || tx.is_voided) return;
      const txYear = tx.year ? tx.year.toString() : (tx.date ? new Date(tx.date).getFullYear().toString() : '');
      if (yearStr && txYear && txYear !== yearStr) return;

      if (tx.fee_details && Array.isArray(tx.fee_details)) {
        tx.fee_details.forEach(fd => {
          const matchedType = systemFeeTypes.find(t => t.name.toLowerCase() === fd.head?.toLowerCase());
          const isAnnualOrOneTime = matchedType?.pay_type === 'Annual' || matchedType?.pay_type === 'One-time';
          if (isAnnualOrOneTime && (Number(tx.amount) > 0 || Number(tx.remaining_due) === 0)) {
            paidHeads[fd.head] = {
              receiptNo: tx.receipt_no,
              date: tx.date || tx.created_at,
              amount: fd.amount,
              period: fd.period || fd.month || '',
              months: tx.months || []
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
  }, [selectedBaseMonth, selectedYear, studentHistory]);

  // Find the next unpaid month
  const nextUnpaidMonth = useMemo(() => {
    if (!selectedStudent) return null;
    const baseIdx = ALL_MONTHS.findIndex(m => m.name === selectedBaseMonth);
    for (let i = 1; i < 12; i++) {
      const idx = (baseIdx + i) % 12;
      const mName = ALL_MONTHS[idx].name;
      const st = getMonthPaymentStatus(mName, selectedYear, studentHistory);
      if (st.status !== 'Paid') {
        return ALL_MONTHS[idx];
      }
    }
    return null;
  }, [selectedStudent, selectedBaseMonth, selectedYear, studentHistory]);

  // Select Student and Load History & Assigned Fees
  const selectStudent = async (student) => {
    setSelectedStudent(student);
    setSearchTerm(`${student.firstName || ''} ${student.lastName || ''}`.trim());
    setShowSearchDropdown(false);
    setDiscount('');
    const initialMonth = ALL_MONTHS[currentMonthIdx].name;
    setSelectedMonths([initialMonth]);
    setSelectedBaseMonth(initialMonth);
    setAdvanceMonths([]);

    // Fetch Fee History & Outstanding Due
    let transactions = [];
    let currentDue = 0;
    try {
      const historyRes = await accountantService.getStudentFeeHistory(student._id || student.student_id);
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
    }

    // Build Initial Assigned Fee Items with history
    buildFeeItems(student, initialMonth, [], transactions, currentDue);
  };

  // Construct Fee Items based on student profile and selected months
  const buildFeeItems = (student, baseMonth, advMonths = [], transactions = studentHistory, currentDueOverride = undefined) => {
    if (!student) return;

    if (!baseMonth && (!advMonths || advMonths.length === 0)) {
      setFeeItems([]);
      const effDue = currentDueOverride !== undefined
        ? (includePreviousDue ? Math.max(0, Number(currentDueOverride) || 0) : 0)
        : (includePreviousDue ? Math.max(0, Number(previousDue) || 0) : 0);
      setPaidAmount(effDue > 0 ? effDue.toString() : '0');
      return;
    }

    const studentFees = student.fees || {};
    const items = [];
    let idCounter = 1;

    const baseMonthStatus = baseMonth ? getMonthPaymentStatus(baseMonth, selectedYear, transactions) : { status: 'Unpaid', headsPaid: [] };
    const annualPaidMap = getAnnualFeesPaid(selectedYear, transactions);

    // 1. Initial Assigned Fees for the Base Month
    const feeKeys = Object.keys(studentFees);
    if (baseMonth) {
      if (feeKeys.length > 0) {
        feeKeys.forEach((headName) => {
          const amount = parseFloat(studentFees[headName]) || 0;
          const matchedType = systemFeeTypes.find(t => t.name.toLowerCase() === headName.toLowerCase());
          const payType = matchedType?.pay_type || 'Monthly';

          const isAnnual = payType === 'Annual' || payType === 'One-time';
          const annualPaidInfo = isAnnual
            ? (annualPaidMap[headName] || Object.entries(annualPaidMap).find(([k]) => k.toLowerCase() === headName.toLowerCase())?.[1])
            : null;
          const isAnnualAlreadyPaid = Boolean(annualPaidInfo);

          // If annual/one-time fee has already been paid, do not show it in next/future billing months
          if (isAnnual && isAnnualAlreadyPaid) {
            const paidInBaseMonth = annualPaidInfo.months?.some(m => m && m.toLowerCase() === baseMonth.toLowerCase()) ||
              annualPaidInfo.period?.toLowerCase().includes(baseMonth.toLowerCase());

            if (!paidInBaseMonth) {
              return; // Skip displaying in next months
            }
          }

          const isMonthAlreadyPaid = baseMonthStatus.status === 'Paid';
          const isHeadInPaidMonth = baseMonthStatus.headsPaid && baseMonthStatus.headsPaid.some(h => h && h.toLowerCase() === headName.toLowerCase());

          const isItemPaid = isAnnualAlreadyPaid || (isMonthAlreadyPaid && isHeadInPaidMonth) || isMonthAlreadyPaid;

          items.push({
            id: `base-${idCounter++}`,
            head: headName,
            amount: amount,
            type: payType,
            period: `${baseMonth} ${selectedYear}`,
            isAdvance: false,
            isPaid: isItemPaid,
            isAnnualPaid: isAnnualAlreadyPaid,
            paidStatus: isItemPaid ? 'Paid' : (baseMonthStatus.status === 'Partial' ? 'Partial' : 'Unpaid'),
            paidReceipt: isAnnualAlreadyPaid ? annualPaidInfo.receiptNo : baseMonthStatus.receiptNo,
            paidDate: isAnnualAlreadyPaid ? annualPaidInfo.date : baseMonthStatus.date,
            // Already paid items are unchecked by default
            isSelected: !isItemPaid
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
          isSelected: !isMonthAlreadyPaid
        });
      }
    }

    // 2. Advance Monthly Fees (Only for monthly recurring heads)
    advMonths.forEach((advMonth) => {
      const advMonthStatus = getMonthPaymentStatus(advMonth, selectedYear, transactions);
      if (feeKeys.length > 0) {
        feeKeys.forEach((headName) => {
          const matchedType = systemFeeTypes.find(t => t.name.toLowerCase() === headName.toLowerCase());
          const payType = matchedType?.pay_type || 'Monthly';

          if (payType === 'Monthly') {
            const amount = parseFloat(studentFees[headName]) || 0;
            const isAdvPaid = advMonthStatus.status === 'Paid';
            const isHeadInAdv = advMonthStatus.headsPaid && advMonthStatus.headsPaid.some(h => h && h.toLowerCase() === headName.toLowerCase());
            const isItemPaid = isAdvPaid || (advMonthStatus.status === 'Paid' && isHeadInAdv);

            items.push({
              id: `adv-${advMonth}-${idCounter++}`,
              head: headName,
              amount: amount,
              type: payType,
              period: `${advMonth} ${selectedYear}`,
              isAdvance: true,
              isPaid: isItemPaid,
              paidStatus: isItemPaid ? 'Paid' : (advMonthStatus.status === 'Partial' ? 'Partial' : 'Unpaid'),
              paidReceipt: advMonthStatus.receiptNo,
              paidDate: advMonthStatus.date,
              isSelected: !isItemPaid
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
          isSelected: !isAdvPaid
        });
      }
    });

    setFeeItems(items);

    // Auto calculate initial payable amount
    const activeFees = items.filter(f => f.isSelected);
    const activeSub = activeFees.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const effDue = currentDueOverride !== undefined
      ? (includePreviousDue ? Math.max(0, Number(currentDueOverride) || 0) : 0)
      : (includePreviousDue ? Math.max(0, Number(previousDue) || 0) : 0);
    const activeGross = activeSub + effDue;
    setPaidAmount(activeGross > 0 ? activeGross.toString() : '0');
  };

  // Advance Month Quick Presets
  const handleQuickAdvancePreset = (numMonths) => {
    const startMonth = selectedMonths[0] || selectedBaseMonth || ALL_MONTHS[currentMonthIdx].name;
    const baseIdx = ALL_MONTHS.findIndex(m => m.name === startMonth);
    const newSelected = [startMonth];
    for (let i = 1; i <= numMonths; i++) {
      const targetIdx = (baseIdx + i) % 12;
      const targetName = ALL_MONTHS[targetIdx].name;
      if (!newSelected.includes(targetName)) {
        newSelected.push(targetName);
      }
    }
    newSelected.sort((a, b) => {
      const idxA = ALL_MONTHS.findIndex(m => m.name === a);
      const idxB = ALL_MONTHS.findIndex(m => m.name === b);
      return idxA - idxB;
    });
    setSelectedMonths(newSelected);
    const base = newSelected[0] || '';
    const adv = newSelected.slice(1);
    setSelectedBaseMonth(base);
    setAdvanceMonths(adv);
    buildFeeItems(selectedStudent, base, adv, studentHistory);
  };

  // Toggle single month in multi-month selection
  const handleMonthToggle = (monthName) => {
    let updated;
    if (selectedMonths.includes(monthName)) {
      updated = selectedMonths.filter(m => m !== monthName);
    } else {
      updated = [...selectedMonths, monthName];
    }

    // Sort chronologically Jan -> Dec
    updated.sort((a, b) => {
      const idxA = ALL_MONTHS.findIndex(m => m.name === a);
      const idxB = ALL_MONTHS.findIndex(m => m.name === b);
      return idxA - idxB;
    });

    setSelectedMonths(updated);
    const base = updated.length > 0 ? updated[0] : '';
    const adv = updated.length > 1 ? updated.slice(1) : [];
    setSelectedBaseMonth(base);
    setAdvanceMonths(adv);
    buildFeeItems(selectedStudent, base, adv, studentHistory);
  };

  // Select all unpaid months for this year
  const handleSelectAllUnpaidMonths = () => {
    const unpaid = ALL_MONTHS.filter(m => {
      const st = getMonthPaymentStatus(m.name, selectedYear, studentHistory);
      return st.status !== 'Paid';
    }).map(m => m.name);

    if (unpaid.length === 0) {
      toast.info(isBangla ? 'এই বছরের সকল মাসের ফি ইতিমধ্যে সম্পূর্ণ পরিশোধিত!' : 'All months for this year are already paid!');
      return;
    }

    setSelectedMonths(unpaid);
    const base = unpaid[0] || '';
    const adv = unpaid.slice(1);
    setSelectedBaseMonth(base);
    setAdvanceMonths(adv);
    buildFeeItems(selectedStudent, base, adv, studentHistory);
  };

  // Clear all selected months
  const handleClearSelectedMonths = () => {
    setSelectedMonths([]);
    setSelectedBaseMonth('');
    setAdvanceMonths([]);
    buildFeeItems(selectedStudent, '', [], studentHistory);
  };

  // Toggle single advance month chip (legacy support)
  const toggleAdvanceMonth = (monthName) => {
    handleMonthToggle(monthName);
  };

  // Change Base Month
  const handleBaseMonthChange = (monthName) => {
    setSelectedMonths([monthName]);
    setSelectedBaseMonth(monthName);
    setAdvanceMonths([]);
    buildFeeItems(selectedStudent, monthName, [], studentHistory);
  };

  // Toggle Individual Fee Item Selection
  const toggleItemSelection = (id) => {
    setFeeItems(prev => prev.map(item => item.id === id ? { ...item, isSelected: !item.isSelected } : item));
  };

  // Update item amount inline
  const updateItemAmount = (id, newAmount) => {
    const val = Math.max(0, parseFloat(newAmount) || 0);
    setFeeItems(prev => prev.map(item => item.id === id ? { ...item, amount: val } : item));
  };

  // Remove a line item
  const removeItem = (id) => {
    setFeeItems(prev => prev.filter(item => item.id !== id));
  };

  // Add Custom Extra Fee Item from system fee types
  const handleAddExtraFee = (feeTypeName) => {
    if (!feeTypeName) return;
    const newId = `custom-${Date.now()}`;
    const matched = systemFeeTypes.find(f => f.name === feeTypeName);
    setFeeItems(prev => [
      ...prev,
      {
        id: newId,
        head: feeTypeName,
        amount: 0,
        type: matched?.pay_type || 'One-time',
        period: `${selectedBaseMonth} ${selectedYear}`,
        isAdvance: false,
        isPaid: false,
        paidStatus: 'Unpaid',
        isSelected: true
      }
    ]);
  };

  // Calculations
  const selectedFees = useMemo(() => feeItems.filter(f => f.isSelected), [feeItems]);
  const subTotal = useMemo(() => selectedFees.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0), [selectedFees]);
  const effectivePreviousDue = includePreviousDue ? Math.max(0, Number(previousDue) || 0) : 0;
  const grossTotal = subTotal + effectivePreviousDue;
  const discountVal = Math.min(grossTotal, Math.max(0, parseFloat(discount) || 0));
  const grandTotal = Math.max(0, grossTotal - discountVal);
  const paidVal = Math.max(0, parseFloat(paidAmount) || 0);
  const dueVal = Math.max(0, grandTotal - paidVal);

  // Auto-fill paid amount when grand total changes and user hasn't typed custom
  useEffect(() => {
    if (grandTotal > 0 && paidAmount === '') {
      setPaidAmount(grandTotal.toString());
    }
  }, [grandTotal]);

  // Handle Full Pay Quick Button
  const handleFullPay = () => {
    setPaidAmount(grandTotal.toString());
  };

  // Handle Submit & Checkout
  const handleCollectPayment = async () => {
    if (!selectedStudent) {
      toast.error(isBangla ? 'অনুগ্রহ করে শিক্ষার্থী নির্বাচন করুন' : 'Please select a student');
      return;
    }

    if (selectedFees.length === 0 && effectivePreviousDue <= 0) {
      toast.error(isBangla ? 'কোন ফি বা বকেয়া নির্বাচিত নেই' : 'No fee items or previous dues selected');
      return;
    }

    if (!selectedAccount) {
      toast.error(isBangla ? 'অনুগ্রহ করে একটি ডিপোজিট একাউন্ট নির্বাচন করুন' : 'Please select a deposit account');
      return;
    }

    setIsSubmitting(true);
    try {
      const monthsCovered = selectedMonths.length > 0
        ? selectedMonths
        : Array.from(new Set([selectedBaseMonth, ...advanceMonths].filter(Boolean)));
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const generatedReceiptNo = `REC-${dateStr}-${randomNum}`;

      const effectivePaidVal = paidAmount !== '' ? Math.max(0, parseFloat(paidAmount) || 0) : grandTotal;
      const effectiveDueVal = Math.max(0, grandTotal - effectivePaidVal);

      const payload = {
        student_id: selectedStudent._id ? selectedStudent._id.toString() : selectedStudent.student_id,
        fee_ids: selectedFees.map(f => f.id),
        paid_amount: effectivePaidVal,
        discount: discountVal,
        payment_method: paymentMethod,
        account_id: selectedAccount,
        receipt_no: generatedReceiptNo,
        months: monthsCovered,
        year: selectedYear,
        subtotal: subTotal,
        previous_due: effectivePreviousDue,
        advance_amount: selectedFees.filter(f => f.isAdvance).reduce((acc, curr) => acc + curr.amount, 0),
        net_payable: grandTotal,
        remaining_due: effectiveDueVal,
        remarks: paymentRemarks,
        date: paymentDate,
        is_simple_flow: true,
        fee_details: selectedFees.map(f => ({
          head: f.head,
          month: f.period,
          period: f.period,
          amount: f.amount
        }))
      };

      const res = await accountantService.collectFee(payload);

      if (res.success) {
        toast.success(isBangla ? 'ফি সফলভাবে গ্রহণ করা হয়েছে!' : 'Fee collected successfully!');

        // Prepare Voucher Data
        const accountObj = accounts.find(a => a._id === selectedAccount);
        const clsName = selectedStudent.classInfo?.name || selectedStudent.class_name || selectedStudent.class || 'N/A';
        const secName = selectedStudent.sectionInfo?.name || selectedStudent.section_name || selectedStudent.section || '';
        const classFormatted = secName ? `${clsName} (${secName})` : `${clsName} (N/A)`;
        const gName = selectedStudent.guardian?.fatherName || selectedStudent.guardian?.motherName || (typeof selectedStudent.guardian === 'string' ? selectedStudent.guardian : '') || selectedStudent.father_name || selectedStudent.fatherName || '';

        const receiptData = {
          receiptNo: res.receipt_no || generatedReceiptNo,
          date: paymentDate || new Date().toISOString().split('T')[0],
          studentName: `${selectedStudent.firstName || ''} ${selectedStudent.lastName || ''}`.trim(),
          studentId: selectedStudent.student_id || selectedStudent.id || selectedStudent._id,
          rollNumber: selectedStudent.roll_number || '',
          className: classFormatted,
          guardianName: gName,
          year: selectedYear || new Date().getFullYear().toString(),
          academicYear: selectedYear || new Date().getFullYear().toString(),
          paymentMethod: paymentMethod,
          accountName: accountObj?.name || 'Main Cash',
          feeDetails: selectedFees.map(f => ({
            head: f.head,
            period: f.period,
            amount: f.amount
          })),
          previousDue: effectivePreviousDue,
          subtotal: subTotal,
          discount: discountVal,
          netPayable: grandTotal,
          paidAmount: effectivePaidVal,
          amount: effectivePaidVal,
          remainingDue: effectiveDueVal
        };

        setVoucherData(receiptData);
        setShowVoucher(true);

        // Refresh data
        fetchAccounts();
        await selectStudent(selectedStudent);
      }
    } catch (err) {
      console.error('Payment collection error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to process payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Void / Cancel Fee Transaction with Audit Trail and Auto-Rollback
  const handleConfirmVoid = async () => {
    if (!voidTargetTx) return;
    if (!voidReason.trim()) {
      toast.error(isBangla ? 'অনুগ্রহ করে বাতিলের কারণ উল্লেখ করুন' : 'Please provide a reason for cancellation');
      return;
    }

    setIsVoiding(true);
    try {
      const res = await accountantService.voidTransaction(voidTargetTx._id, voidReason.trim());
      if (res.success) {
        toast.success(isBangla ? 'রশিদ ও ট্রানজেকশন সফলভাবে বাতিল করা হয়েছে!' : 'Transaction successfully voided!');
        setVoidTargetTx(null);
        setVoidReason('');
        // Refresh accounts and student history
        fetchAccounts();
        if (selectedStudent) {
          await selectStudent(selectedStudent);
        }
      }
    } catch (err) {
      console.error('Failed to void transaction', err);
      toast.error(err.response?.data?.message || (isBangla ? 'ট্রানজেকশন বাতিল করা সম্ভব হয়নি' : 'Failed to void transaction'));
    } finally {
      setIsVoiding(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-300 pb-12 max-w-7xl mx-auto">

      {/* Page Header */}
      <header className="flex items-center justify-between gap-2 pt-1 mb-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={isBangla ? 'পিছনে যান' : 'Go back'}
          className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center min-w-0 px-2">
          <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
            {isBangla ? 'ফি কালেকশন' : 'Student Fee Collection'}
          </h1>
          <p className="text-xs text-slate-500 truncate hidden sm:block mt-0.5">
            {isBangla
              ? 'শিক্ষার্থী খুঁজুন, বকেয়া ও অগ্রিম ফি হিসাব করুন এবং ডিজিটাল রশিদ প্রিন্ট করুন।'
              : 'Search student, manage dues & advances, and print instant receipts.'}
          </p>
        </div>

        {selectedStudent ? (
          <button
            type="button"
            onClick={() => {
              setSelectedStudent(null);
              setSearchTerm('');
              setFeeItems([]);
            }}
            aria-label={isBangla ? 'নতুন শিক্ষার্থী' : 'Change Student'}
            title={isBangla ? 'অন্য শিক্ষার্থী খুঁজুন' : 'Change Student'}
            className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-10 shrink-0" />
        )}
      </header>

      {/* Clean Search Bar */}
      <div className={`bg-white rounded-xl border border-slate-200/80 shadow-xs mb-5 relative ${selectedStudent ? 'p-3' : 'p-5 sm:p-6'}`}>
        <div className="flex flex-col sm:flex-row gap-2.5 items-center">
          <div ref={searchContainerRef} className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              className={`w-full pl-10 pr-10 bg-slate-50/70 border border-slate-200 text-slate-900 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-[#1C7D5A]/15 focus:border-[#1C7D5A] transition-all text-sm font-medium placeholder:text-slate-400 ${selectedStudent ? 'py-2' : 'py-2.5'}`}
              placeholder={isBangla ? 'শিক্ষার্থী আইডি (যেমন TS2548), নাম বা রোল দিয়ে খুঁজুন...' : 'Search by Student ID (e.g. TS2548), Name, or Roll...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => {
                if (searchResults.length > 0) setShowSearchDropdown(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearchSubmit(e);
              }}
            />
            {isSearching && (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C7D5A] animate-spin" />
            )}

            {/* Live Autocomplete Dropdown */}
            {showSearchDropdown && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden max-h-72 overflow-y-auto divide-y divide-slate-100">
                <div className="px-3 py-2 bg-slate-50/80 text-[11px] font-bold text-slate-500 flex justify-between">
                  <span>{isBangla ? 'প্রাপ্ত ফলাফল' : 'Matching Students'} ({searchResults.length})</span>
                  <span>{isBangla ? 'সিলেক্ট করতে ক্লিক করুন' : 'Click to select'}</span>
                </div>
                {searchResults.map((s) => (
                  <div
                    key={s._id || s.student_id}
                    onClick={() => selectStudent(s)}
                    className="px-3.5 py-2.5 hover:bg-[#1C7D5A]/5 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[#1C7D5A] font-bold text-xs overflow-hidden shrink-0">
                        {s.photo ? (
                          <img src={s.photo} alt={s.firstName} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-4 h-4 opacity-60" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900 text-sm truncate group-hover:text-[#1C7D5A] transition-colors">
                          {`${s.firstName || ''} ${s.lastName || ''}`.trim()}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-mono text-[11px] font-semibold">
                            {s.student_id || s.id || 'N/A'}
                          </span>
                          {s.roll_number && <span>Roll: {s.roll_number}</span>}
                          <span className="truncate">{s.classInfo?.name || s.class_name || s.class || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#1C7D5A] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSearchSubmit}
            disabled={isSearching}
            className={`px-5 bg-[#1C7D5A] text-white text-sm font-semibold rounded-lg hover:bg-[#156347] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0 w-full sm:w-auto ${selectedStudent ? 'py-2' : 'py-2.5'}`}
          >
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {isBangla ? 'খুঁজুন' : 'Search'}
          </button>
        </div>

        {!selectedStudent && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
            <User className="w-3.5 h-3.5" />
            <span>
              {isBangla
                ? 'ফি কালেকশন শুরু করতে উপরের বক্সে শিক্ষার্থীর আইডি, নাম বা রোল নম্বর লিখুন'
                : 'Type a student ID, name, or roll number above to load their fee profile'}
            </span>
          </div>
        )}
      </div>

      {selectedStudent && (
        <div className="space-y-5">

          {/* Compact Student Profile Strip */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-50 flex items-center justify-center">
                {selectedStudent.photo ? (
                  <img src={selectedStudent.photo} alt={selectedStudent.firstName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-extrabold text-slate-900 truncate">
                    {`${selectedStudent.firstName || ''} ${selectedStudent.lastName || ''}`.trim()}
                  </h2>
                  <span className="font-mono text-[11px] font-bold text-[#1C7D5A] bg-[#1C7D5A]/10 px-2 py-0.5 rounded-md">
                    {selectedStudent.student_id || selectedStudent.id || selectedStudent._id}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {selectedStudent.admissionStatus || 'Active'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                  <span>
                    <strong className="text-slate-700 font-semibold">{selectedStudent.classInfo?.name || selectedStudent.class_name || selectedStudent.class || 'N/A'}</strong>
                    {selectedStudent.sectionInfo?.name ? ` (${selectedStudent.sectionInfo.name})` : ''}
                    {selectedStudent.roll_number ? ` • Roll ${selectedStudent.roll_number}` : ''}
                  </span>
                  <span>
                    {isBangla ? 'অভিভাবক:' : 'Guardian:'}{' '}
                    <strong className="text-slate-700 font-semibold">
                      {selectedStudent.guardian?.fatherName || selectedStudent.guardian?.motherName || (typeof selectedStudent.guardian === 'string' ? selectedStudent.guardian : 'N/A')}
                    </strong>
                    {(selectedStudent.guardian?.phone || selectedStudent.contactNumber) && (
                      <span className="text-slate-400"> • {selectedStudent.guardian?.phone || selectedStudent.contactNumber}</span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {previousDue > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 shrink-0 self-start md:self-center">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <div className="text-xs">
                  <span className="text-amber-700 font-medium">{isBangla ? 'পূর্বের বকেয়া:' : 'Previous Due:'}</span>{' '}
                  <strong className="font-extrabold tabular-nums">৳{previousDue.toLocaleString()}</strong>
                </div>
              </div>
            )}
          </div>

          {/* Main Workspace: Fee Selection & Checkout Desk */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">

            {/* Left Column (2 Cols): Month Controls & Itemized Fees */}
            <div className="lg:col-span-2 space-y-5">

              {/* Month Selection Card */}
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#1C7D5A]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      {isBangla ? 'মাস নির্বাচন' : 'Select Months'} ({selectedYear})
                    </h3>
                  </div>

                  {/* Legend + Quick Actions */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleSelectAllUnpaidMonths}
                      className="text-[11px] font-semibold text-[#1C7D5A] bg-[#1C7D5A]/8 hover:bg-[#1C7D5A]/15 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                    >
                      {isBangla ? 'সব বকেয়া' : 'All Unpaid'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdvancePreset(0)}
                      className={`text-[11px] font-semibold px-2 py-1 rounded-md border transition-colors cursor-pointer ${selectedMonths.length <= 1 ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                    >
                      {isBangla ? '১ মাস' : '1M'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdvancePreset(1)}
                      className="text-[11px] font-semibold px-2 py-1 rounded-md bg-white text-slate-600 border border-slate-200 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] transition-colors cursor-pointer"
                    >
                      +1M
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdvancePreset(2)}
                      className="text-[11px] font-semibold px-2 py-1 rounded-md bg-white text-slate-600 border border-slate-200 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] transition-colors cursor-pointer"
                    >
                      +2M
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdvancePreset(3)}
                      className="text-[11px] font-semibold px-2 py-1 rounded-md bg-white text-slate-600 border border-slate-200 hover:border-[#1C7D5A]/40 hover:text-[#1C7D5A] transition-colors cursor-pointer"
                    >
                      +3M
                    </button>
                    {selectedMonths.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearSelectedMonths}
                        className="text-[11px] font-semibold text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-md transition-colors cursor-pointer"
                      >
                        {isBangla ? 'মুছুন' : 'Clear'}
                      </button>
                    )}
                  </div>
                </div>

                {/* 12 Months Clean Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {ALL_MONTHS.map(m => {
                    const isSelected = selectedMonths.includes(m.name);
                    const mStatus = getMonthPaymentStatus(m.name, selectedYear, studentHistory);
                    const isPaid = mStatus.status === 'Paid';
                    const isPartial = mStatus.status === 'Partial';

                    let chipClasses = 'bg-slate-50/70 text-slate-700 border-slate-200/80 hover:bg-slate-100/80 hover:border-slate-300';
                    if (isSelected) {
                      chipClasses = isPaid
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : isPartial
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs';
                    } else if (isPaid) {
                      chipClasses = 'bg-emerald-50/70 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100/60';
                    } else if (isPartial) {
                      chipClasses = 'bg-amber-50/70 text-amber-800 border-amber-200/80 hover:bg-amber-100/60';
                    }

                    return (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => handleMonthToggle(m.name)}
                        className={`px-2 py-2 rounded-lg text-xs transition-all cursor-pointer flex flex-col items-center justify-center border text-center select-none ${chipClasses}`}
                        title={`${m.name}: ${isPaid ? (isBangla ? 'পরিশোধিত' : 'Paid') : isPartial ? (isBangla ? `বকেয়া ৳${mStatus.remainingDue}` : `Due ৳${mStatus.remainingDue}`) : (isBangla ? 'বকেয়া' : 'Unpaid')}`}
                      >
                        <span className="font-bold flex items-center gap-1">
                          {isSelected && <CheckCircle className="w-3 h-3 shrink-0" />}
                          {isBangla ? m.bn : m.short}
                        </span>
                        <span className={`text-[10px] mt-0.5 font-medium ${isSelected ? 'text-white/85' : isPaid ? 'text-emerald-600' : isPartial ? 'text-amber-700' : 'text-slate-400'}`}>
                          {isPaid
                            ? (isBangla ? 'পেইড' : 'Paid')
                            : isPartial
                              ? `৳${mStatus.remainingDue}`
                              : (isBangla ? 'বকেয়া' : 'Due')}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Slim Status Strip for Selected Base Month */}
                {selectedMonths.length <= 1 && currentBaseMonthStatus.status === 'Paid' && (
                  <div className="mt-3.5 px-3.5 py-2.5 bg-emerald-50/80 border border-emerald-200/80 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-emerald-900">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>{isBangla ? `${ALL_MONTHS.find(m => m.name === selectedBaseMonth)?.bn || selectedBaseMonth}` : selectedBaseMonth}</strong>{' '}
                        {isBangla ? 'পরিশোধিত' : 'already paid'}
                        {currentBaseMonthStatus.receiptNo && (
                          <span className="text-emerald-700 font-mono ml-1.5">({currentBaseMonthStatus.receiptNo})</span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {currentBaseMonthStatus.transaction && (
                        <button
                          type="button"
                          onClick={() => {
                            const tx = currentBaseMonthStatus.transaction;
                            setVoucherData({
                              receiptNo: tx.receipt_no || `REC-${tx._id.slice(-6)}`,
                              date: new Date(tx.date || tx.created_at).toLocaleDateString(),
                              studentName: tx.student_name || `${selectedStudent.firstName || ''} ${selectedStudent.lastName || ''}`.trim(),
                              studentId: tx.student_id || selectedStudent.student_id,
                              rollNumber: tx.student_roll || selectedStudent.roll_number,
                              className: selectedStudent.classInfo?.name || selectedStudent.class_name || 'N/A',
                              guardianName: selectedStudent.guardian?.fatherName || 'N/A',
                              paymentMethod: tx.payment_method || 'Cash',
                              accountName: tx.account_name || 'Main Cash',
                              feeDetails: tx.fee_details || [],
                              previousDue: tx.previous_due || 0,
                              subtotal: tx.subtotal || tx.amount,
                              discount: tx.discount || 0,
                              netPayable: tx.net_payable || tx.amount,
                              paidAmount: currentBaseMonthStatus.paidAmount || tx.amount,
                              amount: currentBaseMonthStatus.paidAmount || tx.amount,
                              remainingDue: currentBaseMonthStatus.remainingDue !== undefined ? currentBaseMonthStatus.remainingDue : (tx.remaining_due || 0)
                            });
                            setShowVoucher(true);
                          }}
                          className="px-2.5 py-1 bg-white text-emerald-700 border border-emerald-200 rounded-md font-semibold hover:bg-emerald-100/60 transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Receipt className="w-3 h-3" />
                          {isBangla ? 'রশিদ' : 'Receipt'}
                        </button>
                      )}
                      {nextUnpaidMonth && (
                        <button
                          type="button"
                          onClick={() => handleBaseMonthChange(nextUnpaidMonth.name)}
                          className="px-2.5 py-1 bg-[#1C7D5A] text-white rounded-md font-semibold hover:bg-[#156347] transition-colors cursor-pointer"
                        >
                          {isBangla ? `পরবর্তী (${nextUnpaidMonth.bn}) →` : `Next (${nextUnpaidMonth.short}) →`}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {selectedMonths.length <= 1 && currentBaseMonthStatus.status === 'Partial' && (
                  <div className="mt-3.5 px-3.5 py-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg flex items-center justify-between gap-2 text-xs text-amber-900">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        <strong>{isBangla ? `${ALL_MONTHS.find(m => m.name === selectedBaseMonth)?.bn || selectedBaseMonth}` : selectedBaseMonth}</strong>{' '}
                        {isBangla ? 'আংশিক পরিশোধিত' : 'partially paid'} •{' '}
                        {isBangla ? 'বকেয়া:' : 'Due:'} <strong className="tabular-nums">৳{currentBaseMonthStatus.remainingDue}</strong>
                      </span>
                    </div>
                    {currentBaseMonthStatus.receiptNo && (
                      <span className="font-mono text-[11px] text-amber-700">{currentBaseMonthStatus.receiptNo}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Itemized Assigned Fee Card List */}
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={isBangla ? 'সব ফি নির্বাচন করুন' : 'Select all fees'}
                      className="w-4 h-4 rounded accent-[#1C7D5A] cursor-pointer"
                      checked={
                        (feeItems.length > 0 ? feeItems.every(f => f.isSelected) : true) &&
                        (previousDue > 0 ? includePreviousDue : true) &&
                        (feeItems.length > 0 || previousDue > 0)
                      }
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFeeItems(prev => prev.map(f => ({ ...f, isSelected: checked })));
                        if (previousDue > 0) {
                          setIncludePreviousDue(checked);
                        }
                      }}
                    />
                    <Layers className="w-4 h-4 text-[#1C7D5A]" />
                    <h3 className="font-bold text-slate-900 text-sm">
                      {isBangla ? 'ফি তালিকা' : 'Fee Breakdown'}
                    </h3>
                    {/* {selectedMonths.length > 1 && (
                      <span className="text-[11px] font-semibold bg-[#1C7D5A]/10 text-[#1C7D5A] px-2 py-0.5 rounded-full">
                        {selectedMonths.length} {isBangla ? 'মাস' : 'Months'}
                      </span>
                    )} */}
                  </div>

                  {/* Add Extra Fee Dropdown */}
                  <select
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:border-[#1C7D5A] cursor-pointer"
                    onChange={(e) => {
                      handleAddExtraFee(e.target.value);
                      e.target.value = '';
                    }}
                  >
                    <option value="">+ {isBangla ? 'অন্যান্য ফি যোগ করুন' : 'Add Extra Fee'}</option>
                    {systemFeeTypes.map(type => (
                      <option key={type._id} value={type.name}>{type.name} ({type.pay_type})</option>
                    ))}
                  </select>
                </div>

                <div className="p-3 sm:p-4 space-y-2.5">
                  {/* Previous Due Card */}
                  {previousDue > 0 && (
                    <div
                      className={`rounded-xl border p-3 transition-all flex items-center justify-between gap-3 ${includePreviousDue
                        ? 'bg-amber-50/60 border-amber-200/90'
                        : 'bg-slate-50/50 border-slate-200/70 opacity-60'
                        }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          className="w-4 h-4 mt-1 rounded accent-amber-600 cursor-pointer shrink-0"
                          checked={includePreviousDue}
                          onChange={(e) => setIncludePreviousDue(e.target.checked)}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-amber-950 text-sm">
                              {isBangla ? 'পূর্বের বকেয়া' : 'Previous Due'}
                            </span>
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                              {isBangla ? 'বকেয়া' : 'Due'}
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-800/80 mt-0.5">
                            {isBangla ? 'বিগত কিস্তি' : 'Past Balance'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="inline-flex items-center gap-1 bg-white border border-amber-300 rounded-lg px-2 py-1">
                          <span className="text-amber-700 text-xs font-semibold">৳</span>
                          <input
                            type="number"
                            min="0"
                            className="w-16 sm:w-20 text-right bg-transparent text-xs font-bold text-amber-950 tabular-nums focus:outline-none"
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
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                          title={includePreviousDue ? (isBangla ? 'বকেয়া বাদ দিন' : 'Exclude Due') : (isBangla ? 'বকেয়া যোগ করুন' : 'Include Due')}
                        >
                          {includePreviousDue ? <Trash2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Fee Item Cards */}
                  {feeItems.map((fee) => (
                    <div
                      key={fee.id}
                      className={`rounded-xl border p-3 transition-all flex items-center justify-between gap-3 ${fee.isPaid
                        ? 'bg-emerald-50/35 border-emerald-200/70 text-slate-700'
                        : fee.isSelected
                          ? 'bg-white border-slate-200/80 hover:border-slate-300'
                          : 'bg-slate-50/50 border-slate-200/60 opacity-55'
                        }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          className="w-4 h-4 mt-1 rounded accent-[#1C7D5A] cursor-pointer shrink-0"
                          checked={fee.isSelected}
                          onChange={() => toggleItemSelection(fee.id)}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-900 text-sm leading-snug">
                              {fee.head}
                            </span>
                            {fee.isAdvance && (
                              <span className="text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/70 px-1.5 py-0.2 rounded">
                                {isBangla ? 'অগ্রিম' : 'Advance'}
                              </span>
                            )}
                            {fee.isPaid && (
                              <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 px-1.5 py-0.2 rounded inline-flex items-center gap-1">
                                <CheckCircle className="w-2.5 h-2.5" />
                                {fee.isAnnualPaid ? (isBangla ? 'বার্ষিক পরিশোধিত' : 'Annual Paid') : (isBangla ? 'পেইড' : 'Paid')}
                              </span>
                            )}
                            {!fee.isPaid && fee.paidStatus === 'Partial' && (
                              <span className="text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/70 px-1.5 py-0.2 rounded">
                                {isBangla ? 'আংশিক' : 'Partial'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-slate-600">{fee.period}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-400">{fee.type}</span>
                            {fee.paidReceipt && fee.isPaid && (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className="font-mono text-emerald-600">{fee.paidReceipt}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className={`inline-flex items-center gap-1 bg-white border rounded-lg px-2 py-1 focus-within:ring-1 focus-within:ring-[#1C7D5A] ${fee.isPaid ? 'border-emerald-200' : 'border-slate-200'}`}>
                          <span className="text-slate-400 text-xs font-medium">৳</span>
                          <input
                            type="number"
                            min="0"
                            className={`w-16 sm:w-20 text-right bg-transparent text-xs font-bold tabular-nums focus:outline-none ${fee.isPaid ? 'text-emerald-800' : 'text-slate-800'}`}
                            value={fee.amount}
                            onChange={(e) => updateItemAmount(fee.id, e.target.value)}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(fee.id)}
                          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {feeItems.length === 0 && previousDue <= 0 && (
                    <div className="py-8 text-center text-xs text-slate-400 font-medium">
                      {isBangla ? 'কোন ফি পাওয়া যায়নি' : 'No fee items selected.'}
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Right Column (1 Col): Clean Payment Summary & Checkout */}
            <div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 sticky top-4 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[#1C7D5A]" />
                    {isBangla ? 'পেমেন্ট সারসংক্ষেপ' : 'Payment Summary'}
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  {/* Subtotal */}
                  <div className="flex justify-between items-center text-slate-600">
                    <span>{isBangla ? 'ফি সাবটোটাল' : 'Fee Subtotal'}</span>
                    <span className="font-bold text-sm text-slate-900 tabular-nums">৳ {subTotal.toLocaleString()}</span>
                  </div>

                  {/* Previous Due Line (shown when > 0) */}
                  {previousDue > 0 && (
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="text-amber-700 font-medium">{isBangla ? 'পূর্বের বকেয়া' : 'Previous Due'}</span>
                      <span className={`font-bold text-sm tabular-nums ${includePreviousDue ? 'text-amber-700' : 'text-slate-400 line-through'}`}>
                        ৳ {effectivePreviousDue.toLocaleString()}
                      </span>
                    </div>
                  )}

                  {/* Discount / Waiver */}
                  <div className="pt-1">
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="font-semibold text-slate-500">
                        {isBangla ? 'মওকুফ / ডিসকাউন্ট (৳)' : 'Discount (৳)'}
                      </label>
                      <div className="flex gap-1">
                        {['100', '200', '500'].map(amt => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setDiscount(amt)}
                            className="text-[10px] bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded font-semibold text-slate-600 cursor-pointer transition-colors"
                          >
                            {amt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-semibold text-slate-400">৳</span>
                      <input
                        type="number"
                        min="0"
                        className="w-full pl-7 pr-3 py-2 bg-slate-50/70 border border-slate-200 rounded-lg font-bold text-slate-800 tabular-nums focus:bg-white focus:outline-none focus:border-[#1C7D5A]"
                        placeholder="0"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Net Payable Highlight */}
                  <div className="p-3.5 rounded-xl bg-[#1C7D5A]/6 border border-[#1C7D5A]/15">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-600">
                        {isBangla ? 'সর্বমোট প্রদেয়' : 'Net Payable'}
                      </span>
                      <button
                        type="button"
                        onClick={handleFullPay}
                        className="text-[11px] font-bold text-[#1C7D5A] hover:underline cursor-pointer"
                      >
                        {isBangla ? 'পুরোটা দিন' : 'Full Pay'}
                      </button>
                    </div>
                    <div className="text-2xl font-extrabold text-[#1C7D5A] tabular-nums mt-0.5">
                      ৳ {grandTotal.toLocaleString()}
                    </div>
                  </div>

                  {/* Paid Amount Input */}
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1.5">
                      {isBangla ? 'জমার পরিমাণ (৳) *' : 'Amount Received (৳) *'}
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-500 text-sm">৳</span>
                      <input
                        type="number"
                        min="0"
                        className={`w-full pl-8 pr-3 py-2.5 bg-white border rounded-lg font-extrabold text-base tabular-nums focus:outline-none transition-colors ${paidVal < grandTotal && paidVal > 0 ? 'border-amber-300 text-amber-800 focus:border-amber-500' : 'border-slate-300 text-slate-900 focus:border-[#1C7D5A]'}`}
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                      />
                    </div>
                    {grandTotal > 0 && (
                      <div className={`mt-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-between ${dueVal > 0 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                        <span>{dueVal > 0 ? (isBangla ? 'অবশিষ্ট বকেয়া' : 'Remaining Due') : (isBangla ? 'সম্পূর্ণ পরিশোধিত' : 'Fully Paid')}</span>
                        <span className="font-bold tabular-nums">৳ {dueVal.toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Payment Method & Deposit Account */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                    <div>
                      <label className="font-semibold text-slate-500 block mb-1">
                        {isBangla ? 'পদ্ধতি' : 'Method'}
                      </label>
                      <select
                        className="w-full px-2.5 py-2 bg-slate-50/70 border border-slate-200 rounded-lg font-semibold text-slate-700 outline-none focus:bg-white focus:border-[#1C7D5A] cursor-pointer"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="Cash">{isBangla ? 'নগদ (Cash)' : 'Cash'}</option>
                        <option value="Bank Transfer">{isBangla ? 'ব্যাংক' : 'Bank'}</option>
                        <option value="bKash">bKash</option>
                        <option value="Nagad">Nagad</option>
                        <option value="Rocket">Rocket</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-500 block mb-1">
                        {isBangla ? 'একাউন্ট' : 'Account'}
                      </label>
                      <select
                        className="w-full px-2.5 py-2 bg-slate-50/70 border border-slate-200 rounded-lg font-semibold text-slate-700 outline-none focus:bg-white focus:border-[#1C7D5A] cursor-pointer"
                        value={selectedAccount}
                        onChange={(e) => setSelectedAccount(e.target.value)}
                      >
                        {accounts.length > 0 ? (
                          accounts.map(acc => (
                            <option key={acc._id} value={acc._id}>
                              {acc.name} (৳{Number(acc.balance || 0).toLocaleString()})
                            </option>
                          ))
                        ) : (
                          <option value="default-cash">Main Cash</option>
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Payment Date & Remarks */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-semibold text-slate-500 block mb-1">
                        {isBangla ? 'তারিখ' : 'Date'}
                      </label>
                      <input
                        type="date"
                        className="w-full px-2.5 py-1.5 bg-slate-50/70 border border-slate-200 rounded-lg font-medium text-slate-700 text-xs outline-none focus:bg-white focus:border-[#1C7D5A]"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-500 block mb-1">
                        {isBangla ? 'মন্তব্য' : 'Remarks'}
                      </label>
                      <input
                        type="text"
                        placeholder={isBangla ? 'ঐচ্ছিক...' : 'Optional...'}
                        className="w-full px-2.5 py-1.5 bg-slate-50/70 border border-slate-200 rounded-lg font-medium text-slate-700 text-xs outline-none focus:bg-white focus:border-[#1C7D5A]"
                        value={paymentRemarks}
                        onChange={(e) => setPaymentRemarks(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Checkout Button */}
                  <button
                    type="button"
                    onClick={handleCollectPayment}
                    disabled={isSubmitting || !selectedStudent || (selectedFees.length === 0 && effectivePreviousDue <= 0)}
                    className="w-full mt-2 py-3 bg-[#1C7D5A] text-white font-bold rounded-xl shadow-sm hover:bg-[#156347] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Printer className="w-4 h-4" />
                    )}
                    {selectedFees.length === 0 && effectivePreviousDue <= 0 && currentBaseMonthStatus.status === 'Paid'
                      ? (isBangla ? 'সকল ফি পরিশোধিত' : 'All Fees Paid')
                      : dueVal > 0 && paidVal > 0
                        ? (isBangla ? 'আংশিক পেমেন্ট ও রশিদ' : 'Confirm Partial & Print')
                        : (isBangla ? 'পেমেন্ট নিশ্চিত ও রশিদ প্রিন্ট' : 'Confirm & Print Receipt')}
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Student Payment History Card List */}
          {studentHistory.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#1C7D5A]" />
                  {isBangla ? 'পূর্ববর্তী পেমেন্ট হিস্ট্রি' : 'Payment History'}
                </h3>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {studentHistory.length} {isBangla ? 'টি' : 'records'}
                </span>
              </div>

              <div className="p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {studentHistory.map((tx) => {
                  const isTxVoided = tx.status === 'Voided' || tx.is_voided;
                  const remDue = Number(tx.remaining_due || 0);
                  const disc = Number(tx.discount || 0);
                  return (
                    <div
                      key={tx._id}
                      className={`rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-3 ${isTxVoided
                        ? 'bg-rose-50/30 border-rose-200/70 text-slate-400'
                        : 'bg-slate-50/40 border-slate-200/80 hover:border-slate-300'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-mono text-xs font-bold ${isTxVoided ? 'text-slate-400 line-through' : 'text-[#1C7D5A]'}`}>
                              {tx.receipt_no || `#${(tx._id || '').slice(-6)}`}
                            </span>
                            {isTxVoided && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                                {isBangla ? 'বাতিল' : 'Void'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {new Date(tx.date || tx.created_at).toLocaleDateString()} • {tx.payment_method || 'Cash'}
                            {tx.account_name ? ` (${tx.account_name})` : ''}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <div className={`text-sm font-extrabold tabular-nums ${isTxVoided ? 'line-through text-slate-400' : 'text-emerald-700'}`}>
                            ৳ {Number(tx.amount || 0).toLocaleString()}
                          </div>
                          {!isTxVoided && remDue > 0 && (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-1.5 py-0.2 rounded inline-block mt-0.5 tabular-nums">
                              {isBangla ? 'বকেয়া:' : 'Due:'} ৳{remDue.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                        <div className="min-w-0 flex-1">
                          <p className={`truncate font-medium ${isTxVoided ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {tx.months && tx.months.length > 0 ? tx.months.join(', ') : (tx.description || 'Fees')}
                          </p>
                          {disc > 0 && (
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {isBangla ? 'মওকুফ:' : 'Discount:'} ৳{disc.toLocaleString()}
                            </span>
                          )}
                          {isTxVoided && tx.void_reason && (
                            <span className="text-[10px] text-rose-600 block mt-0.5">
                              {isBangla ? 'কারণ:' : 'Reason:'} {tx.void_reason}
                            </span>
                          )}
                        </div>

                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const cName = selectedStudent.classInfo?.name || selectedStudent.class_name || selectedStudent.class || 'N/A';
                              const sName = selectedStudent.sectionInfo?.name || selectedStudent.section_name || selectedStudent.section || '';
                              const classFmt = sName ? `${cName} (${sName})` : `${cName} (N/A)`;
                              const guarName = selectedStudent.guardian?.fatherName || selectedStudent.guardian?.motherName || (typeof selectedStudent.guardian === 'string' ? selectedStudent.guardian : '') || selectedStudent.father_name || selectedStudent.fatherName || '';
                              const txDate = tx.date ? new Date(tx.date).toISOString().split('T')[0] : (tx.created_at ? new Date(tx.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
                              const txYear = tx.year || selectedYear || (tx.date ? new Date(tx.date).getFullYear().toString() : new Date().getFullYear().toString());

                              setVoucherData({
                                receiptNo: tx.receipt_no || `REC-${(tx._id || '').slice(-6)}`,
                                date: txDate,
                                studentName: tx.student_name || `${selectedStudent.firstName || ''} ${selectedStudent.lastName || ''}`.trim(),
                                studentId: tx.student_id || selectedStudent.student_id,
                                rollNumber: tx.student_roll || selectedStudent.roll_number,
                                className: classFmt,
                                guardianName: guarName,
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
                                voidReason: tx.void_reason
                              });
                              setShowVoucher(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 hover:bg-[#1C7D5A] hover:text-white hover:border-[#1C7D5A] text-slate-700 transition-colors cursor-pointer inline-flex items-center gap-1"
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
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                              title={isBangla ? 'রশিদ ও ট্রানজেকশন বাতিল করুন' : 'Void transaction and rollback balance'}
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
            </div>
          )}

          {/* Void / Cancel Transaction Modal */}
          {voidTargetTx && (
            <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200">
              <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
                {/* Modal Header */}
                <div className="p-4 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shadow-sm shadow-rose-600/20">
                      <Ban className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-rose-950">
                        {isBangla ? 'রশিদ ও ট্রানজেকশন বাতিলকরণ' : 'Void / Cancel Transaction'}
                      </h3>
                      <p className="text-[11px] text-rose-700 font-medium">
                        {isBangla ? 'অর্থ ও বকেয়া স্বয়ংক্রিয়ভাবে রোলব্যাক হবে' : 'Accounts and student dues will auto-rollback'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setVoidTargetTx(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-5 space-y-4 text-xs text-slate-700">
                  {/* Transaction Snapshot Card */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{isBangla ? 'রশিদ নং:' : 'Receipt No:'}</span>
                      <span className="font-mono font-black text-[#1C7D5A]">{voidTargetTx.receipt_no || `#${(voidTargetTx._id || '').slice(-6)}`}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{isBangla ? 'শিক্ষার্থী:' : 'Student:'}</span>
                      <span className="font-bold text-slate-900">{voidTargetTx.student_name || selectedStudent?.firstName || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{isBangla ? 'পরিশোধিত অর্থ (ফেরত হবে):' : 'Amount to Rollback:'}</span>
                      <span className="font-black text-rose-700 text-sm">৳ {Number(voidTargetTx.amount || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">{isBangla ? 'অ্যাকাউন্ট:' : 'Deposit Account:'}</span>
                      <span className="font-bold text-slate-800">{voidTargetTx.account_name || 'Main Cash'}</span>
                    </div>
                    {voidTargetTx.months && voidTargetTx.months.length > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">{isBangla ? 'সংশ্লিষ্ট মাস:' : 'Months:'}</span>
                        <span className="font-mono font-bold text-sky-800">{voidTargetTx.months.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  {/* Rollback Alert */}
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      {isBangla
                        ? `সতর্কতা: বাতিল নিশ্চিত করলে ${voidTargetTx.account_name || 'ডিপোজিট একাউন্ট'} থেকে ৳${Number(voidTargetTx.amount || 0).toLocaleString()} মাইনাস হবে এবং শিক্ষার্থীর বকেয়া পূর্বের অবস্থায় পুনঃস্থাপন করা হবে।`
                        : `Warning: Confirming will deduct ৳${Number(voidTargetTx.amount || 0).toLocaleString()} from ${voidTargetTx.account_name || 'account'} and restore the student's due balance.`}
                    </span>
                  </div>

                  {/* Reason Input */}
                  <div>
                    <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1.5">
                      {isBangla ? 'বাতিলের কারণ লিখুন *' : 'Reason for Cancellation *'}
                    </label>
                    <textarea
                      rows={2}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
                      placeholder={isBangla ? 'যেমন: ভুল শিক্ষার্থী নির্বাচন করা হয়েছিল / ভুল পরিমাণ টাইপ হয়েছে...' : 'e.g. Wrong student selected / Incorrect amount typed...'}
                      value={voidReason}
                      onChange={(e) => setVoidReason(e.target.value)}
                    />

                    {/* Quick Reason Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap mt-2">
                      {[
                        { bn: 'ভুল শিক্ষার্থী নির্বাচন', en: 'Wrong Student' },
                        { bn: 'ভুল টাকার পরিমাণ', en: 'Wrong Amount' },
                        { bn: 'ভুল মাস নির্বাচন', en: 'Wrong Month' },
                        { bn: 'অভিভাবকের অনুরোধ', en: 'Parent Request' }
                      ].map((chip) => (
                        <button
                          key={chip.en}
                          type="button"
                          onClick={() => setVoidReason(isBangla ? chip.bn : chip.en)}
                          className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer"
                        >
                          {isBangla ? chip.bn : chip.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setVoidTargetTx(null)}
                    disabled={isVoiding}
                    className="px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    {isBangla ? 'ফিরে যান' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmVoid}
                    disabled={isVoiding || !voidReason.trim()}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    {isVoiding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isBangla ? 'হ্যাঁ, বাতিল নিশ্চিত করুন' : 'Confirm Void'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Printable Money Receipt / Voucher Modal */}
      {showVoucher && voucherData && (
        <Voucher
          data={voucherData}
          onClose={() => setShowVoucher(false)}
        />
      )}

    </div>
  );
};

export default FeeCollection;
