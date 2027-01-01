import { channels } from '../config';
import type { TimelineEvent } from '../lib/timeline';
import { getView } from './view';

interface Placed extends TimelineEvent { x: number; y: number; x2: number; y2: number; lane: number; }

const svg = document.querySelector<SVGSVGElement>('#timeline')!;
const readout = document.querySelector<HTMLElement>('#readout')!;
const events: Placed[] = (JSON.parse(document.querySelector('#timeline-data')!.textContent!) as TimelineEvent[])
  .map((event) => ({ ...event, x: 0, y: 0, x2: 0, y2: 0, lane: 0 }));

const firstYear = Math.floor(events[0].start);
const lastYear = Math.floor(Math.max(...events.map((event) => event.end ?? event.start))) + 1;
const codeChannel = channels.findIndex((channel) => channel.wave === 'bar');
const waveChannels = channels.filter((channel) => channel.wave !== 'bar').length;

const gauss = (u: number, width: number) => Math.exp(-(u * u) / (2 * width * width));
const waves: Record<string, (u: number) => number> = {
  spike: (u) => gauss(u, 0.5) - 0.2 * gauss(u + 1.7, 0.5) - 0.34 * gauss(u - 1.5, 0.5) + 0.18 * gauss(u - 4.4, 1.1),
  burst: (u) => gauss(u, 2.5) * Math.cos(u * 2.5),
  decay: (u) => (u < 0 ? gauss(u, 0.35) : Math.exp(-u / 2.8)),
  swell: (u) => gauss(u, 1.9),
};
/** Compresses overlapping waves smoothly, so sums never clip flat. */
const compress = (value: number) => (value > 0 ? 1.2 * Math.tanh(value / 1.2) : -0.45 * Math.tanh(-value / 0.45));

const laneEnds: number[] = [];
for (const event of events.filter((candidate) => candidate.channel === codeChannel)) {
  let lane = laneEnds.findIndex((end) => end < event.start - 0.12);
  if (lane < 0) lane = laneEnds.push(0) - 1;
  laneEnds[lane] = Math.max(event.end ?? event.start, event.start + 0.1);
  event.lane = lane;
}

let selected = events.length - 1;
let vertical = false;

function drawSignal(width: number, height: number): string {
  const inset = width * 0.035 + 8;
  const at = (year: number) => inset + ((year - firstYear) / (lastYear - firstYear)) * (width - 2 * inset);
  const base = height - 40;
  const gap = Math.min(Math.max(3.5, (width - 2 * inset) / 210), (width - 2 * inset) / events.length);
  let previous = -Infinity;
  for (const event of events) previous = event.x = Math.max(at(event.start), previous + gap);
  let limit = width - inset;
  for (let index = events.length - 1; index >= 0 && events[index].x > limit; index--, limit -= gap) events[index].x = limit;

  const top = (event: Placed) => base - (base - 18) * event.weight;
  const line = events.map((event) => `H${event.x - gap * 0.25}V${top(event)}H${event.x + gap * 0.25}V${base}`).join('');
  let labels = '';
  for (let year = firstYear; year < lastYear; year += width < 700 ? 4 : 2) labels += `<text x="${at(year)}" y="${height - 12}">${year}</text>`;
  const current = events[selected];
  return `<path class="trace" d="M0,${base}${line}H${width}"/>${labels}<path class="marker" d="M${current.x},${base + 6}V${top(current) - 10}"/>`;
}

function drawBench(width: number, height: number): string {
  const length = vertical ? height : width;
  const breadth = vertical ? width : height;
  const before = vertical ? 30 : Math.max(165, width * 0.145);
  const after = vertical ? 14 : 38;
  const at = (year: number) => before + ((year - firstYear) / (lastYear - firstYear)) * (length - before - after);
  const point = (along: number, across: number) => (vertical ? `${across.toFixed(1)},${along.toFixed(1)}` : `${along.toFixed(1)},${across.toFixed(1)}`);
  const labelX = Math.max(16, width * 0.035);
  let out = '';
  for (let year = firstYear; year < lastYear; year++) {
    const along = at(year);
    out += `<path class="grid" d="M${point(along, 0)}L${point(along, breadth)}"/>`;
    if (vertical) out += `<text class="small" x="5" y="${along + 16}">${year}</text>`;
    else if (width > 1050 || (year - firstYear) % 2 === 0) out += `<text x="${along + 5}" y="${height - 10}">${year}</text>`;
  }

  const origin = vertical ? 46 : 8;
  const usable = breadth - origin - (vertical ? 6 : 32);
  const band = usable * (vertical ? 0.155 : 0.16);
  const unit = vertical ? 3.6 : Math.max(3, width / 340);
  channels.forEach((channel, index) => {
    if (channel.wave === 'bar') return;
    const start = origin + band * index;
    const base = start + band * (vertical ? 0.28 : 0.74);
    const amplitude = (vertical ? 1 : -1) * band * (vertical ? 0.62 : 0.6);
    const mine = events.filter((event) => event.channel === index).map((event) => {
      const along = at(event.start);
      const across = base + amplitude * event.weight * 0.6;
      [event.x, event.y] = vertical ? [across, along] : [along, across];
      [event.x2, event.y2] = [event.x, event.y];
      return { along, weight: event.weight };
    });
    const wave = waves[channel.wave];
    let path = '';
    for (let along = vertical ? 24 : 0; along <= length; along++) {
      let value = 0;
      for (const event of mine) {
        const u = (along - event.along) / unit;
        if (u > -9 && u < 16) value += event.weight * wave(u);
      }
      path += `${path ? 'L' : 'M'}${point(along, base + amplitude * compress(value))}`;
    }
    out += `<path class="wave s${index}" d="${path}"/>`;
    out += vertical
      ? `<text class="small f${index}" x="${base - 5}" y="15">${channel.short}</text>`
      : `<text class="label f${index}" x="${labelX}" y="${base - 10}">${channel.label}</text>`;
  });

  const start = origin + band * waveChannels;
  const space = usable - band * waveChannels;
  const step = (space - (vertical ? 10 : 16)) / laneEnds.length;
  events.forEach((event, index) => {
    if (event.channel !== codeChannel) return;
    const across = start + (vertical ? 8 : 14) + step * event.lane;
    const from = at(event.start);
    const to = Math.max(from + 5, at(event.end ?? event.start));
    [event.x, event.y, event.x2, event.y2] = vertical ? [across, from, across, to] : [from, across, to, across];
    out += `<path class="bar s${codeChannel}${index === selected ? ' on' : ''}" d="M${point(from, across)}L${point(to, across)}"/>`;
  });
  out += vertical
    ? `<text class="small f${codeChannel}" x="${start + 5}" y="15">${channels[codeChannel].short}</text>`
    : `<text class="label f${codeChannel}" x="${labelX}" y="${start + space * 0.55}">${channels[codeChannel].label}</text>`;

  const current = events[selected];
  const along = vertical ? current.y : current.x;
  out += `<path class="cursor" d="M${point(along, 0)}L${point(along, breadth)}"/>`;
  if (current.channel !== codeChannel) out += `<circle class="dot" cx="${current.x}" cy="${current.y}" r="5.5"/>`;
  return out;
}

function element(tag: string, text: string, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function drawReadout() {
  const event = events[selected];
  const meta = element('p', '', 'meta');
  meta.append(element('span', event.kind, `kind f${event.channel}`), ` ${event.date}`);
  const title = element(event.url ? 'a' : 'span', event.title, 'title');
  title.lang = event.lang;
  if (event.url) title.setAttribute('href', event.url);
  const detail = [event.detail.replace(/\.$/, ''), event.measure].filter(Boolean).join('. ');
  readout.replaceChildren(meta, title, element('p', detail, 'meta'));
  svg.setAttribute('aria-valuenow', String(selected));
  svg.setAttribute('aria-valuetext', `${event.date}, ${event.kind}: ${event.title}`);
}

function draw() {
  const { clientWidth: width, clientHeight: height } = svg;
  if (!width || !height) return;
  vertical = getView() === 'bench' && width < 700;
  svg.innerHTML = getView() === 'bench' ? drawBench(width, height) : drawSignal(width, height);
  drawReadout();
}

function select(index: number) {
  const next = Math.max(0, Math.min(events.length - 1, index));
  if (next === selected) return;
  selected = next;
  draw();
}

const outside = (value: number, from: number, to: number) => Math.max(0, from - value, value - to);

function selectNearest(pointer: PointerEvent) {
  const box = svg.getBoundingClientRect();
  const x = pointer.clientX - box.left;
  const y = pointer.clientY - box.top;
  let best = Infinity;
  let index = selected;
  events.forEach((event, candidate) => {
    const along = vertical ? outside(y, event.y, event.y2) : outside(x, event.x, event.x2);
    const across = Math.abs(vertical ? x - event.x : y - event.y);
    const distance = getView() === 'signal' ? Math.abs(event.x - x) : vertical ? along * 0.7 + across : along + across * 0.7;
    if (distance < best) { best = distance; index = candidate; }
  });
  select(index);
}

svg.addEventListener('pointermove', selectNearest);
svg.addEventListener('pointerdown', selectNearest);
svg.addEventListener('keydown', (event) => {
  const target = {
    ArrowRight: selected + 1, ArrowDown: selected + 1, ArrowLeft: selected - 1, ArrowUp: selected - 1, Home: 0, End: events.length - 1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  select(target);
});
/** Keeps the keyboard order in step with the visual order, which CSS sets before this runs. */
function placeChart() {
  const chart = svg.closest('.chart')!;
  const intro = document.querySelector('.intro')!;
  if (getView() === 'bench') intro.before(chart);
  else intro.after(chart);
}

document.addEventListener('view:change', () => {
  placeChart();
  draw();
});
new ResizeObserver(draw).observe(svg);
placeChart();
draw();
