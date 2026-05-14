import { motion } from 'framer-motion';
import { useState } from 'react';

const SectionDivider = () => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className="relative py-4 flex items-center justify-center overflow-visible w-full max-w-5xl mx-auto px-6">
      {/* Left Line */}
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: isHovered ? 0 : 1, opacity: isHovered ? 0 : 1 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: isHovered ? 0.4 : 1.2, ease: isHovered ? "easeInOut" : [0.22, 1, 0.36, 1] }}
        className="flex-1 h-px origin-right"
        style={{
          background: 'linear-gradient(270deg, rgba(139,92,246,0.8), rgba(99,102,241,0.2), transparent)'
        }}
      />
      
      {/* Center diamond hover area */}
      <div 
        className="px-8 py-4 cursor-pointer relative z-20 flex items-center justify-center"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <motion.div
          initial={{ scale: 0, rotate: 0 }}
          whileInView={{ 
            scale: isHovered ? 1.5 : 1, 
            rotate: isHovered ? 135 : 45,
            backgroundColor: isHovered ? "#ffffff" : "#8b5cf6",
            boxShadow: isHovered ? "0 0 25px rgba(255,255,255,1)" : "0 0 15px rgba(139,92,246,1)"
          }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6, type: "spring", stiffness: 200 }}
          className="w-2.5 h-2.5 bg-accent-1 flex-shrink-0"
        />
      </div>

      {/* Right Line */}
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: isHovered ? 0 : 1, opacity: isHovered ? 0 : 1 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: isHovered ? 0.4 : 1.2, ease: isHovered ? "easeInOut" : [0.22, 1, 0.36, 1] }}
        className="flex-1 h-px origin-left"
        style={{
          background: 'linear-gradient(90deg, rgba(139,92,246,0.8), rgba(99,102,241,0.2), transparent)'
        }}
      />
    </div>
  );
};

export default SectionDivider;
