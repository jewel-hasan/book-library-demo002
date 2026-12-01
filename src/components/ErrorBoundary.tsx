import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed?.error) {
          friendly = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // plain error string
      }

      return (
        <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5DFD3] rounded-xl p-8">
            <p className="text-xs font-mono text-[#9A3412] tracking-wider uppercase mb-2">
              Library System Notice
            </p>
            <h1 className="font-editorial text-3xl font-semibold text-[#1C1917] mb-3">
              Unable to load archive records
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed mb-6 break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#1C1917] text-white rounded-lg hover:bg-[#292524] transition-colors"
            >
              Reload Library
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
