import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-center">
          <p className="mb-4 text-lg font-semibold">Something went wrong</p>
          <p className="mb-4 text-sm text-muted-foreground">
            The app encountered an unexpected error.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Reload app
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
