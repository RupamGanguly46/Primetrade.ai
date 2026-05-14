import { Link } from 'react-router-dom';
import { MessageCircle, Code2, Briefcase } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import InteractiveHeading from './InteractiveHeading';

const Footer = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <footer 
      className="relative overflow-hidden group border-t border-white/5 bg-background pt-20 pb-10"
      onMouseMove={handleMouseMove}
    >
      {/* Interactive mouse-following glow */}
      <motion.div 
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(800px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(139, 92, 246, 0.15), transparent 40%)`
        }}
      />
      
      {/* Purple glassmorphism background base */}
      <div className="absolute inset-0 bg-purple-900/5 backdrop-blur-3xl pointer-events-none"></div>

      {/* Subtle glow at bottom */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-accent-1/50 to-transparent shadow-[0_0_20px_rgba(139,92,246,0.8)]"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-6">
              <InteractiveHeading uppercase={false} className="text-2xl font-bold font-display tracking-tight text-gradient">Primetrade.ai</InteractiveHeading>
            </Link>
            <p className="text-slate-400 max-w-sm text-sm leading-relaxed">
              Advanced trading intelligence platform uncovering hidden alpha through quantitative correlation analysis between market sentiment and execution performance.
            </p>
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-xs">Platform</h4>
            <ul className="space-y-4">
              <li><Link to="/workspace" className="text-slate-400 hover:text-accent-1 transition-colors text-sm font-medium">Workspace</Link></li>
              <li><Link to="/login" className="text-slate-400 hover:text-accent-1 transition-colors text-sm font-medium">Login</Link></li>
              <li><Link to="/signup" className="text-slate-400 hover:text-accent-1 transition-colors text-sm font-medium">Create Account</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-xs">Legal</h4>
            <ul className="space-y-4">
              <li><a href="#" className="text-slate-400 hover:text-accent-1 transition-colors text-sm font-medium">Privacy Policy</a></li>
              <li><a href="#" className="text-slate-400 hover:text-accent-1 transition-colors text-sm font-medium">Terms of Service</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row items-center justify-center gap-6 md:justify-between">
          <p className="text-slate-500 text-sm font-mono">
            &copy; {new Date().getFullYear()} Primetrade.ai
          </p>
          
          <div className="flex gap-4">
            <a href="#" className="w-10 h-10 rounded-full bg-white/[0.02] border border-white/5 flex items-center justify-center text-slate-400 hover:text-accent-1 hover:border-accent-1/50 transition-all hover:scale-110 shadow-lg hover:shadow-[0_0_15px_rgba(139,92,246,0.5)]">
              <MessageCircle className="w-4 h-4" />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white/[0.02] border border-white/5 flex items-center justify-center text-slate-400 hover:text-accent-1 hover:border-accent-1/50 transition-all hover:scale-110 shadow-lg hover:shadow-[0_0_15px_rgba(139,92,246,0.5)]">
              <Code2 className="w-4 h-4" />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white/[0.02] border border-white/5 flex items-center justify-center text-slate-400 hover:text-accent-1 hover:border-accent-1/50 transition-all hover:scale-110 shadow-lg hover:shadow-[0_0_15px_rgba(139,92,246,0.5)]">
              <Briefcase className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
