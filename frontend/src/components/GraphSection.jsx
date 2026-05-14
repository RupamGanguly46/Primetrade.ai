import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { X } from 'lucide-react';
import InteractiveHeading from './InteractiveHeading';

const GraphCard = ({ graph, baseUrl = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const imageUrl = `${baseUrl}/precomputed/graphs/${graph.filename}`;

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 80, scale: 0.8, rotateX: 15 }}
        whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0, transition: { duration: 0.8, type: "spring", bounce: 0.5 } }}
        viewport={{ once: true, margin: "-100px" }}
        whileHover={{ y: -10, scale: 1.02, transition: { duration: 0.2 } }}
        style={{ perspective: 1000, transformStyle: "preserve-3d" }}
        className="flex flex-col overflow-hidden group backdrop-blur-2xl bg-white/[0.03] border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)] rounded-2xl cursor-zoom-in hover:bg-white/[0.08] hover:border-accent-1/50 hover:shadow-[0_0_40px_rgba(139,92,246,0.4)] transition-all duration-500 relative"
        onClick={() => setIsOpen(true)}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none z-20"></div>
        <div className="relative overflow-hidden bg-slate-900 aspect-video flex items-center justify-center p-4">
          <motion.img 
            src={imageUrl} 
            alt={graph.title}
            className="w-full h-full object-contain filter contrast-125 saturate-150"
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.6 }}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background-secondary to-transparent opacity-50 pointer-events-none"></div>
        </div>
        
        <div className="p-6 flex flex-col flex-1 border-t border-white/5 relative z-10 bg-background-secondary/80">
          <h4 className="text-xl font-bold text-white mb-3 group-hover:text-accent-1 transition-colors">{graph.title}</h4>
          <p className="text-sm text-slate-400 leading-relaxed mt-auto font-sans">
            {graph.meaning}
          </p>
        </div>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl p-8"
            onClick={() => setIsOpen(false)}
          >
            <button 
              className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 rounded-full p-2.5 hover:bg-white/20 transition-all z-50"
              onClick={() => setIsOpen(false)}
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img 
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              src={imageUrl} 
              alt={graph.title}
              className="max-w-[90vw] max-h-[85vh] object-contain rounded-xl shadow-[0_0_80px_rgba(0,0,0,0.6)]"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const GraphSection = ({ graphs = [] }) => {
  if (!graphs || graphs.length === 0) return null;
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";

  return (
    <section className="section-padding relative">
      <div className="absolute top-1/2 right-0 w-[500px] h-[500px] bg-accent-2 rounded-full blur-[150px] opacity-10 pointer-events-none"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <InteractiveHeading className="text-3xl md:text-5xl font-display font-bold mb-4">Visual Analysis</InteractiveHeading>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg">
            High-fidelity visualizations revealing execution patterns across distinct market regimes. Click any graph to expand.
          </p>
        </motion.div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {graphs.map((graph, i) => (
            <GraphCard key={i} graph={graph} baseUrl={baseUrl} />
          ))}
        </div>
      </div>
    </section>
  );
};

export { GraphCard, GraphSection };
