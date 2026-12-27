import { useCallback, useEffect, useState } from 'react';

// Loads one API answer, so each section of a page can load, fail and retry on its own.
// Data already on screen stays there while a reload is running or if it fails.
const useApi = (fetcher) => {
  const [state, setState] = useState({ data: null, loading: true, failed: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setState((previous) => ({ ...previous, loading: true, failed: false }));
    fetcher().then(
      (data) => isCurrent && setState({ data, loading: false, failed: false }),
      () => isCurrent && setState((previous) => ({ ...previous, loading: false, failed: true }))
    );
    return () => {
      isCurrent = false;
    };
  }, [fetcher, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...state, reload };
};

export default useApi;
