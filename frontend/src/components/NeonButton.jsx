const VARIANTS = {
  primary: 'bg-brand font-semibold text-page hover:bg-brand/85',
  secondary: 'border border-line bg-panel text-ink hover:border-muted',
  danger: 'bg-danger font-semibold text-page hover:bg-danger/85',
};

const NeonButton = ({ children, onClick, variant = 'primary', className = '' }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-6 py-3 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-page ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

export default NeonButton;
