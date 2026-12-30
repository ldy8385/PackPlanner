/** 장비 그림. 좌표는 그림마다 정한 가로세로 안에서 잰다. */
export interface ArtPart {
  d?: string;
  rect?: [x: number, y: number, width: number, height: number, radius: number];
  circle?: [x: number, y: number, radius: number];
  fill: string;
  stroke?: string;
  strokeWidth?: number;
}

export interface Art {
  width: number;
  height: number;
  parts: ArtPart[];
}

const tent: Art = {
  width: 300,
  height: 200,
  parts: [
    { d: 'M150 14 292 188H8z', fill: '#F59E0B' },
    { d: 'M150 14 292 188H222z', fill: '#B45309' },
    { d: 'M150 14 196 188H90z', fill: '#1E1B4B' },
    { d: 'M150 14 90 188 L122 188 Q150 120 150 14z', fill: '#FCD34D' },
    { d: 'M150 14 142 4M150 14l8-10', fill: 'none', stroke: '#F5F3FF', strokeWidth: 6 },
    { d: 'M4 188h292', fill: 'none', stroke: '#F5F3FF', strokeWidth: 6 },
  ],
};

const pack: Art = {
  width: 210,
  height: 280,
  parts: [
    { d: 'M80 26v-8a25 14 0 0 1 50 0v8', fill: 'none', stroke: '#1E1B4B', strokeWidth: 10 },
    { rect: [10, 120, 34, 110, 16], fill: '#065F46' },
    { rect: [166, 120, 34, 110, 16], fill: '#065F46' },
    { rect: [28, 34, 154, 236, 34], fill: '#10B981' },
    { d: 'M28 96V64a38 38 0 0 1 38-38h78a38 38 0 0 1 38 38v32a14 14 0 0 1-14 14H42a14 14 0 0 1-14-14z', fill: '#065F46' },
    { rect: [48, 166, 114, 84, 18], fill: '#065F46' },
    { rect: [48, 186, 114, 8, 0], fill: '#10B981' },
    { rect: [64, 92, 12, 66, 4], fill: '#FCD34D' },
    { rect: [134, 92, 12, 66, 4], fill: '#FCD34D' },
  ],
};

const sbag: Art = {
  width: 150,
  height: 310,
  parts: [
    { d: 'M75 5c44 0 62 32 62 72 0 60-10 130-20 190-4 26-20 38-42 38s-38-12-42-38C23 207 13 137 13 77 13 37 31 5 75 5z', fill: '#A5B4FC' },
    { d: 'M75 24c26 0 40 20 40 44s-16 42-40 42-40-18-40-42 14-44 40-44z', fill: '#1E1B4B' },
    { d: 'M75 44c18 0 28 12 28 28s-12 30-28 30-28-14-28-30 10-28 28-28z', fill: '#C7D2FE' },
    { d: 'M26 140q49 16 98 0', fill: 'none', stroke: '#F5F3FF', strokeWidth: 6 },
    { d: 'M29 176q46 16 92 0', fill: 'none', stroke: '#F5F3FF', strokeWidth: 6 },
    { d: 'M32 212q43 16 86 0', fill: 'none', stroke: '#F5F3FF', strokeWidth: 6 },
    { d: 'M35 248q40 16 80 0', fill: 'none', stroke: '#F5F3FF', strokeWidth: 6 },
  ],
};

const chair: Art = {
  width: 230,
  height: 220,
  parts: [
    { d: 'M52 200 172 96M178 200 58 96', fill: 'none', stroke: '#1E1B4B', strokeWidth: 12 },
    { d: 'M40 18 58 110M190 18 172 110', fill: 'none', stroke: '#1E1B4B', strokeWidth: 12 },
    { d: 'M36 14h158l-22 104q-4 26-30 26H88q-26 0-30-26z', fill: '#10B981' },
    { d: 'M36 14h158l-6 26H42z', fill: '#065F46' },
  ],
};

const pot: Art = {
  width: 250,
  height: 180,
  parts: [
    { rect: [166, 76, 80, 24, 12], fill: '#1E1B4B' },
    { circle: [92, 88, 86], fill: '#C7D2FE' },
    { circle: [92, 88, 70], fill: '#94A3B8' },
    { circle: [92, 88, 58], fill: '#F5F3FF' },
    { d: 'M58 66q14-22 40-22', fill: 'none', stroke: '#C7D2FE', strokeWidth: 8 },
  ],
};

const mat: Art = {
  width: 130,
  height: 300,
  parts: [
    { rect: [5, 5, 120, 290, 28], fill: '#FCD34D' },
    { d: 'M20 45h90', fill: 'none', stroke: '#F59E0B', strokeWidth: 7 },
    { d: 'M20 85h90', fill: 'none', stroke: '#F59E0B', strokeWidth: 7 },
    { d: 'M20 125h90', fill: 'none', stroke: '#F59E0B', strokeWidth: 7 },
    { d: 'M20 165h90', fill: 'none', stroke: '#F59E0B', strokeWidth: 7 },
    { d: 'M20 205h90', fill: 'none', stroke: '#F59E0B', strokeWidth: 7 },
    { d: 'M20 245h90', fill: 'none', stroke: '#F59E0B', strokeWidth: 7 },
    { rect: [56, 286, 18, 12, 4], fill: '#1E1B4B' },
  ],
};

const pole: Art = {
  width: 60,
  height: 420,
  parts: [
    { rect: [18, 4, 24, 92, 12], fill: '#1E1B4B' },
    { d: 'M22 78q-22 30 2 46', fill: 'none', stroke: '#FCD34D', strokeWidth: 7 },
    { rect: [24, 96, 12, 120, 2], fill: '#F59E0B' },
    { rect: [20, 206, 20, 22, 5], fill: '#1E1B4B' },
    { rect: [26, 228, 8, 150, 2], fill: '#F5F3FF' },
    { rect: [12, 366, 36, 9, 4], fill: '#1E1B4B' },
    { d: 'M26 375h8l-4 40z', fill: '#94A3B8' },
  ],
};

const down: Art = {
  width: 220,
  height: 210,
  parts: [
    { d: 'M62 14 22 44 2 150q18 14 38 8l14-52v92q56 14 112 0v-92l14 52q20 6 38-8L198 44 158 14z', fill: '#F59E0B' },
    { d: 'M78 10h64l-8 30H86z', fill: '#B45309' },
    { d: 'M110 40v158', fill: 'none', stroke: '#1E1B4B', strokeWidth: 6 },
    { d: 'M56 82q54 14 108 0M56 122q54 14 108 0M56 162q54 14 108 0', fill: 'none', stroke: '#B45309', strokeWidth: 5 },
  ],
};

const batt: Art = {
  width: 110,
  height: 170,
  parts: [
    { rect: [8, 8, 94, 154, 20], fill: '#1E1B4B' },
    { rect: [28, 30, 54, 10, 5], fill: '#10B981' },
    { rect: [28, 48, 54, 10, 5], fill: '#10B981' },
    { rect: [28, 66, 54, 10, 5], fill: '#10B981' },
    { rect: [28, 84, 54, 10, 5], fill: '#3730A3' },
    { rect: [42, 136, 26, 12, 4], fill: '#94A3B8' },
  ],
};

const lantern: Art = {
  width: 130,
  height: 220,
  parts: [
    { d: 'M35 62V44a30 34 0 0 1 60 0v18', fill: 'none', stroke: '#1E1B4B', strokeWidth: 9 },
    { rect: [27, 58, 76, 24, 8], fill: '#1E1B4B' },
    { rect: [33, 82, 64, 84, 6], fill: '#FCD34D' },
    { rect: [56, 96, 18, 56, 9], fill: '#F5F3FF' },
    { rect: [40, 82, 8, 84, 0], fill: '#1E1B4B' },
    { rect: [82, 82, 8, 84, 0], fill: '#1E1B4B' },
    { rect: [21, 164, 88, 48, 12], fill: '#10B981' },
    { rect: [54, 182, 22, 12, 6], fill: '#1E1B4B' },
  ],
};

const mug: Art = {
  width: 160,
  height: 130,
  parts: [
    { d: 'M112 40h16a24 24 0 0 1 0 50h-16', fill: 'none', stroke: '#F5F3FF', strokeWidth: 14 },
    { d: 'M12 14h106v82q0 26-26 26H38q-26 0-26-26z', fill: '#F5F3FF' },
    { rect: [12, 30, 106, 14, 0], fill: '#10B981' },
  ],
};

const bottle: Art = {
  width: 90,
  height: 250,
  parts: [
    { rect: [28, 4, 34, 30, 8], fill: '#1E1B4B' },
    { d: 'M30 34h30q24 14 24 44v144q0 22-22 22H28q-22 0-22-22V78q0-30 24-44z', fill: '#A5B4FC' },
    { rect: [6, 118, 78, 60, 0], fill: '#F5F3FF' },
    { d: 'M22 140h46M22 156h28', fill: 'none', stroke: '#A5B4FC', strokeWidth: 7 },
  ],
};

const pillow: Art = {
  width: 210,
  height: 140,
  parts: [
    { d: 'M22 18q83 14 166 0 18 0 16 22-8 30 0 62 2 20-16 20-83-14-166 0-18 0-16-20 8-32 0-62-2-22 16-22z', fill: '#C7D2FE' },
    { d: 'M52 48q53 8 106 0M52 92q53-8 106 0', fill: 'none', stroke: '#A5B4FC', strokeWidth: 7 },
  ],
};

const table: Art = {
  width: 270,
  height: 150,
  parts: [
    { d: 'M52 58 218 140M218 58 52 140', fill: 'none', stroke: '#1E1B4B', strokeWidth: 11 },
    { rect: [6, 24, 258, 36, 8], fill: '#FCD34D' },
    { rect: [56, 24, 6, 36, 0], fill: '#F59E0B' },
    { rect: [108, 24, 6, 36, 0], fill: '#F59E0B' },
    { rect: [160, 24, 6, 36, 0], fill: '#F59E0B' },
    { rect: [212, 24, 6, 36, 0], fill: '#F59E0B' },
  ],
};

const burner: Art = {
  width: 150,
  height: 210,
  parts: [
    { d: 'M34 34h82M46 34v20M104 34v20M75 34v20', fill: 'none', stroke: '#F5F3FF', strokeWidth: 9 },
    { rect: [50, 50, 50, 16, 6], fill: '#94A3B8' },
    { rect: [64, 64, 22, 26, 4], fill: '#94A3B8' },
    { d: 'M88 78h34', fill: 'none', stroke: '#94A3B8', strokeWidth: 8 },
    { rect: [118, 68, 14, 20, 5], fill: '#FCD34D' },
    { d: 'M22 122q0-34 34-34h38q34 0 34 34v64q0 18-18 18H40q-18 0-18-18z', fill: '#F59E0B' },
    { rect: [22, 132, 106, 40, 0], fill: '#F5F3FF' },
    { d: 'M75 136c12 12 14 18 14 22a14 12 0 0 1-28 0c0-6 6-8 8-13 3 2 5 3 6-9z', fill: '#B45309' },
  ],
};

const gas: Art = {
  width: 130,
  height: 170,
  parts: [
    { rect: [48, 6, 34, 26, 6], fill: '#94A3B8' },
    { d: 'M8 74q0-42 42-42h30q42 0 42 42v74q0 16-16 16H24q-16 0-16-16z', fill: '#B45309' },
    { rect: [8, 84, 114, 40, 0], fill: '#F5F3FF' },
    { d: 'M65 86c10 11 12 16 12 20a12 11 0 0 1-24 0c0-6 5-7 7-12 2 2 4 2 5-8z', fill: '#F59E0B' },
  ],
};

const head: Art = {
  width: 190,
  height: 130,
  parts: [
    { d: 'M14 60Q95-24 176 60', fill: 'none', stroke: '#1E1B4B', strokeWidth: 16 },
    { rect: [52, 38, 86, 72, 18], fill: '#F59E0B' },
    { circle: [95, 74, 26], fill: '#F5F3FF' },
    { circle: [95, 74, 14], fill: '#FCD34D' },
  ],
};

export const gearArt = { tent, pack, sbag, chair, pot, mat, pole, down, batt, lantern, mug, bottle, pillow, table, burner, gas, head };

export type ArtName = keyof typeof gearArt;
