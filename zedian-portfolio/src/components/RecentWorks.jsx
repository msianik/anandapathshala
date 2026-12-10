import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Layers } from 'lucide-react';

const PROJECTS = [
  {
    id: 'neon-synth',
    category: 'INTERACTIVE WEB & HARDWARE UI',
    title: 'KRONOS SYNTH OS',
    description:
      'A tactile browser-based synthesizer and hardware companion platform engineered for electronic musicians. Built with custom micro-interactions, real-time waveform feedback, and a modular dark-mode design system.',
    tags: ['UI/UX Design', 'Design System', 'Framer Motion', 'Web Audio'],
    image:
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&auto=format&fit=crop',
    year: '2026',
  },
  {
    id: 'lumina-cinema',
    category: 'STREAMING & EDITORIAL PLATFORM',
    title: 'NOIR FILM ARCHIVE',
    description:
      'An independent cinema streaming experience reimagined around editorial storytelling, kinetic typography, and seamless spatial transitions that put director curation front and center.',
    tags: ['Product Design', 'Art Direction', 'React.js', 'Prototyping'],
    image:
      'https://images.unsplash.com/photo-1542204165-65bf26472b9b?q=80&w=800&auto=format&fit=crop',
    year: '2025',
  },
  {
    id: 'pulse-editorial',
    category: 'DIGITAL PUBLISHING & MEDIA',
    title: 'VERGE CHRONICLE',
    description:
      'A high-velocity digital publication built for investigative long-form journalism. Features dynamic reading modes, fluid scroll choreography, and an ultra-crisp typographic hierarchy.',
    tags: ['Editorial UI', 'Typography', 'Tailwind CSS', 'Interaction'],
    image:
      'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=800&auto=format&fit=crop',
    year: '2025',
  },
  {
    id: 'monolith-arch',
    category: 'ARCHITECTURE & SPATIAL BRAND',
    title: 'MONOLITH STUDIO',
    description:
      'Flagship digital showcase for a Tokyo-based architectural practice. Combines brutalist geometric grids, 3D spatial previews, and atmospheric motion to mirror their concrete structures.',
    tags: ['Brand Identity', 'WebGL / 3D', 'UX Architecture', 'Motion'],
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=800&auto=format&fit=crop',
    year: '2026',
  },
];

export default function RecentWorks() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeProject = PROJECTS[activeIdx];

  const handleCardClick = (index, diff) => {
    if (diff === 0) {
      setActiveIdx((prev) => (prev + 1) % PROJECTS.length);
    } else {
      setActiveIdx(index);
    }
  };

  return (
    <section
      id="work"
      className="relative py-32 px-6 lg:px-12 max-w-7xl mx-auto border-t border-white/10"
    >
      {/* Top Header */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-16 lg:mb-20"
      >
        <div>
          <div className="inline-flex items-center gap-2.5 mb-4">
            <span className="w-2 h-2 rounded-full bg-[#00df8f]" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#00df8f]">
              SELECTED PORTFOLIO
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-[0.9] text-white">
            RECENT WORKS<span className="text-[#00df8f]">.</span>
          </h2>
        </div>

        <motion.button
          type="button"
          onClick={() => setActiveIdx((prev) => (prev + 1) % PROJECTS.length)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="self-start sm:self-auto inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#14181f] border border-white/15 hover:border-[#00df8f]/60 text-xs sm:text-sm font-semibold uppercase tracking-widest text-white hover:text-[#00df8f] transition-colors duration-300 cursor-pointer"
        >
          <span>View All Projects</span>
          <ArrowUpRight className="w-4 h-4" />
        </motion.button>
      </motion.div>

      {/* Main 12-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-12 items-start">
        {/* Left Side (7 cols): 3D Stacked Card Deck + Dot Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7 }}
          className="lg:col-span-7 flex flex-col"
        >
          {/* 3D Perspective Stage */}
          <div
            className="relative w-full h-[340px] sm:h-[450px] md:h-[480px]"
            style={{ perspective: '1200px' }}
          >
            {PROJECTS.map((project, index) => {
              const diff = (index - activeIdx + PROJECTS.length) % PROJECTS.length;
              const isFront = diff === 0;

              return (
                <motion.div
                  key={project.id}
                  onClick={() => handleCardClick(index, diff)}
                  initial={false}
                  animate={{
                    y: diff * 35,
                    scale: 1 - diff * 0.05,
                    rotateX: diff * 2,
                    opacity: Math.max(0.35, 1 - diff * 0.18),
                    zIndex: PROJECTS.length - diff,
                  }}
                  transition={{
                    duration: 0.65,
                    ease: [0.32, 0.72, 0, 1],
                  }}
                  style={{ transformOrigin: 'top center' }}
                  className={`absolute inset-x-0 top-0 h-[270px] sm:h-[360px] md:h-[385px] rounded-3xl overflow-hidden border transition-colors duration-300 cursor-pointer select-none shadow-[0_30px_70px_rgba(0,0,0,0.65)] ${
                    isFront
                      ? 'border-[#00df8f]/45 shadow-[0_30px_80px_rgba(0,0,0,0.75),0_0_40px_rgba(0,223,143,0.12)]'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <img
                    src={project.image}
                    alt={project.title}
                    draggable={false}
                    className="w-full h-full object-cover"
                  />

                  {/* Cinematic Dark Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1116]/90 via-[#0d1116]/25 to-transparent" />

                  {/* Card Corner Badges */}
                  <div className="absolute top-5 left-5 right-5 flex items-center justify-between">
                    <span className="px-3.5 py-1.5 rounded-full bg-[#0d1116]/75 backdrop-blur-md border border-white/15 text-[11px] font-semibold uppercase tracking-widest text-white">
                      0{index + 1} / 0{PROJECTS.length}
                    </span>
                    {isFront && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00df8f]/15 backdrop-blur-md border border-[#00df8f]/40 text-[11px] font-semibold uppercase tracking-widest text-[#00df8f]">
                        <Layers className="w-3.5 h-3.5" />
                        Click to Cycle
                      </span>
                    )}
                  </div>

                  {/* Card Bottom Title Preview */}
                  <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-widest text-[#00df8f] font-semibold mb-1">
                        {project.year}
                      </p>
                      <p className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                        {project.title}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Navigation Dot Indicator Flush Beneath Stack */}
          <div className="mt-4 flex items-center justify-center lg:justify-start gap-3">
            {PROJECTS.map((project, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Show project ${project.title}`}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    active
                      ? 'w-10 bg-[#00df8f] shadow-[0_0_12px_rgba(0,223,143,0.65)]'
                      : 'w-2.5 bg-white/20 hover:bg-white/45'
                  }`}
                />
              );
            })}
          </div>
        </motion.div>

        {/* Right Side (5 cols): Raw Top-Anchored Project Details */}
        <div className="lg:col-span-5 flex flex-col items-start pt-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeProject.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
              className="w-full"
            >
              {/* Category */}
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#00df8f] mb-4">
                {activeProject.category}
              </p>

              {/* Title */}
              <h3 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tighter leading-[0.95] text-white mb-6">
                {activeProject.title}
              </h3>

              {/* Description */}
              <p className="text-gray-400 text-base sm:text-lg leading-relaxed mb-8">
                {activeProject.description}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-2.5 mb-10">
                {activeProject.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider text-gray-300 bg-white/5 border border-white/10"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Explore Project CTA */}
              <motion.a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.querySelector('#contact');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="group inline-flex items-center gap-3 px-7 py-4 rounded-full bg-gradient-to-r from-[#00df8f] to-[#00b373] text-[#0d1116] font-semibold text-sm tracking-wide shadow-[0_10px_30px_rgba(0,223,143,0.25)] hover:shadow-[0_12px_40px_rgba(0,223,143,0.45)] transition-shadow duration-300"
              >
                <span>Explore Project</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </motion.a>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
