import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import InteractiveHeading from './InteractiveHeading';

const Navbar = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // On the homepage, wait for the hero animation to finish
    if (location.pathname === '/') {
      setVisible(false);
      const handleHeroComplete = () => setVisible(true);
      const handleHeroReset = () => setVisible(false);
      window.addEventListener('heroAnimationComplete', handleHeroComplete);
      window.addEventListener('heroAnimationReset', handleHeroReset);
      return () => {
        window.removeEventListener('heroAnimationComplete', handleHeroComplete);
        window.removeEventListener('heroAnimationReset', handleHeroReset);
      };
    } else {
      // On all other pages, show immediately
      setVisible(true);
    }
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.nav 
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-xl border-b border-white/5 py-4 shadow-lg"
        >
          <div className="container flex justify-between items-center px-6 md:px-12 mx-auto">
            <Link to="/" className="flex items-center gap-3">
              <InteractiveHeading uppercase={false} className="text-2xl font-bold font-display tracking-tight text-gradient">Primetrade.ai</InteractiveHeading>
            </Link>
            
            <div className="flex items-center gap-6">
              {currentUser ? (
                <>
                  <Link to="/workspace" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">Workspace</Link>
                  <button onClick={handleLogout} className="btn btn-outline text-sm px-5 py-2">Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">Log in</Link>
                  <Link to="/signup" className="btn btn-primary text-sm px-6 py-2.5">Sign up</Link>
                </>
              )}
            </div>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
};

export default Navbar;
