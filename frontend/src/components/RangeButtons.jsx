const RangeButtons = ({ groupLabel, options, selected, onSelect }) => {
  return (
    <div role="group" aria-label={groupLabel} className="flex gap-1">
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          title={option.name}
          aria-pressed={option.label === selected}
          onClick={() => onSelect(option.label)}
          className={`rounded-md border px-3 py-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
            option.label === selected
              ? 'border-brand bg-brand/10 text-ink'
              : 'border-line text-soft hover:border-muted hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default RangeButtons;
