export const motion = {
  fast: 150,
  base: 250,
  slow: 400,
  imageTransition: 200,
  heroTransition: 300,
} as const;

export type MotionKey = keyof typeof motion;
