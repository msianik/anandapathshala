import { motion } from 'framer-motion';
import { ArrowUpRight, Mail } from 'lucide-react';

const MENU_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Work', href: '#work' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

const SOCIAL_LINKS = [
  { label: 'Dribbble', href: 'https://dribbble.com' },
  { label: 'Behance', href: 'https://behance.net' },
  { label: 'LinkedIn', href: 'https://linkedin.com' },
  { label: 'X / Twitter', href: 'https://x.com' },
];

export default function Footer() {
  const handleSmoothScroll = (e, href) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer
      id="contact"
      className="relative pt-32 pb-10 border-t border-white/10 overflow-hidden bg-[#0d1116]"
    >
      {/* Massive Anchored Background Graphic */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 -bottom-6 sm:-bottom-10 flex justify-center overflow-hidden"
      >
        <span className="font-display font-bold text-[25vw] leading-[0.82] tracking-tighter text-white opacity-[0.05] whitespace-nowrap">
          CONTACT
        </span>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12">
        {/* Top Row */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-14 pb-24"
        >
          {/* Left Side: Heading, Bio & Email CTA */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2.5 mb-5">
              <span className="w-2 h-2 rounded-full bg-[#00df8f] shadow-[0_0_8px_#00df8f]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-[#00df8f]">
                START A CONVERSATION
              </span>
            </div>

            <h2 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tighter leading-[0.92] text-white mb-6">
              HOW CAN I HELP<span className="text-[#00df8f]">?</span>
            </h2>

            <p className="text-gray-400 text-base sm:text-lg leading-relaxed max-w-xl mb-10">
              Currently accepting select freelance commissions, design system partnerships, and
              product direction roles. Tell me about your vision and let’s build something
              remarkable.
            </p>

            <motion.a
              href="mailto:hello@zedian.design"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white text-[#0d1116] font-semibold text-sm sm:text-base tracking-wide hover:bg-[#00df8f] transition-colors duration-300 shadow-[0_10px_35px_rgba(255,255,255,0.12)]"
            >
              <Mail className="w-4 h-4" />
              <span>hello@zedian.design</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </motion.a>
          </div>

          {/* Right Side: Two-Column Link Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-10 lg:pt-8">
            {/* Menu Column */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-6">
                Menu
              </h3>
              <ul className="space-y-4">
                {MENU_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      onClick={(e) => handleSmoothScroll(e, link.href)}
                      className="text-sm sm:text-base font-medium text-gray-300 hover:text-[#00df8f] transition-colors duration-300 inline-flex items-center gap-1.5"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Socials Column */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-6">
                Socials
              </h3>
              <ul className="space-y-4">
                {SOCIAL_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="group text-sm sm:text-base font-medium text-gray-300 hover:text-[#00df8f] transition-colors duration-300 inline-flex items-center gap-1.5"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Bottom Row */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-gray-500">
          <p>© 2026 Zedian Portfolio. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#contact" className="hover:text-white transition-colors">
              Privacy Policy
            </a>
            <a href="#contact" className="hover:text-white transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
