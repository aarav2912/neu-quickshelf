import { useState, useEffect, useCallback } from 'react';
import { storage, clipboard, os, filesystem } from '@neutralinojs/lib';

const STORAGE_KEY = 'qs_snippets_v1';
const TAGS_KEY    = 'qs_tags_v1';

function generateId() {
  return `sn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const LANG_COLORS = {
  javascript: '#f0db4f', typescript: '#3178c6', python: '#3572a5',
  bash: '#89e051', rust: '#dea584', go: '#00add8', css: '#563d7c',
  html: '#e44b23', sql: '#e38c00', json: '#929292', yaml: '#cb171e', other: '#888888',
};

export const LANGUAGES = Object.keys(LANG_COLORS);

export function useSnippets() {
  const [snippets, setSnippets] = useState([]);
  const [tags,     setTags    ] = useState([]);
  const [loaded,   setLoaded  ] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const raw = await storage.getData(STORAGE_KEY);
        setSnippets(JSON.parse(raw));
      } catch { setSnippets([]); }
      try {
        const rawTags = await storage.getData(TAGS_KEY);
        setTags(JSON.parse(rawTags));
      } catch { setTags([]); }
      setLoaded(true);
    }
    load();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    storage.setData(STORAGE_KEY, JSON.stringify(snippets)).catch(console.error);
  }, [snippets, loaded]);

  useEffect(() => {
    if (!loaded) return;
    storage.setData(TAGS_KEY, JSON.stringify(tags)).catch(console.error);
  }, [tags, loaded]);

  const addSnippet = useCallback((snippet) => {
    const entry = {
      id: generateId(), title: snippet.title || 'Untitled',
      code: snippet.code || '', language: snippet.language || 'other',
      tags: snippet.tags || [], note: snippet.note || '',
      pinned: false, usageCount: 0,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    setSnippets(prev => [entry, ...prev]);
    return entry;
  }, []);

  const updateSnippet = useCallback((id, patch) => {
    setSnippets(prev => prev.map(s => s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s));
  }, []);

  const deleteSnippet = useCallback(async (id) => {
    const confirm = await os.showMessageBox('Delete Snippet', 'Delete this snippet? This cannot be undone.', 'YES_NO', 'WARNING');
    if (confirm === 'YES') setSnippets(prev => prev.filter(s => s.id !== id));
  }, []);

  const pinSnippet = useCallback((id) => {
    setSnippets(prev => prev.map(s => s.id === id ? { ...s, pinned: !s.pinned } : s));
  }, []);

  const copySnippet = useCallback(async (id) => {
    const snippet = snippets.find(s => s.id === id);
    if (!snippet) return;
    await clipboard.setClipboardText(snippet.code);
    setSnippets(prev => prev.map(s => s.id === id ? { ...s, usageCount: (s.usageCount || 0) + 1 } : s));
  }, [snippets]);

  const importFromClipboard = useCallback(async () => {
    const text = await clipboard.getClipboardText();
    if (!text.trim()) {
      await os.showMessageBox('Empty Clipboard', 'Clipboard is empty.', 'OK', 'WARNING');
      return null;
    }
    return text;
  }, []);

  const exportAll = useCallback(async () => {
    const home = await os.getPath('home');
    const path = `${home}/quickshelf_export_${Date.now()}.json`;
    await filesystem.writeFile(path, JSON.stringify(snippets, null, 2));
    await clipboard.setClipboardText(path);
    await os.showMessageBox('Export Complete', `${snippets.length} snippets exported to:\n${path}`, 'OK', 'INFO');
  }, [snippets]);

  const importFromFile = useCallback(async () => {
    try {
      const result = await os.showOpenDialog('Import Snippets', { filters: [{ name: 'JSON', extensions: ['json'] }] });
      if (!result || result.length === 0) return;
      const raw  = await filesystem.readFile(result[0]);
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) throw new Error('Expected an array of snippets');
      setSnippets(prev => [...data.map(s => ({ ...s, id: generateId() })), ...prev]);
      await os.showMessageBox('Import Complete', `${data.length} snippets imported.`, 'OK', 'INFO');
    } catch (e) {
      await os.showMessageBox('Import Failed', e.message, 'OK', 'ERROR');
    }
  }, []);

  const addTag    = useCallback((tag) => setTags(prev => prev.includes(tag) ? prev : [...prev, tag]), []);
  const removeTag = useCallback((tag) => {
    setTags(prev => prev.filter(t => t !== tag));
    setSnippets(prev => prev.map(s => ({ ...s, tags: s.tags.filter(t => t !== tag) })));
  }, []);

  return {
    snippets, tags, loaded,
    addSnippet, updateSnippet, deleteSnippet, pinSnippet, copySnippet,
    importFromClipboard, exportAll, importFromFile, addTag, removeTag,
  };
}
