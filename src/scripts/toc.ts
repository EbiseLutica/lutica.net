import type { MarkdownHeading } from 'astro';

/** 目次の1項目。子に下位の見出しを持つ */
export type TocItem = MarkdownHeading & { children: TocItem[] };

/**
 * 平坦な見出し配列を depth に基づいて目次のツリーに組み立てる。
 * minDepth〜maxDepth の見出しだけを対象にする。
 */
export function buildToc(headings: MarkdownHeading[], minDepth = 2, maxDepth = 3): TocItem[] {
    const root: TocItem[] = [];
    const stack: TocItem[] = [];
    for (const heading of headings.filter(h => h.depth >= minDepth && h.depth <= maxDepth)) {
        const item: TocItem = { ...heading, children: [] };
        while (stack.length > 0 && stack[stack.length - 1].depth >= item.depth) {
            stack.pop();
        }
        (stack.length > 0 ? stack[stack.length - 1].children : root).push(item);
        stack.push(item);
    }
    return root;
}
