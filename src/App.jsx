import { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DeveloperInfo from './components/DeveloperInfo';
import Home from './pages/Home';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="fatal-error" id="main-content">
          <p className="mono-label">DEVSCOPE / ERROR</p>
          <h1>This page could not be rendered.</h1>
          <p>Reload the page or return to the search to try again.</p>
          <a href="/" className="button button-primary">Return to DevScope</a>
        </main>
      );
    }
    return this.props.children;
  }
}

function RouteFallback() {
  return <div className="route-fallback" role="status">Loading page…</div>;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppErrorBoundary>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <div className="app-shell">
            <Navbar />
            <main id="main-content" className="main-content">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/analyze/:username" element={<Dashboard />} />
                  <Route path="/about" element={<About />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <DeveloperInfo />
          </div>
        </AppErrorBoundary>
      </BrowserRouter>
    </ThemeProvider>
  );
}
