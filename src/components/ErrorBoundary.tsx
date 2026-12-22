import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendly = `${parsed.error} (${parsed.operationType} on ${parsed.path ?? 'database'})`;
        }
      } catch {
        // Not structured JSON error
      }
      return (
        <div className="min-h-screen bg-[#0A0A0B] text-[#F4F1EA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#D4AF37]/30 bg-[#121215] p-8 space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#E8C96A]">
              Access or Runtime Notice
            </h1>
            <p className="text-sm text-[#A39E93] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="gold-button rounded-md px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
