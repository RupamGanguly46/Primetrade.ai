import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import DatasetSection from '../components/DatasetSection';
import QASection from '../components/QASection';
import { GraphSection } from '../components/GraphSection';
import CodeSection from '../components/CodeSection';
import InsightsSection from '../components/InsightsSection';
import Footer from '../components/Footer';
import SectionDivider from '../components/SectionDivider';
import Loader from '../components/Loader';
import { api } from '../utils/api';

const Home = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchHomepageData = async () => {
      try {
        const response = await api.get('/api/homepage');
        if (response.ready) {
          setData(response);
        } else {
          setError(response.message || "Homepage data not ready");
        }
      } catch (err) {
        setError(err.message || "Failed to load homepage data");
      } finally {
        setLoading(false);
      }
    };
    
    fetchHomepageData();
  }, []);

  if (loading) {
    return <Loader />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center text-center p-6">
        <div className="w-20 h-20 bg-[var(--danger-bg)] text-[var(--danger)] rounded-full flex items-center justify-center mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 className="text-2xl font-bold mb-2">Setup Required</h2>
        <p className="text-[var(--text-secondary)] mb-6 max-w-md">
          {error}. Please make sure the backend is running and `scripts/precompute.py` has been executed.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[var(--bg-primary)] min-h-screen">
      <Navbar />
      
      <main>
        <HeroSection />
        
        <SectionDivider />
        
        <DatasetSection />
        
        <SectionDivider />
        
        <QASection qaPairs={data?.qa_pairs} />
        
        <SectionDivider />
        
        <GraphSection graphs={data?.graphs} />
        
        <SectionDivider />
        
        <CodeSection snippets={data?.code_snippets} />
        
        <SectionDivider />
        
        <InsightsSection insights={data?.insights} conclusions={data?.conclusions} />
      </main>

      <Footer />
    </div>
  );
};

export default Home;
