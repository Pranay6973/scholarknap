import { Component, type ErrorInfo, type ReactNode } from 'react';
import SpecularButton from '@/components/reactbits/SpecularButton';
import SpotlightCard from '@/components/reactbits/SpotlightCard';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('ScholarKnap boundary caught:', error, info.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-stone-50 dark:bg-[#080b10] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
          <SpotlightCard className="max-w-lg w-full p-8 rounded-2xl text-center">
            <h1 className="text-2xl font-bold mb-2">Something hit a snag</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              {import.meta.env.DEV
                ? this.state.message
                : 'An unexpected error interrupted this view. Click below to recover safely.'}
            </p>
            <SpecularButton
              size="sm"
              tint="#14b8a6"
              tintOpacity={0.28}
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Recover View
            </SpecularButton>
          </SpotlightCard>
        </div>
      );
    }
    return this.props.children;
  }
}
