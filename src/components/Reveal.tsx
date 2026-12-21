import { useEffect, useRef, type ReactNode } from "react";
import { motion, useAnimationControls, useInView } from "framer-motion";

/**
 * Scroll reveal that works both ways: scrolling down, blocks rise in from below;
 * scrolling back up, they drop in from above. Replays every time a block re-enters the screen.
 */
export function useReveal(delay = 0) {
  const ref = useRef<HTMLElement | null>(null);
  const controls = useAnimationControls();
  const inView = useInView(ref, { amount: 0.08 });
  useEffect(() => {
    if (inView) {
      void controls.start({ opacity: 1, y: 0, transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] } });
    } else {
      // Park it on the side it will return from: above if it left through the top, below otherwise.
      const top = ref.current?.getBoundingClientRect().top ?? 1;
      controls.set({ opacity: 0, y: top < 0 ? -44 : 44 });
    }
  }, [inView, controls, delay]);
  return { ref, controls };
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const { ref, controls } = useReveal(delay);
  return (
    <motion.div ref={ref as React.RefObject<HTMLDivElement>} initial={{ opacity: 0, y: 44 }} animate={controls} className={className}>
      {children}
    </motion.div>
  );
}
