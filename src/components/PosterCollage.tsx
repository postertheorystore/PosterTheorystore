import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  motion,
  animate,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  useTransform,
} from "motion/react";
import type { PanInfo, MotionValue } from "motion/react";
import Poster from "./Poster";
import type { PosterImage } from "./types/poster";

interface PosterCollageProps {
  images: PosterImage[];
  posterCount?: number;
}

interface Layout {
  /** 0..1 position inside the *allowed* area (so it can never leave the table) */
  fx: number;
  fy: number;
  /** relative size multiplier */
  scale: number;
  rotate: number;
  isCenter?: boolean;
  /** where the poster is "thrown in" from, as a fraction of the table size */
  introX: number;
  introY: number;
}

interface Size {
  w: number;
  h: number;
}

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const ASPECT = 210 / 297; // A-series width / height
const EDGE_PAD = 16; // breathing room so shadows/tilt never touch the edge

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const seededRandom = (seed: number) => {
  const x = Math.sin(seed * 9999) * 10000;
  return x - Math.floor(x);
};

// Low-discrepancy sequence: spreads posters evenly over the table
// (no big gaps, no heavy clumps) and is fully deterministic.
const halton = (index: number, base: number) => {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const createLayout = (index: number): Layout => {
  if (index === 0) {
    return {
      fx: 0.5,
      fy: 0.5,
      scale: 1.35,
      rotate: -2,
      isCenter: true,
      introX: 0,
      introY: -0.4,
    };
  }

  return {
    fx: halton(index + 1, 2),
    fy: halton(index + 1, 3),
    scale: 0.7 + seededRandom(index + 130) * 0.35,
    rotate: -16 + seededRandom(index + 40) * 32,
    introX: (seededRandom(index + 7) - 0.5) * 0.9,
    introY: (seededRandom(index + 19) - 0.5) * 0.9,
  };
};

/**
 * Exact number of posters. Missing ones are filled with a
 * deterministic (seeded) pick so re-renders never reshuffle.
 */
const buildPosterCollection = (
  images: PosterImage[],
  count: number
): PosterImage[] => {
  if (!images.length || count <= 0) return [];

  const result = images.slice(0, count);

  let i = 0;
  while (result.length < count) {
    const pick = Math.floor(seededRandom(i + 500) * images.length);
    result.push(images[pick]);
    i++;
  }

  return result;
};

/** Observes the collage container so the layout follows every resize. */
const useElementSize = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = (w: number, h: number) =>
      setSize((s) =>
        Math.abs(s.w - w) < 1 && Math.abs(s.h - h) < 1 ? s : { w, h }
      );

    const rect = el.getBoundingClientRect();
    update(rect.width, rect.height);

    const ro = new ResizeObserver(([entry]) => {
      update(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, size] as const;
};

/* ------------------------------------------------------------------ */
/* a single poster lying on the table                                  */
/* ------------------------------------------------------------------ */

interface PosterPieceProps {
  image: PosterImage;
  layout: Layout;
  index: number;
  size: Size;
  zIndex: number;
  onPick: (index: number) => void;
  /** cursor position relative to the table */
  mx: MotionValue<number>;
  my: MotionValue<number>;
  /** 0..1, eases in when the cursor is over the table */
  active: MotionValue<number>;
}

const PosterPiece: React.FC<PosterPieceProps> = ({
  image,
  layout,
  index,
  size,
  zIndex,
  onPick,
  mx,
  my,
  active,
}) => {
  /*
   * Poster size comes from BOTH width and height of the table,
   * so it shrinks gracefully on any screen shape.
   */
  const h = Math.min(size.h * 0.28, size.w * 0.4) * layout.scale;
  const w = h * ASPECT;

  /*
   * Bounding box of the rotated poster -> the area its centre may
   * move in without ANY part of it leaving the table.
   */
  const bounds = useMemo<Bounds>(() => {
    const rad = (layout.rotate * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const halfW = (w * cos + h * sin) / 2;
    const halfH = (w * sin + h * cos) / 2;

    let minX = EDGE_PAD + halfW - w / 2;
    let maxX = size.w - EDGE_PAD - halfW - w / 2;
    let minY = EDGE_PAD + halfH - h / 2;
    let maxY = size.h - EDGE_PAD - halfH - h / 2;

    // table smaller than the poster: just centre it
    if (maxX < minX) minX = maxX = (minX + maxX) / 2;
    if (maxY < minY) minY = maxY = (minY + maxY) / 2;

    return { minX, maxX, minY, maxY };
  }, [w, h, layout.rotate, size.w, size.h]);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // little tilt while sliding, like paper dragged over a table
  const tilt = useSpring(0, { stiffness: 180, damping: 14 });

  /*
   * Hover "wind": posters near the cursor slide away and
   * twist a little, then spring back when the cursor leaves.
   * The push lives on an outer wrapper, so it never fights
   * with dragging or with the resting position.
   */
  const dragging = useMotionValue(0);
  const geo = useRef({ w, h, bounds, isCenter: !!layout.isCenter });
  geo.current = { w, h, bounds, isCenter: !!layout.isCenter };

  const push = useTransform(
    [mx, my, x, y, active, dragging],
    (latest) => {
      const [cursorX, cursorY, px, py, act, drag] = latest as number[];
      const g = geo.current;
      const dx = px + g.w / 2 - cursorX;
      const dy = py + g.h / 2 - cursorY;
      const dist = Math.max(Math.hypot(dx, dy), 1);
      const radius = 260;
      const influence = Math.pow(Math.max(0, 1 - dist / radius), 1.5);
      const k = influence * act * (1 - drag);
      const strength = g.isCenter ? 16 : 34;

      // never push a poster past the table edge
      const pushX = clamp(
        (dx / dist) * k * strength,
        g.bounds.minX - px,
        g.bounds.maxX - px
      );
      const pushY = clamp(
        (dy / dist) * k * strength,
        g.bounds.minY - py,
        g.bounds.maxY - py
      );
      const pushR = (dx / dist) * k * 6;
      return [pushX, pushY, pushR];
    }
  );

  const spring = { stiffness: 140, damping: 16, mass: 0.7 };
  const pushX = useSpring(useTransform(push, (v) => v[0]), spring);
  const pushY = useSpring(useTransform(push, (v) => v[1]), spring);
  const pushR = useSpring(useTransform(push, (v) => v[2]), spring);

  const rotate = useTransform(
    [tilt, pushR],
    ([t, r]) => layout.rotate + (t as number) + (r as number)
  );

  const placed = useRef(false);
  const prevBounds = useRef<Bounds>(bounds);
  const controls = useRef<Array<{ stop: () => void }>>([]);

  /*
   * On every resize: keep the poster at the same *relative* spot
   * (wherever the user dropped it) inside the new allowed area.
   * Nothing can end up clipped.
   */
  useEffect(() => {
    if (!placed.current) return;
    controls.current.forEach((c) => c.stop());

    const p = prevBounds.current;
    const rx = p.maxX - p.minX;
    const ry = p.maxY - p.minY;
    const fx = rx > 0 ? clamp((x.get() - p.minX) / rx, 0, 1) : 0.5;
    const fy = ry > 0 ? clamp((y.get() - p.minY) / ry, 0, 1) : 0.5;

    x.set(bounds.minX + fx * (bounds.maxX - bounds.minX));
    y.set(bounds.minY + fy * (bounds.maxY - bounds.minY));
    prevBounds.current = bounds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds]);

  /*
   * Intro: posters are tossed onto the table and slide to rest.
   */
  useEffect(() => {
    const tx = bounds.minX + layout.fx * (bounds.maxX - bounds.minX);
    const ty = bounds.minY + layout.fy * (bounds.maxY - bounds.minY);

    placed.current = true;
    prevBounds.current = bounds;

    x.set(tx + layout.introX * size.w);
    y.set(ty + layout.introY * size.h);

    const delay = Math.min(index * 0.03, 1);
    const spring = {
      type: "spring" as const,
      stiffness: 70,
      damping: 16,
      delay,
    };
    controls.current = [animate(x, tx, spring), animate(y, ty, spring)];

    return () => {
      controls.current.forEach((c) => c.stop());
      placed.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDrag = useCallback(
    (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
      tilt.set(clamp(info.velocity.x / 150, -5, 5));
    },
    [tilt]
  );

  return (
    <motion.div
      className="absolute left-0 top-0"
      style={{ x: pushX, y: pushY, zIndex }}
    >
    <motion.div
      className="absolute cursor-grab touch-none select-none active:cursor-grabbing"
      style={{
        left: 0,
        top: 0,
        width: w,
        height: h,
        x,
        y,
        rotate,
      }}
      initial={{
        opacity: 0,
        scale: 1.25,
        boxShadow: "20px 30px 50px rgba(0,0,0,0.0)",
      }}
      animate={{
        opacity: 1,
        scale: 1,
        boxShadow:
          "6px 10px 18px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.06)",
      }}
      transition={{
        opacity: { duration: 0.35, delay: Math.min(index * 0.03, 1) },
        scale: {
          type: "spring",
          stiffness: 140,
          damping: 14,
          delay: Math.min(index * 0.03, 1),
        },
      }}
      /* lift the sheet off the table while it is held */
      whileHover={{ scale: 1.02 }}
      whileDrag={{
        scale: 1.07,
        boxShadow:
          "22px 34px 50px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.12)",
      }}
      /* drag + slide with friction, can never leave the table */
      drag
      dragConstraints={{
        left: bounds.minX,
        right: bounds.maxX,
        top: bounds.minY,
        bottom: bounds.maxY,
      }}
      dragElastic={0.08}
      dragMomentum
      dragTransition={{
        power: 0.22,
        timeConstant: 260,
        bounceStiffness: 400,
        bounceDamping: 30,
      }}
      onPointerDown={() => onPick(index)}
      onDrag={handleDrag}
      onDragEnd={() => {
        tilt.set(0);
        dragging.set(0);
      }}
      onDragStart={(e) => {
        e.preventDefault();
        dragging.set(1);
      }}
    >
      <div className="relative h-full w-full overflow-hidden border border-black/20 bg-white">
        <div className="pointer-events-none h-full w-full">
          <Poster image={image} className="h-full w-full object-cover" />
        </div>

        {/* paper edge */}
        <div className="pointer-events-none absolute inset-0 border border-white/30" />

        {/* glossy sheen on the paper */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/25 mix-blend-soft-light" />
      </div>
    </motion.div>
    </motion.div>
  );
};

/* ------------------------------------------------------------------ */
/* the collage                                                         */
/* ------------------------------------------------------------------ */

const PosterCollage: React.FC<PosterCollageProps> = ({
  images,
  posterCount = 40,
}) => {
  const [containerRef, size] = useElementSize<HTMLDivElement>();

  const collageImages = useMemo(
    () => buildPosterCollection(images, posterCount),
    [images, posterCount]
  );

  const layouts = useMemo(
    () => collageImages.map((_, i) => createLayout(i)),
    [collageImages]
  );

  /*
   * Stacking order. Touching a poster brings it to the top,
   * exactly like picking a sheet up from a pile.
   * Initially: the hero (index 0) is on top.
   */
  const count = collageImages.length;
  const [stack, setStack] = useState<number[]>([]);

  useEffect(() => {
    setStack([
      ...Array.from({ length: Math.max(count - 1, 0) }, (_, i) => i + 1),
      ...(count ? [0] : []),
    ]);
  }, [count]);

  const bringToFront = useCallback((index: number) => {
    setStack((prev) =>
      prev[prev.length - 1] === index
        ? prev
        : [...prev.filter((v) => v !== index), index]
    );
  }, []);

  const zIndexes = useMemo(() => {
    const map: number[] = [];
    stack.forEach((posterIndex, order) => {
      map[posterIndex] = order + 1;
    });
    return map;
  }, [stack]);

  /*
   * Soft spotlight that follows the cursor over the table.
   */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const [hovered, setHovered] = useState(false);
  const active = useSpring(0, { stiffness: 120, damping: 20 });
  useEffect(() => {
    active.set(hovered ? 1 : 0);
  }, [hovered, active]);
  const spotlight = useMotionTemplate`radial-gradient(circle 320px at ${mx}px ${my}px, rgba(255,255,255,0.14), transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - rect.left);
    my.set(e.clientY - rect.top);
  };

  const ready = size.w > 0 && size.h > 0 && count > 0;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {/* Table: faint centre glow so posters feel lit from above */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06),transparent_65%)]" />

      {/* Posters */}
      {ready &&
        collageImages.map((image, index) => (
          <PosterPiece
            key={`${image.ref ?? image.url}-${index}`}
            image={image}
            layout={layouts[index]}
            index={index}
            size={size}
            zIndex={zIndexes[index] ?? index + 1}
            onPick={bringToFront}
            mx={mx}
            my={my}
            active={active}
          />
        ))}

      {/* Cursor spotlight (always above the posters, never blocks drag) */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ background: spotlight, zIndex: 1000 }}
        animate={{ opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.4 }}
      />

      {/* Soft edge vignette so the collage melts into the page */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          zIndex: 1001,
          background:
            "radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </div>
  );
};

export default PosterCollage;