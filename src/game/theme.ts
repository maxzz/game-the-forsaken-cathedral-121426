/** Shared colours and type for the lantern-and-stone UI. */
export const COLORS = {
  gold: 0xe8b64c,
  goldDim: 0x8a6a35,
  parchment: 0xf3e2b3,
  parchmentDim: 0xcbb27f,
  ember: 0xff8a3c,
  turquoise: 0x2fd4c4,
  crimson: 0xd64545,
  blood: 0xb02a2a,
  violet: 0x9b59d6,
  panelDark: 0x17100a,
  panelEdge: 0x5a421f,
  obsidian: 0x241d26,
  wardenAmber: 0xf0a030,
  heal: 0x7fe08a,
  white: 0xffffff,
} as const;

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'Georgia, "Times New Roman", serif';

export function hex(css: string): number {
  return parseInt(css.replace('#', ''), 16);
}
