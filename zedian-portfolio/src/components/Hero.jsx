import { motion } from 'framer-motion';
import { ArrowUpRight, Sparkles } from 'lucide-react';

export default function Hero() {
  const scrollToSection = (id) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="relative min-h-screen w-full flex items-center overflow-hidden bg-[#0d1116] bg-hero-grid pt-28 pb-20 lg:py-0">
      {/* Subtle ambient glow accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[10%] w-[460px] h-[460px] rounded-full bg-[#00df8f]/[0.07] blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[-8%] w-[360px] h-[360px] rounded-full bg-[#00b373]/[0.05] blur-[120px]"
      />

      {/* Massive Barely Visible Background Typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <span className="font-display font-bold text-[20vw] leading-none tracking-tighter text-white opacity-[0.02] whitespace-nowrap">
          DESIGN
        </span>
      </div>

      {/* Main Grid */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-12 items-center">
        {/* Left Column: Text Content */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start"
        >
          {/* Subheading */}
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/[0.03] border border-white/10 mb-8">
            <span className="w-2 h-2 rounded-full bg-[#00df8f] shadow-[0_0_10px_#00df8f]" />
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-gray-300">
              UX/UI DESIGNER
            </span>
          </div>

          {/* Main Display Heading */}
          <h1 className="font-display font-bold tracking-tighter leading-[0.9] text-5xl sm:text-6xl md:text-7xl xl:text-[5.5rem] mb-7">
            <span className="block text-white">DIGITAL</span>
            <span className="block mt-1">
              <span
                className="text-transparent"
                style={{ WebkitTextStroke: '2px #00df8f' }}
              >
                EXPERIENCES
              </span>
              <span className="text-[#00df8f]">.</span>
            </span>
          </h1>

          {/* Intro Paragraph */}
          <p className="text-base sm:text-lg text-gray-400 leading-relaxed max-w-xl mb-10">
            Crafting high-precision digital products, expressive brand interfaces, and fluid
            motion systems that turn complex ideas into unforgettable user journeys.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-4">
            <motion.button
              type="button"
              onClick={() => scrollToSection('#work')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="group inline-flex items-center gap-3 px-7 py-4 rounded-full bg-gradient-to-r from-[#00df8f] to-[#00b373] text-[#0d1116] font-semibold text-sm sm:text-base tracking-wide shadow-[0_10px_35px_rgba(0,223,143,0.28)] hover:shadow-[0_12px_45px_rgba(0,223,143,0.45)] transition-shadow duration-300 cursor-pointer"
            >
              <span>View My Work</span>
              <span className="w-7 h-7 rounded-full bg-[#0d1116]/20 flex items-center justify-center text-white transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => scrollToSection('#contact')}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-3 px-7 py-4 rounded-full bg-[#14181f] border border-white/15 hover:border-[#00df8f]/50 text-white font-semibold text-sm sm:text-base tracking-wide transition-colors duration-300 cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#00df8f] shadow-[0_0_8px_#00df8f]" />
              <span>Contact Me</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Right Column: Interactive Hanging ID Badge */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex flex-col items-center justify-center pt-10 lg:pt-0"
        >
          {/* Floating Loop Wrapper */}
          <motion.div
            animate={{ y: [0, -15, 0], rotateZ: [-1, 1, -1] }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="relative flex flex-col items-center"
          >
            {/* Draggable Physical Badge Assembly */}
            <motion.div
              drag
              dragElastic={0.2}
              dragConstraints={{ top: -40, left: -70, right: 70, bottom: 50 }}
              dragSnapToOrigin
              dragTransition={{ bounceStiffness: 600, bounceDamping: 20 }}
              whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
              className="relative cursor-grab active:cursor-grabbing select-none"
            >
              {/* Lanyard Strip extending upwards off-screen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%-6px)] flex flex-col items-center"
              >
                {/* Strap */}
                <div className="w-12 h-[520px] bg-gradient-to-b from-[#1a202c] via-[#14181f] to-[#1e2530] border-x border-white/10 shadow-2xl relative flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-y-0 left-2 w-px bg-[#00df8f]/25" />
                  <div className="absolute inset-y-0 right-2 w-px bg-[#00df8f]/25" />
                  <span className="font-display text-[10px] tracking-[0.45em] text-white/25 uppercase -rotate-90 whitespace-nowrap">
                    ZEDIAN STUDIO // ACCESS PASS
                  </span>
                </div>
                {/* Metallic Clasp Hardware */}
                <div className="w-16 h-6 -mt-1 rounded-md bg-gradient-to-b from-zinc-600 to-zinc-800 border border-white/20 shadow-lg flex items-center justify-center">
                  <div className="w-8 h-1.5 rounded-full bg-[#0d1116]" />
                </div>
                {/* Connector Ring */}
                <div className="w-5 h-5 -mt-1 rounded-full border-2 border-zinc-400/70 bg-[#0d1116]" />
              </div>

              {/* Outer Physical Card Shell */}
              <div className="relative w-[300px] sm:w-[340px] rounded-[28px] bg-[#14181f] p-3.5 border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.65),0_0_50px_rgba(0,223,143,0.08)]">
                {/* Inner Border Frame */}
                <div className="relative rounded-[20px] border border-white/10 bg-[#0d1116] overflow-hidden">
                  {/* Top Badge Slot & Metadata */}
                  <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5 border-b border-white/10 bg-[#14181f]/70">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#00df8f]" />
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                        ID // ZD-01
                      </span>
                    </div>
                    {/* Punch Hole */}
                    <div className="w-10 h-2 rounded-full bg-[#0d1116] border border-white/15" />
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#00df8f]">
                      2026
                    </span>
                  </div>

                  {/* Portrait Container */}
                  <div className="relative h-[340px] sm:h-[380px] w-full overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=800&auto=format&fit=crop"
                      alt="Zedian — Lead UX/UI Designer"
                      draggable={false}
                      className="w-full h-full object-cover object-top grayscale-[20%] contrast-[1.08] brightness-[0.92] transition-transform duration-500"
                    />

                    {/* Subtle neon edge sheen */}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#00df8f]/15 via-transparent to-white/5" />

                    {/* Bottom Dark Gradient Overlay */}
                    <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0d1116] via-[#0d1116]/85 to-transparent flex flex-col justify-end p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-3xl font-bold tracking-tighter text-white leading-none">
                            Zedian<span className="text-[#00df8f]">.</span>
                          </h2>
                          <p className="text-xs sm:text-sm font-medium text-gray-300 mt-1.5 tracking-wide">
                            Lead UX/UI Designer
                          </p>
                        </div>
                        <div className="w-9 h-9 rounded-full bg-[#00df8f]/15 border border-[#00df8f]/40 flex items-center justify-center text-[#00df8f]">
                          <Sparkles className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Subtle Drag Hint */}
            <p className="mt-5 text-[11px] uppercase tracking-[0.25em] text-gray-500 select-none">
              Grab &amp; drag badge
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
