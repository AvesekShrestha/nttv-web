/** Shared form and button styles for the admin management panels. */

export const fieldClass =
  "w-full h-9 px-3 bg-white border border-slate-300 rounded text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100 disabled:bg-slate-100 disabled:text-slate-500";

export const textareaClass =
  "w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100 resize-y";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export const buttonClass = {
  primary: `${BUTTON_BASE} bg-ntc-700 hover:bg-ntc-800 text-white`,
  outline: `${BUTTON_BASE} bg-white border border-slate-300 text-slate-700 hover:bg-ntc-50 hover:border-ntc-300`,
  danger: `${BUTTON_BASE} bg-ntc-red hover:bg-ntc-red-dark text-white`,
  dangerOutline: `${BUTTON_BASE} bg-white border border-red-300 text-ntc-red hover:bg-red-50`,
  success: `${BUTTON_BASE} bg-emerald-600 hover:bg-emerald-700 text-white`,
};
