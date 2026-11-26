import type { StatusMachine } from '../core/types';
import { OAK_BISTRO_STATUS_MACHINE } from '../core/statusMachine';

export const FLOORPLAN_TOKENS = {
  canvasBg: 'var(--pc-bg-canvas)',
  surfaceBg: 'var(--pc-bg-surface)',
  subtleBg: 'var(--pc-bg-subtle)',
  border: 'var(--pc-border)',
  borderStrong: 'var(--pc-border-strong)',
  textPrimary: 'var(--pc-text-primary)',
  textSecondary: 'var(--pc-text-secondary)',
  textMuted: 'var(--pc-text-muted)',
  accent: 'var(--pc-accent)',
  accentFg: 'var(--pc-accent-fg)',
  accentSoft: 'var(--pc-accent-soft)',
  radiusMd: 'var(--m3e-shape-md)',
  radiusSm: 'var(--m3e-shape-sm)',
} as const;

export function resolveStatusFill(
  status: string | undefined,
  machine: StatusMachine = OAK_BISTRO_STATUS_MACHINE,
  overrides?: Readonly<Record<string, string>>,
): string {
  if (!status) {
    return FLOORPLAN_TOKENS.surfaceBg;
  }
  const token = overrides?.[status] ?? machine.tokenMap[status];
  return token ? `var(${token})` : FLOORPLAN_TOKENS.surfaceBg;
}
