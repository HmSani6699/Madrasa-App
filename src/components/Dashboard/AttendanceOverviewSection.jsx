import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Users,
  UserCheck,
  UserX,
  GraduationCap,
  ClipboardCheck,
  ArrowRight,
  Clock,
} from "lucide-react";

const formatShortLabel = (label = "", maxLen = 10) => {
  const text = String(label).trim();
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
};

const ClassAttendanceTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const rate =
    row.total > 0 ? Math.round((row.present / row.total) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl min-w-44">
      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-2 border-b border-slate-100 dark:border-slate-800 pb-1.5 font-bangla">
        {row.name}
      </p>
      <div className="space-y-1 text-xs font-bangla">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#123628]" />
            মোট শিক্ষার্থী
          </span>
          <span className="font-bold text-slate-900 dark:text-white">{row.total}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-[#1C7D5A]" />
            উপস্থিত
          </span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400">{row.present}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            অনুপস্থিত
          </span>
          <span className="font-bold text-rose-600 dark:text-rose-400">{row.absent}</span>
        </div>
        <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">উপস্থিতির হার</span>
          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-900/40 text-[#1C7D5A] dark:text-emerald-300">
            {rate}%
          </span>
        </div>
      </div>
    </div>
  );
};

const AttendanceOverviewSection = ({
  studentStats,
  attendanceRecords = [],
  loading = false,
}) => {
  const totalStudents = Number(studentStats?.totalStudents ?? 0);
  const totalStaff = Number(studentStats?.totalStaff ?? 0);

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;

    for (const r of attendanceRecords) {
      const s = String(r?.status || "").toLowerCase();
      if (s === "present") present += 1;
      else if (s === "absent") absent += 1;
      else if (s === "late") late += 1;
      else if (s === "leave") leave += 1;
    }

    const totalMarked = present + absent + late + leave;
    const effectivePresent = present + late;
    const rate =
      totalStudents > 0
        ? Math.round((effectivePresent / totalStudents) * 100)
        : totalMarked > 0
          ? Math.round((effectivePresent / totalMarked) * 100)
          : 0;

    return {
      present: effectivePresent,
      purePresent: present,
      absent,
      late,
      leave,
      totalMarked,
      rate,
    };
  }, [attendanceRecords, totalStudents]);

  const classChartData = useMemo(() => {
    const dist = Array.isArray(studentStats?.classDistribution)
      ? studentStats.classDistribution
      : [];

    // Aggregate today's attendance by classId and className
    const byClassKey = new Map();
    for (const rec of attendanceRecords) {
      const cId =
        rec?.class_id?._id ||
        rec?.class_id ||
        rec?.student_id?.class_id?._id ||
        rec?.student_id?.class_id ||
        "";
      const cName =
        rec?.class_id?.name ||
        rec?.student_id?.class_id?.name ||
        rec?.className ||
        "";

      const key = String(cId || cName).trim().toLowerCase();
      if (!key) continue;

      if (!byClassKey.has(key)) {
        byClassKey.set(key, { present: 0, absent: 0 });
      }
      const bucket = byClassKey.get(key);
      const st = String(rec?.status || "").toLowerCase();
      if (st === "present" || st === "late") bucket.present += 1;
      else if (st === "absent") bucket.absent += 1;
    }

    return dist.map((item, idx) => {
      const name = item?.className || item?.name || item?.class || `Class ${idx + 1}`;
      const id = item?._id || item?.classId || item?.class_id || "";
      const total = Number(item?.studentCount ?? item?.count ?? item?.students ?? 0) || 0;

      const matchById = id ? byClassKey.get(String(id).trim().toLowerCase()) : null;
      const matchByName = byClassKey.get(String(name).trim().toLowerCase());
      const att = matchById || matchByName || { present: 0, absent: 0 };

      return {
        name,
        shortName: formatShortLabel(name, 9),
        total,
        present: att.present,
        absent: att.absent,
      };
    });
  }, [studentStats, attendanceRecords]);

  const donutData = useMemo(() => {
    if (summary.totalMarked === 0) {
      return [
        { name: "রেকর্ড হয়নি", value: Math.max(totalStudents, 1), color: "#CBD5E1" },
      ];
    }
    const unmarked = Math.max(0, totalStudents - summary.totalMarked);
    return [
      { name: "উপস্থিত", value: summary.present, color: "#1C7D5A" },
      { name: "অনুপস্থিত", value: summary.absent, color: "#E11D48" },
      ...(summary.leave > 0
        ? [{ name: "ছুটি", value: summary.leave, color: "#EAB33C" }]
        : []),
      ...(unmarked > 0
        ? [{ name: "বাকি", value: unmarked, color: "#CBD5E1" }]
        : []),
    ].filter((d) => d.value > 0);
  }, [summary, totalStudents]);

  const kpis = [

    {
      label: "আজকের উপস্থিত",
      value: summary.present.toLocaleString(),
      sub: summary.totalMarked > 0 ? `উপস্থিতির হার ${summary.rate}%` : "হাজিরা এখনো নেওয়া হয়নি",
      badge: `${summary.rate}%`,
      badgeClass: "bg-emerald-50 text-[#1C7D5A] dark:bg-emerald-900/40 dark:text-emerald-300",
      icon: UserCheck,
      iconBg: "bg-[#123628]/10 text-[#123628] dark:bg-emerald-800/40 dark:text-emerald-200",
      borderAccent: "border-b-[#123628]",
      link: "/admin/attendance/report",
    },
    {
      label: "আজকের অনুপস্থিত",
      value: summary.absent.toLocaleString(),
      sub:
        summary.late > 0 || summary.leave > 0
          ? `বিলম্ব ${summary.late} • ছুটি ${summary.leave}`
          : "অনুপস্থিত ও ছুটি",
      badge: "আজকে",
      badgeClass: "bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
      icon: UserX,
      iconBg: "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300",
      borderAccent: "border-b-rose-500",
      link: "/admin/attendance/report",
    },

  ];

  return (
    <section className="space-y-4 mx-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <div className=" text-[#1C7D5A] dark:bg-emerald-500/20 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-[16px] font-bold text-fg-main font-bangla leading-tight">
              শিক্ষার্থী ও হাজিরা
            </h2>

          </div>
        </div>

        <Link
          to="/admin/attendance/report"
          className="inline-flex items-center gap-1 px-3 py-1.5  text-xs font-semibold text-[#1C7D5A] dark:text-emerald-300 transition-all active:scale-95 font-bangla"
        >
          <span>হাজিরা রিপোর্ট</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* 4 KPI Cards (2x2 on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.link}
              className={`bg-surface rounded-2xl border border-border border-b-[3px] ${kpi.borderAccent} p-3.5 sm:p-4 shadow-xs hover:shadow-md active:scale-[0.98] transition-all flex flex-col justify-between gap-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-bangla ${kpi.badgeClass}`}>
                  {kpi.badge}
                </span>
              </div>

              <div>
                <p className="text-[11px] sm:text-xs font-medium text-fg-muted font-bangla truncate">
                  {kpi.label}
                </p>
                {loading ? (
                  <div className="h-7 w-14 rounded-md bg-slate-200 dark:bg-slate-700 animate-pulse my-1" />
                ) : (
                  <h3 className="text-xl sm:text-2xl font-extrabold text-fg-main tracking-tight mt-0.5">
                    {kpi.value}
                  </h3>
                )}
                <p className="text-[10px] sm:text-[11px] text-fg-muted/85 truncate font-bangla mt-0.5">
                  {kpi.sub}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Bar Chart + Attendance Ratio Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Class-wise Attendance & Students Bar Chart */}
        <div className="xl:col-span-2 bg-surface rounded-3xl border border-border p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className=" mb-3">
            <div>


              <div className="flex tems-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-fg-main font-bangla">
                  শ্রেণি ভিত্তিক হাজিরা ও শিক্ষার্থী
                </h3>
                <div>
                  <Link
                    to="/admin/attendance/report"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#1C7D5A]/10 hover:bg-[#1C7D5A]/15 text-[#1C7D5A] dark:text-emerald-300 text-[11px] font-bold transition-colors font-bangla"
                  >
                    <span> হাজিরা রিপোর্ট</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-bangla text-fg-muted">
                {/* <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#123628]" />
                  মোট শিক্ষার্থী
                </span> */}
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#1C7D5A]" />
                  উপস্থিত
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  অনুপস্থিত
                </span>
              </div>
            </div>

          </div>

          {loading ? (
            <div className="h-56 w-full rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          ) : classChartData.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-center text-fg-muted font-bangla text-xs">
              <Users className="w-8 h-8 opacity-30 mb-2" />
              কোনো শ্রেণির তথ্য পাওয়া যায়নি
            </div>
          ) : (
            <div className="w-full h-60 sm:h-64 -ml-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={classChartData}
                  margin={{ top: 10, right: 8, left: -12, bottom: 4 }}
                  barGap={3}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                    opacity={0.5}
                  />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={<ClassAttendanceTooltip />}
                    cursor={{ fill: "rgba(28, 125, 90, 0.06)" }}
                  />
                  <Bar
                    dataKey="total"
                    name="মোট শিক্ষার্থী"
                    fill="#123628"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={18}
                  />
                  <Bar
                    dataKey="present"
                    name="আজকের উপস্থিত"
                    fill="#1C7D5A"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={18}
                  />
                  <Bar
                    dataKey="absent"
                    name="অনুপস্থিত"
                    fill="#E11D48"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>


      </div>
    </section>
  );
};

export default AttendanceOverviewSection;
