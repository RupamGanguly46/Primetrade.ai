import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ArrowRight } from 'lucide-react';
import InteractiveHeading from './InteractiveHeading';

const QACard = ({ qa, index }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ scale: 1.01, y: -3, boxShadow: "0 20px 40px -12px rgba(99,102,241,0.15)" }}
      className="glass-panel overflow-hidden border border-white/5 bg-background-secondary/30 relative group"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-accent-1/10 rounded-full blur-[40px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
      <div 
        className="p-5 cursor-pointer hover:bg-white/[0.02] transition-colors relative z-10"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex justify-between items-start gap-3">
          <h4 className="text-base font-bold text-accent-1 leading-snug">{qa.question}</h4>
          <div className="mt-0.5 flex-shrink-0 text-slate-400">
            <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.3 }}>
              <ChevronDown className="w-4 h-4" />
            </motion.div>
          </div>
        </div>
        <p className="text-slate-300 leading-relaxed mt-2 text-sm line-clamp-3">{qa.answer}</p>
        
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="pt-3 mt-3 border-t border-white/5">
                <div className="p-3 bg-accent-1/5 rounded-xl border border-accent-1/10 text-slate-300 text-xs leading-relaxed relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent-1 rounded-l-xl opacity-50"></div>
                  <strong className="text-white block mb-1 font-display tracking-wide text-xs">DEEPER CONTEXT:</strong>
                  {qa.deeper_context}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

const QASection = ({ qaPairs = [] }) => {
  if (!qaPairs || qaPairs.length === 0) return null;

  const CHUNK_SIZE = 4;
  const chunkedPairs = [];
  for (let i = 0; i < qaPairs.length; i += CHUNK_SIZE) {
    chunkedPairs.push(qaPairs.slice(i, i + CHUNK_SIZE));
  }

  return (
    <section className="section-padding relative overflow-hidden">
      <div className="container mx-auto px-6 relative z-10 mb-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <InteractiveHeading className="text-3xl md:text-5xl font-display font-bold mb-4">Key Findings</InteractiveHeading>
          <p className="text-slate-400 text-lg">
            Quantitative insights derived from combining market sentiment with trader performance metrics.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2 text-accent-1 text-sm font-mono tracking-widest uppercase">
            <span>Scroll horizontally</span>
            <ArrowRight className="w-4 h-4 animate-pulse" />
          </div>
        </motion.div>
      </div>
      
      {/* Horizontal Scroll Container */}
      <div className="flex overflow-x-auto pb-8 pt-2 px-6 gap-8 custom-scrollbar snap-x snap-mandatory w-full items-stretch">
        {chunkedPairs.map((chunk, chunkIndex) => (
          <div key={chunkIndex} className="w-[90vw] md:w-[700px] lg:w-[800px] shrink-0 snap-center flex flex-col gap-4">
            {chunk.map((qa, i) => (
              <QACard key={`${chunkIndex}-${i}`} index={i} qa={qa} />
            ))}
          </div>
        ))}
        
        {/* End card */}
        <div className="w-[300px] flex items-center justify-center shrink-0 snap-center px-8">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="text-center p-8 rounded-2xl border border-dashed border-white/20 bg-white/[0.02]"
          >
            <h3 className="text-xl font-bold text-white mb-2">Want to see more?</h3>
            <p className="text-slate-400 mb-6 text-sm">Dive deeper into the data and run custom queries in the Workspace.</p>
            <a href="/workspace" className="btn btn-primary px-6 py-2 rounded-full text-sm inline-flex items-center gap-2">
              Go to Workspace
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default QASection;
