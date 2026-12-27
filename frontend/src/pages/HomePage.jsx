import { useNavigate } from 'react-router-dom';
import NeonButton from '../components/NeonButton';
import { FaChartLine, FaNetworkWired, FaBrain } from 'react-icons/fa';

const FEATURES = [
  {
    icon: <FaChartLine className="text-4xl" />,
    title: 'VAR Spillover',
    description: 'Analyze cross-market risk transmission using Vector Autoregression',
  },
  {
    icon: <FaNetworkWired className="text-4xl" />,
    title: 'Contagion Network',
    description: 'Visualize systemic risk propagation across global markets',
  },
  {
    icon: <FaBrain className="text-4xl" />,
    title: 'ML Forecasting',
    description: 'XGBoost-powered risk prediction with SHAP explanations',
  },
];

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-10 px-4">
        <div className="max-w-7xl mx-auto text-center">

          <div className="relative z-10">
            <h1 className="text-4xl md:text-5xl font-semibold mb-6 leading-tight">
              <span className="text-ink">
                Global Market
              </span>
              <br />
              <span className="text-ink">Contagion Intelligence</span>
            </h1>

            <p className="text-lg text-soft mb-8 max-w-3xl mx-auto">
              Research-grade systemic risk modeling platform combining VAR analysis, 
              GARCH volatility, and ML forecasting for comprehensive 
              financial contagion assessment.
            </p>

            <div className="flex justify-center gap-4 mb-16">
              <NeonButton onClick={() => navigate('/dashboard')}>
                Run Contagion Analysis
              </NeonButton>
            </div>

            {/* Animated metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              <div className="panel p-4">
                <div className="font-mono text-2xl font-semibold text-ink">7</div>
                <div className="text-sm text-muted">Markets</div>
              </div>
              <div className="panel p-4">
                <div className="font-mono text-2xl font-semibold text-ink">3</div>
                <div className="text-sm text-muted">Models</div>
              </div>
              <div className="panel p-4">
                <div className="font-mono text-2xl font-semibold text-ink">800+</div>
                <div className="text-sm text-muted">Data Points</div>
              </div>
              <div className="panel p-4">
                <div className="font-mono text-2xl font-semibold text-ink">Real-time</div>
                <div className="text-sm text-muted">Analysis</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-10 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-semibold text-center mb-12">
            <span className="text-ink">
              Advanced Analytics
            </span>
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 justify-center items-center text-center">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="panel p-6"
              >
                <div className="flex justify-center items-center text-brand mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold mb-2 text-ink">
                  {feature.title}
                </h3>
                <p className="text-muted text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-10 px-4 border-t border-line">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-xl font-semibold mb-5 text-ink">
            Powered by State-of-the-Art Technology
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            {['FastAPI', 'React', 'Plotly', 'XGBoost', 'Granger', 'VAR', 'NetworkX'].map((tech) => (
              <span
                key={tech}
                className="panel px-4 py-1.5 text-sm text-soft"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-10 px-4">
        <div className="max-w-4xl mx-auto text-center panel p-8">
          <h2 className="text-2xl font-semibold mb-4 text-ink">
            Ready to Analyze Systemic Risk?
          </h2>
          <p className="text-soft mb-8">
            Start exploring global market contagion patterns and risk transmission dynamics.
          </p>
          <NeonButton onClick={() => navigate('/dashboard')}>
            Launch Dashboard
          </NeonButton>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
