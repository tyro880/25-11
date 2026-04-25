import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import '../styles/DetailPanel.css';

const DetailPanel = ({ reference, onUpdate, onDelete }) => {
  const [formData, setFormData] = useState({});
  const [newTag, setNewTag] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (reference) {
      setFormData({
        title: reference.title || '',
        authors: reference.authors || '',
        year: reference.year || '',
        journal: reference.journal || '',
        volume: reference.volume || '',
        issue: reference.issue || '',
        pages: reference.pages || '',
        doi: reference.doi || '',
        publisher: reference.publisher || '',
        book_title: reference.book_title || '',
        city: reference.city || '',
        document_type: reference.document_type || 'journal',
        notes: reference.notes || '',
        tags: reference.tags || [],
      });
      setIsEditing(false);
      setSaveStatus('');
    }
  }, [reference]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsEditing(true);
    setSaveStatus('');
  };

  const handleSave = async () => {
    if (!formData.title?.trim()) {
      return;
    }

    setSaveStatus('saving');
    try {
      await api.updateReference(reference.id, {
        ...formData,
        year: formData.year ? parseInt(formData.year) : null,
      });
      setSaveStatus('saved');
      setIsEditing(false);
      onUpdate();
      setTimeout(() => setSaveStatus(''), 2000);
    } catch (err) {
      console.error('保存失败:', err);
      setSaveStatus('error');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('确定要删除这篇文献吗？')) {
      try {
        await api.deleteReference(reference.id);
        onDelete(reference.id);
      } catch (err) {
        console.error('删除失败:', err);
      }
    }
  };

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags?.includes(newTag.trim())) {
      handleChange('tags', [...(formData.tags || []), newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    handleChange(
      'tags',
      formData.tags?.filter((tag) => tag !== tagToRemove) || []
    );
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleAddTag();
    }
  };

  if (!reference) {
    return (
      <div className="detail-panel">
        <div className="empty-state">
          <div className="empty-state-icon">📖</div>
          <h3>选择一篇文献</h3>
          <p>从左侧列表选择文献查看详情</p>
        </div>
      </div>
    );
  }

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <div>
          <h2>{formData.title || '无标题'}</h2>
          {saveStatus && (
            <span className={`save-indicator ${saveStatus}`}>
              {saveStatus === 'saving'
                ? '正在保存...'
                : saveStatus === 'saved'
                ? '✓ 已保存'
                : '保存失败'}
            </span>
          )}
        </div>
        <div className="detail-actions">
          {isEditing && (
            <button className="btn btn-primary" onClick={handleSave}>
              保存
            </button>
          )}
          <button className="btn btn-danger" onClick={handleDelete}>
            删除
          </button>
        </div>
      </div>

      <div className="detail-body">
        <div className="form-section">
          <div className="form-section-title">基本信息</div>
          <div className="form-grid">
            <div className="form-group full-width">
              <label>标题 *</label>
              <input
                type="text"
                value={formData.title || ''}
                onChange={(e) => handleChange('title', e.target.value)}
              />
            </div>
            <div className="form-group full-width">
              <label>作者（用逗号分隔）</label>
              <input
                type="text"
                value={formData.authors || ''}
                onChange={(e) => handleChange('authors', e.target.value)}
                placeholder="例如: 张三, 李四, 王五"
              />
            </div>
            <div className="form-group">
              <label>年份</label>
              <input
                type="number"
                value={formData.year || ''}
                onChange={(e) => handleChange('year', e.target.value)}
                placeholder="例如: 2023"
              />
            </div>
            <div className="form-group">
              <label>文献类型</label>
              <select
                value={formData.document_type || 'journal'}
                onChange={(e) => handleChange('document_type', e.target.value)}
              >
                <option value="journal">期刊论文 [J]</option>
                <option value="conference">会议论文 [C]</option>
                <option value="book">图书 [M]</option>
                <option value="thesis">学位论文 [D]</option>
                <option value="report">报告 [R]</option>
              </select>
            </div>
          </div>
        </div>

        {formData.document_type === 'journal' || formData.document_type === 'conference' ? (
          <div className="form-section">
            <div className="form-section-title">出版信息</div>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>
                  {formData.document_type === 'journal' ? '期刊名称' : '会议名称'}
                </label>
                <input
                  type="text"
                  value={formData.journal || ''}
                  onChange={(e) => handleChange('journal', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>卷</label>
                <input
                  type="text"
                  value={formData.volume || ''}
                  onChange={(e) => handleChange('volume', e.target.value)}
                  placeholder="例如: 10"
                />
              </div>
              <div className="form-group">
                <label>期</label>
                <input
                  type="text"
                  value={formData.issue || ''}
                  onChange={(e) => handleChange('issue', e.target.value)}
                  placeholder="例如: 5"
                />
              </div>
              <div className="form-group">
                <label>页码</label>
                <input
                  type="text"
                  value={formData.pages || ''}
                  onChange={(e) => handleChange('pages', e.target.value)}
                  placeholder="例如: 123-145"
                />
              </div>
              <div className="form-group">
                <label>DOI</label>
                <input
                  type="text"
                  value={formData.doi || ''}
                  onChange={(e) => handleChange('doi', e.target.value)}
                  placeholder="例如: 10.1234/abc.5678"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="form-section">
            <div className="form-section-title">出版信息</div>
            <div className="form-grid">
              <div className="form-group">
                <label>出版商</label>
                <input
                  type="text"
                  value={formData.publisher || ''}
                  onChange={(e) => handleChange('publisher', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>出版地</label>
                <input
                  type="text"
                  value={formData.city || ''}
                  onChange={(e) => handleChange('city', e.target.value)}
                  placeholder="例如: 北京"
                />
              </div>
              {formData.document_type === 'conference' && (
                <div className="form-group full-width">
                  <label>论文集名称</label>
                  <input
                    type="text"
                    value={formData.book_title || ''}
                    onChange={(e) => handleChange('book_title', e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="form-section">
          <div className="form-section-title">标签</div>
          <div className="tags-editor">
            <div className="tags-display">
              {formData.tags?.length > 0 ? (
                formData.tags.map((tag, index) => (
                  <span key={tag} className="tag-item">
                    {tag}
                    <button onClick={() => handleRemoveTag(tag)}>×</button>
                  </span>
                ))
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                  暂无标签
                </span>
              )}
            </div>
            <div className="tag-input-row">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="输入标签后按回车添加"
              />
              <button className="btn btn-secondary" onClick={handleAddTag}>
                添加
              </button>
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-title">备注</div>
          <div className="form-group">
            <textarea
              value={formData.notes || ''}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="添加备注信息..."
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailPanel;
