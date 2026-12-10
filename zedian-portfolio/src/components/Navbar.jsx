import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'ABOUT', href: '#about' },
  { label: 'WORK', href: '#work' },
  { label: 'CONTACT', href: '#contact' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMobileOpen(false);
  };

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 w-full h-24 z-50 bg-[#0f1115]/80 backdrop-blur-md border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto h-full px-6 lg:px-12 flex items-center justify-between">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Zedian — Back to top"
          className="font-display text-2xl sm:text-3xl font-bold tracking-tighter text-white cursor-pointer select-none focus:outline-none group"
        >
          ZEDIAN
          <span className="text-[#00df8f] inline-block transition-transform duration-300 group-hover:scale-125">
            .
          </span>
        </button>

        {/* Center-Right Navigation + Action Dot */}
        <div className="hidden md:flex items-center gap-12">
          <nav aria-label="Primary Navigation" className="flex items-center gap-10">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="text-sm font-semibold text-gray-300 uppercase tracking-widest hover:text-[#00df8f] transition-colors duration-300 relative group"
              >
                {link.label}
                <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-[#00df8f] transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Far-Right Circular Status / Action Button */}
          <motion.button
            type="button"
            onClick={(e) => handleNavClick(e, '#contact')}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            aria-label="Available for work — Jump to contact"
            title="Available for select projects"
            className="w-11 h-11 rounded-full bg-[#14181f] border border-white/15 flex items-center justify-center relative cursor-pointer hover:border-[#00df8f]/60 hover:shadow-[0_0_20px_rgba(0,223,143,0.25)] transition-all duration-300"
          >
            <span className="absolute w-3 h-3 rounded-full bg-[#00df8f]/40 animate-ping" />
            <span className="relative w-2.5 h-2.5 rounded-full bg-[#00df8f] shadow-[0_0_10px_#00df8f]" />
          </motion.button>
        </div>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-3">
          <button
            type="button"
            onClick={(e) => handleNavClick(e, '#contact')}
            aria-label="Jump to contact"
            className="w-10 h-10 rounded-full bg-[#14181f] border border-white/15 flex items-center justify-center relative"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#00df8f] shadow-[0_0_10px_#00df8f]" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="w-10 h-10 rounded-full bg-[#14181f] border border-white/15 flex items-center justify-center text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            className="md:hidden overflow-hidden bg-[#0f1115]/95 backdrop-blur-xl border-b border-white/10"
          >
            <nav className="px-6 py-6 flex flex-col gap-5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-sm font-semibold text-gray-300 uppercase tracking-widest hover:text-[#00df8f] transition-colors py-1"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
