import React from "react";

const InputField = ({
  title,
  value,
  setValue,
  required,
  type,
  placeholder,
}) => {
  return (
    <div className="w-full">
      <label className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5 block">
        {title} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type || "text"}
        required={required || false}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full px-3.5 py-3 sm:py-2.5 text-base sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-[#1C7D5A]/20 focus:border-[#1C7D5A] transition-all"
        placeholder={placeholder}
      />
    </div>
  );
};

export default InputField;
