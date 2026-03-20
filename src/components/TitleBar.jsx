import React, { useCallback } from 'react';
import { window as neuWindow, app } from '@neutralinojs/lib';
import styles from './TitleBar.module.css';

export default function TitleBar({ onNew, onExport, onImportFile }) {
  const minimize = useCallback(() => neuWindow.minimize(), []);
  const maximize = useCallback(async () => {
    try {
      const isMax = await neuWindow.isMaximized();
      isMax ? neuWindow.unmaximize() : neuWindow.maximize();
    } catch {}
  }, []);
  const close = useCallback(() => app.exit(), []);

  return (
    <div className={styles.bar}>
      <div className={styles.left}>
        <span className={styles.dot} style={{ background: '#ff5f57' }} onClick={close} />
        <span className={styles.dot} style={{ background: '#febc2e' }} onClick={minimize} />
        <span className={styles.dot} style={{ background: '#28c840' }} onClick={maximize} />
      </div>
      <span className={styles.logo}>⊞ QuickShelf</span>
      <div className={styles.actions}>
        <button className={styles.actionBtn} onClick={onImportFile}>Import</button>
        <button className={styles.actionBtn} onClick={onExport}>Export</button>
        <button className={styles.newBtn} onClick={onNew}>+ New</button>
      </div>
    </div>
  );
}
