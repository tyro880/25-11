import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import '../styles/ExportModal.css';

const ExportModal = ({ selectedIds, onClose }) => {
  const [style, setStyle] = useState('gb7714');
  const [citations, setCitations] = useState([]);
  const [formatted, setFormatted] = useState('');
  const [loading, setLoading] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');

  useEffect(() => {
    if (selectedIds.length > 0) {
      loadCitations();
    }
  }, [selectedIds, style]);

  const loadCitations = async () => {
    setLoading(true);
    try {
      const result = await api.formatBatch(selectedIds, style);
      setCitations(result.citations);
      setFormatted(result.formatted);
    } catch (err) {
      console.error('获取引用格式失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      const plainText = formatted.replace(/<i>|<\/i>/g, '');
      await navigator.clipboard.writeText(plainText);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus(''), 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  const styles = [
    { value: 'gb7714', label: 'GB/T 7714' },
    { value: 'apa', label: 'APA' },
    { value: 'mla', label: 'MLA' },
  ];

  return (
    <div className="export-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="export-modal">
        <div className="export-modal-header">
          <h3>导出参考文献列表</h3>
          <button onClick={onClose}>×</button>
        </div>

        <div className="export-style-selector">
          <div className="style-tabs">
            {styles.map((s) => (
              <button
                key={s.value}
                className={`style-tab ${style === s.value ? 'active' : ''}`}
                onClick={() => setStyle(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="export-content">
          {loading ? (
            <div className="loading">
              <div className="spinner" />
            </div>
          ) : (
            <div className="export-list">
              {citations.map((cite, index) => (
                <div
                  key={index}
                  className="export-item"
                  dangerouslySetInnerHTML={{ __html: cite }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="export-modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            关闭
          </button>
          <button
            className={`btn btn-primary ${copyStatus === 'copied' ? '' : ''}`}
            onClick={handleCopy}
            disabled={loading || !formatted}
            style={{
              background: copyStatus === 'copied' ? 'var(--success-color)' : undefined,
            }}
          >
            {copyStatus === 'copied' ? '✓ 已复制' : '复制到剪贴板'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
