import { Component, type ReactNode } from 'react';

// A graphics driver failure or missing optional bundle must not unmount the page.
export class OptionalFeature extends Component<
  {children: ReactNode; fallback?: ReactNode; onError?: () => void},
  {failed: boolean}
> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch() { this.props.onError?.(); }
  render() { return this.state.failed ? this.props.fallback ?? null : this.props.children; }
}
