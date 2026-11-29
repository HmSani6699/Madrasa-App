import { Trophy, Download, Target, Award, BookOpen } from "lucide-react";

const StudentResults = () => {
  const results = [
    { subject: "আরবি ব্যাকরণ (নাহু-সরফ)", marks: 95, total: 100, grade: "A+", feedback: "অসাধারণ" },
    { subject: "আল-কুরআন ও তাজভীদ", marks: 88, total: 100, grade: "A", feedback: "উত্তম" },
    { subject: "ইসলামি ফিকহ", marks: 82, total: 100, grade: "A-", feedback: "সন্তোষজনক" },
    { subject: "হাদিস শরীফ", marks: 94, total: 100, grade: "A+", feedback: "চমৎকার" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-surface border border-border rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-fg-main truncate font-bangla">
              পরীক্ষার ফলাফল ও মার্কশিট
            </h1>
            <p className="text-xs text-fg-muted truncate font-bangla">
              বিষয়ভিত্তিক নম্বর ও গ্রেড বিবরণী
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="shrink-0 px-3.5 py-2 rounded-xl bg-[#1C7D5A] text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 cursor-pointer font-bangla"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">প্রিন্ট / PDF</span>
        </button>
      </div>

      {/* Highlight Stats */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-gradient-to-br from-[#022c22] to-[#1C7D5A] p-3.5 sm:p-5 rounded-2xl text-white shadow-md">
          <p className="text-[10px] sm:text-xs font-semibold text-emerald-100/80 font-bangla">জিপিএ (GPA)</p>
          <h2 className="text-xl sm:text-3xl font-extrabold mt-0.5">
            4.92<span className="text-xs text-emerald-200/70"> / 5</span>
          </h2>
        </div>
        <div className="bg-surface p-3.5 sm:p-5 rounded-2xl border border-border shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-fg-muted font-bangla">শতকরা হার</p>
            <h4 className="text-lg sm:text-2xl font-extrabold text-fg-main mt-0.5">89.4%</h4>
          </div>
          <Target className="w-5 h-5 text-emerald-600 shrink-0 hidden sm:block" />
        </div>
        <div className="bg-surface p-3.5 sm:p-5 rounded-2xl border border-border shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-fg-muted font-bangla">মেধাস্থান</p>
            <h4 className="text-lg sm:text-2xl font-extrabold text-amber-600 mt-0.5">#০৩</h4>
          </div>
          <Award className="w-5 h-5 text-amber-500 shrink-0 hidden sm:block" />
        </div>
      </div>

      {/* Detailed Marksheet (Mobile Cards + Desktop Table) */}
      <div className="bg-surface border border-border rounded-3xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-fg-main font-bangla">সাময়িক মূল্যায়ন ফলাফল</h2>
          <span className="px-2.5 py-1 bg-background border border-border rounded-xl text-[10px] font-bold text-fg-muted">
            STU-260-082
          </span>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-border/70">
          {results.map((res, idx) => (
            <div key={idx} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#e8f5f0] dark:bg-[#1C7D5A]/20 text-[#1C7D5A] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-fg-main truncate font-bangla">{res.subject}</p>
                    <p className="text-[11px] text-fg-muted font-bangla">মন্তব্য: {res.feedback}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#1C7D5A] text-xs font-extrabold">
                    {res.grade}
                  </span>
                  <p className="text-xs font-bold text-fg-main mt-1">
                    {res.marks}/{res.total}
                  </p>
                </div>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#1C7D5A] rounded-full" style={{ width: `${res.marks}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-background/80 border-b border-border text-xs font-bold text-fg-muted">
              <tr>
                <th className="px-6 py-3.5 text-left">বিষয়</th>
                <th className="px-6 py-3.5 text-center">গ্রেড</th>
                <th className="px-6 py-3.5 text-center">নম্বর</th>
                <th className="px-6 py-3.5 text-right">মন্তব্য</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {results.map((res, idx) => (
                <tr key={idx} className="hover:bg-background/50">
                  <td className="px-6 py-4 font-bold text-fg-main font-bangla">{res.subject}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#1C7D5A] text-xs font-extrabold">
                      {res.grade}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-fg-main">
                    {res.marks} / {res.total}
                  </td>
                  <td className="px-6 py-4 text-right text-xs font-semibold text-fg-muted font-bangla">
                    {res.feedback}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentResults;
