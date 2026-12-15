import React from "react";
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "An unexpected display error occurred."
    };
  }
  componentDidCatch(error) {
    console.error("DRAMA.DELIMA error boundary:", error);
  }
  render() {
    if (this.state.hasError) {
      return <div className="min-h-screen flex items-center justify-center bg-[#F9F8F4] dark:bg-[#111214] px-6">
          <div className="max-w-md w-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-8 rounded-md">
            <p className="text-xs font-mono tracking-widest uppercase text-stone-500 dark:text-stone-400">
              DRAMA.DELIMA
            </p>
            <h1 className="mt-3 font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
              Something interrupted the reading room
            </h1>
            <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {this.state.message}
            </p>
            <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 px-4 py-2.5 text-sm font-medium bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md hover:opacity-90 transition-opacity"
      >
              Reload edition
            </button>
          </div>
        </div>;
    }
    return this.props.children;
  }
}
export {
  ErrorBoundary
};
