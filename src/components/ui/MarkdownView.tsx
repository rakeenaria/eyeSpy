'use client';

import React, { useEffect, useRef, useState } from 'react';
import styles from './MarkdownView.module.css';

function renderInline(text: string): React.ReactNode[] {
  const starMatches = text.match(/\*\*/g);
  const balanced =
    starMatches && starMatches.length % 2 === 1
      ? text.endsWith('**')
        ? text.slice(0, -2)
        : `${text}**`
      : text;

  const parts = balanced.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={i}>{part.replace(/\*\*$/g, '')}</React.Fragment>;
  });
}

interface MarkdownViewProps {
  content: string;
  className?: string;
  animate?: boolean;
  onTypeProgress?: () => void;
}

export function MarkdownView({
  content,
  className,
  animate = false,
  onTypeProgress,
}: MarkdownViewProps) {
  const [progress, setProgress] = useState<{ target: string; len: number }>(() => ({
    target: content,
    len: animate ? 0 : content.length,
  }));
  const onProgressRef = useRef(onTypeProgress);
  onProgressRef.current = onTypeProgress;

  useEffect(() => {
    if (!animate || !content) {
      setProgress({ target: content, len: content.length });
      return;
    }

    let current = 0;
    setProgress({ target: content, len: 0 });

    const step = Math.max(5, Math.ceil(content.length / 110));
    const timer = window.setInterval(() => {
      current = Math.min(content.length, current + step);
      setProgress({ target: content, len: current });
      onProgressRef.current?.();
      if (current >= content.length) {
        window.clearInterval(timer);
      }
    }, 18);

    return () => window.clearInterval(timer);
  }, [content, animate]);

  const currentLen = !animate
    ? content.length
    : progress.target === content
      ? progress.len
      : 0;
  const isTyping = animate && content.length > 0 && currentLen < content.length;
  const visibleContent = animate ? content.slice(0, currentLen) : content;

  const normalized = visibleContent.replace(/<br\s*\/?>/gi, '\n').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');

  const blocks: React.ReactNode[] = [];
  let listType: 'ol' | 'ul' | null = null;
  let listItems: React.ReactNode[] = [];

  const flushList = (keyBase: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ol') {
      blocks.push(
        <ol key={`ol-${keyBase}`} className={styles.list}>
          {listItems}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`ul-${keyBase}`} className={styles.list}>
          {listItems}
        </ul>
      );
    }
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return;

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushList(idx);
      blocks.push(
        <h3 key={`h-${idx}`} className={styles.heading}>
          {renderInline(headingMatch[1].trim())}
        </h3>
      );
      return;
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      if (listType === 'ul') flushList(idx);
      listType = 'ol';
      listItems.push(<li key={`li-${idx}`}>{renderInline(orderedMatch[1].trim())}</li>);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listType === 'ol') flushList(idx);
      listType = 'ul';
      listItems.push(<li key={`li-${idx}`}>{renderInline(bulletMatch[1].trim())}</li>);
      return;
    }

    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className={styles.paragraph}>
        {renderInline(line)}
      </p>
    );
  });

  flushList(lines.length);

  const rootClass = [styles.root, isTyping ? styles.typing : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  return <div className={rootClass}>{blocks}</div>;
}
