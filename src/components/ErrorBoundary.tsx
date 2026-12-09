import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Ensures unexpected UI exceptions never leave users with a blank page;
 * offers instant recovery while preserving locally saved IndexedDB / Supabase drafts.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected display error occurred.'
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BRD Maker UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', maxWidth: '580px', margin: '3rem auto', fontFamily: 'system-ui, sans-serif' }}>
          <h2>Workspace Recovery</h2>
          <p>
            Something interrupted the view safely without erasing your saved BRDs ({this.state.errorMessage}).
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              border: 'none',
              background: '#4f46e5',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Recover Studio View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
