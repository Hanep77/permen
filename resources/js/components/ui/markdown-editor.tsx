"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { PluginKey, TextSelection } from '@tiptap/pm/state';
import { Bold, Code, Heading1, Heading2, Italic, List, ListOrdered, Strikethrough, Table2, TextQuote, Trash2, Unlink, Link as LinkIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { htmlToMarkdown, markdownToHtml } from '@/lib/markdown';

const bubbleMenuKey = new PluginKey('markdownEditorBubbleMenu');

export interface MarkdownEditorProps {
    label?: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    hint?: string;
    placeholder?: string;
    required?: boolean;
    height?: number;
    preview?: 'live' | 'edit' | 'preview';
    id?: string;
    variant?: 'default' | 'plain';
}

function ToolbarButton({
    active = false,
    label,
    onClick,
    children,
}: {
    active?: boolean;
    label: string;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClick}
            className={cn(
                'flex size-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-on-surface/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                active && 'bg-primary-container text-on-primary-container hover:bg-primary-container',
            )}
        >
            {children}
        </button>
    );
}

function TableActionButton({
    label,
    title,
    onClick,
}: {
    label: string;
    title: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            title={title}
            aria-label={title}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClick}
            className="text-label-small text-on-surface-variant hover:bg-on-surface/10 focus-visible:ring-primary rounded-full px-2 py-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
            {label}
        </button>
    );
}

export function MarkdownEditor({
    label,
    value,
    onChange,
    error,
    hint,
    placeholder = 'Tell your story…',
    required,
    height = 200,
    id,
    variant = 'default',
}: MarkdownEditorProps) {
    const editorId = id || label?.toLowerCase().replace(/\s+/g, '-') || 'markdown-editor';
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const lastMarkdownRef = useRef(value ?? '');
    const contextMenuPositionRef = useRef<{
        x: number;
        y: number;
    } | null>(null);
    const menuElementRef = useRef<HTMLDivElement | null>(null);

    const extensions = useMemo(
        () => [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
                link: {
                    openOnClick: false,
                    autolink: true,
                    defaultProtocol: 'https',
                },
            }),
            Placeholder.configure({
                placeholder,
                emptyEditorClass: 'is-editor-empty',
                emptyNodeClass: 'is-empty',
            }),
            Image,
            Table.configure({
                resizable: false,
            }),
            TableRow,
            TableHeader,
            TableCell,
        ],
        [placeholder],
    );

    const editor = useEditor({
        immediatelyRender: false,
        extensions,
        content: markdownToHtml(value),
        editorProps: {
            attributes: {
                id: editorId,
                class: 'medium-editor-content focus:outline-none',
                role: 'textbox',
                'aria-multiline': 'true',
                'aria-invalid': error ? 'true' : 'false',
                'aria-label': label ?? placeholder,
                'aria-required': required ? 'true' : 'false',
            },
            handleDOMEvents: {
                contextmenu: (view, event) => {
                    event.preventDefault();

                    contextMenuPositionRef.current = {
                        x: event.clientX,
                        y: event.clientY,
                    };

                    const coords = view.posAtCoords({
                        left: event.clientX,
                        top: event.clientY,
                    });

                    if (coords) {
                        const { state } = view;
                        const { selection } = state;
                        const isInsideSelection =
                            coords.pos >= selection.from &&
                            coords.pos <= selection.to;

                        if (!isInsideSelection) {
                            view.dispatch(
                                state.tr.setSelection(
                                    TextSelection.near(
                                        state.doc.resolve(coords.pos),
                                    ),
                                ),
                            );
                        }
                    }

                    view.focus();
                    view.dispatch(
                        view.state.tr.setMeta(bubbleMenuKey, 'show'),
                    );

                    return true;
                },
                mousedown: (view, event) => {
                    if (
                        event.button === 0 &&
                        contextMenuPositionRef.current
                    ) {
                        contextMenuPositionRef.current = null;
                        view.dispatch(
                            view.state.tr.setMeta(bubbleMenuKey, 'hide'),
                        );
                    }

                    return false;
                },
            },
        },
        onUpdate: ({ editor: currentEditor }) => {
            const markdown = htmlToMarkdown(currentEditor.getHTML());
            lastMarkdownRef.current = markdown;
            onChangeRef.current(markdown);
        },
    });

    const isTableActive =
        useEditorState({
            editor,
            selector: ({ editor: currentEditor }) =>
                currentEditor?.isActive('table') ?? false,
        }) ?? false;

    useEffect(() => {
        if (!editor) {
            return;
        }

        const incoming = value ?? '';

        if (incoming === lastMarkdownRef.current) {
            return;
        }

        const current = htmlToMarkdown(editor.getHTML());

        if (incoming === current) {
            lastMarkdownRef.current = incoming;

            return;
        }

        lastMarkdownRef.current = incoming;
        editor.commands.setContent(markdownToHtml(incoming), { emitUpdate: false });
    }, [editor, value]);

    useEffect(() => {
        if (!editor) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            if (!contextMenuPositionRef.current) {
                return;
            }

            const target = event.target as Node | null;

            if (
                target &&
                (editor.view.dom.contains(target) ||
                    menuElementRef.current?.contains(target))
            ) {
                return;
            }

            contextMenuPositionRef.current = null;
            editor.view.dispatch(
                editor.state.tr.setMeta(bubbleMenuKey, 'hide'),
            );
        };

        document.addEventListener('pointerdown', handlePointerDown, true);

        return () =>
            document.removeEventListener(
                'pointerdown',
                handlePointerDown,
                true,
            );
    }, [editor]);

    const setLink = () => {
        if (!editor) {
            return;
        }

        const previousUrl = editor.getAttributes('link').href as string | undefined;
        const requested = window.prompt('Link URL', previousUrl ?? 'https://');

        if (requested === null) {
            return;
        }

        const trimmed = requested.trim();

        if (trimmed === '') {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();

            return;
        }

        const href = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)
            ? trimmed
            : `https://${trimmed}`;

        editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    };

    const insertTable = () => {
        if (!editor) {
            return;
        }

        editor
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run();
    };

    const wrapperStyle = {
        '--editor-min-height': `${height}px`,
    } as CSSProperties;

    return (
        <div className="space-y-1.5">
            {label && (
                <label
                    htmlFor={editorId}
                    className="block text-label-medium text-on-surface-variant"
                >
                    {label}
                    {required && <span className="ml-0.5 text-error">*</span>}
                </label>
            )}

            <div
                style={wrapperStyle}
                className={cn(
                    'medium-editor-shell overflow-hidden',
                    variant === 'plain'
                        ? 'medium-editor-plain bg-transparent'
                        : 'rounded-md border border-outline-variant bg-surface-container-lowest transition-colors focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
                    variant !== 'plain' && error && 'border-error focus-within:border-error focus-within:ring-error',
                )}
            >
                {editor ? (
                    <BubbleMenu
                        ref={menuElementRef}
                        editor={editor}
                        pluginKey={bubbleMenuKey}
                        shouldShow={({
                            editor: currentEditor,
                            element,
                            view,
                            state,
                            from,
                            to,
                        }) => {
                            const isChildOfMenu = element.contains(
                                document.activeElement,
                            );

                            if (
                                !(view.hasFocus() || isChildOfMenu) ||
                                !currentEditor.isEditable
                            ) {
                                return false;
                            }

                            if (contextMenuPositionRef.current) {
                                return true;
                            }

                            if (state.selection.empty) {
                                return false;
                            }

                            return (
                                state.doc.textBetween(from, to).length > 0
                            );
                        }}
                        getReferencedVirtualElement={() => {
                            const position = contextMenuPositionRef.current;

                            if (!position) {
                                return null;
                            }

                            const rect = new DOMRect(
                                position.x,
                                position.y,
                                0,
                                0,
                            );

                            return {
                                getBoundingClientRect: () => rect,
                                getClientRects: () => [rect],
                            };
                        }}
                        onClick={() => {
                            if (!contextMenuPositionRef.current) {
                                return;
                            }

                            contextMenuPositionRef.current = null;
                            editor.view.dispatch(
                                editor.state.tr.setMeta(bubbleMenuKey, 'hide'),
                            );
                        }}
                        options={{
                            placement: 'top',
                            offset: 8,
                            flip: true,
                            shift: true,
                            onHide: () => {
                                contextMenuPositionRef.current = null;
                            },
                        }}
                        className="z-[80] flex items-center gap-0.5 rounded-full border border-outline-variant bg-surface-container-high p-1 shadow-elevation-2"
                    >
                        <ToolbarButton
                            label="Bold"
                            active={editor.isActive('bold')}
                            onClick={() => editor.chain().focus().toggleBold().run()}
                        >
                            <Bold className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Italic"
                            active={editor.isActive('italic')}
                            onClick={() => editor.chain().focus().toggleItalic().run()}
                        >
                            <Italic className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Strikethrough"
                            active={editor.isActive('strike')}
                            onClick={() => editor.chain().focus().toggleStrike().run()}
                        >
                            <Strikethrough className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Inline code"
                            active={editor.isActive('code')}
                            onClick={() => editor.chain().focus().toggleCode().run()}
                        >
                            <Code className="size-4" />
                        </ToolbarButton>

                        <span className="mx-0.5 h-5 w-px bg-outline-variant" />

                        <ToolbarButton
                            label="Heading 1"
                            active={editor.isActive('heading', { level: 1 })}
                            onClick={() =>
                                editor.chain().focus().toggleHeading({ level: 1 }).run()
                            }
                        >
                            <Heading1 className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Heading 2"
                            active={editor.isActive('heading', { level: 2 })}
                            onClick={() =>
                                editor.chain().focus().toggleHeading({ level: 2 }).run()
                            }
                        >
                            <Heading2 className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Quote"
                            active={editor.isActive('blockquote')}
                            onClick={() => editor.chain().focus().toggleBlockquote().run()}
                        >
                            <TextQuote className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Bullet list"
                            active={editor.isActive('bulletList')}
                            onClick={() => editor.chain().focus().toggleBulletList().run()}
                        >
                            <List className="size-4" />
                        </ToolbarButton>
                        <ToolbarButton
                            label="Numbered list"
                            active={editor.isActive('orderedList')}
                            onClick={() => editor.chain().focus().toggleOrderedList().run()}
                        >
                            <ListOrdered className="size-4" />
                        </ToolbarButton>

                        <span className="mx-0.5 h-5 w-px bg-outline-variant" />

                        <ToolbarButton
                            label="Add link"
                            active={editor.isActive('link')}
                            onClick={setLink}
                        >
                            <LinkIcon className="size-4" />
                        </ToolbarButton>
                        {editor.isActive('link') ? (
                            <ToolbarButton
                                label="Remove link"
                                onClick={() =>
                                    editor.chain().focus().extendMarkRange('link').unsetLink().run()
                                }
                            >
                                <Unlink className="size-4" />
                            </ToolbarButton>
                        ) : null}

                        <span className="mx-0.5 h-5 w-px bg-outline-variant" />

                        {isTableActive ? (
                            <>
                                <TableActionButton
                                    label="+ Row"
                                    title="Add row below"
                                    onClick={() =>
                                        editor
                                            .chain()
                                            .focus()
                                            .addRowAfter()
                                            .run()
                                    }
                                />
                                <TableActionButton
                                    label="+ Col"
                                    title="Add column to the right"
                                    onClick={() =>
                                        editor
                                            .chain()
                                            .focus()
                                            .addColumnAfter()
                                            .run()
                                    }
                                />
                                <TableActionButton
                                    label="− Row"
                                    title="Delete row"
                                    onClick={() =>
                                        editor
                                            .chain()
                                            .focus()
                                            .deleteRow()
                                            .run()
                                    }
                                />
                                <TableActionButton
                                    label="− Col"
                                    title="Delete column"
                                    onClick={() =>
                                        editor
                                            .chain()
                                            .focus()
                                            .deleteColumn()
                                            .run()
                                    }
                                />
                                <ToolbarButton
                                    label="Delete table"
                                    onClick={() =>
                                        editor
                                            .chain()
                                            .focus()
                                            .deleteTable()
                                            .run()
                                    }
                                >
                                    <Trash2 className="size-4" />
                                </ToolbarButton>
                            </>
                        ) : (
                            <ToolbarButton
                                label="Insert table"
                                onClick={insertTable}
                            >
                                <Table2 className="size-4" />
                            </ToolbarButton>
                        )}
                    </BubbleMenu>
                ) : null}

                <EditorContent editor={editor} className="medium-editor" />
            </div>

            {error && (
                <p id={`${editorId}-error`} className="text-body-small text-error" role="alert">
                    {error}
                </p>
            )}
            {hint && !error && (
                <p id={`${editorId}-hint`} className="text-body-small text-on-surface-variant">
                    {hint}
                </p>
            )}
        </div>
    );
}
