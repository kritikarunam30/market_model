// A titled dashboard panel. `actions` sits beside the title, for example a time-range switch.
const Section = ({ id, title, description, actions, className = '', children }) => {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`panel scroll-mt-20 p-4 md:p-5 ${className}`}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id={`${id}-title`} className="text-lg font-semibold text-ink">{title}</h2>
          {description && <p className="mt-1 max-w-3xl text-sm text-soft">{description}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      {children}
    </section>
  );
};

export default Section;
