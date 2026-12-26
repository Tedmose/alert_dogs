import { useEffect, useState } from 'react';
import { Header, Footer, HomePage } from '@/pages/HomePage';
import CitizenHomePage from '@/pages/CitizenHomePage';
import PublicMapPage from '@/pages/PublicMapPage';
import ReportSubmissionPage from '@/pages/ReportSubmissionPage';
import TrackReportPage from '@/pages/TrackReportPage';
import DashboardPage from '@/pages/DashboardPage';

function useHashRoute(): string {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash || '#/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    case '#/about':
      page = <HomePage />;
      break;
    case '#/report':
      page = <ReportSubmissionPage />;
      break;
    case '#/track':
      page = <TrackReportPage />;
      break;
    case '#/dashboard':
    case '#/admin':
      page = <DashboardPage />;
      break;
    case '#/':
      page = <CitizenHomePage />;
      break;
    case '#/map':
      page = <PublicMapPage />;
      break;
    default:
      page = <CitizenHomePage />;
      break;
  }

  return (
    <div className="min-h-screen flex flex-col app-shell">
      <Header />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}
