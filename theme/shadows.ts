export const shadows = {
  subtle: '0 1px 2px rgba(28, 20, 8, 0.04)',
  soft: '0 2px 6px rgba(28, 20, 8, 0.07)',
  raised: '0 6px 20px rgba(28, 20, 8, 0.10)',
  overlay: '0 12px 32px rgba(28, 20, 8, 0.16)',
} as const;

export type ShadowKey = keyof typeof shadows;
