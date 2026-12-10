import { motion } from 'framer-motion';

const SKILLS = [
  'UI/UX Design',
  'Figma',
  'React.js',
  'Framer Motion',
  'Tailwind CSS',
  'Design Systems',
  'Interactive Prototyping',
  'Motion Direction',
  'Art Direction',
  'User Research',
  'WebGL / 3D',
  'Brand Identity',
];

export default function About() {
  return (
    <section
      id="about"
      className="relative py-32 px-6 lg:px-12 max-w-7xl mx-auto border-t border-white/10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20 items-center">
        {/* Left Column: Narrative & Stats */}
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="inline-flex items-center gap-2.5 mb-5">
            <span className="w-2 h-2 rounded-full bg-[#00df8f]" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#00df8f]">
              ABOUT ME
            </span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-[0.95] text-white mb-8">
            DESIGNING WITH <br className="hidden sm:block" />
            PURPOSE<span className="text-[#00df8f]">.</span>
          </h2>

          <div className="space-y-5 text-gray-400 text-base sm:text-lg leading-relaxed mb-12">
            <p>
              I operate at the intersection of visual architecture, human psychology, and
              front-end engineering. Over the past decade, I have partnered with ambitious
              founders and category-defining studios to shape products that feel effortless on
              the surface and unmistakable in identity.
            </p>
            <p>
              Every pixel, micro-interaction, and transition curve is intentional—engineered to
              elevate brand perception, clarify complexity, and leave a lasting tactile impression
              across every screen size.
            </p>
          </div>

          {/* Stats Row */}
          <div className="flex items-center gap-8 sm:gap-12 pt-8 border-t border-white/10">
            <div>
              <div className="font-display text-4xl sm:text-5xl font-bold tracking-tighter text-white">
                20<span className="text-[#00df8f]">+</span>
              </div>
              <p className="text-xs sm:text-sm uppercase tracking-widest text-gray-400 mt-2">
                Awards
              </p>
            </div>

            <div className="w-px h-14 bg-white/10" aria-hidden="true" />

            <div>
              <div className="font-display text-4xl sm:text-5xl font-bold tracking-tighter text-white">
                100<span className="text-[#00df8f]">%</span>
              </div>
              <p className="text-xs sm:text-sm uppercase tracking-widest text-gray-400 mt-2">
                Commitment
              </p>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Glassmorphism Toolkit Card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-3xl bg-white/5 backdrop-blur-md border border-white/10 p-8 sm:p-10 shadow-[0_25px_70px_rgba(0,0,0,0.45)] overflow-hidden"
        >
          {/* Ambient Corner Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#00df8f]/10 blur-3xl"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#00df8f] mb-1">
                  CAPABILITIES
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  My Toolkit
                </h3>
              </div>
              <span className="text-xs font-mono text-gray-400 px-3 py-1 rounded-full border border-white/10 bg-[#0d1116]/60">
                {SKILLS.length} Core Skills
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              {SKILLS.map((skill, index) => (
                <motion.span
                  key={skill}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-100px' }}
                  transition={{ delay: index * 0.08, duration: 0.5 }}
                  whileHover={{ y: -2 }}
                  className="px-4 py-2.5 rounded-full text-sm font-medium text-gray-200 bg-[#14181f]/80 border border-white/10 transition-all duration-300 cursor-default hover:border-[#00df8f] hover:text-[#00df8f] hover:shadow-[0_0_15px_rgba(0,223,143,0.3)]"
                >
                  {skill}
                </motion.span>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
