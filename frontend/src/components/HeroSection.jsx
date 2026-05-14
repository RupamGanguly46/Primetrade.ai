import { motion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const HeroSection = () => {
  const fullTitle = "Primetrade.ai";
  const [typedTitle, setTypedTitle] = useState("");
  const [animationDone, setAnimationDone] = useState(false);
  const containerRef = useRef(null);
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    let progress = Math.min(latest / 0.5, 1);
    const charsToShow = Math.floor(progress * fullTitle.length);
    setTypedTitle(fullTitle.slice(0, charsToShow));

    // Fire navbar events based on animation completion
    if (progress >= 1 && !animationDone) {
      setAnimationDone(true);
      window.dispatchEvent(new Event('heroAnimationComplete'));
    } else if (progress < 1 && animationDone) {
      setAnimationDone(false);
      window.dispatchEvent(new Event('heroAnimationReset'));
    }
  });

  return (
    <section ref={containerRef} className="relative h-[250vh]">
      <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden">
        {/* Background glow effects */}
        <motion.div 
          animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.15, 0.1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent-1 rounded-full blur-[120px] pointer-events-none"
        />
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.08, 0.12, 0.08] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-accent-2 rounded-full blur-[100px] pointer-events-none"
        />

        <div className="container mx-auto text-center relative z-10 px-6">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-display font-extrabold mb-6 tracking-tight flex justify-center flex-wrap items-center min-h-[1.2em]">
            <span className="text-gradient drop-shadow-[0_0_30px_rgba(99,102,241,0.3)]">
              {typedTitle}
            </span>
            <motion.span 
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.8, repeat: Infinity, repeatType: "reverse" }}
              className={`inline-block w-[0.08em] h-[1em] bg-accent-1 ml-1 ${typedTitle.length === fullTitle.length ? "opacity-50" : ""}`}
            />
          </h1>
          
          <motion.div
            style={{ 
              opacity: useTransform(scrollYProgress, [0.6, 0.75], [0, 1]),
              y: useTransform(scrollYProgress, [0.6, 0.75], [30, 0]),
              pointerEvents: useTransform(scrollYProgress, (v) => v > 0.6 ? "auto" : "none")
            }}
          >
            <p className="text-lg md:text-2xl text-slate-400 max-w-2xl mx-auto mb-10">
              AI-Powered Trading Intelligence. Uncover hidden patterns between market sentiment and trading performance.
            </p>
            
            <Link to="/workspace" className="btn btn-primary text-lg px-8 py-4 rounded-full group inline-flex items-center gap-2 hover:scale-105 transition-all">
              <span>Start Analyzing</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
        
        {/* Scroll indicator */}
        <motion.div 
          style={{ opacity: useTransform(scrollYProgress, [0, 0.1], [0.5, 0]) }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
        >
          <motion.div animate={{ y: [0, 10, 0] }} transition={{ duration: 2, repeat: Infinity }}>
            <span className="text-xs text-slate-400 mb-2 block uppercase tracking-widest text-center">Scroll</span>
            <ChevronDown className="w-6 h-6 mx-auto text-slate-400" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
