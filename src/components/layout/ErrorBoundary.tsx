import { Component } from "react";
import type { ReactNode } from "react";
import MessageScreen from "./MessageScreen";

/** A message with a way out, instead of an empty screen. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed
      ? <MessageScreen title="Something went wrong">Your work is saved. Open the book again to go on.</MessageScreen>
      : this.props.children;
  }
}
