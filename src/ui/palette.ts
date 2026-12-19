/** Blue, orange and white. Plain data, so tests can check that text stays readable in both modes. */
export interface Palette {
  dark: boolean;
  bg: string; card: string; raised: string; line: string;
  /** Outlines that show something can be tapped or typed in. */
  edge: string;
  text: string; muted: string;
  /** Links and secondary buttons. */
  accent: string;
  /** Filled shapes with white on them: won pucks, crests. */
  fill: string;
  orange: string; onOrange: string;
  danger: string; notice: string;
  /** The header, behind white text. */
  band: string;
}

export const light: Palette = {
  dark: false, bg: '#EEF4FA', card: '#FFFFFF', raised: '#DFE9F5', line: '#CBD8E8', edge: '#7389AC',
  text: '#0B2350', muted: '#4A5F84', accent: '#1B4DA6', fill: '#1B4DA6', orange: '#F58220', onOrange: '#0B2350',
  danger: '#B3261E', notice: '#8F4300', band: '#0D2C6B',
};
export const dark: Palette = {
  dark: true, bg: '#071330', card: '#10224A', raised: '#1B3467', line: '#26407A', edge: '#5F7DB5',
  text: '#EEF4FC', muted: '#A3B7D8', accent: '#8FBAFF', fill: '#2F63C4', orange: '#FF9138', onOrange: '#0B2350',
  danger: '#FF9A8F', notice: '#FFB870', band: '#0D2355',
};

/** The scoreboard hangs above the ice and looks the same in both modes. */
export const board = { bg: '#050D22', edge: '#2A4580', button: '#1B3467', text: '#DCE8FA', lit: '#FF9A3D', unlit: '#152449' };
export const white = '#FFFFFF';

/** For titles, club names and big numbers. Android needs this without a fontWeight. */
export const display = 'BigShoulders_800ExtraBold';
