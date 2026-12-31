import React from 'react';

/**
 * Catches render errors so a broken screen shows a way back instead of a blank page.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info?.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', gap: '12px', padding: '24px', textAlign: 'center',
        fontFamily: 'Inter, sans-serif', background: '#f9fafb', color: '#111827',
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: 16,
          background: 'linear-gradient(135deg, #059669, #10b981)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
        }}>⚠️</div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Something went wrong on this page</h1>
        <p style={{ color: '#6b7280', margin: 0, maxWidth: 420 }}>
          Your data is safe. Reload to try again; if it keeps happening, tell support what you were doing.
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button
            onClick={this.handleReload}
            style={{ background: '#047857', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontWeight: 600, cursor: 'pointer' }}
          >
            Reload page
          </button>
          <a
            href="/"
            style={{ border: '1px solid #e5e7eb', background: '#fff', color: '#111827', borderRadius: 8, padding: '10px 18px', fontWeight: 600, textDecoration: 'none' }}
          >
            Go home
          </a>
        </div>
      </div>
    );
  }
}
