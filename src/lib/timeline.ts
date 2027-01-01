import { channels } from '../config';
import repos from '../data/repos.json';
import { getPostDate, getPostUrl, sortPosts, type Post } from './posts';

export interface TimelineEvent {
  kind: string;
  channel: number;
  title: string;
  lang: string;
  detail: string;
  /** What the amplitude is based on, such as "52 commits". */
  measure: string;
  date: string;
  year: number;
  /** Position in fractional years. */
  start: number;
  end?: number;
  url?: string;
  /** Relative amplitude within comparable events, from 0.2 to 1. */
  weight: number;
}

type Draft = Omit<TimelineEvent, 'weight' | 'start'> & { start?: number; size: number };

const aliases: Record<string, string> = { Supvervision: 'Supervision' };

function channelOf(kind: string): number {
  const index = channels.findIndex((channel) => (channel.kinds as readonly string[]).includes(kind));
  if (index < 0) throw new Error(`Timeline kind "${kind}" belongs to no channel. Add it to channels in src/config.ts.`);
  return index;
}

function toYears(date: Date): number {
  const year = date.getUTCFullYear();
  const from = Date.UTC(year, 0, 1);
  return year + (date.getTime() - from) / (Date.UTC(year + 1, 0, 1) - from);
}

function toPlainText(markdown: string): string {
  return markdown
    .replace(/\\([^\w\s])/g, '$1')
    .replace(/\[((?:[^[\]]|\[[^\]]*\])+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1')
    .replace(/\s*\[pdf\]/g, '')
    .replace(/[*_]/g, '')
    .trim();
}

/** Allows one level of parentheses inside the URL. */
const firstUrl = (markdown: string) => markdown.match(/\]\((https?:(?:[^()\s]|\([^()\s]*\))+)\)/)?.[1];

/** Reads `[Kind] **"Title"** at Venue` entries below `## YYYY` headings, with optional material lists. */
function parseWorks(markdown: string): Draft[] {
  const works: Draft[] = [];
  let year: number | undefined;
  let current: Draft | undefined;
  for (const line of markdown.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const heading = line.match(/^#+\s+(.*)$/);
    if (heading) {
      year = /^\d{4}$/.test(heading[1].trim()) ? Number(heading[1]) : undefined;
      current = undefined;
      continue;
    }
    if (!year) continue;
    const entry = line.match(/^\[([^\]]+)\]\s+(.*)$/);
    if (entry) {
      const kind = aliases[entry[1]] ?? entry[1];
      const text = toPlainText(entry[2]);
      const quoted = text.match(/^"(.+?)"\s*(?:at|in)?\s*(.*)$/);
      const ownUrl = entry[2].match(/^\*\*"\[/) ? firstUrl(entry[2]) : undefined;
      current = {
        kind, channel: channelOf(kind), title: quoted?.[1] ?? text, lang: 'en', detail: quoted?.[2] ?? '',
        measure: '', date: String(year), year, url: ownUrl, size: ownUrl ? 1 : 0,
      };
      works.push(current);
    } else if (current && /^\s*- /.test(line) && firstUrl(line)) {
      current.size += 1;
      current.url ??= firstUrl(line);
    }
  }
  if (!works.length) throw new Error('No works found in pages/about.md');
  for (const work of works) {
    if (work.size) work.measure = `${work.size} linked ${work.size === 1 ? 'material' : 'materials'}`;
    work.size += 1;
  }
  return works;
}

function fromPosts(posts: Post[]): Draft[] {
  return sortPosts(posts).map((post) => {
    const date = getPostDate(post);
    const length = (post.body ?? '').length;
    return {
      kind: 'Post', channel: channelOf('Post'), title: post.data.title, lang: post.data.locale ?? 'en',
      detail: post.data.tags.join(', '), measure: `${length.toLocaleString('en-US')} characters`,
      date: date.toISOString().slice(0, 10), year: date.getUTCFullYear(), start: toYears(date),
      url: getPostUrl(post), size: Math.sqrt(length),
    };
  });
}

function fromRepos(): Draft[] {
  return repos.map((repo) => {
    const [from, to] = [repo.from.slice(0, 7), repo.to.slice(0, 7)];
    return {
      kind: 'Code', channel: channelOf('Code'), title: repo.name, lang: 'en', detail: repo.description,
      measure: `${repo.commits} ${repo.commits === 1 ? 'commit' : 'commits'}`,
      date: from === to ? from : `${from} to ${to}`, year: Number(repo.from.slice(0, 4)),
      start: toYears(new Date(repo.from)), end: toYears(new Date(repo.to)),
      url: repo.url, size: Math.log(1 + repo.commits),
    };
  });
}

/** All events, oldest first. */
export function getTimeline(posts: Post[], aboutMarkdown: string): TimelineEvent[] {
  const works = parseWorks(aboutMarkdown);
  // Works only have a year, so spread the ones sharing a channel evenly across it.
  const groups = Map.groupBy(works, (work) => `${work.channel}-${work.year}`);
  for (const group of groups.values()) {
    group.forEach((work, index) => { work.start = work.year + (group.length - index) / (group.length + 1); });
  }
  return [fromPosts(posts), works, fromRepos()]
    .flatMap((drafts) => {
      const largest = Math.max(...drafts.map((draft) => draft.size));
      return drafts.map(({ size, start, ...draft }) => ({ ...draft, start: start ?? draft.year, weight: 0.2 + 0.8 * (size / largest) }));
    })
    .sort((a, b) => a.start - b.start);
}
