import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import '../styles/CitationPanel.css';

const CitationPanel = ({ reference, style, onStyleChange }) => {
  const [citation, setCitation] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (reference && style) {
      loadCitation();
    }
  }, [reference, style]);

  const loadCitation = async () => {
    if (!reference) return;
    setLoading(true);
    try {
      const result = await api.formatCitation(reference.id, style);
      setCitation(result.citation);
    } catch (err) {
      console.error('获取引用格式失败:', err);
      setCitation('');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      const plainText = citation.replace(/<i>|<\/i>/g, '');
      await navigator.clipboard.writeText(plainText);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus(''), 2000);
    } catch (err) {
      console.error('复制失败:', err);
      setCopyStatus('error');
      setTimeout(() => setCopyStatus(''), 2000);
    }
  };

  const styles = [
    { value: 'gb7714', label: 'GB/T 7714' },
    { value: 'apa', label: 'APA' },
    { value: 'mla', label: 'MLA' },
  ];

  if (!reference) {
    return (
      <div className="citation-panel">
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3>引用格式预览</h3>
          <p>选择一篇文献查看引用格式</p>
        </div>
      </div>
    );
  }

  return (
    <div className="citation-panel">
      <div className="citation-header">
        <h3>引用格式</h3>
        <div className="style-tabs">
          {styles.map((s) => (
            <button
              key={s.value}
              className={`style-tab ${style === s.value ? 'active' : ''}`}
              onClick={() => onStyleChange(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="citation-content">
        {loading ? (
          <div className="loading">
            <div className="spinner" />
          </div>
        ) : (
          <div
            className="citation-display"
            dangerouslySetInnerHTML={{ __html: citation || '无引用信息' }}
          />
        )}
      </div>

      <div className="citation-actions">
        <button
          className={`copy-btn ${copyStatus === 'copied' ? 'copied' : ''}`}
          onClick={handleCopy}
          disabled={!citation || loading}
        >
          {copyStatus === 'copied'
            ? '✓ 已复制'
            : copyStatus === 'error'
            ? '复制失败'
            : '📋 复制到剪贴板'}
        </button>
      </div>
    </div>
  );
};

export default CitationPanel;
