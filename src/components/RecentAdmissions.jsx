import { useState, useEffect, useMemo } from "react";
import {
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import teacherService from "../services/teacherService";

const getTimestamp = (student) => {
  const raw = student?.created_at || student?.admissionDate || student?.createdAt || 0;
  const time = new Date(raw).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const RecentAdmissions = () => {
  const { t, i18n } = useTranslation();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetchRecentStudents();
  }, []);

  const fetchRecentStudents = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const res = await teacherService.getStudents();
      const allStudents = Array.isArray(res?.data) ? res.data : [];
      const sorted = [...allStudents]
        .sort((a, b) => getTimestamp(b) - getTimestamp(a))
        .slice(0, 5);
      setStudents(sorted);
    } catch (err) {
      console.error("Failed to fetch recent students", err);
      setErrorMsg(err?.response?.data?.message || "সাম্প্রতিক ভর্তি তথ্য লোড করা যায়নি");
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (rawDate) => {
    if (!rawDate) return "—";
    const dt = new Date(rawDate);
    if (Number.isNaN(dt.getTime())) return String(rawDate);
    const locale = i18n?.language?.startsWith("bn") ? "bn-BD" : "en-GB";
    return dt.toLocaleDateString(locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusMeta = (student) => {
    const raw = String(student?.status || student?.admissionStatus || "active").toLowerCase();
    if (raw === "active" || raw === "approved") {
      return {
        label: raw === "active" ? t("student_list.status_options.active", "সক্রিয়") : t("common.approved", "অনুমোদিত"),
        className: "bg-emerald-50 text-emerald-700 border-emerald-100",
        icon: <CheckCircle className="w-3 h-3" />,
      };
    }
    if (raw === "pending") {
      return {
        label: t("common.pending", "অপেক্ষমান"),
        className: "bg-amber-50 text-amber-700 border-amber-100",
        icon: <Clock className="w-3 h-3" />,
      };
    }
    return {
      label: raw === "inactive" ? t("student_list.status_options.inactive", "নিষ্ক্রিয়") : t("common.rejected", "প্রত্যাখ্যাত"),
      className: "bg-rose-50 text-rose-700 border-rose-100",
      icon: <XCircle className="w-3 h-3" />,
    };
  };

  const normalizedStudents = useMemo(
    () =>
      students.map((student, idx) => {
        const name =
          student?.name ||
          `${student?.firstName || ""} ${student?.lastName || ""}`.trim() ||
          "Unknown";
        const className = student?.classInfo?.name || student?.class || "N/A";
        const sectionName = student?.sectionInfo?.name || student?.section || "";
        return {
          key: student?._id || student?.id || idx,
          name,
          photo: student?.photo || "",
          studentCode: student?.student_id || (student?.roll_number ? `#${student.roll_number}` : ""),
          classLabel: sectionName ? `${className} - ${sectionName}` : className,
          dateLabel: formatDate(student?.admissionDate || student?.date || student?.created_at),
          statusMeta: getStatusMeta(student),
          profileLink: student?._id ? `/admin/student/profile/${student._id}` : "/admin/student/list",
        };
      }),
    [students, i18n?.language]
  );

  const renderStateContent = () => {
    if (loading) {
      return (
        <div className="py-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-fg-muted text-xs sm:text-sm font-bangla">
            {t("common.loading") || "লোড হচ্ছে..."}
          </p>
        </div>
      );
    }
    if (errorMsg) {
      return (
        <div className="py-10 px-4 text-center text-sm text-rose-600">
          <div className="flex flex-col items-center gap-2">
            <AlertCircle className="w-6 h-6 text-rose-500" />
            <span className="font-bangla">{errorMsg}</span>
            <button
              type="button"
              onClick={fetchRecentStudents}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer font-bangla"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      );
    }
    if (normalizedStudents.length === 0) {
      return (
        <div className="py-10 px-4 text-center text-fg-muted text-sm font-bangla">
          {t("dashboard.no_recent_admissions") || "সাম্প্রতিক কোনো ভর্তি পাওয়া যায়নি।"}
        </div>
      );
    }
    return null;
  };

  const stateContent = renderStateContent();

  return (
    <div className="bg-surface rounded-3xl border border-border shadow-xs overflow-hidden mx-4">
      <div className="p-4 sm:p-6 border-b border-border/70 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold text-fg-main text-base truncate font-bangla">
            {t("dashboard.recent_admissions", "সাম্প্রতিক ভর্তি")}
          </h3>
          <p className="text-xs sm:text-sm text-fg-muted truncate font-bangla">
            {t("dashboard.recent_admissions_desc", "সর্বশেষ ভর্তিকৃত শিক্ষার্থীদের তালিকা")}
          </p>
        </div>
        <Link
          to="/admin/student/list"
          className="text-xs sm:text-sm text-[#1C7D5A] font-semibold hover:underline cursor-pointer shrink-0 font-bangla"
        >
          {t("common.view_all", "সব দেখুন")}
        </Link>
      </div>

      {stateContent ? (
        stateContent
      ) : (
        <>
          {/* Mobile Native App Card List */}
          <div className="md:hidden divide-y divide-border/60">
            {normalizedStudents.map((item) => (
              <Link
                key={item.key}
                to={item.profileLink}
                className="flex items-center justify-between gap-3 p-4 hover:bg-background/60 active:bg-background transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.photo ? (
                    <img
                      src={item.photo}
                      alt={item.name}
                      className="w-10 h-10 rounded-2xl object-cover border border-border shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-2xl bg-[#1C7D5A]/12 flex items-center justify-center text-[#1C7D5A] text-sm font-bold shrink-0">
                      {item.name.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-fg-main truncate">{item.name}</p>
                    <p className="text-xs text-fg-muted truncate mt-0.5">
                      {item.classLabel} • {item.dateLabel}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${item.statusMeta.className}`}
                >
                  {item.statusMeta.icon}
                  {item.statusMeta.label}
                </span>
              </Link>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="text-left py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t("common.student_name")}
                  </th>
                  <th className="text-left py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t("dashboard.class_info")}
                  </th>
                  <th className="text-left py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t("common.date")}
                  </th>
                  <th className="text-center py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t("common.status")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {normalizedStudents.map((item) => (
                  <tr
                    key={item.key}
                    className="hover:bg-gray-50/50 transition-colors group whitespace-nowrap"
                  >
                    <td className="py-3 px-6">
                      <Link
                        to={item.profileLink}
                        className="flex items-center gap-3 hover:text-primary transition-colors"
                      >
                        {item.photo ? (
                          <img
                            src={item.photo}
                            alt={item.name}
                            className="w-8 h-8 rounded-full object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                            {item.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900 group-hover:text-primary">
                            {item.name}
                          </p>
                          {item.studentCode && (
                            <p className="text-[11px] text-gray-400">{item.studentCode}</p>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="py-3 px-6">
                      <p className="text-sm text-gray-600">{item.classLabel}</p>
                    </td>
                    <td className="py-3 px-6">
                      <p className="text-sm text-gray-500">{item.dateLabel}</p>
                    </td>
                    <td className="py-3 px-6 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${item.statusMeta.className}`}
                      >
                        {item.statusMeta.icon}
                        {item.statusMeta.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default RecentAdmissions;
