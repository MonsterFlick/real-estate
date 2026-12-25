'use client';

import type { ReactNode } from 'react';
import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight, ShieldCheck, FileSearch, KeyRound } from 'lucide-react';
import { AGENTS, type AgentProfile } from '../data/realEstateData';
import { EXPO_EASE, MaskedLine } from './MotionPrimitives';

interface AgentsSectionProps {
  agents?: AgentProfile[];
  onBookConsultation: (agentName?: string) => void;
  footer?: ReactNode;
}

const STEPS = [
  {
    number: '01',
    icon: FileSearch,
    title: 'Full Disclosures Upfront',
    description:
      'Every residence ships with architectural drawings, engineering reports, and verified comps before you schedule.',
  },
  {
    number: '02',
    icon: ShieldCheck,
    title: 'Direct Offer Modeling',
    description:
      'Compare financing structures, inspection contingencies, and closing timelines side by side in real time.',
  },
  {
    number: '03',
    icon: KeyRound,
    title: 'Private Key Handoff',
    description:
      'Track escrow milestones transparently from accepted offer through final walkthrough and private handover.',
  },
];

const AGENT_BIOS: Record<string, string> = {
  'elena-vance':
    'Specializing in cantilevered coastal estates and off-market oceanfront compounds across Malibu and Pacific Palisades for over 16 years.',
  'marcus-chen':
    'Advising collectors and founders on modernist architectural pedigrees, hillside engineering, and private compound acquisitions in Beverly Hills.',
  'julian-brooks':
    'Curating alpine sanctuaries and waterfront penthouses with discreet cross-market representation between Aspen and Miami.',
};

function StackedAgentCard({
  agent,
  index,
  total,
  progress,
  onBookConsultation,
}: {
  agent: AgentProfile;
  index: number;
  total: number;
  progress: MotionValue<number>;
  onBookConsultation: (agentName?: string) => void;
}) {
  const isImageRight = index % 2 === 1;

  // Hold Card 0 on entry (0 -> 0.14), slide Card 1 (0.14 -> 0.46), hold (0.46 -> 0.58), slide Card 2 (0.58 -> 0.90)
  const y = useTransform(
    progress,
    index === 0 ? [0, 1] : index === 1 ? [0.14, 0.46] : [0.58, 0.9],
    index === 0 ? ['0%', '0%'] : ['115%', '0%'],
  );

  const scale = useTransform(
    progress,
    index === 0 ? [0.14, 0.46] : index === 1 ? [0.58, 0.9] : [0.9, 1],
    index === 2 ? [1, 1] : [1, 0.94],
  );

  return (
    <motion.div
      style={{ y, scale, zIndex: (index + 1) * 10, transformOrigin: 'center center' }}
      className={`${
        index === 0 ? 'relative' : 'absolute inset-0'
      } w-full rounded-[32px] border border-[#E8E4DE] bg-white p-6 sm:p-8 lg:p-10 smooth-corner shadow-[0_8px_24px_-12px_rgba(20,19,17,0.08)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center will-change-transform`}
    >
      {/* Image Column — Full-bleed face-framed portrait with zero letterbox bars */}
      <div className={`lg:col-span-5 ${isImageRight ? 'lg:order-2' : 'lg:order-1'}`}>
        <div className="relative rounded-[22px] overflow-hidden smooth-corner aspect-[4/3.4] bg-[#EAE5DD] group">
          <img
            src={agent.image}
            alt={agent.name}
            loading="lazy"
            className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-700 ease-out"
          />
          <div className="absolute top-3.5 left-3.5 bg-[#141311]/80 backdrop-blur-md text-white text-[11.5px] font-semibold px-3 py-1 rounded-full tabular-nums">
            0{index + 1} / 0{total}
          </div>
        </div>
      </div>

      {/* Text Column */}
      <div
        className={`lg:col-span-7 flex flex-col justify-center ${
          isImageRight ? 'lg:order-1 lg:pr-4' : 'lg:order-2 lg:pl-4'
        }`}
      >
        <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
          <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
          {agent.region}
        </span>

        <h3 className="mt-2.5 text-[28px] sm:text-[36px] font-bold tracking-[-0.025em] text-[#141311]">
          {agent.name}
        </h3>
        <p className="text-[15px] font-medium text-[#78736D] mt-1">{agent.role}</p>

        <p className="mt-4 text-[15px] leading-[1.65] text-[#5C5751] max-w-xl">
          {agent.bio || AGENT_BIOS[agent.id] || `Advising discerning buyers across ${agent.region} with architectural curation and private off-market access.`}
        </p>

        <div className="mt-6 pt-5 border-t border-[#E8E4DE] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-8 tabular-nums">
            <div>
              <div className="text-[22px] font-bold text-[#141311]">{agent.volume}</div>
              <div className="text-[12px] text-[#78736D]">Career Volume</div>
            </div>
            <div className="h-8 w-px bg-[#E8E4DE]" />
            <div>
              <div className="text-[22px] font-bold text-[#141311]">{agent.deals}</div>
              <div className="text-[12px] text-[#78736D]">Closed Deals</div>
            </div>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onBookConsultation(agent.name)}
            className="inline-flex items-center gap-2 bg-[#141311] hover:bg-[#D96B27] text-white font-semibold text-[13.5px] px-6 py-3 rounded-full transition-colors cursor-pointer"
          >
            Connect with {agent.name.split(' ')[0]}
            <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

export function AgentsSection({ agents = AGENTS, onBookConsultation, footer }: AgentsSectionProps) {
  const timelineRef = useRef<HTMLElement>(null);
  const stackContainerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: timelineProgress } = useScroll({
    target: timelineRef,
    offset: ['start 85%', 'end 60%'],
  });
  const pathLength = useTransform(timelineProgress, [0, 1], [0.08, 1]);

  const { scrollYProgress: stackProgress } = useScroll({
    target: stackContainerRef,
    offset: ['start start', 'end end'],
  });

  return (
    <>
      {/* Elevated Curved Timeline — How It Works (No black box, rich card depth) */}
      <section
        id="acquisition-flow"
        ref={timelineRef}
        className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-16 sm:py-24 border-t border-[#E8E4DE]"
      >
        <div className="max-w-[1680px] mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
            <div>
              <MaskedLine delay={0.04}>
                <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#78736D]">
                  <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                  Acquisition Flow
                </span>
              </MaskedLine>
              <h2 className="mt-2.5 text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.03em] text-[#141311]">
                <MaskedLine delay={0.12}>
                  <span className="font-bold">From first viewing</span>{' '}
                  <span className="font-light text-[#78736D]">to private closing</span>
                </MaskedLine>
              </h2>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onBookConsultation()}
              className="self-start lg:self-auto inline-flex items-center gap-2 bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] px-6 py-3.5 rounded-full shadow-[0_12px_28px_-8px_rgba(217,107,39,0.45)] transition-colors cursor-pointer"
            >
              Schedule a private tour
              <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
            </motion.button>
          </div>

          {/* Layered Curved SVG Timeline + Elevated White Depth Cards */}
          <div className="relative">
            <svg
              viewBox="0 0 1200 170"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="hidden lg:block w-full h-[130px] pointer-events-none mb-2"
            >
              {/* Soft shadow/track path */}
              <path
                d="M 100 120 C 300 20, 440 155, 600 82 C 760 10, 900 150, 1100 62"
                stroke="#E5DFD5"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Animated Terracotta Scroll-Drawn Curve */}
              <motion.path
                d="M 100 120 C 300 20, 440 155, 600 82 C 760 10, 900 150, 1100 62"
                stroke="#D96B27"
                strokeWidth="4"
                strokeLinecap="round"
                style={{ pathLength }}
              />
              {/* Elevated Outer Rings + Terracotta Cores */}
              {[
                { cx: 100, cy: 120 },
                { cx: 600, cy: 82 },
                { cx: 1100, cy: 62 },
              ].map((pt) => (
                <g key={pt.cx}>
                  <circle cx={pt.cx} cy={pt.cy} r="13" fill="#FFFFFF" stroke="#E8E4DE" strokeWidth="2" />
                  <circle cx={pt.cx} cy={pt.cy} r="6" fill="#D96B27" />
                </g>
              ))}
            </svg>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 xl:gap-10 relative">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const verticalOffset =
                  idx === 1 ? 'lg:mt-7' : idx === 2 ? 'lg:-mt-2' : 'lg:mt-0';

                return (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, y: 48, scale: 0.95 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.8,
                      delay: idx * 0.12,
                      ease: EXPO_EASE,
                    }}
                    className={`rounded-[28px] bg-white border border-[#E8E4DE] p-7 sm:p-8 smooth-corner shadow-[0_22px_50px_-18px_rgba(20,19,17,0.1)] hover:shadow-[0_28px_60px_-18px_rgba(20,19,17,0.16)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between ${verticalOffset}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-12 h-12 rounded-2xl bg-[#FBF3EE] border border-[#F3DFD2] flex items-center justify-center text-[#D96B27]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#D96B27] bg-[#FBF3EE] px-3 py-1 rounded-full tabular-nums">
                        Step {step.number}
                      </span>
                    </div>

                    <div className="mt-7">
                      <h3 className="text-[20px] font-bold tracking-[-0.015em] text-[#141311]">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#78736D]">
                        {step.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Advisory Team — Scroll-Driven Stacking Cards */}
      <section
        id="agents-section"
        className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 pt-10 pb-0 border-t border-[#E8E4DE]"
      >
        <div className="max-w-[1680px] mx-auto">
          {/* Balanced Full-Viewport Sticky Stage: equal breathing room top, middle, and bottom */}
          <div id="advisory-stack" ref={stackContainerRef} className="relative h-[175vh]">
            <div className="sticky top-0 min-h-[100svh] flex flex-col justify-between pt-10 sm:pt-14 pb-20">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <MaskedLine delay={0.04}>
                    <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#78736D]">
                      <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                      Advisory Team
                    </span>
                  </MaskedLine>
                  <h2 className="mt-2 text-[30px] sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-[#141311]">
                    <MaskedLine delay={0.12}>
                      <span className="font-bold">Principal</span>{' '}
                      <span className="font-light text-[#78736D]">advisors</span>
                    </MaskedLine>
                  </h2>
                </div>
                <p className="text-[14px] text-[#78736D] max-w-sm">
                  Scroll through our managing partners—each specializing in distinct architectural markets.
                </p>
              </div>

              <div className="relative overflow-hidden my-auto py-6">
                {agents.map((agent, idx) => (
                  <StackedAgentCard
                    key={agent.id}
                    agent={agent}
                    index={idx}
                    total={agents.length}
                    progress={stackProgress}
                    onBookConsultation={onBookConsultation}
                  />
                ))}
              </div>

              {footer && <div>{footer}</div>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
