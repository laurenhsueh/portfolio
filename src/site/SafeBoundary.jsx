import { Component } from 'react'

/** Renders nothing if its children throw (e.g. no WebGL, or the 3D model fails), so the page goes on.
    `onError` runs once when that happens. */
export default class SafeBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error) {
    this.props.onError?.(error)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
