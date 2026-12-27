import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import TurndownService from 'turndown';

const EMPTY_LINE_MARKER = '&nbsp;';
const NESTED_EMPTY_PARAGRAPH_CONTAINERS = ['LI', 'TD', 'TH', 'BLOCKQUOTE'];

const markdownProcessor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeStringify);

function hasOnlyBreakContent(node: HTMLElement): boolean {
    return Array.from(node.childNodes).every((child) => {
        if (child.nodeType === 3) {
            return (child.nodeValue ?? '').replace(/\u00a0/g, '').trim() === '';
        }

        if (child.nodeType === 1) {
            return (child as HTMLElement).nodeName === 'BR';
        }

        return true;
    });
}

function isEmptyParagraph(node: HTMLElement): boolean {
    if (node.nodeName !== 'P') {
        return false;
    }

    const parentName = node.parentNode?.nodeName;

    if (parentName && NESTED_EMPTY_PARAGRAPH_CONTAINERS.includes(parentName)) {
        return false;
    }

    return hasOnlyBreakContent(node);
}

const turndown = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    strongDelimiter: '**',
    linkStyle: 'inlined',
    blankReplacement: (_content, node) => {
        if (isEmptyParagraph(node)) {
            return `\n\n${EMPTY_LINE_MARKER}\n\n`;
        }

        return (node as HTMLElement & { isBlock?: boolean }).isBlock
            ? '\n\n'
            : '';
    },
});

turndown.addRule('emptyParagraph', {
    filter: (node) => isEmptyParagraph(node),
    replacement: () => `\n\n${EMPTY_LINE_MARKER}\n\n`,
});

function cellToMarkdown(cell: HTMLElement): string {
    const markdown = turndown.turndown(cell.innerHTML).trim();

    if (markdown === EMPTY_LINE_MARKER) {
        return '';
    }

    return markdown
        .replace(/\s*&nbsp;\s*/g, ' ')
        .replace(/\r?\n+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\|/g, '\\|')
        .trim();
}

function tableToMarkdown(table: HTMLElement): string {
    const rows = Array.from(table.querySelectorAll('tr'))
        .map((row) =>
            Array.from(row.children)
                .filter(
                    (cell) => cell.nodeName === 'TD' || cell.nodeName === 'TH',
                )
                .map((cell) => cellToMarkdown(cell as HTMLElement)),
        )
        .filter((row) => row.length > 0);

    if (rows.length === 0) {
        return '';
    }

    const columnCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
    const normalizeRow = (row: string[]) =>
        Array.from({ length: columnCount }, (_, index) => row[index] ?? '');
    const formatRow = (row: string[]) => `| ${normalizeRow(row).join(' | ')} |`;
    const firstRow = table.querySelector('tr');
    const hasHeader = firstRow
        ? Array.from(firstRow.children).some((cell) => cell.nodeName === 'TH')
        : false;
    const headerRow = hasHeader
        ? rows[0]
        : Array.from({ length: columnCount }, () => '');
    const bodyRows = hasHeader ? rows.slice(1) : rows;
    const delimiterRow = `| ${Array.from({ length: columnCount }, () => '---').join(' | ')} |`;

    return `\n\n${[
        formatRow(headerRow),
        delimiterRow,
        ...bodyRows.map(formatRow),
    ].join('\n')}\n\n`;
}

turndown.addRule('table', {
    filter: 'table',
    replacement: (_content, node) => tableToMarkdown(node),
});

turndown.addRule('strikethrough', {
    filter: (node) => ['DEL', 'S', 'STRIKE'].includes(node.nodeName),
    replacement: (content) => `~~${content}~~`,
});

turndown.addRule('underline', {
    filter: 'u',
    replacement: (content) => content,
});

function restoreEmptyParagraphs(html: string): string {
    return html.replace(
        /<p>(?:&nbsp;|&#160;|&#xa0;|\u00a0|\s)*<\/p>/gi,
        '<p></p>',
    );
}

export function markdownToHtml(markdown: string | null | undefined): string {
    const source = (markdown ?? '').trim();

    if (source === '') {
        return '';
    }

    return restoreEmptyParagraphs(
        String(markdownProcessor.processSync(source)),
    );
}

export function htmlToMarkdown(html: string | null | undefined): string {
    const source = (html ?? '').trim();

    if (source === '' || source === '<p></p>') {
        return '';
    }

    return turndown.turndown(source).trim();
}
