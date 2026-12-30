import { GearCategory, Plan, PlanItem } from '../../types';
import { formatWeight } from '../../utils/gearHierarchy';
import { ArtName, gearArt } from './gearArt';

export const SCENE_WIDTH = 1080;
/** 인스타 피드 비율(4:5). 장비가 많아 이름이 안 들어갈 때만 이보다 길어진다. */
const MIN_HEIGHT = 1350;
const MAX_HEIGHT = 3600;

const MARGIN = 44;
const BODY_TOP = 250;
/** 몸통 아래에 남기는 자리 */
const FOOT = 98;
/** 칸 하나에 이름과 무게가 다 들어가는 넓이 */
const CELL_AREA = 34000;
const MIN_FONT = 22;
const MIN_TILE_FONT = 20;

export type Shape =
  | { kind: 'path'; d: string; fill: string; stroke?: string; strokeWidth?: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; radius: number; fill: string }
  | {
      kind: 'text';
      x: number;
      /** 글자의 밑줄 자리 */
      y: number;
      text: string;
      size: number;
      fill: string;
      /** 제목 글꼴로 쓴다 */
      display?: boolean;
      bold?: boolean;
      /** 글자 둘레에 두르는 색 */
      outline?: string;
      anchor?: 'middle' | 'end';
      /** 무게나 안에 든 것을 다 적지 못했다 */
      isCut?: boolean;
    }
  | { kind: 'art'; name: ArtName; x: number; y: number; scale: number }
  /** clip 안쪽만 보인다 */
  | { kind: 'clip'; clip: string; shapes: Shape[] };

export interface Scene {
  height: number;
  shapes: Shape[];
}

export interface SceneLabels {
  title: string;
  dates: string;
  /** 가방에 넣지 않은 장비 묶음의 이름 */
  outside: string;
  /** 가방 자체의 무게 앞에 붙인다 */
  emptyBag: string;
  count: (count: number) => string;
  more: (count: number) => string;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Node {
  name: string;
  category: GearCategory;
  /** 자기 무게만 */
  own: number;
  /** 안에 든 것까지 더한 무게 */
  total: number;
  /** 안에 든 것까지 센 개수 */
  count: number;
  children: Node[];
}

interface Group extends Node {
  isOutside: boolean;
}

interface Palette {
  title: string;
  lid: string;
  body: string;
  tile: string;
  pouch: string;
}

const INK = '#1E1B4B';

interface Tone {
  sky: string;
  title: string;
  total: string;
  sub: string;
  footer: string;
}
const BAG_TONE: Tone = { sky: '#E0E7FF', title: INK, total: '#4F46E5', sub: '#3730A3', footer: '#4338CA' };
/** 산의 눈·흙·숲 색과 어울리는 맑은 하늘과 짙은 숲색 */
const MOUNTAIN_TONE: Tone = { sky: '#D3E6EC', title: '#1F2937', total: '#166534', sub: '#3F5560', footer: '#FFFFFF' };
const FAR_MOUNTAIN = '#AECAD3';

const BAGS: Palette[] = [
  { title: '#065F46', lid: '#065F46', body: '#10B981', tile: '#D1FAE5', pouch: '#065F46' },
  { title: '#3730A3', lid: '#3730A3', body: '#818CF8', tile: '#E0E7FF', pouch: '#3730A3' },
  { title: '#075985', lid: '#075985', body: '#38BDF8', tile: '#E0F2FE', pouch: '#075985' },
  { title: '#86198F', lid: '#86198F', body: '#E879F9', tile: '#FAE8FF', pouch: '#86198F' },
];
const OUTSIDE: Palette = {
  title: '#92400E', lid: '#92400E', body: '#F59E0B', tile: '#FDE68A', pouch: '#92400E',
};

const categoryArt: Partial<Record<GearCategory, ArtName>> = {
  [GearCategory.TENT]: 'tent',
  [GearCategory.BAG]: 'pack',
  [GearCategory.SLEEPING_BAG]: 'sbag',
  [GearCategory.CHAIR]: 'chair',
  [GearCategory.MAT]: 'mat',
  [GearCategory.HIKING_STICK]: 'pole',
  [GearCategory.CLOTHING]: 'down',
  [GearCategory.DOWN]: 'down',
  [GearCategory.BATTERY]: 'batt',
  [GearCategory.LIGHTING]: 'lantern',
  [GearCategory.TABLEWARE]: 'mug',
  [GearCategory.BOTTLE]: 'bottle',
  [GearCategory.PILLOW]: 'pillow',
  [GearCategory.TABLE]: 'table',
};

/** 분류만으로는 무엇인지 모르는 장비는 이름을 보고 그림을 고른다 */
const nameArt: [RegExp, ArtName][] = [
  [/헤드랜턴|헤드램프|headlamp/i, 'head'],
  [/가스|\bgas\b/i, 'gas'],
  [/버너|스토브|burner|stove/i, 'burner'],
  [/코펠|냄비|프라이팬|cookset|\bpot\b|\bpan\b/i, 'pot'],
];

const getArt = ({ name, category }: Node): ArtName | undefined => {
  const isNamed = category === GearCategory.COOKING || category === GearCategory.LIGHTING;
  return (isNamed && nameArt.find(([pattern]) => pattern.test(name))?.[1]) || categoryArt[category];
};

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);
const byWeight = (a: Node, b: Node): number => b.total - a.total;

// ---------- 글자 ----------

/** 그리기 전에 글자 너비를 어림한다. 넘치지 않게 조금 넉넉히 잡는다. */
export const measure = (text: string, size: number, display = false): number =>
  size *
  sum(
    [...text].map(char => {
      if (char === ' ') {return 0.27;}
      if (/[.,:'|ilj!()]/.test(char)) {return 0.34;}
      if (/[mwMW@%]/.test(char)) {return 0.92;}
      if (/[A-Z]/.test(char)) {return 0.7;}
      if (/[\u0021-\u024f]/.test(char)) {return display ? 0.66 : 0.6;}
      return display ? 0.88 : 0.96;
    }),
  );

const truncate = (text: string, size: number, width: number, display = false): string => {
  if (measure(text, size, display) <= width) {return text;}
  const chars = [...text];
  while (chars.length > 1 && measure(`${chars.join('').trimEnd()}…`, size, display) > width) {chars.pop();}
  return `${chars.join('').trimEnd()}…`;
};

/** 너비에 맞는 가장 큰 크기 */
const fitSize = (text: string, width: number, max: number, min: number, display = false): number =>
  clamp(Math.floor((max * width) / measure(text, max, display)), min, max);

/** 낱말 사이에서 줄을 바꾼다 */
const wrap = (text: string, size: number, width: number, display = false): string[] => {
  const lines: string[] = [];
  text.split(' ').forEach(word => {
    const last = lines[lines.length - 1];
    const joined = last === undefined ? word : `${last} ${word}`;
    if (last !== undefined && measure(joined, size, display) <= width) {lines[lines.length - 1] = joined;}
    else {lines.push(word);}
  });
  return lines;
};

// ---------- 짐 ----------

/** 같은 장비를 한곳에 여러 개 담았으면 하나로 모은다 */
const toNodes = (items: PlanItem[]): Node[] => {
  const merged = new Map<string, { item: PlanItem; quantity: number }>();
  items.forEach(item => {
    const key = item.children?.length ? item.id : `gear:${item.gearId}`;
    const same = merged.get(key);
    if (same) {same.quantity += item.quantity;}
    else {merged.set(key, { item, quantity: item.quantity });}
  });
  return [...merged.values()]
    .map(({ item, quantity }) => {
      const children = toNodes(item.children || []);
      const own = item.gear.weight * quantity;
      return {
        name: quantity > 1 ? `${item.gear.name} x${quantity}` : item.gear.name,
        category: item.gear.category,
        own,
        total: own + sum(children.map(c => c.total)),
        count: quantity + sum(children.map(c => c.count)),
        children,
      };
    })
    .sort(byWeight);
};

/** 가방마다 한 묶음, 가방에 넣지 않은 것은 맨 뒤에 한 묶음 */
const toGroups = (items: PlanItem[], outside: string): Group[] => {
  const nodes = toNodes(items);
  const loose = nodes.filter(n => n.children.length === 0);
  const bags = nodes.filter(n => n.children.length > 0).map(n => ({ ...n, isOutside: false }));
  if (loose.length === 0) {return bags;}
  return [
    ...bags,
    {
      name: outside,
      category: GearCategory.ETC,
      own: 0,
      total: sum(loose.map(n => n.total)),
      count: sum(loose.map(n => n.count)),
      children: loose,
      isOutside: true,
    },
  ];
};

const getPalettes = (groups: Group[]): Palette[] =>
  groups.map((group, i) => (group.isOutside ? OUTSIDE : BAGS[i % BAGS.length]));

/** 무게를 모르는 장비(0)는 비워 둔다 */
const weightText = (grams: number): string => (grams > 0 ? formatWeight(grams) : '');
const withWeight = (name: string, grams: number): string => [name, weightText(grams)].filter(Boolean).join(' ');

interface Part {
  name: string;
  weight: number;
}

const listInside = (node: Node): Part[] =>
  node.children.flatMap(child => [{ name: child.name, weight: child.own }, ...listInside(child)]);

/** 쉼표로 이어 쓴다. 긴 이름은 줄여도 무게는 남기고, 줄이 모자라면 남은 개수를 적는다. */
const wrapParts = (
  parts: Part[],
  size: number,
  width: number,
  maxLines: number,
  more: (count: number) => string,
): string[] => {
  const texts = parts.map(({ name, weight }) => {
    const grams = weightText(weight);
    return withWeight(truncate(name, size, width - (grams ? measure(` ${grams}`, size) : 0)), weight);
  });
  const lines: string[][] = [];
  texts.forEach(text => {
    const last = lines[lines.length - 1];
    if (last && measure([...last, text].join(', '), size) <= width) {last.push(text);}
    else {lines.push([text]);}
  });
  if (lines.length <= maxLines) {return lines.map(line => line.join(', '));}
  const shown = lines.slice(0, maxLines);
  const last = shown[shown.length - 1];
  const left = () => more(parts.length - sum(shown.map(line => line.length)));
  while (last.length > 0 && measure(`${last.join(', ')} ${left()}`, size) > width) {last.pop();}
  return shown.map((line, i) => (i < shown.length - 1 ? line.join(', ') : [line.join(', '), left()].filter(Boolean).join(' ')));
};

// ---------- 머리와 꼬리 ----------

const drawFrame = (groups: Group[], labels: SceneLabels, height: number, tone: Tone): Shape[] => {
  const total = sum(groups.map(g => g.total));
  const count = labels.count(sum(groups.map(g => g.count)));
  const main = total > 0 ? formatWeight(total) : count;
  const right = SCENE_WIDTH - MARGIN;
  const width = right - measure(main, 116, true) - 30 - 60;
  const oneLine = fitSize(labels.title, width, 92, 1, true);
  // 한 줄로 줄이면 너무 작아지는 이름은 두 줄로 쓴다
  const wrapped = oneLine >= 60 ? [labels.title] : wrap(labels.title, 54, width, true);
  const lines = wrapped.length > 2 ? [wrapped[0], wrapped.slice(1).join(' ')] : wrapped;
  const size = oneLine >= 60 ? oneLine : Math.min(...lines.map(line => fitSize(line, width, 54, 38, true)));
  return [
    ...lines.map((line, i): Shape => ({
      kind: 'text',
      x: 60,
      y: lines.length > 1 ? 88 + i * 62 : 132,
      text: truncate(line, size, width, true),
      size,
      fill: tone.title,
      display: true,
    })),
    { kind: 'text', x: 62, y: 206, text: labels.dates, size: 38, fill: tone.sub, bold: true },
    { kind: 'text', x: right, y: 138, text: main, size: 116, fill: tone.total, display: true, anchor: 'end' },
    ...(total > 0
      ? [{ kind: 'text', x: right, y: 206, text: count, size: 38, fill: tone.sub, bold: true, anchor: 'end' } as Shape]
      : []),
    { kind: 'text', x: right, y: height - 28, text: 'PackPlanner', size: 34, fill: tone.footer, display: true, anchor: 'end' },
  ];
};

// ---------- 배낭 그림 ----------

/** 넓이가 값에 비례하는 칸으로 나눈다. aspect 는 바라는 가로세로 비율이다. */
const splitArea = (values: number[], box: Box, aspect: number): Box[] => {
  const result: Box[] = [];
  // 가로를 줄여 놓고 정사각형에 가깝게 나눈 뒤 되돌리면 바라는 비율이 된다
  let area = { x: 0, y: 0, width: box.width / aspect, height: box.height };
  const scale = (area.width * area.height) / sum(values);
  const sizes = values.map(v => v * scale);
  const worst = (row: number[], side: number): number => {
    const depth = sum(row) / side;
    return Math.max(...row.map(v => Math.max(depth / (v / depth), v / depth / depth)));
  };
  let start = 0;
  while (start < sizes.length) {
    const side = Math.min(area.width, area.height);
    let end = start + 1;
    while (end < sizes.length && worst(sizes.slice(start, end + 1), side) <= worst(sizes.slice(start, end), side)) {end++;}
    const row = sizes.slice(start, end);
    const depth = sum(row) / side;
    let offset = 0;
    row.forEach(value => {
      const length = value / depth;
      result.push(
        area.width >= area.height
          ? { x: area.x, y: area.y + offset, width: depth, height: length }
          : { x: area.x + offset, y: area.y, width: length, height: depth },
      );
      offset += length;
    });
    area =
      area.width >= area.height
        ? { ...area, x: area.x + depth, width: area.width - depth }
        : { ...area, y: area.y + depth, height: area.height - depth };
    start = end;
  }
  return result.map(r => ({ x: box.x + r.x * aspect, y: box.y + r.y, width: r.width * aspect, height: r.height }));
};

const inset = ({ x, y, width, height }: Box, by: number): Box => ({
  x: x + by,
  y: y + by,
  width: width - by * 2,
  height: height - by * 2,
});

const drawTile = (node: Node, cell: Box, fill: string): Shape[] => {
  const box = inset(cell, 3);
  const weight = weightText(node.total);
  const shapes: Shape[] = [{ kind: 'rect', ...box, radius: Math.min(12, box.height / 4), fill }];
  const pad = clamp(box.width * 0.07, 8, 18);
  const width = box.width - pad * 2;
  const max = clamp(Math.sqrt(box.width * box.height) / 6, MIN_TILE_FONT, 42);
  const text = (x: number, y: number, value: string, size: number, bold: boolean, anchor?: 'end'): Shape => ({
    kind: 'text', x, y, text: value, size, fill: INK, bold, anchor,
  });

  for (let size = Math.floor(max / 2) * 2; size >= MIN_TILE_FONT; size -= 2) {
    const names = measure(node.name, size) <= width ? [node.name] : wrap(node.name, size, width);
    const lines = weight ? [...names, weight] : names;
    const line = size * 1.24;
    const fits = names.length <= 3 && lines.every(l => measure(l, size) <= width);
    if (fits && lines.length * line + 14 <= box.height) {
      const textHeight = lines.length * line;
      const art = getArt(node);
      const small = box.height < textHeight + 40;
      const top = small ? box.y + (box.height - textHeight) / 2 : box.y + 12;
      lines.forEach((l, i) => shapes.push(text(box.x + pad, top + line * i + size * 0.98, l, size, i < names.length)));
      if (art) {
        // 글자 아래와 오른쪽 가운데 그림을 크게 넣을 수 있는 쪽에 둔다
        const { width: w, height: h } = gearArt[art];
        const textWidth = Math.max(...lines.map(l => measure(l, size)));
        const below = Math.min(width / w, (box.height - textHeight - 34) / h);
        const beside = Math.min((width - textWidth - 14) / w, (box.height - 24) / h);
        const scale = Math.min(Math.max(below, beside), 300 / w, 230 / h);
        if (scale * Math.max(w, h) >= 64) {
          shapes.push({
            kind: 'art',
            name: art,
            x: box.x + box.width - pad - w * scale,
            y: box.y + box.height - 12 - h * scale,
            scale,
          });
        }
      }
      return shapes;
    }
    // 납작한 칸에서는 이름과 무게를 한 줄에 쓴다
    if (measure(node.name, size) + measure(weight, size) + (weight ? 12 : 0) <= width && size * 1.2 <= box.height) {
      const y = box.y + box.height / 2 + size * 0.36;
      shapes.push(text(box.x + pad, y, node.name, size, true));
      if (weight) {shapes.push(text(box.x + box.width - pad, y, weight, size, false, 'end'));}
      return shapes;
    }
  }

  // 그래도 안 들어가면 이름을 줄인다
  const size = MIN_TILE_FONT;
  const twoLines = box.height >= size * 2.5 + 8 && !!weight;
  if (twoLines) {
    const top = box.y + (box.height - size * 2.48) / 2;
    shapes.push(text(box.x + pad, top + size * 0.98, truncate(node.name, size, width), size, true));
    shapes.push(text(box.x + pad, top + size * 2.22, truncate(weight, size, width), size, false));
  } else {
    const y = box.y + box.height / 2 + size * 0.36;
    const forName = width - (weight ? measure(weight, size) + 12 : 0);
    const showWeight = !!weight && forName >= size * 3;
    const name = text(box.x + pad, y, truncate(node.name, size, showWeight ? forName : width), size, true);
    shapes.push({ ...name, isCut: !!weight && !showWeight } as Shape);
    if (showWeight) {shapes.push(text(box.x + box.width - pad, y, weight, size, false, 'end'));}
  }
  return shapes;
};

/** 칸이 적어도 차지할 넓이. head 는 파우치의 이름 줄 몫이다. */
interface Floor {
  leaf: number;
  head: number;
}

/** 칸 넓이로 쓸 값. 너무 가볍거나 무게를 모르는 장비도 이름은 읽히게 최소 넓이를 준다. */
const getArea = (node: Node, floor: Floor): number =>
  node.children.length === 0
    ? Math.max(node.total, floor.leaf)
    : Math.max(node.own, floor.head) + sum(node.children.map(c => getArea(c, floor)));

const byArea = (floor: Floor) => (a: Node, b: Node) => getArea(b, floor) - getArea(a, floor);

const drawPouch = (node: Node, cell: Box, palette: Palette, floor: Floor, labels: SceneLabels, depth = 0): Shape[] => {
  const box = inset(cell, 3);
  const pad = 14;
  const size = clamp(fitSize(node.name, box.width - pad * 3 - measure(weightText(node.total), 29), 29, MIN_FONT), MIN_FONT, box.height / 4 + 14);
  const header = size * 1.55;
  const inner = { x: box.x + 5, y: box.y + header, width: box.width - 10, height: box.height - header - 5 };
  const children = [...node.children].sort(byArea(floor));
  const cells = inner.height > 0 ? splitArea(children.map(c => getArea(c, floor)), inner, 4) : [];
  const isReadable =
    cells.length > 0 &&
    cells.every((c, i) => c.height >= (children[i].children.length ? 76 : 31) && c.width >= 110);
  const weight = weightText(node.total);
  const nameWidth = box.width - pad * 2 - (weight ? measure(weight, size) + 12 : 0);
  // 칸으로 나누면 못 읽을 만큼 좁으면 안에 든 것을 글로 적는다
  const line = MIN_TILE_FONT * 1.3;
  const maxLines = Math.floor((inner.height - 8) / line);
  const parts = listInside(node);
  const lines =
    isReadable || maxLines < 1 ? [] : wrapParts(parts, MIN_TILE_FONT, inner.width - 18, maxLines, labels.more);
  const isAllWritten = maxLines >= 1 && wrapParts(parts, MIN_TILE_FONT, inner.width - 18, 99, labels.more).length <= maxLines;
  const head: Shape[] = [
    { kind: 'rect', ...box, radius: 12, fill: depth % 2 ? palette.body : palette.pouch },
    { kind: 'text', isCut: !isReadable && !isAllWritten, x: box.x + pad, y: box.y + header * 0.5 + size * 0.36, text: truncate(node.name, size, nameWidth), size, fill: depth % 2 ? INK : '#FFFFFF', bold: true },
    ...(weight
      ? [{ kind: 'text', x: box.x + box.width - pad, y: box.y + header * 0.5 + size * 0.36, text: weight, size, fill: depth % 2 ? INK : '#FFFFFF', anchor: 'end' } as Shape]
      : []),
  ];
  if (isReadable) {
    return [
      ...head,
      ...children.flatMap((child, i) =>
        child.children.length
          ? drawPouch(child, cells[i], palette, floor, labels, depth + 1)
          : drawTile(child, cells[i], palette.tile),
      ),
    ];
  }
  if (lines.length === 0) {return head;}
  return [
    ...head,
    { kind: 'rect', ...inner, radius: 8, fill: palette.tile },
    ...lines.map((text, i): Shape => ({
      kind: 'text', x: inner.x + 9, y: inner.y + 4 + line * (i + 0.76), text, size: MIN_TILE_FONT, fill: INK,
    })),
  ];
};

const drawContents = (nodes: Node[], box: Box, palette: Palette, floor: Floor, labels: SceneLabels): Shape[] => {
  const sorted = [...nodes].sort(byArea(floor));
  const cells = splitArea(sorted.map(n => getArea(n, floor)), box, 1.9);
  return sorted.flatMap((node, i) =>
    node.children.length
      ? drawPouch(node, cells[i], palette, floor, labels)
      : drawTile(node, cells[i], palette.tile),
  );
};

const roundTop = ({ x, y, width, height }: Box, r: number): string =>
  `M${x} ${y + height}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + width - r}Q${x + width} ${y} ${x + width} ${y + r}V${y + height}Z`;

/** 가방 뚜껑의 이름과 무게. 옆에 나란히 못 쓰는 긴 이름은 무게 위에 쓴다. */
const layLid = (group: Group, bag: Box, labels: SceneLabels): { height: number; shapes: Shape[] } => {
  const pad = clamp(bag.width * 0.05, 14, 32);
  const width = bag.width - pad * 2;
  const weight = weightText(group.total);
  const own = group.own > 0 ? withWeight(labels.emptyBag, group.own) : '';
  const left = bag.x + pad;
  const right = bag.x + bag.width - pad;
  const white = { fill: '#FFFFFF' };

  const weightSize = weight ? Math.min(fitSize(weight, width * 0.46, 70, 30, true), 70) : 0;
  const beside = width - (weight ? measure(weight, weightSize, true) + 16 : 0);
  const besideSize = fitSize(group.name, beside, 42, 1);
  if (besideSize >= 28) {
    const ownSize = fitSize(own, beside, clamp(besideSize * 0.76, MIN_FONT, 30), MIN_FONT);
    const hasOwn = !!own && measure(own, ownSize) <= beside;
    const textHeight = besideSize * 1.25 + (hasOwn ? ownSize * 1.35 : 0);
    const height = Math.max(textHeight, weightSize) + 30;
    const top = bag.y + (height - textHeight) / 2;
    return {
      height,
      shapes: [
        { kind: 'text', x: left, y: top + besideSize, text: group.name, size: besideSize, bold: true, ...white },
        ...(hasOwn ? [{ kind: 'text', x: left, y: top + besideSize * 1.25 + ownSize * 1.05, text: own, size: ownSize, ...white } as Shape] : []),
        ...(weight ? [{ kind: 'text', x: right, y: bag.y + height / 2 + weightSize * 0.34, text: weight, size: weightSize, display: true, anchor: 'end', ...white } as Shape] : []),
      ],
    };
  }

  const nameSize = fitSize(group.name, width, 34, 26);
  const wrapped = wrap(group.name, nameSize, width);
  const names = (wrapped.length > 2 ? [wrapped[0], wrapped.slice(1).join(' ')] : wrapped).map(n => truncate(n, nameSize, width));
  const hasOwn = !!own && measure(own, MIN_FONT) + measure(weight, weightSize, true) + 16 <= width;
  const textHeight = names.length * nameSize * 1.25 + weightSize * 1.1;
  const height = textHeight + 26;
  const top = bag.y + (height - textHeight) / 2;
  const weightY = top + names.length * nameSize * 1.25 + weightSize * 0.86;
  return {
    height,
    shapes: [
      ...names.map((text, i): Shape => ({ kind: 'text', x: left, y: top + nameSize * (1.25 * i + 1), text, size: nameSize, bold: true, ...white })),
      ...(hasOwn ? [{ kind: 'text', x: left, y: weightY, text: own, size: MIN_FONT, ...white } as Shape] : []),
      ...(weight ? [{ kind: 'text', x: right, y: weightY, text: weight, size: weightSize, display: true, anchor: 'end', ...white } as Shape] : []),
    ],
  };
};

const drawGroup = (group: Group, cell: Box, palette: Palette, floor: Floor, labels: SceneLabels, alone: boolean): Shape[] => {
  if (group.isOutside) {
    // 가방이 하나도 없으면 안팎을 가를 것이 없으므로 이름을 붙이지 않는다
    if (alone) {return drawContents(group.children, cell, palette, floor, labels);}
    const text = withWeight(group.name, group.total);
    const size = fitSize(text, cell.width - 8, 54, 26, true);
    const header = size * 1.35;
    return [
      { kind: 'text', x: cell.x + 4, y: cell.y + size * 0.92, text: truncate(text, size, cell.width - 8, true), size, fill: palette.title, display: true },
      ...drawContents(group.children, { ...cell, y: cell.y + header, height: cell.height - header }, palette, floor, labels),
    ];
  }

  const pocket = cell.width > 400 ? 18 : 0;
  const handle = clamp(cell.height * 0.09, 26, 62);
  const bag = { x: cell.x + pocket, y: cell.y + handle, width: cell.width - pocket * 2, height: cell.height - handle };
  const middle = bag.x + bag.width / 2;
  const grip = clamp(bag.width * 0.13, 24, 74);
  const stroke = clamp(handle * 0.32, 9, 19);

  const lid = layLid(group, bag, labels);
  const lidHeight = lid.height;
  const mouth = { x: bag.x + 14, y: bag.y + lidHeight + 10, width: bag.width - 28, height: bag.height - lidHeight - 34 };
  return [
    {
      kind: 'path',
      d: `M${middle - grip} ${bag.y + 4}v${-handle * 0.38}a${grip} ${handle * 0.42} 0 0 1 ${grip * 2} 0v${handle * 0.38}`,
      fill: 'none',
      stroke: INK,
      strokeWidth: stroke,
    },
    ...(pocket
      ? [cell.x, cell.x + cell.width - pocket * 2].map((x): Shape => ({
          kind: 'rect', x, y: bag.y + bag.height * 0.5, width: pocket * 2, height: bag.height * 0.32, radius: 16, fill: palette.lid,
        }))
      : []),
    { kind: 'rect', ...bag, radius: Math.min(48, bag.width * 0.1), fill: palette.body },
    { kind: 'path', d: roundTop({ ...bag, height: lidHeight }, Math.min(48, bag.width * 0.1)), fill: palette.lid },
    ...lid.shapes,
    { kind: 'rect', ...mouth, radius: 18, fill: INK },
    ...drawContents(group.children, inset(mouth, 5), palette, floor, labels),
  ];
};

const getLeaves = (nodes: Node[]): Node[] => nodes.flatMap(n => (n.children.length ? getLeaves(n.children) : [n]));

const layBags = (groups: Group[], labels: SceneLabels, height: number, evenness: number, head: number): Shape[] => {
  const palettes = getPalettes(groups);
  const total = sum(groups.map(g => g.total));
  const leaves = getLeaves(groups);
  const leaf = total > 0 ? (total / leaves.length) * evenness : 1;
  const floor = { leaf, head: leaf * head };
  const gap = 14;
  const areas = groups.map(g => sum(g.children.map(c => getArea(c, floor))) + (g.isOutside ? 0 : floor.head));
  // 가벼운 가방도 뚜껑과 손잡이를 그릴 자리는 있어야 한다
  const smallest = (sum(areas) / groups.length) * 0.5;
  const sizes = areas.map(area => Math.max(area, smallest) + sum(areas) * 0.04);
  // 가방과 외부패킹 둘뿐이면 가방을 먼저 보여 준다
  const order = groups.map((_, i) => i);
  if (groups.length > 2) {
    order.sort((a, b) => sizes[b] - sizes[a]);
  }
  const body = {
    x: MARGIN - gap,
    y: BODY_TOP - gap,
    width: SCENE_WIDTH - (MARGIN - gap) * 2,
    height: height - FOOT - BODY_TOP + gap * 2,
  };
  const cells = splitArea(order.map(i => sizes[i]), body, groups.length > 2 ? 0.9 : 0.7);
  return [
    { kind: 'rect', x: 0, y: 0, width: SCENE_WIDTH, height, radius: 0, fill: BAG_TONE.sky },
    ...drawFrame(groups, labels, height, BAG_TONE),
    ...order.flatMap((index, i) =>
      drawGroup(groups[index], inset(cells[i], gap), palettes[index], floor, labels, groups.length === 1),
    ),
  ];
};

/** 줄여 쓴 이름과 적지 못한 무게, 내용물이 적을수록 잘 읽힌다 */
const countCut = (shapes: Shape[]): number =>
  sum(shapes.map(s => (s.kind !== 'text' || s.display ? 0 : s.isCut ? 3 : s.text.includes('…') ? 1 : 0)));

/** 가방마다 안에 든 것을 무게만큼 큰 칸으로 채운 그림 */
export const drawBagScene = (plan: Pick<Plan, 'items'>, labels: SceneLabels): Scene => {
  const groups = toGroups(plan.items, labels.outside);
  const count = getLeaves(groups).length;
  const natural = BODY_TOP + (count * CELL_AREA) / (SCENE_WIDTH - MARGIN * 2) + FOOT;
  // 이름이 다 들어갈 때까지 먼저 칸을 고르게 하고, 그래도 안 되면 그림을 길게 한다
  const evenness = clamp(count / 60, 0.2, 0.6);
  let best: Scene | null = null;
  let fewest = Infinity;
  for (const taller of [1, 1.15, 1.3, 1.5]) {
    const height = Math.round(clamp(natural, MIN_HEIGHT, MAX_HEIGHT) * taller);
    if (height > MAX_HEIGHT && best) {break;}
    for (const [more, head] of [[0, 0.6], [0, 1], [0.15, 0.6], [0.15, 1], [0.3, 0.8], [0.3, 1.3]]) {
      const shapes = layBags(groups, labels, height, evenness + more, head);
      const cut = countCut(shapes);
      if (cut < fewest) {
        fewest = cut;
        best = { height, shapes };
      }
      if (cut === 0) {return { height, shapes };}
    }
  }
  return best!;
};

// ---------- 산 그림 ----------

type Point = [x: number, y: number];

/** 산은 화면보다 커서 양옆과 아래가 잘린다. 옆선은 높이가 바뀌어도 그대로 둔다. */
const PEAK: Point = [405, 232];
const LEFT_SLOPE: Point[] = [[372, 262], [350, 270], [312, 322], [284, 331], [236, 392], [204, 402], [150, 462], [112, 474], [52, 536], [-20, 588]];
const RIGHT_SLOPE: Point[] = [[446, 268], [478, 274], [540, 326], [582, 332], [640, 378], [700, 392], [764, 436], [826, 444], [900, 496], [972, 508], [1100, 574]];
/** 햇빛 받는 면과 그늘진 면을 가르는 능선. [꼭대기부터 내려온 비율, 가로 자리] */
const RIDGE: Point[] = [[0, 405], [0.05, 428], [0.1, 408], [0.18, 446], [0.26, 420], [0.36, 462], [0.46, 432], [0.57, 474], [0.68, 446], [0.8, 486], [0.9, 462], [1, 490]];
/** 층의 경계가 가로로 가면서 오르내리는 정도 */
const FOLD: Point[] = [[-20, 52], [50, 24], [118, 44], [190, 8], [262, 26], [330, -4], [404, 10], [500, 0]];

const LABEL_X = 566;
const LABEL_WIDTH = SCENE_WIDTH - MARGIN - LABEL_X;
/** 이름표는 산이 화면 너비를 채운 아래에만 둔다 */
const LABEL_TOP = 548;
const SHADE = '#1F2937';
/** 산꼭대기부터 눈, 바위, 흙, 숲, 풀밭 */
const ALTITUDE = ['#FFFFFF', '#9CA3AF', '#2B2B30', '#6B4226', '#C8963E', '#3F9B46', '#14532D', '#A3D63B'];

/** 꺾은선에서 at 자리의 값 */
const follow = (points: Point[], at: number): number => {
  const next = Math.max(points.findIndex(([x]) => x >= at), 1);
  const [x0, y0] = points[next - 1];
  const [x1, y1] = points[next];
  return y0 + ((y1 - y0) * (at - x0)) / (x1 - x0);
};

const toPath = (points: Point[]): string => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

const mix = (from: string, to: string, ratio: number): string =>
  `#${[1, 3, 5]
    .map(i => {
      const a = parseInt(from.slice(i, i + 2), 16);
      const b = parseInt(to.slice(i, i + 2), 16);
      return Math.round(a + (b - a) * ratio)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

/** 꼭대기(0)에서 바닥(1)까지 내려온 만큼의 색 */
const getAltitudeColor = (ratio: number): string => {
  const at = ratio * (ALTITUDE.length - 1);
  const from = Math.min(Math.floor(at), ALTITUDE.length - 2);
  return mix(ALTITUDE[from], ALTITUDE[from + 1], at - from);
};

interface Layer {
  name: string;
  weight: number;
  inside: Part[];
  color: string;
  top: number;
  bottom: number;
}

interface Label {
  /** 가리키는 높이 */
  at: number;
  height: number;
  color: string;
  /** 산에서 이름표로 선을 긋는다 */
  hasLine: boolean;
  draw: (y: number) => Shape[];
}

/** 이름표를 가리키는 높이 가까이에 두되 서로 겹치지 않게 민다 */
const placeLabels = (labels: Label[], top: number, bottom: number): number[] => {
  const ys: number[] = [];
  labels.forEach((label, i) => {
    const min = i === 0 ? top : ys[i - 1] + labels[i - 1].height;
    ys.push(Math.max(label.at - 20, min));
  });
  let limit = bottom;
  for (let i = labels.length - 1; i >= 0; i--) {
    ys[i] = Math.min(ys[i], limit - labels[i].height);
    limit = ys[i];
  }
  return ys;
};

const nameAndWeight = (name: string, weight: number, y: number, size: number): Shape[] => {
  const grams = weightText(weight);
  const width = LABEL_WIDTH - (grams ? measure(grams, size) + size * 0.4 : 0);
  const fitted = fitSize(name, width, size, MIN_FONT);
  return [
    { kind: 'text', x: LABEL_X, y, text: truncate(name, fitted, width), size: fitted, fill: '#FFFFFF', bold: true },
    ...(grams
      ? [{ kind: 'text', x: SCENE_WIDTH - MARGIN, y, text: grams, size: fitted, fill: '#FFFFFF', anchor: 'end' } as Shape]
      : []),
  ];
};

/** 뒤에 깔린 먼 산과, 앞산의 두 면 */
const drawMountain = (height: number, layers: Layer[], borders: number[]): Shape[] => {
  const ridge = RIDGE.map(([t, x]): Point => [x, PEAK[1] + (height - PEAK[1]) * t]);
  const lit: Point[] = [...ridge, [-20, height], ...[...LEFT_SLOPE].reverse()];
  const shade: Point[] = [...ridge, [1100, height], ...[...RIGHT_SLOPE].reverse()];
  const boundary = (y: number): Point[] => FOLD.map(([x, fold]) => [x, y + fold]);
  const at = (t: number, dx: number): Point => [follow(RIDGE, t) + dx, PEAK[1] + (height - PEAK[1]) * t];
  // 능선에서 갈라져 내려오는 작은 산줄기
  const spurs = (side: 1 | -1): Point[][] =>
    [0.03, 0.14, 0.3, 0.42, 0.62, 0.76].map((t, i) => {
      const reach = [90, 190, 300, 210, 330, 250][i] * side;
      return [at(t, 0), at(t + 0.07, reach * 0.42), at(t + 0.12, reach * 0.5), at(t + 0.24, reach), at(t + 0.19, reach * 0.3)];
    });
  return [
    { kind: 'path', d: toPath([[-20, 520], [70, 408], [120, 428], [196, 340], [262, 400], [420, 560], [-20, 700]]), fill: FAR_MOUNTAIN },
    { kind: 'path', d: toPath([[520, 420], [690, 330], [742, 348], [846, 262], [905, 300], [962, 290], [1100, 380], [1100, 640]]), fill: FAR_MOUNTAIN },
    {
      kind: 'clip',
      clip: toPath(shade),
      shapes: [
        { kind: 'rect', x: 0, y: 0, width: SCENE_WIDTH, height, radius: 0, fill: SHADE },
        ...spurs(1).map((points): Shape => ({ kind: 'path', d: toPath(points), fill: '#2A3648' })),
      ],
    },
    {
      kind: 'clip',
      clip: toPath(lit),
      shapes: [
        // 위층부터 그리고 아래층으로 덮는다
        ...[...layers].reverse().map(
          (layer, i): Shape => ({
            kind: 'path',
            d: toPath([...(i === 0 ? ([[-20, 0], [500, 0]] as Point[]) : boundary(layer.top)), [500, height + 60], [-20, height + 60]]),
            fill: layer.color,
          }),
        ),
        ...spurs(-1).map((points): Shape => ({ kind: 'path', d: toPath(points), fill: 'rgba(30,27,75,0.1)' })),
        ...borders.map(
          (y): Shape => ({ kind: 'path', d: toPath(boundary(y)).slice(0, -1), fill: 'none', stroke: '#FFFFFF', strokeWidth: 7 }),
        ),
      ],
    },
  ];
};

/** height 안에 산과 이름표를 놓는다. 이름표가 다 들어가는 데 필요한 높이도 함께 알려 준다. */
const layMountain = (
  groups: Group[],
  labels: SceneLabels,
  height: number,
  byBag = false,
): { shapes: Shape[]; needed: number; isSpread: boolean } => {
  const total = sum(groups.map(g => g.total));
  const thinnest = total > 0 ? total * 0.003 : 1;
  const thick = (weight: number) => Math.max(weight, thinnest);
  const whole = sum(groups.map(g => (g.own > 0 ? thick(g.own) : 0) + sum(g.children.map(c => thick(c.total)))));
  const scale = (height - PEAK[1]) / whole;

  // 무거운 가방부터 바닥에 깔고, 가방 안에서는 가방 자체가 맨 아래다
  let y = height;
  const bands = groups.map(group => {
    const parts = [
      ...(group.own > 0 ? [{ name: labels.emptyBag, weight: group.own, inside: [] as Part[] }] : []),
      ...group.children.map(c => ({ name: c.name, weight: c.total, inside: listInside(c) })),
    ];
    const bottom = y;
    const layers = parts.map((part): Layer => {
      const layerBottom = y;
      y -= thick(part.weight) * scale;
      return { ...part, color: '', top: y, bottom: layerBottom };
    });
    return { group, bright: group.isOutside ? '#FCD34D' : '#D9F99D', layers, top: y, bottom };
  });

  // 층의 순서와 실제 높이를 반씩 따라, 장비가 많든 적든 꼭대기의 눈에서 바닥의 풀밭까지 색이 고르게 흐르게 한다
  const layers = bands.flatMap(band => band.layers).reverse();
  const middle = (layer: Layer) => (layer.top + layer.bottom) / 2;
  const highest = middle(layers[0]);
  const lowest = middle(layers[layers.length - 1]);
  layers.forEach((layer, i) => {
    const byOrder = i / Math.max(layers.length - 1, 1);
    const byHeight = (middle(layer) - highest) / Math.max(lowest - highest, 1);
    layer.color = getAltitudeColor((byOrder + byHeight) / 2);
  });

  // 묶음 이름은 산의 밝은 면에 넣고, 좁아서 안 들어가면 이름표 위에 적는다
  const alone = groups.length === 1 && groups[0].isOutside;
  const onFace: Shape[] = [];
  const headed = new Set<Group>();
  if (!alone) {
    bands.forEach(({ group, top, bottom }) => {
      const weight = weightText(group.total);
      // 층이 접힌 만큼 아래로 내려 왼쪽 끝에서도 자기 영역 안에 들게 한다
      const from = Math.max(top + 30, PEAK[1] + 60);
      const to = Math.min(bottom + 8, height - 24);
      for (let size = 92; size >= 36; size -= 2) {
        const nameSize = Math.max(size * 0.6, 30);
        const textHeight = nameSize * 1.12 + (weight ? size * 1.05 : 0);
        if (textHeight > to - from) {
          continue;
        }
        const start = from + (to - from - textHeight) * 0.6;
        const left = start < 588 ? follow([...LEFT_SLOPE].reverse().map(([x, slopeY]): Point => [-slopeY, x]), -start) : 0;
        const right = 408;
        const width = right - Math.max(left, 24) - 14;
        if (measure(group.name, nameSize, true) > width || measure(weight, size, true) > width) {
          continue;
        }
        const text = (value: string, valueSize: number, lineY: number): Shape => ({
          kind: 'text', x: right - width / 2, y: lineY, text: value, size: valueSize, fill: '#FFFFFF', outline: SHADE, display: true, anchor: 'middle',
        });
        onFace.push(text(group.name, nameSize, start + nameSize * 0.92));
        if (weight) {
          onFace.push(text(weight, size, start + nameSize * 1.12 + size * 0.88));
        }
        return;
      }
      headed.add(group);
    });
  }

  const area = height - FOOT - LABEL_TOP;
  const header = (band: (typeof bands)[number], size: number): Label => ({
    at: band.top + 20,
    height: size * 1.45,
    color: band.bright,
    hasLine: true,
    draw: labelY => {
      const text = withWeight(band.group.name, band.group.total);
      const fitted = fitSize(text, LABEL_WIDTH, size, 24, true);
      return [
        { kind: 'text', x: LABEL_X, y: labelY + size, text: truncate(text, fitted, LABEL_WIDTH, true), size: fitted, fill: band.bright, display: true },
      ];
    },
  });

  /** 장비마다 한 줄씩 */
  const listEach = (size: number, isGrouped = false): Label[] =>
    [...bands].reverse().flatMap(band => {
      const small = Math.max(size * 0.74, MIN_FONT);
      const head = isGrouped && !alone
        ? [{ ...header(band, size * 1.25), at: (band.top + band.bottom) / 2 }]
        : headed.has(band.group)
        ? [header(band, size * 1.1)]
        : [];
      return [
        ...head,
        ...[...band.layers].reverse().map((layer): Label => {
          const lines = layer.inside.length ? wrapParts(layer.inside, small, LABEL_WIDTH, 99, labels.more) : [];
          const isLast = isGrouped && layer === band.layers[0];
          return {
            // 묶어 적을 때는 가방 이름 바로 아래에 붙인다
            at: isGrouped ? 0 : (layer.top + layer.bottom) / 2,
            height: size * 1.38 + lines.length * small * 1.32 + (lines.length ? 6 : 0) + (isLast ? 26 : 0),
            color: band.bright,
            hasLine: !isGrouped,
            draw: labelY => [
              ...nameAndWeight(layer.name, layer.weight, labelY + size, size),
              ...lines.map((text, i): Shape => ({
                kind: 'text', x: LABEL_X, y: labelY + size * 1.32 + small * (1.32 * i + 0.95), text, size: small, fill: '#D1D5DB',
              })),
            ],
          };
        }),
      ];
    });

  /** 끝까지 늘려도 모자라면 묶음마다 이어서 적는다 */
  const listTogether = (size: number, limit: number): Label[] =>
    [...bands].reverse().map(band => {
      const parts = band.layers.flatMap(l => [{ name: l.name, weight: l.weight }, ...l.inside]);
      const lines = wrapParts(parts, size, LABEL_WIDTH, limit, labels.more);
      const head = header(band, 34);
      return {
        ...head,
        at: (band.top + band.bottom) / 2,
        height: head.height + lines.length * size * 1.36 + 14,
        draw: labelY => [
          ...(alone ? [] : head.draw(labelY)),
          ...lines.map((text, i): Shape => ({
            kind: 'text', x: LABEL_X, y: labelY + head.height + size * (1.36 * i + 0.95), text, size, fill: '#FFFFFF',
          })),
        ],
      };
    });

  const heightOf = (list: Label[]) => sum(list.map(l => l.height));
  const smallest = listEach(29, true);
  const needed = heightOf(smallest) + height - area;
  const lineLimit = Array.from({ length: 80 }, (_, i) => 80 - i).find(n => heightOf(listTogether(MIN_FONT, n)) <= area);
  const spreadOut = byBag
    ? undefined
    : [35, 33, 31, 29, 27].map(size => listEach(size)).find(list => heightOf(list) <= area);
  const chosen = spreadOut || (heightOf(smallest) <= area ? smallest : listTogether(MIN_FONT, lineLimit || 1));
  const ys = placeLabels(chosen, LABEL_TOP, height - FOOT);

  // 영역 안에 점을 찍고 이름표까지 선을 긋는다
  const lines = chosen.flatMap((label, i): Shape[] => {
    if (!label.hasLine) {
      return [];
    }
    const dotY = clamp(label.at, PEAK[1] + 14, height - 8);
    const dotX = follow(RIDGE, (dotY - PEAK[1]) / (height - PEAK[1])) - (dotY < PEAK[1] + 40 ? 5 : 16);
    return [
      {
        kind: 'path',
        d: `M${dotX.toFixed(1)} ${dotY.toFixed(1)}L${LABEL_X - 34} ${(ys[i] + 23).toFixed(1)}H${LABEL_X - 12}`,
        fill: 'none',
        stroke: label.color,
        strokeWidth: 2.5,
      },
      { kind: 'rect', x: dotX - 6, y: dotY - 6, width: 12, height: 12, radius: 6, fill: label.color },
    ];
  });

  const shapes: Shape[] = [
    { kind: 'rect', x: 0, y: 0, width: SCENE_WIDTH, height, radius: 0, fill: MOUNTAIN_TONE.sky },
    ...drawMountain(height, bands.flatMap(band => band.layers), bands.slice(0, -1).map(band => band.top)),
    ...drawFrame(groups, labels, height, MOUNTAIN_TONE),
    ...lines,
    ...onFace,
    ...chosen.flatMap((label, i) => label.draw(ys[i])),
  ];
  return { shapes, needed, isSpread: !!spreadOut };
};

/** 짐 전체를 큰 산으로 쌓은 그림. 밝은 면에 나뉜 영역의 두께가 무게다. */
export const drawMountainScene = (plan: Pick<Plan, 'items'>, labels: SceneLabels): Scene => {
  const groups = toGroups(plan.items, labels.outside);
  const { shapes, needed, isSpread } = layMountain(groups, labels, MIN_HEIGHT);
  if (isSpread) {
    return { height: MIN_HEIGHT, shapes };
  }
  // 한 화면에 안 들어가면 산을 길게 하고 가방마다 묶어 적는다
  const height = Math.ceil(clamp(needed + 10, MIN_HEIGHT, MAX_HEIGHT));
  return { height, shapes: layMountain(groups, labels, height, true).shapes };
};
