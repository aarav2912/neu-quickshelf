import React, { useState, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import SnippetList from './components/SnippetList';
import SnippetEditor from './components/SnippetEditor';
import SnippetDetail from './components/SnippetDetail';
import { useSnippets, LANG_COLORS } from './hooks/useSnippets';
import styles from './App.module.css';

export default function App() {
  const store = useSnippets();
  const [selectedId, setSelectedId] = useState(null);
  const [editingId,  setEditingId ] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [query,      setQuery     ] = useState('');
  const [filterLang, setFilterLang] = useState('');
  const [filterTag,  setFilterTag ] = useState('');
  const [sortBy,     setSortBy    ] = useState('createdAt');

  const filtered = useMemo(() => {
    let list = [...store.snippets];
    if (query)      list = list.filter(s => s.title.toLowerCase().includes(query.toLowerCase()) || s.code.toLowerCase().includes(query.toLowerCase()));
    if (filterLang) list = list.filter(s => s.language === filterLang);
    if (filterTag)  list = list.filter(s => s.tags?.includes(filterTag));
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'usage') return (b.usageCount || 0) - (a.usageCount || 0);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return b.createdAt - a.createdAt;
    });
    return list;
  }, [store.snippets, query, filterLang, filterTag, sortBy]);

  const selected = store.snippets.find(s => s.id === selectedId) || null;
  const editing  = editingId ? store.snippets.find(s => s.id === editingId) : null;

  function openNew()  { setEditingId(null); setShowEditor(true); }
  function openEdit(id) { setEditingId(id); setShowEditor(true); }
  function closeEditor() { setShowEditor(false); setEditingId(null); }

  async function handleSave(data) {
    if (editingId) { store.updateSnippet(editingId, data); setSelectedId(editingId); }
    else { const c = store.addSnippet(data); setSelectedId(c.id); }
    closeEditor();
  }

  async function handleImportClipboard() {
    const text = await store.importFromClipboard();
    if (text) { window.__qs_prefill = text; setEditingId(null); setShowEditor(true); }
  }

  return (
    <div className={styles.root}>
      <TitleBar onNew={openNew} onExport={store.exportAll} onImportFile={store.importFromFile} />
      <div className={styles.body}>
        <Sidebar snippets={store.snippets} tags={store.tags} filterTag={filterTag} filterLang={filterLang}
          onFilterTag={setFilterTag} onFilterLang={setFilterLang}
          onAddTag={store.addTag} onRemoveTag={store.removeTag} LANG_COLORS={LANG_COLORS} />
        <SnippetList snippets={filtered} selectedId={selectedId} onSelect={setSelectedId}
          query={query} onQueryChange={setQuery} sortBy={sortBy} onSortChange={setSortBy}
          onNew={openNew} onImportClipboard={handleImportClipboard} LANG_COLORS={LANG_COLORS} />
        <div className={styles.detail}>
          <AnimatePresence mode="wait">
            {showEditor
              ? <SnippetEditor key="editor" snippet={editing} tags={store.tags} onSave={handleSave} onCancel={closeEditor} onAddTag={store.addTag} />
              : selected
                ? <SnippetDetail key={selected.id} snippet={selected} onCopy={store.copySnippet} onPin={store.pinSnippet} onEdit={() => openEdit(selected.id)} onDelete={async () => { await store.deleteSnippet(selected.id); setSelectedId(null); }} />
                : <div key="empty" className={styles.emptyDetail}>
                    <span className={styles.emptyIcon}>⊞</span>
                    <span className={styles.emptyText}>Select a snippet or create one</span>
                    <button className={styles.emptyBtn} onClick={openNew}>+ New Snippet</button>
                  </div>
            }
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
