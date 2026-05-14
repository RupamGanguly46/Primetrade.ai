import { motion } from 'framer-motion';
import { Download, Smile, Activity } from 'lucide-react';
import DataGrid from './DataGrid';
import { api } from '../utils/api';
import { useState } from 'react';
import InteractiveHeading from './InteractiveHeading';

const PointerCard = ({ children, className, variants }) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <motion.div 
      variants={variants} 
      onMouseMove={handleMouseMove}
      whileHover={{ y: -10, scale: 1.02, boxShadow: "0 25px 50px -12px rgba(99,102,241,0.25)" }} 
      className={`relative group overflow-hidden ${className}`}
    >
      {/* Interactive mouse-following glow */}
      <motion.div 
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 z-0"
        style={{
          background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(139, 92, 246, 0.15), transparent 40%)`
        }}
      />
      {children}
    </motion.div>
  );
};

const DatasetSection = () => {
  
  const handleDownload = (datasetName) => {
    api.download(`/api/homepage/download/${datasetName}`, `${datasetName}.csv`);
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <section className="section-padding relative">
      <div className="container mx-auto px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <InteractiveHeading className="text-3xl md:text-5xl font-display font-bold mb-4">The Data</InteractiveHeading>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg">
            We analyzed two massive datasets: The Bitcoin Fear & Greed Index from 2018-2025, and over 200,000 historical Hyperliquid trader executions.
          </p>
        </motion.div>
        
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="grid md:grid-cols-2 gap-8"
        >
          {/* Fear Greed Card */}
          <PointerCard variants={item} className="glass-panel p-6 flex flex-col gap-6">
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-accent-1/20 rounded-full blur-[50px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"></div>
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent-1/20 flex items-center justify-center text-accent-1 shadow-[0_0_15px_rgba(99,102,241,0.1)] group-hover:shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-shadow">
                  <Smile className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1 group-hover:text-accent-1 transition-colors">Bitcoin Fear & Greed</h3>
                  <p className="text-sm text-slate-400">2,644 daily records</p>
                </div>
              </div>
              <button onClick={() => handleDownload('fear_greed')} className="btn btn-outline text-sm px-4 py-2 group/btn relative overflow-hidden">
                <div className="absolute inset-0 bg-accent-1/10 translate-y-full group-hover/btn:translate-y-0 transition-transform z-0"></div>
                <div className="relative z-10 flex items-center gap-2">
                  <Download className="w-4 h-4 group-hover/btn:-translate-y-0.5 transition-transform" />
                  <span>CSV</span>
                </div>
              </button>
            </div>
            <div className="relative z-10">
              <DataGrid datasetName="fear_greed" />
            </div>
          </PointerCard>

          {/* Historical Data Card */}
          <PointerCard variants={item} className="glass-panel p-6 flex flex-col gap-6">
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent-2/20 rounded-full blur-[50px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"></div>
            <div className="flex justify-between items-start relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent-2/20 flex items-center justify-center text-accent-2 shadow-[0_0_15px_rgba(139,92,246,0.1)] group-hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] transition-shadow">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1 group-hover:text-accent-2 transition-colors">Hyperliquid Data</h3>
                  <p className="text-sm text-slate-400">211,224 execution records</p>
                </div>
              </div>
              <button onClick={() => handleDownload('historical')} className="btn btn-outline text-sm px-4 py-2 group/btn relative overflow-hidden">
                <div className="absolute inset-0 bg-accent-2/10 translate-y-full group-hover/btn:translate-y-0 transition-transform z-0"></div>
                <div className="relative z-10 flex items-center gap-2">
                  <Download className="w-4 h-4 group-hover/btn:-translate-y-0.5 transition-transform" />
                  <span>CSV</span>
                </div>
              </button>
            </div>
            <div className="relative z-10">
              <DataGrid datasetName="historical" />
            </div>
          </PointerCard>
        </motion.div>
      </div>
    </section>
  );
};

export default DatasetSection;
