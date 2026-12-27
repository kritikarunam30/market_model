import { Link, useLocation } from 'react-router-dom';
import { FaChartLine, FaHome, FaNetworkWired } from 'react-icons/fa';

const NAV_ITEMS = [
  { path: '/', icon: FaHome, label: 'Home' },
  { path: '/dashboard', icon: FaChartLine, label: 'Dashboard' },
];

const BASE_LINK_CLASS = 'flex items-center sm:space-x-2 px-3 py-2.5 sm:px-4 sm:py-2 rounded-md border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand';
const ACTIVE_LINK_CLASS = 'border-line bg-panel text-ink';
const INACTIVE_LINK_CLASS = 'border-transparent text-soft hover:bg-panel hover:text-ink';

const Navbar = () => {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav aria-label="Main" className="sticky top-0 z-50 border-b border-line bg-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link to="/" aria-label="Market Contagion home" className="flex items-center space-x-2 rounded sm:space-x-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <FaNetworkWired aria-hidden="true" className="shrink-0 text-brand text-2xl" />
            <span className="w-min sm:w-auto text-sm leading-tight sm:text-lg font-semibold text-ink">
              Market Contagion
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex space-x-1 sm:space-x-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                  className={`${BASE_LINK_CLASS} ${isActive(item.path) ? ACTIVE_LINK_CLASS : INACTIVE_LINK_CLASS}`}
                >
                  <Icon aria-hidden="true" className="hidden sm:block" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
