import type { Grade } from '../lib/analysis';

export const c = {
  bg: '#0D181E', card: '#15242C', raised: '#1E323C', line: '#2A414C',
  text: '#EAF2F4', muted: '#9DB2BB', ice: '#86D0EE', onIce: '#06202C',
  red: '#FF8A7A', win: '#7FD6A0', warn: '#F0C46C',
};
export const gradeColor: Record<Grade, string> = {
  'A+': '#7FD6A0', A: '#7FD6A0', B: '#86D0EE', C: '#F0C46C', D: '#FFA873', F: '#FF8A7A', '–': '#9DB2BB',
};
