import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from './services/api';
import ReferenceList from './components/ReferenceList';
import DetailPanel from './components/DetailPanel';
import CitationPanel from './components/CitationPanel';
import UploadModal from './components/UploadModal';
import ExportModal from './components/ExportModal';

function App() {
  const [references, setReferences] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [checkedIds, setCheckedIds] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    year: '',
    tag: '',
    sortBy: 'created_at',
    sortOrder: 'desc',
  });
  const [citationStyle, setCitationStyle] = useState('gb7714');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [stats, setStats] = useState({ totalReferences: 0, totalTags: 0, years: [], tags: [] });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const [citationPanelWidth, setCitationPanelWidth] = useState(400);
  const [isResizing, setIsResizing] = useState(false);
  const resizerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadReferences = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getReferences(filters);
      setReferences(data);
    } catch (err) {
      console.error('加载文献列表失败:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadStats = useCallback(async () => {
    try {
      const [statsData, tagsData] = await Promise.all([
        api.getStats(),
        api.getTags(),
      ]);
      setStats({
        ...statsData,
        tags: tagsData,
      });
    } catch (err) {
      console.error('加载统计信息失败:', err);
    }
  }, []);

  useEffect(() => {
    loadReferences();
    loadStats();
  }, [loadReferences, loadStats]);

  const handleResizeStart = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  useEffect(() => {
    const handleResizeMove = (e) => {
      if (!isResizing) return;
      
      const windowWidth = window.innerWidth;
      const sidebarWidth = 320;
      const minDetailWidth = 300;
      const minCitationWidth = 280;
      const maxCitationWidth = 600;
      
      const mouseX = e.clientX;
      let newWidth = windowWidth - mouseX;
      
      newWidth = Math.max(minCitationWidth, Math.min(maxCitationWidth, newWidth));
      
      const availableWidth = windowWidth - sidebarWidth - 8;
      if (newWidth > availableWidth - minDetailWidth) {
        newWidth = availableWidth - minDetailWidth;
      }
      
      setCitationPanelWidth(newWidth);
    };

    const handleResizeEnd = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.body.style.cursor = 'col-resize';
      document.addEventListener('mousemove', handleResizeMove);
      document.addEventListener('mouseup', handleResizeEnd);
    } else {
      document.body.style.cursor = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleResizeMove);
      document.removeEventListener('mouseup', handleResizeEnd);
      document.body.style.cursor = '';
    };
  }, [isResizing]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectReference = (reference) => {
    setSelectedId(reference.id);
  };

  const handleToggleCheck = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    const allIds = references.map((r) => r.id);
    const allChecked = allIds.length > 0 && allIds.every((id) => checkedIds.includes(id));
    setCheckedIds(allChecked ? [] : allIds);
  };

  const handleDelete = (id) => {
    setSelectedId(null);
    setCheckedIds((prev) => prev.filter((i) => i !== id));
    loadReferences();
    loadStats();
    showToast('文献已删除');
  };

  const handleUpdate = () => {
    loadReferences();
    loadStats();
  };

  const handleUploadSuccess = () => {
    loadReferences();
    loadStats();
    showToast('文献添加成功');
  };

  const handleBatchDelete = async () => {
    if (checkedIds.length === 0) return;
    if (!window.confirm(`确定要删除选中的 ${checkedIds.length} 篇文献吗？`)) return;

    try {
      await api.deleteReferences(checkedIds);
      const deletedCount = checkedIds.length;
      setCheckedIds([]);
      if (checkedIds.includes(selectedId)) {
        setSelectedId(null);
      }
      loadReferences();
      loadStats();
      showToast(`已删除 ${deletedCount} 篇文献`);
    } catch (err) {
      console.error('批量删除失败:', err);
      showToast('删除失败', 'error');
    }
  };

  const selectedReference = references.find((r) => r.id === selectedId);

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-title">
          <span style={{ fontSize: '1.5rem' }}>📚</span>
          <h1>参考文献管理工具</h1>
        </div>
        <div className="header-actions">
          <button
            className="btn"
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              color: 'white',
              border: '1px solid rgba(255, 255, 255, 0.3)',
            }}
            onClick={() => setShowUploadModal(true)}
          >
            <span>📄</span> 上传PDF
          </button>
        </div>
      </header>

      <div className="main-layout">
        <aside className="sidebar">
          <div className="sidebar-header">
            <button className="upload-btn" onClick={() => setShowUploadModal(true)}>
              <span>➕</span> 上传PDF文献
            </button>
          </div>

          <ReferenceList
            references={references}
            selectedId={selectedId}
            checkedIds={checkedIds}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSelect={handleSelectReference}
            onToggleCheck={handleToggleCheck}
            onToggleAll={handleToggleAll}
            stats={stats}
            loading={loading}
          />

          {checkedIds.length > 0 && (
            <div className="sidebar-footer">
              <div className="batch-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => setShowExportModal(true)}
                >
                  📋 导出
                </button>
                <button className="btn btn-danger" onClick={handleBatchDelete}>
                  🗑️ 删除
                </button>
              </div>
            </div>
          )}
        </aside>

        <main className="main-content">
          <DetailPanel
            reference={selectedReference}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
          
          <div
            ref={resizerRef}
            className={`resizer ${isResizing ? 'active' : ''}`}
            onMouseDown={handleResizeStart}
            title="拖动调整宽度"
          />
          
          <div style={{ width: citationPanelWidth, flexShrink: 0 }}>
            <CitationPanel
              reference={selectedReference}
              style={citationStyle}
              onStyleChange={setCitationStyle}
            />
          </div>
        </main>
      </div>

      {showUploadModal && (
        <UploadModal
          onClose={() => setShowUploadModal(false)}
          onUploadSuccess={handleUploadSuccess}
        />
      )}

      {showExportModal && checkedIds.length > 0 && (
        <ExportModal
          selectedIds={checkedIds}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
