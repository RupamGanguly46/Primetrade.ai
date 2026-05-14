import { motion } from 'framer-motion';
import { Lightbulb, CheckCircle2 } from 'lucide-react';
import InteractiveHeading from './InteractiveHeading';

const InsightsSection = ({ insights = [], conclusions = "" }) => {
  if (!insights.length && !conclusions) return null;

  return (
    <section className="section-padding relative">
      <div className="container mx-auto px-6 max-w-6xl">
        <div className="grid md:grid-cols-[1fr_350px] lg:grid-cols-[1fr_400px] gap-8">
          
          {/* Insights List */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="glass-panel p-8 md:p-12 relative overflow-hidden group"
          >
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-accent-1 rounded-full blur-[100px] opacity-10 group-hover:opacity-20 transition-opacity duration-700"></div>
            
            <div className="flex items-center gap-4 mb-10 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-accent-1/10 flex items-center justify-center text-accent-1 border border-accent-1/20 shadow-[0_0_20px_rgba(99,102,241,0.15)]">
                <Lightbulb className="w-6 h-6" />
              </div>
              <InteractiveHeading className="text-3xl md:text-4xl font-display font-bold">Key Insights</InteractiveHeading>
            </div>
            
            <ul className="space-y-4 relative z-10">
              {insights.map((insight, i) => (
                <motion.li 
                  key={i} 
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ x: 10, scale: 1.02, boxShadow: "-10px 10px 20px -5px rgba(99,102,241,0.15)" }}
                  className="flex items-start gap-4 p-5 rounded-xl bg-white/[0.02] border border-white/[0.02] hover:bg-white/[0.06] hover:border-accent-1/30 transition-all duration-300"
                >
                  <CheckCircle2 className="w-6 h-6 text-accent-1 shrink-0 mt-0.5" />
                  <span className="text-slate-300 leading-relaxed text-lg">{insight}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Conclusions */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            whileHover={{ scale: 1.02, y: -5, boxShadow: "0 25px 50px -12px rgba(139,92,246,0.25)" }}
            className="flex flex-col gap-6 transition-all duration-300 group"
          >
            <div className="glass-panel p-8 md:p-12 bg-gradient-to-b from-background-secondary/90 to-accent-1/5 h-full flex flex-col justify-center border-t-[4px] border-t-accent-1 relative overflow-hidden group-hover:border-t-accent-2 transition-colors">
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-accent-2 rounded-full blur-[80px] opacity-20 group-hover:opacity-40 transition-opacity pointer-events-none duration-700"></div>
              
              <h3 className="text-sm font-bold mb-6 text-accent-1 uppercase tracking-widest flex items-center gap-2">
                <span className="w-8 h-px bg-accent-1"></span>
                Final Conclusion
              </h3>
              <p className="text-xl md:text-2xl text-white font-medium leading-relaxed font-display relative z-10">
                "{conclusions}"
              </p>
            </div>
          </motion.div>
          
        </div>
      </div>
    </section>
  );
};

export default InsightsSection;
