import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';

const STAGES = [
  {
    num: '01',
    title: 'BRIEFING',
    description:
      'Every project begins with a deep-dive discovery session. We clarify business objectives, target audience psychology, brand voice, and measurable KPIs so every design decision is anchored in real strategy.',
  },
  {
    num: '02',
    title: 'ANALYTICS',
    description:
      'Competitive auditing, user flow mapping, and behavioral research uncover friction points and untapped opportunities. We distill raw market data into a sharp, defensible information architecture.',
  },
  {
    num: '03',
    title: 'PROTOTYPING',
    description:
      'Interactive wireframes and clickable prototypes validate layout hierarchy, pacing, and conversion pathways early—eliminating guesswork before high-fidelity visual craft begins.',
  },
  {
    num: '04',
    title: 'DESIGN',
    description:
      'We build bespoke visual language, dark-mode contrast systems, expressive typography, and physics-driven micro-interactions that give your product an unmistakable, high-value presence.',
  },
  {
    num: '05',
    title: 'ADAPTIVE',
    description:
      'Every layout, grid, and interactive gesture is meticulously engineered for fluid responsiveness—delivering the same effortless tactile quality from ultra-wide studio monitors to mobile touchscreens.',
  },
  {
    num: '06',
    title: 'THE FINAL',
    description:
      'Production-ready code handoff, performance optimization, motion tuning, and launch QA ensure your website ships fast, crisp, and ready to convert from day one.',
  },
];

export default function Services() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggleItem = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="services"
      className="relative py-32 px-6 lg:px-12 border-t border-white/10"
    >
      <div className="max-w-4xl mx-auto">
        {/* Centered Heading */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-16 sm:mb-20"
        >
          <div className="inline-flex items-center gap-2.5 mb-5">
            <span className="w-2 h-2 rounded-full bg-[#00df8f]" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#00df8f]">
              WORKFLOW &amp; PROCESS
            </span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-[0.95] text-white">
            STAGES OF WEBSITE <br />
            <span
              className="text-transparent"
              style={{ WebkitTextStroke: '1.5px #00df8f' }}
            >
              DEVELOPMENT
            </span>
          </h2>
        </motion.div>

        {/* Accordion List */}
        <div className="divide-y divide-white/10 border-y border-white/10">
          {STAGES.map((stage, index) => {
            const isOpen = openIndex === index;

            return (
              <motion.div
                key={stage.num}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ delay: index * 0.1, duration: 0.6 }}
                className="py-6 sm:py-8"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(index)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left group cursor-pointer focus:outline-none"
                >
                  <div className="flex items-baseline gap-5 sm:gap-8">
                    <span
                      className={`font-mono text-sm sm:text-base font-semibold tracking-widest transition-colors duration-300 ${
                        isOpen ? 'text-[#00df8f]' : 'text-gray-500 group-hover:text-[#00df8f]'
                      }`}
                    >
                      {stage.num}
                    </span>
                    <span
                      className={`font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight transition-colors duration-300 ${
                        isOpen ? 'text-white' : 'text-gray-200 group-hover:text-white'
                      }`}
                    >
                      {stage.title}
                    </span>
                  </div>

                  <span
                    className={`w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-full border flex items-center justify-center transition-all duration-300 ${
                      isOpen
                        ? 'bg-[#00df8f] border-[#00df8f] text-[#0d1116] shadow-[0_0_20px_rgba(0,223,143,0.35)]'
                        : 'bg-[#14181f] border-white/15 text-white group-hover:border-[#00df8f] group-hover:text-[#00df8f]'
                    }`}
                  >
                    {isOpen ? <Minus className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.38, ease: [0.32, 0.72, 0, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pt-5 pl-10 sm:pl-14 pr-4 sm:pr-16 text-gray-400 text-base sm:text-lg leading-relaxed">
                        {stage.description}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
