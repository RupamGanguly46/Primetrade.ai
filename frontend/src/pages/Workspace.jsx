import { useWorkspace } from '../context/WorkspaceContext';
import Navbar from '../components/Navbar';
import ChatPanel from '../components/ChatPanel';
import FilePanel from '../components/FilePanel';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Sparkles, BarChart3, MessageSquare, Database, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useRef, useState } from 'react';
import InteractiveHeading from '../components/InteractiveHeading';

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] } })
};

const HoverGlowText = ({ text }) => (
  <span className="flex text-xs uppercase tracking-widest text-slate-500 font-bold mt-1">
    {text.split('').map((char, i) => (
      <span key={i} className="transition-all duration-200 hover:text-white hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] cursor-default">
        {char === ' ' ? '\u00A0' : char}
      </span>
    ))}
  </span>
);

const AccordionItem = ({ title, isOpen, onToggle, children, iconColorClass }) => (
  <div className="border border-[rgba(255,255,255,0.05)] rounded-xl bg-white/[0.02] overflow-hidden transition-all">
    <button 
      onClick={onToggle}
      className="w-full flex items-center justify-between p-4 hover:bg-white/[0.05] transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${iconColorClass}`}></div>
        <h3 className="font-bold text-[var(--text-primary)] text-lg">{title}</h3>
      </div>
      {isOpen ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-[rgba(255,255,255,0.05)] overflow-hidden"
        >
          <div className="p-6">
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const Carousel = ({ items, itemsPerPage, renderItem, minHeight = "min-h-[200px]" }) => {
  const [currentPage, setCurrentPage] = useState(0);
  const scrollRef = useRef(null);

  const handleScroll = (e) => {
    const scrollLeft = e.target.scrollLeft;
    const width = e.target.clientWidth;
    const page = Math.round(scrollLeft / width);
    setCurrentPage(page);
  };

  const scrollToPage = (pageIndex) => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        left: scrollRef.current.clientWidth * pageIndex,
        behavior: 'smooth'
      });
    }
  };

  const pages = [];
  for (let i = 0; i < Math.ceil(items.length / itemsPerPage); i++) {
    pages.push(items.slice(i * itemsPerPage, (i + 1) * itemsPerPage));
  }

  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div 
        ref={scrollRef}
        onScroll={handleScroll}
        className={`flex overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden ${minHeight}`}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {pages.map((pageItems, pageIndex) => (
          <div key={pageIndex} className="w-full shrink-0 snap-center flex flex-col gap-4 px-1">
            {pageItems.map((item, index) => renderItem(item, index))}
          </div>
        ))}
      </div>

      {pages.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-2 pt-4 border-t border-white/5">
          {pages.map((_, i) => (
            <button 
              key={i}
              onClick={() => scrollToPage(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${i === currentPage ? 'bg-accent-1 w-6' : 'bg-slate-600 hover:bg-slate-400'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const Workspace = () => {
  const { graphs, insights, conclusions, qaPairs, resetSession } = useWorkspace();
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const hasResults = graphs.length > 0 || insights.length > 0 || qaPairs.length > 0;
  
  // Accordion state
  const [openSection, setOpenSection] = useState("insights");
  // Fullscreen graph
  const [fullscreenGraph, setFullscreenGraph] = useState(null);

  const toggleSection = (section) => {
    setOpenSection(openSection === section ? null : section);
  };

  return (
    <div className="h-screen bg-[var(--bg-primary)] flex flex-col relative overflow-hidden">
      <Navbar />
      
      {/* Ambient background glows */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-accent-1 rounded-full blur-[180px] opacity-[0.06]"></div>
        <div className="absolute bottom-1/4 -right-32 w-[400px] h-[400px] bg-accent-2 rounded-full blur-[150px] opacity-[0.05]"></div>
      </div>

      <main className="flex-1 pt-24 pb-8 container mx-auto px-4 lg:px-8 max-w-[1600px] flex flex-col h-full relative z-10">
        
        {/* Main Grid */}
        <div className="grid lg:grid-cols-[300px_400px_1fr] xl:grid-cols-[350px_450px_1fr] gap-6 flex-1 h-full min-h-0">
          
          {/* Col 1: Files */}
          <motion.div 
            variants={fadeUp} custom={1} initial="hidden" animate="show"
            className="h-full flex flex-col min-h-0"
          >
            <div className="flex items-center gap-2 mb-4 shrink-0 h-6">
              <Database className="w-4 h-4 text-accent-1" />
              <HoverGlowText text="DATASETS" />
            </div>
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pt-2 -mt-2 flex flex-col gap-6">
              <FilePanel />
              
              {/* Graphs Section */}
              {graphs.length > 0 && (
                <div className="glass-panel p-6 flex flex-col relative z-10">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-accent-3 shadow-[0_0_8px_var(--accent-3)]"></span>
                    Generated Graphs
                  </h3>
                  <Carousel 
                    items={graphs} 
                    itemsPerPage={1} 
                    minHeight="min-h-[250px]"
                    renderItem={(g, i) => {
                      const filename = g.split('/').pop();
                      return (
                        <div key={i} className="flex flex-col gap-3">
                          <div 
                            className="glass-panel overflow-hidden transition-all cursor-zoom-in hover:border-accent-3/50 group bg-slate-900/50"
                            onClick={() => setFullscreenGraph(`${baseUrl}${g}`)}
                          >
                            <div className="aspect-video flex items-center justify-center p-2">
                              <img src={`${baseUrl}${g}`} alt={filename} className="max-w-full max-h-full object-contain group-hover:scale-[1.02] transition-transform duration-500" />
                            </div>
                          </div>
                          <div className="px-1">
                            <h4 className="font-bold text-white text-xs mb-1 truncate">{filename.replace(/^[a-z0-9-]+_/, '').replace('.png', '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</h4>
                          </div>
                        </div>
                      );
                    }}
                  />
                </div>
              )}
            </div>
          </motion.div>

          {/* Col 2: Chat */}
          <motion.div 
            variants={fadeUp} custom={2} initial="hidden" animate="show"
            className="h-full flex flex-col min-h-0"
          >
            <div className="flex items-center gap-2 mb-4 shrink-0 h-6">
              <MessageSquare className="w-4 h-4 text-accent-2" />
              <HoverGlowText text="CHATS" />
            </div>
            <div className="flex-1 min-h-0 pb-2">
              <ChatPanel />
            </div>
          </motion.div>

          {/* Col 3: Results */}
          <motion.div 
            variants={fadeUp} custom={3} initial="hidden" animate="show"
            className="h-full flex flex-col min-h-0"
          >
            <div className="flex items-center gap-2 mb-4 shrink-0 h-6">
              <BarChart3 className="w-4 h-4 text-accent-3" />
              <HoverGlowText text="RESULTS" />
            </div>

            <div 
              className="flex-1 overflow-y-auto custom-scrollbar bg-[#0d1117] rounded-xl border border-[rgba(255,255,255,0.05)] shadow-inner p-6 flex flex-col gap-6 relative group"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top + e.currentTarget.scrollTop });
              }}
            >
              {/* Pointer reflection glow */}
              <div 
                className="pointer-events-none absolute top-0 left-0 w-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"
                style={{
                  height: 'max(100%, max-content)',
                  background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(99, 102, 241, 0.06), transparent 40%)`
                }}
              />

              <AnimatePresence mode="wait">
                {!hasResults ? (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex-1 flex flex-col items-center justify-center text-center opacity-40 relative z-10 min-h-[400px]"
                  >
                    <motion.div 
                      animate={{ rotate: [0, 360] }}
                      transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                      className="w-24 h-24 mb-6 rounded-full border border-[rgba(255,255,255,0.1)] flex items-center justify-center"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
                    </motion.div>
                    <h3 className="text-xl font-bold mb-2">No Results Yet</h3>
                    <p className="max-w-sm text-sm">Generated graphs, insights, and Q&A will appear here automatically.</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="results"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col gap-4 relative z-10"
                  >
                    {/* Insights Accordion */}
                    {insights.length > 0 && (
                      <AccordionItem 
                        title="Data Insights" 
                        isOpen={openSection === 'insights'} 
                        onToggle={() => toggleSection('insights')}
                        iconColorClass="bg-accent-2 shadow-[0_0_8px_rgba(139,92,246,0.6)]"
                      >
                        <Carousel 
                          items={insights} 
                          itemsPerPage={3} 
                          minHeight="min-h-[180px]"
                          renderItem={(ins, i) => (
                            <div key={i} className="flex gap-3 text-sm py-3 px-4 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-colors">
                              <span className="text-[var(--accent-2)] shrink-0 mt-0.5">•</span>
                              <span className="text-[var(--text-primary)] leading-relaxed">{ins}</span>
                            </div>
                          )}
                        />
                      </AccordionItem>
                    )}

                    {/* Conclusion Accordion */}
                    {conclusions && (
                      <AccordionItem 
                        title="Conclusion" 
                        isOpen={openSection === 'conclusion'} 
                        onToggle={() => toggleSection('conclusion')}
                        iconColorClass="bg-accent-1 shadow-[0_0_8px_rgba(99,102,241,0.6)]"
                      >
                        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-lg">
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{conclusions}</p>
                        </div>
                      </AccordionItem>
                    )}

                    {/* QA Accordion */}
                    {qaPairs.length > 0 && (
                      <AccordionItem 
                        title="Questions & Answers" 
                        isOpen={openSection === 'qna'} 
                        onToggle={() => toggleSection('qna')}
                        iconColorClass="bg-success shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                      >
                        <Carousel 
                          items={qaPairs} 
                          itemsPerPage={3} 
                          minHeight="min-h-[250px]"
                          renderItem={(qa, i) => (
                            <div key={i} className="glass-panel p-5 transition-all bg-white/[0.01]">
                              <h4 className="font-bold text-[var(--text-primary)] mb-2 text-sm">{qa.question}</h4>
                              <p className="text-sm text-[var(--text-secondary)] mb-3 leading-relaxed">{qa.answer}</p>
                              {qa.deeper_context && (
                                <div className="p-3 bg-[rgba(255,255,255,0.02)] rounded border border-[rgba(255,255,255,0.02)] text-xs text-[var(--text-muted)] italic">
                                  {qa.deeper_context}
                                </div>
                              )}
                            </div>
                          )}
                        />
                      </AccordionItem>
                    )}

                    {/* Graphs Accordion (Removed as it is now in Col 1) */}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
          
        </div>
      </main>

      {/* Fullscreen Graph Modal */}
      <AnimatePresence>
        {fullscreenGraph && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl p-8"
            onClick={() => setFullscreenGraph(null)}
          >
            <button 
              className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 rounded-full p-2.5 hover:bg-white/20 transition-all z-50"
              onClick={() => setFullscreenGraph(null)}
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img 
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              src={fullscreenGraph} 
              alt="Fullscreen Graph"
              className="max-w-[90vw] max-h-[85vh] object-contain rounded-xl shadow-[0_0_80px_rgba(0,0,0,0.6)]"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Workspace;
