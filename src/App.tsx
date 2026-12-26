import { useEffect, useState } from 'react';
import { Header, Footer, HomePage } from '@/pages/HomePage';
// HomePage is a named export
import PublicMapPage from '@/pages/PublicMapPage';
import ReportSubmissionPage from '@/pages/ReportSubmissionPage';
import TrackReportPage from '@/pages/TrackReportPage';
import DashboardPage from '@/pages/DashboardPage';

function useHashRoute(): string {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash || '#/');
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

export default function App() {
  const route = useHashRoute();

  let page;
  switch (route) {
    case '#/report':
      page = <ReportSubmissionPage />;
      break;
    case '#/track':
      page = <TrackReportPage />;
      break;
    case '#/dashboard':
      page = <DashboardPage />;
      break;
    case '#/admin':
      page = <DashboardPage />;
      break;
    default:
      page = <PublicMapPage />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">{route === '#/' ? <HomePage /> : page}</main>
      <Footer />
    </div>
  );
}
