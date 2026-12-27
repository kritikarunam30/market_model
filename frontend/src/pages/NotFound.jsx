import { useNavigate } from 'react-router-dom';
import NeonButton from '../components/NeonButton';
import usePageTitle from './usePageTitle';

const NotFound = () => {
  const navigate = useNavigate();
  usePageTitle('Page not found | Market Contagion');

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold text-ink">Page not found</h1>
      <p className="mb-8 mt-3 text-soft">There is nothing at this address. The link may be old or mistyped.</p>
      <NeonButton onClick={() => navigate('/dashboard')}>Open the dashboard</NeonButton>
    </main>
  );
};

export default NotFound;
