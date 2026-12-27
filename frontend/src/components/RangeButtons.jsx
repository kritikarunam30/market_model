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
          className={`rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green/50 ${
            option.label === selected
              ? 'border-neon-green/30 bg-neon-green/20 text-neon-green'
              : 'border-white/10 text-gray-300 hover:text-neon-green hover:bg-neon-green/10'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default RangeButtons;
