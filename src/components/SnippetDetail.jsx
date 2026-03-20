import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { clipboard } from '@neutralinojs/lib';
import { LANG_COLORS } from '../hooks/useSnippets';
import styles from './SnippetDetail.module.css';

function formatDate(ts) {
  return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function SnippetDetail({ snippet, onCopy, onPin, onEdit, onDelete }) {
  const [copied,   setCopied  ] = useState(false);
  const [copyLine, setCopyLine] = useState(null);

  const handleCopy = useCallback(async () => {
    await onCopy(snippet.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }, [onCopy, snippet.id]);

  const handleCopyLine = useCallback(async (line, idx) => {
    await clipboard.setClipboardText(line);
    setCopyLine(idx);
    setTimeout(() => setCopyLine(null), 1200);
  }, []);

  const lines = snippet.code.split('\n');
  const langColor = LANG_COLORS[snippet.language] || '#888';

  return (
    <motion.div className={styles.root} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.18 }}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.langPill} style={{ background: `${langColor}22`, color: langColor, borderColor: `${langColor}44` }}>{snippet.language}</span>
          {snippet.pinned && <span className={styles.pinnedBadge}>◈ pinned</span>}
        </div>
        <div className={styles.headerActions}>
          <button className={`${styles.actionBtn} ${snippet.pinned ? styles.active : ''}`} onClick={() => onPin(snippet.id)} title="Pin">◈</button>
          <button className={styles.actionBtn} onClick={onEdit} title="Edit">✎</button>
          <button className={`${styles.actionBtn} ${styles.danger}`} onClick={onDelete} title="Delete">⊗</button>
          <button className={`${styles.copyBtn} ${copied ? styles.copied : ''}`} onClick={handleCopy}>
            {copied ? '✓ Copied!' : '⊡ Copy All'}
          </button>
        </div>
      </div>

      <div className={styles.meta}>
        <h2 className={styles.title}>{snippet.title}</h2>
        <div className={styles.metaRow}>
          <span>Created {formatDate(snippet.createdAt)}</span>
          <span>· {lines.length} lines</span>
          <span>· {new TextEncoder().encode(snippet.code).length} bytes</span>
          {snippet.usageCount > 0 && <span>· copied {snippet.usageCount}×</span>}
        </div>
        {(snippet.tags || []).length > 0 && (
          <div className={styles.tags}>{snippet.tags.map(t => <span key={t} className={styles.tag}>#{t}</span>)}</div>
        )}
        {snippet.note && <div className={styles.note}>{snippet.note}</div>}
      </div>

      <div className={styles.codeWrap}>
        <div className={styles.codeHeader}>
          <span className={styles.codeLabel}>Code</span>
          <span className={styles.codeHint}>click a line to copy it</span>
        </div>
        <div className={styles.codeBody}>
          <div className={styles.lineNums}>
            {lines.map((_, i) => <span key={i} className={styles.lineNum}>{i + 1}</span>)}
          </div>
          <pre className={styles.code}>
            {lines.map((line, i) => (
              <div key={i} className={`${styles.codeLine} ${copyLine === i ? styles.copiedLine : ''}`} onClick={() => handleCopyLine(line, i)} title="Click to copy line">
                {line || ' '}
              </div>
            ))}
          </pre>
        </div>
      </div>
    </motion.div>
  );
}
