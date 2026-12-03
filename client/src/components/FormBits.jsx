export function Section({ title, action, children }) {
  return (
    <section className="card">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Check({ label, checked, onChange, disabled, hint }) {
  return (
    <label className={`flex items-start gap-2 rounded-lg p-1.5 ${disabled ? "opacity-80" : "cursor-pointer hover:bg-slate-50"}`}>
      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-teal-700"
        checked={Boolean(checked)} disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.checked)} />
      <span className="text-sm">
        {label}
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}

// Row of tap buttons. Tap the selected one again to clear it.
export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <button type="button" key={o.value}
            onClick={() => onChange(selected ? "" : o.value)}
            className={`min-w-[3rem] rounded-lg border px-3 py-2 text-sm font-medium transition ${
              selected
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}