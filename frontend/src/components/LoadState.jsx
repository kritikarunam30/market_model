const LINE_WIDTHS = ['w-1/3', 'w-5/6', 'w-2/3', 'w-3/4', 'w-1/2'];

// Shows its content once the data is there, and a placeholder or a retry message until then.
// `state` comes from useApi. `height` keeps the page from jumping when a tall section loads.
const LoadState = ({ state, name, height, lines = 3, children }) => {
  if (state.data) return children(state.data);

  if (state.failed) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 text-sm text-soft">
        <p>Couldn&apos;t load {name}. The server may be busy or offline.</p>
        <button
          type="button"
          onClick={state.reload}
          className="rounded-md border border-line px-3 py-1.5 text-ink transition-colors hover:border-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Try again<span className="sr-only"> to load {name}</span>
        </button>
      </div>
    );
  }

  return (
    <div role="status" className="animate-pulse space-y-3" style={{ minHeight: height }}>
      <span className="sr-only">Loading {name}…</span>
      {height ? (
        <div className="rounded-md bg-line/60" style={{ height }} />
      ) : (
        LINE_WIDTHS.slice(0, lines).map((width) => <div key={width} className={`h-4 rounded bg-line/60 ${width}`} />)
      )}
    </div>
  );
};

export default LoadState;
