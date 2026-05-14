import { motion } from 'framer-motion';
import { Lightbulb, Code2, Terminal } from 'lucide-react';
import { useState } from 'react';
import InteractiveHeading from './InteractiveHeading';

const CodeSection = ({ snippets = {} }) => {
  const [activeTab, setActiveTab] = useState(Object.keys(snippets)[0] || '');

  if (!snippets || Object.keys(snippets).length === 0) return null;

  const tabs = [
    { id: 'data_merge', label: 'Data Processing' },
    { id: 'win_rate', label: 'Analysis Engine' },
    { id: 'graphs', label: 'Visualization' }
  ].filter(t => snippets[t.id]);

  return (
    <section className="section-padding bg-black/40 border-y border-white/5 relative">
      {/* Decorative gradient line */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-accent-1/50 to-transparent"></div>

      <div className="container mx-auto px-6 max-w-5xl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <InteractiveHeading className="text-3xl md:text-5xl font-display font-bold mb-4">Under The Hood</InteractiveHeading>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg">
            Transparent, reproducible analysis pipeline.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass-panel overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(99,102,241,0.05)] rounded-2xl"
        >
          {/* Tab Header */}
          <div className="flex items-center overflow-x-auto border-b border-white/5 bg-slate-900/80 backdrop-blur pl-6">
            <div className="flex gap-2 mr-4 shrink-0">
              <div className="w-3 h-3 rounded-full bg-red-500/50 border border-red-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/50 border border-yellow-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/50 border border-green-500/50"></div>
            </div>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-8 py-5 text-sm font-semibold whitespace-nowrap transition-all relative flex items-center gap-2 ${
                  activeTab === tab.id 
                    ? 'text-white bg-white/5' 
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.02]'
                }`}
              >
                <Terminal className="w-4 h-4" />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.span 
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 w-full h-[2px] bg-accent-1 shadow-[0_-2px_10px_rgba(99,102,241,0.8)]"
                  ></motion.span>
                )}
              </button>
            ))}
          </div>

          {/* Code Body */}
          <div className="bg-[#0d1117] p-8 overflow-x-auto relative group custom-scrollbar min-h-[300px]">
            <pre className="font-mono text-sm leading-relaxed">
              <code className="text-[#c9d1d9]">
                {snippets[activeTab]}
              </code>
            </pre>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CodeSection;
