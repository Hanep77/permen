"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';
import {
    Bold,
    Code,
    Heading1,
    Heading2,
    Italic,
    List,
    ListOrdered,
    Quote,
    Strikethrough,
    TextQuote,
    Unlink,
    Link as LinkIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { htmlToMarkdown, markdownToHtml } from '@/lib/markdown';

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
        },
        onUpdate: ({ editor: currentEditor }) => {
            const markdown = htmlToMarkdown(currentEditor.getHTML());
            lastMarkdownRef.current = markdown;
            onChangeRef.current(markdown);
        },
    });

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
                        editor={editor}
                        options={{ placement: 'top', offset: 8 }}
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
