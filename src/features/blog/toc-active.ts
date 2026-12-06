/** A heading's anchor and the top of its box on screen. */
export interface HeadingTop {
  readonly slug: string;
  readonly top: number;
}

/**
 * The heading of the section being read, given each heading's top on screen
 * in document order: the last one whose top has risen above `readingLine`.
 * At the page's end, where the last sections are too short to reach that
 * line, it is the last heading that has come onto the screen at all. Before
 * the first heading it is none.
 */
export function pickCurrentHeading(
  tops: readonly HeadingTop[],
  readingLine: number,
  viewport: { readonly height: number; readonly isAtEnd: boolean }
): string | undefined {
  const line = viewport.isAtEnd ? viewport.height : readingLine;
  return tops.findLast(({ top }) => top <= line)?.slug;
}

/** Where an entry and the scrolling column that holds it sit on screen. */
export interface EntryInColumn {
  readonly columnHeight: number;
  readonly columnTop: number;
  readonly entryHeight: number;
  readonly entryTop: number;
  readonly scrollTop: number;
}

/**
 * The column's scroll position that brings a marked entry back to its middle,
 * or `undefined` while the entry already sits inside the column with
 * `margin` to spare on either side, so the column moves only when the mark
 * nears an edge.
 */
export function scrollToReveal(
  { columnHeight, columnTop, entryHeight, entryTop, scrollTop }: EntryInColumn,
  margin: number
): number | undefined {
  const offset = entryTop - columnTop;
  if (offset >= margin && offset + entryHeight <= columnHeight - margin) {
    return undefined;
  }
  return Math.max(0, scrollTop + offset - (columnHeight - entryHeight) / 2);
}
