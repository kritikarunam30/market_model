import { useEffect, useState } from 'react';
import { fetchUpdateStatus, startUpdate } from '../api/marketApi';
import SmallButton from './SmallButton';

const POLL_MS = 1500;

// Downloads new prices. The server only allows this from the computer it runs on, so
// visitors to a public site never see the button.
const UpdateButton = ({ onUpdated }) => {
  const [status, setStatus] = useState(null);
  // An earlier update's result is old news, so only show the ones seen from this page.
  const [showResult, setShowResult] = useState(false);
  const isRunning = status?.state === 'running';

  useEffect(() => {
    let isCurrent = true;
    fetchUpdateStatus().then(
      (result) => {
        if (!isCurrent) return;
        setStatus(result);
        setShowResult(result.state === 'running');
      },
      () => {} // No server to ask, so there is nothing to update.
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => {
      fetchUpdateStatus().then(
        (result) => {
          setStatus(result);
          if (result.state === 'succeeded') onUpdated();
        },
        () => {} // Ask again on the next tick.
      );
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [isRunning, onUpdated]);

  if (!status?.allowed) return null;

  const start = async () => {
    setShowResult(true);
    try {
      setStatus(await startUpdate());
    } catch {
      setStatus({ ...status, state: 'failed', message: "Couldn't start the update. Try again in a moment." });
    }
  };

  return (
    <div className="flex flex-col gap-1.5 sm:items-end">
      <SmallButton onClick={start} disabled={isRunning}>
        {isRunning ? 'Updating…' : 'Update data'}
      </SmallButton>
      <p role="status" className="max-w-xs text-sm text-soft empty:hidden sm:text-right">
        {showResult && status.message}
      </p>
    </div>
  );
};

export default UpdateButton;
