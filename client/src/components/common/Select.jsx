export default function Select({ label, value, onChange, options, placeholder, className = '', id }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <select id={id} aria-label={label || placeholder} className="input pr-8" value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
    </label>
  );
}
