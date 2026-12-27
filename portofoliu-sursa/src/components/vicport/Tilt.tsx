import { motion, useSpring } from "motion/react";
import type { ReactNode, PointerEvent } from "react";
import { useEffects3D } from "@/lib/vicport";

interface TiltProps {
  children: ReactNode;
  className?: string;
  max?: number;
}

// Pointer-driven 3D tilt. With "Efecte 3D" off it renders a plain, still wrapper.
export function Tilt({ children, className, max = 8 }: TiltProps) {
  const fx = useEffects3D();
  const rx = useSpring(0, { stiffness: 200, damping: 15 });
  const ry = useSpring(0, { stiffness: 200, damping: 15 });

  if (!fx) return <div className={className}>{children}</div>;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * max * 2);
    rx.set(-py * max * 2);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}
