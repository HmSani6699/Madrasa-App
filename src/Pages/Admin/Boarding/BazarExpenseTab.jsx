import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Trash2,
  ShoppingBag,
  Search,
  Loader2,
  Wallet,
  Leaf,
  Package,
  Flame,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "react-hot-toast";
import boardingService from "../../../services/boardingService";
import {
  INVENTORY_UNITS,
  formatCurrency,
  getCurrentMonthStr,
  getTodayDateStr,
  toBanglaDigits,
} from "./boardingConstants";

const CATEGORY_META = {
  Fresh: {
    label: "কাঁচাবাজার",
    shortLabel: "Fresh",
    icon: Leaf,
    badgeCls:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  Dry: {
    label: "শুকনো বাজার",
    shortLabel: "Dry",
    icon: Package,
    badgeCls:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
  Fuel: {
    label: "জ্বালানি",
    shortLabel: "Fuel",
    icon: Flame,
    badgeCls:
      "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
  },
};

const FILTER_PILLS = [
  { key: "all", label: "সব ক্যাটাগরি" },
  { key: "Fresh", label: "কাঁচাবাজার" },
  { key: "Dry", label: "শুকনো বাজার" },
  { key: "Fuel", label: "জ্বালানি" },
];

const BazarExpenseTab = ({ onRefreshDashboard }) => {
  const currentMonth = getCurrentMonthStr();
  const [loading, setLoading] = useState(true);
  const [bazarList, setBazarList] = useState([]);
  const [summary, setSummary] = useState({ total: 0, fresh: 0, dry: 0, fuel: 0 });
  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    date: getTodayDateStr(),
    item_name: "",
    category: "Fresh",
    quantity: "",
    unit: "kg",
    unit_price: "",
    buyer_name: "",
    notes: "",
    add_to_inventory: true,
  });

  const fetchBazar = useCallback(async () => {
    try {
      setLoading(true);
      const res = await boardingService.getBazarList({
        month: monthFilter,
        category: categoryFilter,
        search: searchTerm,
      });
      if (res.success) {
        setBazarList(res.data || []);
        setSummary(res.summary || { total: 0, fresh: 0, dry: 0, fuel: 0 });
      }
    } catch {
      toast.error("বাজার তালিকা লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, [monthFilter, categoryFilter, searchTerm]);

  useEffect(() => {
    fetchBazar();
  }, [fetchBazar]);

  useEffect(() => {
    if (!isAddModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsAddModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAddModalOpen]);

  const computedTotal = (Number(form.quantity) || 0) * (Number(form.unit_price) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.item_name.trim() || !form.quantity || form.unit_price === "") {
      return toast.error("পণ্যের নাম, পরিমাণ ও একক মূল্য দিন");
    }

    try {
      setSubmitting(true);
      const res = await boardingService.createBazarEntry({
        ...form,
        quantity: Number(form.quantity),
        unit_price: Number(form.unit_price),
        total_cost: Number(computedTotal.toFixed(2)),
        add_to_inventory: form.category === "Dry" ? form.add_to_inventory : false,
      });
      toast.success(res.message || "বাজার খরচ সংরক্ষিত হয়েছে");
      setForm({
        ...form,
        item_name: "",
        quantity: "",
        unit_price: "",
        notes: "",
      });
      setIsAddModalOpen(false);
      fetchBazar();
      onRefreshDashboard?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "বাজার খরচ সংরক্ষণ ব্যর্থ হয়েছে");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("এই বাজার ভাউচারটি কি মুছে ফেলতে চান?")) return;
    try {
      await boardingService.deleteBazarEntry(id);
      toast.success("বাজার এন্ট্রি মুছে ফেলা হয়েছে");
      fetchBazar();
      onRefreshDashboard?.();
    } catch {
      toast.error("মুছতে সমস্যা হয়েছে");
    }
  };

  const summaryCards = [
    {
      label: "মোট বাজার খরচ",
      value: formatCurrency(summary.total),
      icon: Wallet,
      iconCls: "bg-[#1C7D5A]/10 text-[#1C7D5A] dark:text-emerald-300",
      valueCls: "text-fg-main",
    },
    {
      label: "কাঁচাবাজার (Fresh)",
      value: formatCurrency(summary.fresh),
      icon: Leaf,
      iconCls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
      valueCls: "text-emerald-600 dark:text-emerald-300",
    },
    {
      label: "শুকনো বাজার (Dry)",
      value: formatCurrency(summary.dry),
      icon: Package,
      iconCls: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
      valueCls: "text-amber-600 dark:text-amber-300",
    },
    {
      label: "জ্বালানি (Fuel)",
      value: formatCurrency(summary.fuel),
      icon: Flame,
      iconCls: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
      valueCls: "text-rose-600 dark:text-rose-300",
    },
  ];

  const hasNonDefaultFilter = categoryFilter !== "all" || monthFilter !== currentMonth;

  return (
    <div className="space-y-4 font-bangla">
      {/* Top 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {summaryCards.map((card) => {
          const CardIcon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-surface border border-border p-3.5 sm:p-4 rounded-2xl shadow-xs flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-bold text-fg-muted truncate">
                  {card.label}
                </p>
                <p
                  className={`text-lg sm:text-xl font-black mt-1 tabular-nums truncate ${card.valueCls}`}
                >
                  {card.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl shrink-0 ${card.iconCls}`}>
                <CardIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Search + Filter + Add Bar (Matches Mockup) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          {/* Pill Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="পণ্য বা বাজারকারী খুঁজুন..."
              className="w-full h-11 pl-10 pr-8 text-xs sm:text-sm font-semibold border border-border bg-surface text-fg-main placeholder:text-fg-muted/60 rounded-full shadow-xs focus:outline-none focus:border-[#1C7D5A] transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="অনুসন্ধান মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center text-fg-muted cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Toggle Button */}
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
            className={`relative h-11 px-3 sm:px-4 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0 shadow-xs ${
              showFilters || hasNonDefaultFilter
                ? "bg-[#123628] dark:bg-[#1C7D5A] text-white border-transparent"
                : "bg-surface border-border text-fg-main hover:border-[#1C7D5A]/45"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>ফিল্টার</span>
            {hasNonDefaultFilter && (
              <span className="w-2 h-2 rounded-full bg-[#EAB33C] shrink-0" />
            )}
          </button>

          {/* Add Bazar Entry Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-11 px-3.5 sm:px-4 rounded-2xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">নতুন খরচ</span>
            <span className="sm:hidden">যোগ</span>
          </button>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {FILTER_PILLS.map((pill) => {
                  const active = categoryFilter === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setCategoryFilter(pill.key)}
                      className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                        active
                          ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                          : "bg-background text-fg-muted border-border hover:text-fg-main"
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="month"
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  aria-label="মাস নির্বাচন"
                  className="h-8 px-2.5 text-xs font-bold border border-border bg-background text-fg-main rounded-lg focus:outline-none focus:border-[#1C7D5A]"
                />
                {hasNonDefaultFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("all");
                      setMonthFilter(currentMonth);
                    }}
                    className="h-8 px-2.5 rounded-lg text-xs font-bold text-[#1C7D5A] dark:text-emerald-300 hover:bg-[#1C7D5A]/10 cursor-pointer"
                  >
                    রিসেট
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Voucher History List */}
      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-surface border border-border rounded-2xl p-4 animate-pulse h-24"
            />
          ))}
        </div>
      ) : bazarList.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl py-14 px-6 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1C7D5A]/10 text-[#1C7D5A] flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-fg-main">
              এই মাসে কোনো বাজার খরচের রেকর্ড পাওয়া যায়নি
            </p>
            <p className="text-xs text-fg-muted mt-0.5">
              উপরের &ldquo;নতুন খরচ / যোগ&rdquo; বাটনে ক্লিক করে বাজার ভাউচার যোগ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন বাজার যোগ করুন</span>
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Voucher Cards (< md) */}
          <div className="md:hidden space-y-2.5">
            {bazarList.map((item) => {
              const catMeta = CATEGORY_META[item.category] || CATEGORY_META.Fresh;
              return (
                <article
                  key={item._id}
                  className="bg-surface border border-border rounded-2xl p-3.5 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-sm font-extrabold text-fg-main truncate">
                          {item.item_name}
                        </h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${catMeta.badgeCls}`}
                        >
                          {catMeta.label}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-fg-muted mt-0.5">
                        {item.date} • {item.buyer_name || "বাজারকারী উল্লেখ নেই"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      aria-label="মুছে ফেলুন"
                      className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                    <span className="font-semibold text-fg-muted tabular-nums">
                      {toBanglaDigits(item.quantity)} {item.unit} ×{" "}
                      {formatCurrency(item.unit_price)}
                    </span>
                    <span className="text-sm font-black text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                      {formatCurrency(item.total_cost)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Ledger Table (md+) */}
          <div className="hidden md:block bg-surface border border-border rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-[#e8f5f0] dark:bg-[#123628] text-[#123628] dark:text-emerald-100 border-b border-[#1C7D5A]/20 text-xs">
                    <th className="py-3.5 px-4 font-bold">তারিখ</th>
                    <th className="py-3.5 px-3 font-bold">পণ্য ও ক্যাটাগরি</th>
                    <th className="py-3.5 px-3 font-bold text-center">পরিমাণ</th>
                    <th className="py-3.5 px-3 font-bold text-right">দর</th>
                    <th className="py-3.5 px-3 font-bold text-right">মোট</th>
                    <th className="py-3.5 px-3 font-bold">বাজারকারী</th>
                    <th className="py-3.5 px-4 font-bold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bazarList.map((item) => {
                    const catMeta = CATEGORY_META[item.category] || CATEGORY_META.Fresh;
                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 text-xs font-semibold text-fg-muted tabular-nums">
                          {item.date}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-fg-main">{item.item_name}</div>
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mt-0.5 ${catMeta.badgeCls}`}
                          >
                            {catMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-bold text-fg-main tabular-nums">
                          {toBanglaDigits(item.quantity)} {item.unit}
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-semibold text-fg-muted tabular-nums">
                          {formatCurrency(item.unit_price)}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                          {formatCurrency(item.total_cost)}
                        </td>
                        <td className="py-3 px-3 text-xs font-medium text-fg-muted">
                          {item.buyer_name || "-"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id)}
                            aria-label="মুছে ফেলুন"
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Add Bazar Entry Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-border rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#123628] to-[#1C7D5A] text-white flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-[#EAB33C] shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-base truncate">
                    দৈনিক বাজার খরচ এন্ট্রি
                  </h3>
                  <p className="text-xs text-emerald-100/80 truncate">
                    কাঁচাবাজার, শুকনো বাজার ও জ্বালানি ভাউচার
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white/15 rounded-xl cursor-pointer transition-colors shrink-0"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">তারিখ *</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full h-10 px-3 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">ক্যাটাগরি *</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(CATEGORY_META).map(([key, meta]) => {
                    const active = form.category === key;
                    const CatIcon = meta.icon;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setForm({ ...form, category: key })}
                        className={`h-10 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? "bg-[#1C7D5A] text-white border-[#1C7D5A] shadow-xs"
                            : "bg-background text-fg-muted border-border hover:text-fg-main"
                        }`}
                      >
                        <CatIcon
                          className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[#EAB33C]" : ""}`}
                        />
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                  পণ্য / বিবরণ *
                </label>
                <input
                  type="text"
                  required
                  value={form.item_name}
                  onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                  placeholder="যেমন: চাল, রুই মাছ, সয়াবিন তেল"
                  className="w-full h-10 px-3.5 text-sm font-semibold border border-border bg-background text-fg-main placeholder:text-fg-muted/60 rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">পরিমাণ *</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    placeholder="১০"
                    className="w-full h-10 px-3 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">একক</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full h-10 px-2 text-sm font-semibold border border-border rounded-xl bg-background text-fg-main focus:outline-none focus:border-[#1C7D5A]"
                  >
                    {INVENTORY_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.value}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-fg-muted mb-1.5 block">দর (৳) *</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={form.unit_price}
                    onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                    placeholder="৬৫"
                    className="w-full h-10 px-3 text-sm font-semibold border border-border bg-background text-fg-main rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                  />
                </div>
              </div>

              <div className="p-3 bg-[#1C7D5A]/10 border border-[#1C7D5A]/20 rounded-xl flex items-center justify-between">
                <span className="text-xs font-bold text-fg-main">মোট খরচ:</span>
                <span className="text-lg font-black text-[#1C7D5A] dark:text-emerald-300 tabular-nums">
                  {formatCurrency(computedTotal)}
                </span>
              </div>

              {form.category === "Dry" && (
                <label className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-800 dark:text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.add_to_inventory}
                    onChange={(e) => setForm({ ...form, add_to_inventory: e.target.checked })}
                    className="accent-[#1C7D5A] w-4 h-4"
                  />
                  <span>শুকনো বাজার ইনভেন্টরি স্টকে স্বয়ংক্রিয়ভাবে যোগ করুন</span>
                </label>
              )}

              <div>
                <label className="text-xs font-bold text-fg-muted mb-1.5 block">
                  বাজারকারীর নাম
                </label>
                <input
                  type="text"
                  value={form.buyer_name}
                  onChange={(e) => setForm({ ...form, buyer_name: e.target.value })}
                  placeholder="যেমন: হাফেজ রফিক / বাবুর্চি"
                  className="w-full h-10 px-3.5 text-sm font-semibold border border-border bg-background text-fg-main placeholder:text-fg-muted/60 rounded-xl focus:outline-none focus:border-[#1C7D5A]"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-background/60 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="h-10 px-4 text-xs sm:text-sm font-bold text-fg-muted hover:text-fg-main hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 px-5 bg-[#1C7D5A] hover:bg-[#123628] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>ভাউচার সংরক্ষণ করুন</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default BazarExpenseTab;
