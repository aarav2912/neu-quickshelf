import React, { useState } from 'react';
import styles from './Sidebar.module.css';

export default function Sidebar({ snippets, tags, filterTag, filterLang, onFilterTag, onFilterLang, onAddTag, onRemoveTag, LANG_COLORS }) {
  const [newTag, setNewTag] = useState('');

  const langCounts = snippets.reduce((acc, s) => { acc[s.language] = (acc[s.language] || 0) + 1; return acc; }, {});
  const tagCounts  = snippets.reduce((acc, s) => { (s.tags || []).forEach(t => { acc[t] = (acc[t] || 0) + 1; }); return acc; }, {});

  function handleAddTag(e) {
    e.preventDefault();
    if (newTag.trim()) { onAddTag(newTag.trim().toLowerCase()); setNewTag(''); }
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.section}>
        <span className={styles.sectionLabel}>Languages</span>
        <button className={`${styles.filterChip} ${!filterLang ? styles.active : ''}`} onClick={() => onFilterLang('')}>
          <span>All</span><span className={styles.count}>{snippets.length}</span>
        </button>
        {Object.entries(langCounts).map(([lang, count]) => (
          <button key={lang} className={`${styles.filterChip} ${filterLang === lang ? styles.active : ''}`} onClick={() => onFilterLang(filterLang === lang ? '' : lang)}>
            <span className={styles.langDot} style={{ background: LANG_COLORS[lang] || '#888' }} />
            <span>{lang}</span><span className={styles.count}>{count}</span>
          </button>
        ))}
      </div>

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Tags</span>
        {tags.length === 0 && <span className={styles.empty}>No tags yet</span>}
        {tags.map(tag => (
          <div key={tag} className={styles.tagRow}>
            <button className={`${styles.filterChip} ${filterTag === tag ? styles.active : ''}`} onClick={() => onFilterTag(filterTag === tag ? '' : tag)} style={{ flex: 1 }}>
              <span># {tag}</span><span className={styles.count}>{tagCounts[tag] || 0}</span>
            </button>
            <button className={styles.removeTag} onClick={() => onRemoveTag(tag)}>×</button>
          </div>
        ))}
        <form onSubmit={handleAddTag} className={styles.addTagForm}>
          <input className={styles.tagInput} placeholder="+ add tag" value={newTag} onChange={e => setNewTag(e.target.value)} />
        </form>
      </div>

      <div className={styles.footer}>
        <div className={styles.footerStat}><span className={styles.footerNum}>{snippets.length}</span><span className={styles.footerLabel}>snippets</span></div>
        <div className={styles.footerStat}><span className={styles.footerNum}>{tags.length}</span><span className={styles.footerLabel}>tags</span></div>
        <div className={styles.footerStat}><span className={styles.footerNum}>{snippets.reduce((s, x) => s + (x.usageCount || 0), 0)}</span><span className={styles.footerLabel}>copies</span></div>
      </div>
    </aside>
  );
}
