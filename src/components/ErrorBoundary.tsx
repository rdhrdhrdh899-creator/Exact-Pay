import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  declare readonly props: Readonly<Props>;
  public state: State = {
    hasError: false,
    message: '',
  };

  constructor(props: Props) {
    super(props);
  }

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Exact Pay ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-zinc-900 pop-card rounded-3xl p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border-2 border-rose-500 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-display font-extrabold text-zinc-950 dark:text-white">
              Something went wrong
            </h2>
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
              We hit an unexpected issue while loading this view. Please refresh to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pop-btn mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d4ff00] text-zinc-950 text-xs font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
