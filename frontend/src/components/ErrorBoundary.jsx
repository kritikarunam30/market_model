import { Component } from 'react';
import NeonButton from './NeonButton';

// Shows a message instead of a blank page if something on the page breaks. React only
// supports this in a class component.
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main role="alert" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold text-ink">Something went wrong</h1>
        <p className="mb-6 mt-2 text-soft">This page stopped working. Reloading it usually fixes this.</p>
        <NeonButton onClick={() => window.location.reload()}>Reload the page</NeonButton>
      </main>
    );
  }
}

export default ErrorBoundary;
