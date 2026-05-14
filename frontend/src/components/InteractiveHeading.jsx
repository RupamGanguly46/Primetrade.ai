import { useState, useRef } from 'react';
import { motion } from 'framer-motion';

const InteractiveHeading = ({ children, className = "", uppercase = true }) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const headingRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!headingRef.current) return;
    const rect = headingRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <h2 
      ref={headingRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative inline-block cursor-default ${uppercase ? 'uppercase' : ''} ${className}`}
    >
      {/* Base text */}
      <span className="bg-gradient-to-br from-accent-1 via-accent-2 to-accent-3 bg-clip-text text-transparent">
        {children}
      </span>
      
      {/* Glowing text that follows cursor */}
      <motion.span 
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: isHovered ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        style={{
          backgroundImage: `radial-gradient(100px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255,255,255,1), rgba(167,139,250,0.9) 40%, transparent 80%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          color: 'transparent'
        }}
      >
        {children}
      </motion.span>
    </h2>
  );
};

export default InteractiveHeading;
