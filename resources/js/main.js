// QuickShelf — main.js
// Same pattern as neu-doctor: Neutralino global from neutralino.js

if (typeof Neutralino !== 'undefined' && Neutralino.init) {
    Neutralino.init();
}

// ── Constants ─────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'qs_snippets_v1';
const TAGS_KEY    = 'qs_tags_v1';

const LANGUAGES = ['javascript','typescript','python','bash','rust','go','css','html','sql','json','yaml','other'];
const LANG_COLORS = {
    javascript:'#f0db4f', typescript:'#3178c6', python:'#3572a5',
    bash:'#89e051', rust:'#dea584', go:'#00add8', css:'#563d7c',
    html:'#e44b23', sql:'#e38c00', json:'#929292', yaml:'#cb171e', other:'#888888'
};

// ── State ─────────────────────────────────────────────────────────────────────
let snippets       = [];
let tags           = [];
let selectedId     = null;
let editingId      = null;
let filterLang     = '';
let filterTag      = '';
let prefillCode    = '';

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    if (typeof Neutralino !== 'undefined') {
        Neutralino.events.on('windowClose', () => Neutralino.app.exit());
    }
    await loadData();
    buildLangPicker();
    buildLangFilters();
    renderList();
    renderSidebar();
});

function toggleMaximize() {
    Neutralino.window.isMaximized().then(m => m ? Neutralino.window.unmaximize() : Neutralino.window.maximize());
}

// ── Storage — uses Neutralino.storage ─────────────────────────────────────────
async function loadData() {
    try {
        const raw = await Neutralino.storage.getData(STORAGE_KEY);
        snippets = JSON.parse(raw);
        if (!Array.isArray(snippets)) snippets = [];
    } catch { snippets = []; }

    try {
        const rawTags = await Neutralino.storage.getData(TAGS_KEY);
        tags = JSON.parse(rawTags);
        if (!Array.isArray(tags)) tags = [];
    } catch { tags = []; }
}

async function saveSnippets() {
    try { await Neutralino.storage.setData(STORAGE_KEY, JSON.stringify(snippets)); }
    catch(e) { console.error('saveSnippets:', e); }
}

async function saveTags() {
    try { await Neutralino.storage.setData(TAGS_KEY, JSON.stringify(tags)); }
    catch(e) { console.error('saveTags:', e); }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function genId() { return 'sn_' + Date.now() + '_' + Math.random().toString(36).slice(2,7); }

function detectLang(code) {
    if (!code || code.length < 5) return null;
    if (/^(import |export |const |let |var |=>|async )/.test(code)) return 'javascript';
    if (/^(def |from |import |class |print\()/.test(code))          return 'python';
    if (/#!(\/usr\/bin\/env\s+)?(bash|sh)/.test(code))             return 'bash';
    if (/^fn |use std::|impl /.test(code))                         return 'rust';
    if (/^(package main|func |import \()/.test(code))              return 'go';
    if (/^(SELECT|INSERT|UPDATE|DELETE|CREATE)/i.test(code))       return 'sql';
    if (code.trim().startsWith('<'))                                return 'html';
    if (/^(\.|#|:root|body\s*\{)/.test(code))                      return 'css';
    try { JSON.parse(code); return 'json'; } catch {}
    return null;
}

function formatDate(ts) {
    return new Date(ts).toLocaleString(undefined, { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

function escHtml(str) {
    return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function buildLangFilters() {
    const langCounts = snippets.reduce((acc, s) => { acc[s.language] = (acc[s.language]||0)+1; return acc; }, {});
    const tagCounts  = snippets.reduce((acc, s) => { (s.tags||[]).forEach(t => { acc[t]=(acc[t]||0)+1; }); return acc; }, {});

    // Languages
    const langEl = document.getElementById('langFilters');
    langEl.innerHTML = `
        <button class="filter-btn${!filterLang?' active':''}" onclick="setLangFilter('')">
            <span>All</span>
            <span class="filter-count">${snippets.length}</span>
        </button>
        ${Object.entries(langCounts).map(([lang, count]) => `
            <button class="filter-btn${filterLang===lang?' active':''}" onclick="setLangFilter('${lang}')">
                <span class="filter-dot" style="background:${LANG_COLORS[lang]||'#888'}"></span>
                <span>${lang}</span>
                <span class="filter-count">${count}</span>
            </button>
        `).join('')}
    `;

    // Tags
    const tagEl = document.getElementById('tagFilters');
    tagEl.innerHTML = tags.length === 0
        ? '<span style="font-size:11px;color:var(--text-dim);padding:4px 8px">No tags yet</span>'
        : tags.map(tag => `
            <button class="filter-btn${filterTag===tag?' active':''}" onclick="setTagFilter('${tag}')">
                <span># ${tag}</span>
                <span class="filter-count">${tagCounts[tag]||0}</span>
            </button>
        `).join('');
}

function renderSidebar() {
    buildLangFilters();
    document.getElementById('statSnippets').textContent = snippets.length;
    document.getElementById('statTags').textContent     = tags.length;
    document.getElementById('statCopies').textContent   = snippets.reduce((s,x)=>s+(x.usageCount||0),0);
}

function setLangFilter(lang) { filterLang = lang; renderSidebar(); renderList(); }
function setTagFilter(tag)   { filterTag  = filterTag===tag ? '' : tag; renderSidebar(); renderList(); }

async function showAddTagPrompt() {
    try {
        // Use clipboard to get tag input since Neutralino doesn't have prompt dialogs
        // Show a message box instructing user, then read from clipboard
        await Neutralino.os.showMessageBox(
            'Add Tag',
            'Copy your new tag name to clipboard, then click OK.',
            'OK', 'INFO'
        );
        const tagName = (await Neutralino.clipboard.readText()).trim().toLowerCase().replace(/\s+/g,'_');
        if (tagName && !tags.includes(tagName)) {
            tags.push(tagName);
            await saveTags();
            renderSidebar();
            renderList();
        }
    } catch(e) { console.error(e); }
}

// ── Snippet List ──────────────────────────────────────────────────────────────
function renderList() {
    const query   = document.getElementById('searchInput').value.toLowerCase();
    const sortBy  = document.getElementById('sortSelect').value;

    let list = [...snippets];
    if (query)      list = list.filter(s => s.title.toLowerCase().includes(query) || s.code.toLowerCase().includes(query));
    if (filterLang) list = list.filter(s => s.language === filterLang);
    if (filterTag)  list = list.filter(s => (s.tags||[]).includes(filterTag));

    list.sort((a,b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (sortBy==='usage') return (b.usageCount||0)-(a.usageCount||0);
        if (sortBy==='title') return a.title.localeCompare(b.title);
        return b.createdAt - a.createdAt;
    });

    const el = document.getElementById('snippetList');
    if (list.length === 0) {
        el.innerHTML = `<div class="list-empty">${query?'No snippets match.':'No snippets yet. Create one!'}</div>`;
        return;
    }

    el.innerHTML = list.map(s => {
        const lines   = s.code.split('\n');
        const preview = lines.slice(0,3).join('\n') + (lines.length>3?'\n…':'');
        const tagsHtml = (s.tags||[]).slice(0,2).map(t=>`<span class="card-tag">#${t}</span>`).join('');
        return `
            <div class="snippet-card${s.id===selectedId?' active':''}" onclick="selectSnippet('${s.id}')">
                <div class="card-top">
                    <span class="card-lang-dot" style="background:${LANG_COLORS[s.language]||'#888'}"></span>
                    ${s.pinned?'<span class="card-pin">◈</span>':''}
                    <span class="card-title">${escHtml(s.title)}</span>
                    ${s.usageCount>0?`<span class="card-usage">×${s.usageCount}</span>`:''}
                </div>
                <div class="card-preview">${escHtml(preview)}</div>
                <div class="card-bottom">
                    <span class="card-lang-text">${s.language}</span>
                    <span class="card-lines">${lines.length}L</span>
                    ${tagsHtml}
                </div>
            </div>
        `;
    }).join('');
}

// ── Detail View ───────────────────────────────────────────────────────────────
function selectSnippet(id) {
    selectedId = id;
    const s = snippets.find(x => x.id === id);
    if (!s) return;

    showPanel('detail');
    renderList(); // update active state

    const langColor = LANG_COLORS[s.language] || '#888';
    const langBadge = document.getElementById('detailLang');
    langBadge.textContent    = s.language;
    langBadge.style.color    = langColor;
    langBadge.style.border   = `1px solid ${langColor}44`;
    langBadge.style.background = `${langColor}22`;

    const pinBadge = document.getElementById('detailPin');
    pinBadge.style.display = s.pinned ? 'inline-flex' : 'none';

    const pinBtn = document.getElementById('pinBtn');
    pinBtn.classList.toggle('active', s.pinned);

    document.getElementById('detailTitle').textContent = s.title;

    const lines = s.code.split('\n');
    document.getElementById('detailInfo').innerHTML = `
        <span>Created ${formatDate(s.createdAt)}</span>
        <span>· ${lines.length} lines</span>
        <span>· ${new TextEncoder().encode(s.code).length} bytes</span>
        ${s.usageCount>0?`<span>· copied ${s.usageCount}×</span>`:''}
    `;

    const tagsEl = document.getElementById('detailTags');
    tagsEl.innerHTML = (s.tags||[]).map(t=>`<span class="detail-tag">#${t}</span>`).join('');

    const noteEl = document.getElementById('detailNote');
    if (s.note) { noteEl.textContent = s.note; noteEl.style.display = 'block'; }
    else        { noteEl.style.display = 'none'; }

    // Code block with clickable lines
    const lineNumsEl  = document.getElementById('lineNums');
    const codeBlockEl = document.getElementById('codeBlock');
    lineNumsEl.innerHTML  = lines.map((_,i) => `<span class="line-num">${i+1}</span>`).join('');
    codeBlockEl.innerHTML = lines.map((line,i) =>
        `<span class="code-line" onclick="copyLine(this,'${escHtml(line).replace(/'/g,"\\'")}')">${escHtml(line)||' '}</span>`
    ).join('\n');

    const copyBtn = document.getElementById('copyAllBtn');
    copyBtn.textContent = '⊡ Copy All';
    copyBtn.classList.remove('copied');
}

async function copyAll() {
    if (!selectedId) return;
    const s = snippets.find(x => x.id === selectedId);
    if (!s) return;
    try {
        // clipboard.writeText() — Neutralino native clipboard write
        await Neutralino.clipboard.writeText(s.code);
        s.usageCount = (s.usageCount||0) + 1;
        await saveSnippets();
        const btn = document.getElementById('copyAllBtn');
        btn.textContent = '✓ Copied!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent='⊡ Copy All'; btn.classList.remove('copied'); }, 1800);
        renderSidebar();
    } catch(e) { console.error('copyAll:', e); }
}

async function copyLine(el, line) {
    try {
        await Neutralino.clipboard.writeText(line);
        document.querySelectorAll('.code-line').forEach(x => x.classList.remove('copied-line'));
        el.classList.add('copied-line');
        setTimeout(() => el.classList.remove('copied-line'), 1200);
    } catch(e) { console.error('copyLine:', e); }
}

async function togglePin() {
    if (!selectedId) return;
    const s = snippets.find(x => x.id === selectedId);
    if (!s) return;
    s.pinned = !s.pinned;
    await saveSnippets();
    selectSnippet(selectedId);
    renderList();
}

async function deleteSnippet() {
    if (!selectedId) return;
    try {
        const result = await Neutralino.os.showMessageBox(
            'Delete Snippet', 'Delete this snippet? Cannot be undone.', 'YES_NO', 'WARNING'
        );
        if (result === 'YES') {
            snippets = snippets.filter(s => s.id !== selectedId);
            selectedId = null;
            await saveSnippets();
            showPanel('empty');
            renderList();
            renderSidebar();
        }
    } catch(e) { console.error('deleteSnippet:', e); }
}

// ── Editor ────────────────────────────────────────────────────────────────────
function buildLangPicker() {
    document.getElementById('langPicker').innerHTML = LANGUAGES.map(lang => `
        <button class="lang-btn${lang==='javascript'?' active':''}" id="langBtn_${lang}" onclick="selectLang('${lang}')">
            <span style="width:7px;height:7px;border-radius:50%;background:${LANG_COLORS[lang]};flex-shrink:0;display:inline-block"></span>
            ${lang}
        </button>
    `).join('');
}

function selectLang(lang) {
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById('langBtn_'+lang);
    if (btn) {
        btn.classList.add('active');
        btn.style.borderColor = LANG_COLORS[lang];
        btn.style.color       = LANG_COLORS[lang];
        btn.style.background  = LANG_COLORS[lang] + '18';
    }
    document.querySelectorAll('.lang-btn:not(.active)').forEach(b => {
        b.style.borderColor = ''; b.style.color = ''; b.style.background = '';
    });
}

function getSelectedLang() {
    const active = document.querySelector('.lang-btn.active');
    return active ? active.textContent.trim() : 'other';
}

function onCodeInput() {
    const code    = document.getElementById('codeEditor').value;
    const lines   = code.split('\n');
    const detected = detectLang(code);
    if (detected) selectLang(detected);

    // Update line numbers
    document.getElementById('editorLineNums').textContent = lines.map((_,i)=>i+1).join('\n');
    document.getElementById('codeStats').textContent = `${lines.length} lines · ${new TextEncoder().encode(code).length}B`;
}

function buildTagPicker() {
    const currentTags = editingId ? (snippets.find(s=>s.id===editingId)?.tags||[]) : [];
    document.getElementById('tagPicker').innerHTML = [
        ...tags.map(tag => `
            <button class="tag-pick-btn${currentTags.includes(tag)?' active':''}" 
                    id="tagPickBtn_${tag}" onclick="toggleTagPick('${tag}')">#${tag}</button>
        `),
        `<input id="newTagInput" placeholder="+ new tag" onkeydown="addNewTagFromInput(event)"
            style="padding:4px 10px;background:transparent;border:1px dashed var(--border-hi);border-radius:5px;color:var(--text);font-family:var(--mono);font-size:11px;outline:none;width:90px">`
    ].join('');
}

function toggleTagPick(tag) {
    const btn = document.getElementById('tagPickBtn_'+tag);
    btn.classList.toggle('active');
}

async function addNewTagFromInput(e) {
    if (e.key !== 'Enter') return;
    const val = e.target.value.trim().toLowerCase().replace(/\s+/g,'_');
    if (!val) return;
    if (!tags.includes(val)) { tags.push(val); await saveTags(); }
    e.target.value = '';
    buildTagPicker();
    // Re-activate the new tag
    setTimeout(() => {
        const btn = document.getElementById('tagPickBtn_'+val);
        if (btn) btn.classList.add('active');
    }, 50);
}

function getSelectedTags() {
    return [...document.querySelectorAll('.tag-pick-btn.active')]
        .map(b => b.textContent.replace('#','').trim());
}

function newSnippet() {
    editingId = null;
    document.getElementById('editorTitle').textContent = 'New Snippet';
    document.getElementById('editorTitle_input').value = prefillCode ? 'Untitled Snippet' : '';
    document.getElementById('codeEditor').value        = prefillCode;
    document.getElementById('editorNote').value        = '';
    document.getElementById('titleError').textContent  = '';
    document.getElementById('codeError').textContent   = '';
    prefillCode = '';
    selectLang('javascript');
    onCodeInput();
    buildTagPicker();
    showPanel('editor');
}

function openEditor() {
    if (!selectedId) return;
    const s = snippets.find(x => x.id === selectedId);
    if (!s) return;
    editingId = selectedId;
    document.getElementById('editorTitle').textContent     = 'Edit Snippet';
    document.getElementById('editorTitle_input').value     = s.title;
    document.getElementById('codeEditor').value            = s.code;
    document.getElementById('editorNote').value            = s.note || '';
    document.getElementById('titleError').textContent      = '';
    document.getElementById('codeError').textContent       = '';
    selectLang(s.language || 'javascript');
    onCodeInput();
    buildTagPicker();
    // Re-activate snippet's current tags
    setTimeout(() => {
        (s.tags||[]).forEach(tag => {
            const btn = document.getElementById('tagPickBtn_'+tag);
            if (btn) btn.classList.add('active');
        });
    }, 50);
    showPanel('editor');
}

async function saveSnippet() {
    const title = document.getElementById('editorTitle_input').value.trim();
    const code  = document.getElementById('codeEditor').value.trim();
    let valid   = true;

    if (!title) { document.getElementById('titleError').textContent = 'Required'; valid = false; }
    else          document.getElementById('titleError').textContent = '';
    if (!code)  { document.getElementById('codeError').textContent  = 'Required'; valid = false; }
    else          document.getElementById('codeError').textContent  = '';
    if (!valid) return;

    const selectedTags = getSelectedTags();
    // Save any new tags
    for (const t of selectedTags) {
        if (!tags.includes(t)) { tags.push(t); }
    }
    await saveTags();

    if (editingId) {
        const s = snippets.find(x => x.id === editingId);
        if (s) {
            s.title     = title;
            s.code      = code;
            s.language  = getSelectedLang();
            s.note      = document.getElementById('editorNote').value.trim();
            s.tags      = selectedTags;
            s.updatedAt = Date.now();
        }
        await saveSnippets();
        selectedId = editingId;
        editingId  = null;
        showPanel('detail');
        selectSnippet(selectedId);
    } else {
        const entry = {
            id:         genId(),
            title,
            code,
            language:   getSelectedLang(),
            note:       document.getElementById('editorNote').value.trim(),
            tags:       selectedTags,
            pinned:     false,
            usageCount: 0,
            createdAt:  Date.now(),
            updatedAt:  Date.now(),
        };
        snippets.unshift(entry);
        await saveSnippets();
        selectedId = entry.id;
        showPanel('detail');
        selectSnippet(selectedId);
    }

    renderList();
    renderSidebar();
}

function cancelEditor() {
    editingId = null;
    if (selectedId) { showPanel('detail'); selectSnippet(selectedId); }
    else             showPanel('empty');
}

// ── Import / Export ───────────────────────────────────────────────────────────
async function importFromClipboard() {
    try {
        // clipboard.readText() — read current clipboard contents
        const text = await Neutralino.clipboard.readText();
        if (!text?.trim()) {
            await Neutralino.os.showMessageBox('Empty Clipboard', 'Clipboard is empty.', 'OK', 'WARNING');
            return;
        }
        prefillCode = text;
        newSnippet();
    } catch(e) { console.error('importFromClipboard:', e); }
}

async function exportAll() {
    if (snippets.length === 0) {
        await Neutralino.os.showMessageBox('Nothing to Export', 'No snippets to export.', 'OK', 'WARNING');
        return;
    }
    try {
        // os.showSaveDialog — native save dialog
        const savePath = await Neutralino.os.showSaveDialog('Export Snippets', {
            defaultPath: 'quickshelf_export.json',
            filters: [{ name: 'JSON', extensions: ['json'] }]
        });
        if (!savePath) return;
        // filesystem.writeFile — write JSON to disk
        await Neutralino.filesystem.writeFile(savePath, JSON.stringify(snippets, null, 2));
        await Neutralino.clipboard.writeText(savePath);
        await Neutralino.os.showMessageBox('Exported',
            `${snippets.length} snippets saved to:\n${savePath}\n\nPath copied to clipboard.`, 'OK', 'INFO');
    } catch(e) {
        await Neutralino.os.showMessageBox('Export Failed', String(e.message||e), 'OK', 'ERROR');
    }
}

async function importFromFile() {
    try {
        // os.showOpenDialog — native file open dialog
        const selected = await Neutralino.os.showOpenDialog('Import Snippets', {
            filters: [{ name: 'JSON', extensions: ['json'] }]
        });
        if (!selected || selected.length === 0) return;
        // filesystem.readFile — read JSON from disk
        const raw  = await Neutralino.filesystem.readFile(selected[0]);
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) throw new Error('File must contain a JSON array');
        const imported = data.map(s => ({ ...s, id: genId(), importedAt: Date.now() }));
        snippets = [...imported, ...snippets];
        await saveSnippets();
        renderList();
        renderSidebar();
        await Neutralino.os.showMessageBox('Imported', `${imported.length} snippets imported.`, 'OK', 'INFO');
    } catch(e) {
        await Neutralino.os.showMessageBox('Import Failed', String(e.message||e), 'OK', 'ERROR');
    }
}

// ── Panel switcher ────────────────────────────────────────────────────────────
function showPanel(name) {
    document.getElementById('emptyState').style.display  = name==='empty'  ? 'flex'   : 'none';
    document.getElementById('detailView').style.display  = name==='detail' ? 'flex'   : 'none';
    document.getElementById('editorView').style.display  = name==='editor' ? 'flex'   : 'none';
}
