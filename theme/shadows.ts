export const shadows = {
  subtle:
    '0px 2px 4px rgba(26, 21, 16, 0.04), 0px 8px 24px rgba(255, 138, 61, 0.08)',
  soft:
    '0px 4px 8px rgba(26, 21, 16, 0.06), 0px 20px 44px rgba(255, 138, 61, 0.12)',
  raised:
    '0px 8px 16px rgba(26, 21, 16, 0.08), 0px 36px 72px rgba(255, 138, 61, 0.18)',
  overlay:
    '0px 12px 24px rgba(26, 21, 16, 0.14), 0px 56px 96px rgba(26, 21, 16, 0.18), 0px 2px 8px rgba(26, 21, 16, 0.06)',
  chrome:
    '0px -4px 24px rgba(26, 21, 16, 0.18), 0px -1px 0px rgba(255, 251, 242, 0.06)',
} as const;

export type ShadowScale = keyof typeof shadows;
