import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { LANGUAGES, LANG_COLORS } from '../hooks/useSnippets';
import styles from './SnippetEditor.module.css';

function detectLang(code) {
  if (/^(import |export |const |let |var |=>|async )/.test(code)) return 'javascript';
  if (/^(def |import |from |class |print\()/.test(code))           return 'python';
  if (/#!(\/usr\/bin\/env\s+)?(bash|sh)/.test(code))              return 'bash';
  if (/^\s*(echo |export |source |mkdir )/.test(code))            return 'bash';
  if (/^fn |use std::|impl /.test(code))                          return 'rust';
  if (/^(package main|func |import \()/.test(code))               return 'go';
  if (/^(SELECT|INSERT|UPDATE|DELETE|CREATE)/i.test(code))        return 'sql';
  if (code.trim().startsWith('<'))                                 return 'html';
  if (/^(\.|#|:root|body\s*\{)/.test(code))                       return 'css';
  try { JSON.parse(code); return 'json'; } catch {}
  return null;
}

export default function SnippetEditor({ snippet, tags, onSave, onCancel, onAddTag }) {
  const isEdit = Boolean(snippet);

  const prefill = window.__qs_prefill || '';
  useEffect(() => { delete window.__qs_prefill; }, []);

  const [title,    setTitle   ] = useState(snippet?.title    || '');
  const [code,     setCode    ] = useState(snippet?.code     || prefill);
  const [language, setLanguage] = useState(snippet?.language || 'javascript');
  const [note,     setNote    ] = useState(snippet?.note     || '');
  const [selTags,  setSelTags ] = useState(snippet?.tags     || []);
  const [newTag,   setNewTag  ] = useState('');
  const [errors,   setErrors  ] = useState({});

  const titleRef = useRef(null);
  useEffect(() => { titleRef.current?.focus(); }, []);

  // Auto-detect language when code changes
  function handleCodeChange(e) {
    const val = e.target.value;
    setCode(val);
    if (val.length > 10) {
      const detected = detectLang(val);
      if (detected) setLanguage(detected);
    }
  }

  function toggleTag(tag) {
    setSelTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  }

  function handleAddNewTag(e) {
    e.preventDefault();
    if (!newTag.trim()) return;
    const t = newTag.trim().toLowerCase();
    onAddTag(t);
    setSelTags(prev => prev.includes(t) ? prev : [...prev, t]);
    setNewTag('');
  }

  function validate() {
    const errs = {};
    if (!title.trim()) errs.title = 'Title is required';
    if (!code.trim())  errs.code  = 'Code cannot be empty';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSave() {
    if (!validate()) return;
    onSave({ title: title.trim(), code, language, note: note.trim(), tags: selTags });
  }

  const lineCount = code.split('\n').length;

  return (
    <motion.div
      className={styles.root}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.18 }}
    >
      <div className={styles.header}>
        <span className={styles.headerTitle}>{isEdit ? 'Edit Snippet' : 'New Snippet'}</span>
        <div className={styles.headerActions}>
          <button className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
          <button className={styles.saveBtn} onClick={handleSave}>
            {isEdit ? '✓ Save Changes' : '+ Add Snippet'}
          </button>
        </div>
      </div>

      <div className={styles.form}>
        {/* Title */}
        <div className={styles.field}>
          <label className={styles.label}>
            Title {errors.title && <span className={styles.error}>{errors.title}</span>}
          </label>
          <input
            ref={titleRef}
            className={`${styles.input} ${errors.title ? styles.inputError : ''}`}
            placeholder="e.g. Debounce hook, Docker run with volumes…"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>

        {/* Language picker */}
        <div className={styles.field}>
          <label className={styles.label}>Language <span className={styles.optional}>(auto-detected)</span></label>
          <div className={styles.langRow}>
            {LANGUAGES.map(lang => (
              <button
                key={lang}
                className={`${styles.langBtn} ${language === lang ? styles.langActive : ''}`}
                style={language === lang
                  ? { borderColor: LANG_COLORS[lang], color: LANG_COLORS[lang], background: `${LANG_COLORS[lang]}18` }
                  : {}}
                onClick={() => setLanguage(lang)}
              >
                <span className={styles.langDot} style={{ background: LANG_COLORS[lang] }} />
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Code editor */}
        <div className={`${styles.field} ${styles.codeField}`}>
          <div className={styles.codeTopRow}>
            <label className={styles.label}>
              Code {errors.code && <span className={styles.error}>{errors.code}</span>}
            </label>
            <span className={styles.lineCount}>{lineCount} lines · {new TextEncoder().encode(code).length}B</span>
          </div>
          <div className={styles.codeEditorWrap}>
            <div className={styles.lineNumbers}>
              {code.split('\n').map((_, i) => <span key={i}>{i + 1}</span>)}
            </div>
            <textarea
              className={`${styles.codeEditor} ${errors.code ? styles.inputError : ''}`}
              placeholder="Paste or type your snippet here…"
              value={code}
              onChange={handleCodeChange}
              spellCheck={false}
              wrap="off"
            />
          </div>
        </div>

        {/* Note */}
        <div className={styles.field}>
          <label className={styles.label}>Note <span className={styles.optional}>(optional)</span></label>
          <textarea
            className={styles.input}
            placeholder="Usage notes, context, warnings…"
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={2}
            style={{ resize: 'vertical', lineHeight: 1.5 }}
          />
        </div>

        {/* Tags */}
        <div className={styles.field}>
          <label className={styles.label}>Tags</label>
          <div className={styles.tagsWrap}>
            {tags.map(tag => (
              <button
                key={tag}
                className={`${styles.tagChip} ${selTags.includes(tag) ? styles.tagActive : ''}`}
                onClick={() => toggleTag(tag)}
              >
                #{tag}
              </button>
            ))}
            <form onSubmit={handleAddNewTag} style={{ display: 'inline' }}>
              <input
                className={styles.tagInput}
                placeholder="+ new tag"
                value={newTag}
                onChange={e => setNewTag(e.target.value)}
              />
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
