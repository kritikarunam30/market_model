const SmallButton = ({ children, ...props }) => {
  return (
    <button
      type="button"
      className="rounded-md border border-line px-3 py-1.5 text-sm text-soft transition-colors hover:border-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default disabled:opacity-60"
      {...props}
    >
      {children}
    </button>
  );
};

export default SmallButton;
