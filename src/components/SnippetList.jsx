import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './SnippetList.module.css';

function SnippetCard({ snippet, selected, onSelect, LANG_COLORS }) {
  const lines = snippet.code.split('\n').length;
  const langColor = LANG_COLORS[snippet.language] || '#888';
  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
      className={`${styles.card} ${selected ? styles.selected : ''}`} onClick={() => onSelect(snippet.id)}>
      <div className={styles.cardTop}>
        <span className={styles.langDot} style={{ background: langColor }} />
        {snippet.pinned && <span className={styles.pin}>◈</span>}
        <span className={styles.title}>{snippet.title}</span>
        {snippet.usageCount > 0 && <span className={styles.usage}>×{snippet.usageCount}</span>}
      </div>
      <pre className={styles.preview}>{snippet.code.split('\n').slice(0, 3).join('\n')}{lines > 3 ? '\n…' : ''}</pre>
      <div className={styles.cardBottom}>
        <span className={styles.lang}>{snippet.language}</span>
        <span className={styles.lines}>{lines}L</span>
        {(snippet.tags || []).slice(0, 2).map(t => <span key={t} className={styles.tag}>#{t}</span>)}
      </div>
    </motion.div>
  );
}

export default function SnippetList({ snippets, selectedId, onSelect, query, onQueryChange, sortBy, onSortChange, onNew, onImportClipboard, LANG_COLORS }) {
  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <input className={styles.search} placeholder="Search snippets…" value={query} onChange={e => onQueryChange(e.target.value)} />
        <select className={styles.sort} value={sortBy} onChange={e => onSortChange(e.target.value)}>
          <option value="createdAt">Recent</option>
          <option value="usage">Most used</option>
          <option value="title">A–Z</option>
        </select>
      </div>
      <div className={styles.quickActions}>
        <button className={styles.qaBtn} onClick={onNew}>+ New snippet</button>
        <button className={styles.qaBtn} onClick={onImportClipboard}>⊡ From clipboard</button>
      </div>
      <div className={styles.list}>
        <AnimatePresence>
          {snippets.length === 0 && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={styles.empty}>{query ? 'No snippets match.' : 'No snippets yet. Create one!'}</motion.div>}
          {snippets.map(s => <SnippetCard key={s.id} snippet={s} selected={s.id === selectedId} onSelect={onSelect} LANG_COLORS={LANG_COLORS} />)}
        </AnimatePresence>
      </div>
    </div>
  );
}
