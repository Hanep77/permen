import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import TurndownService from 'turndown';

const markdownProcessor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeStringify);

const turndown = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    strongDelimiter: '**',
    linkStyle: 'inlined',
});

turndown.addRule('strikethrough', {
    filter: (node) => ['DEL', 'S', 'STRIKE'].includes(node.nodeName),
    replacement: (content) => `~~${content}~~`,
});

turndown.addRule('underline', {
    filter: 'u',
    replacement: (content) => content,
});

export function markdownToHtml(markdown: string | null | undefined): string {
    const source = (markdown ?? '').trim();

    if (source === '') {
        return '';
    }

    return String(markdownProcessor.processSync(source));
}

export function htmlToMarkdown(html: string | null | undefined): string {
    const source = (html ?? '').trim();

    if (source === '' || source === '<p></p>') {
        return '';
    }

    return turndown.turndown(source).trim();
}
