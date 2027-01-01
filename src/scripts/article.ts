const body = document.querySelector<HTMLElement>('.body')!;
const map = document.querySelector<SVGSVGElement>('#article-map')!;
const links = [...document.querySelectorAll<HTMLAnchorElement>('.map-links a')];
const headings = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))!);

const box = () => {
  const children = [...body.children].map((child) => child.getBoundingClientRect());
  const top = Math.min(...children.map((child) => child.top));
  return { top, height: Math.max(...children.map((child) => child.bottom)) - top };
};
const readingLine = () => innerHeight * 0.35;
const progress = () => {
  const { top, height } = box();
  return Math.max(0, Math.min(1, (readingLine() - top) / height));
};
const jumpTo = (fraction: number) => {
  const { top, height } = box();
  scrollTo({ top: top + scrollY + fraction * height - readingLine() });
};
const sigmoid = (value: number) => 1 / (1 + Math.exp(-value));

function level(node: Element): number {
  if (node.matches('pre') || node.querySelector('pre')) return 1;
  return node.matches('img') || node.querySelector('img') ? 0.5 : 0;
}

/**
 * Draws the article as a signal: high where there is code, halfway where there are images.
 */
function drawMap() {
  const { clientWidth: width, clientHeight: height } = map;
  if (!width) return;
  const horizontal = width > height;
  const { top, height: total } = box();
  const inset = horizontal ? 0 : 8;
  const length = horizontal ? width : height - 16;
  const at = (offset: number) => inset + (offset / total) * length;
  const [low, high] = horizontal ? [height - 10, 10] : [10, 44];
  const point = (along: number, across: number) => (horizontal ? `${along.toFixed(1)},${across.toFixed(1)}` : `${across.toFixed(1)},${along.toFixed(1)}`);
  const blocks = [...body.children].map((node) => ({ rect: node.getBoundingClientRect(), level: level(node) })).filter((block) => block.level)
    .map((block) => ({ from: at(block.rect.top - top), to: at(block.rect.bottom - top), level: block.level }));
  let path = '';
  for (let along = at(0); along <= at(total); along++) {
    const value = blocks.reduce((sum, block) => sum + block.level * (sigmoid((along - block.from) / 1.9) - sigmoid((along - block.to) / 1.9)), 0);
    path += `${path ? 'L' : 'M'}${point(along, low + (high - low) * Math.min(1, value))}`;
  }
  const now = progress() * total;
  map.innerHTML = `<path class="wave" d="${path}"/><path class="cursor" d="M${point(at(now), 0)}L${point(at(now), horizontal ? height : 50)}"/>`;
  if (horizontal) return;

  const offsets = headings.map((heading) => heading.getBoundingClientRect().top - top);
  const active = offsets.findLastIndex((offset) => offset <= now + 4);
  let previous = -Infinity;
  links.forEach((link, index) => {
    const y = Math.max(at(offsets[index]), previous + 21);
    link.hidden = y + 5 > height;
    link.style.top = `${Math.min(y - 10, height - 20)}px`;
    if (index === active) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
    previous = y;
  });
  links[0]?.parentElement?.classList.add('placed');
}

map.addEventListener('click', (event) => {
  const rect = map.getBoundingClientRect();
  jumpTo(rect.width > rect.height ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top - 8) / (rect.height - 16));
});

addEventListener('scroll', drawMap, { passive: true });
new ResizeObserver(drawMap).observe(document.body);
drawMap();
