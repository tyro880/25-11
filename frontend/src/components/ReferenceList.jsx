import React from 'react';
import '../styles/ReferenceList.css';

const ReferenceItem = ({ reference, isSelected, isChecked, onSelect, onToggleCheck }) => {
  const handleCheckboxClick = (e) => {
    e.stopPropagation();
    onToggleCheck(reference.id);
  };

  return (
    <div
      className={`reference-item ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(reference)}
    >
      <div className="reference-item-checkbox">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={handleCheckboxClick}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
      <div className="reference-item-content">
        <div className="reference-item-title">
          {reference.title || '无标题'}
        </div>
        <div className="reference-item-meta">
          {reference.authors && <span>{reference.authors.split(',')[0]}</span>}
          {reference.year && (
            <span className="reference-item-year"> ({reference.year})</span>
          )}
        </div>
        {reference.tags && reference.tags.length > 0 && (
          <div className="reference-item-tags">
            {reference.tags.slice(0, 3).map((tag, index) => (
              <span
                key={tag}
                className="tag-pill"
                style={{
                  background: reference.tag_colors?.[index] || '#3b82f6',
                }}
              >
                {tag}
              </span>
            ))}
            {reference.tags.length > 3 && (
              <span className="tag-pill" style={{ background: '#94a3b8' }}>
                +{reference.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const ReferenceList = ({
  references,
  selectedId,
  checkedIds,
  filters,
  onFilterChange,
  onSelect,
  onToggleCheck,
  onToggleAll,
  stats,
  loading,
}) => {
  const allChecked = references.length > 0 && references.every((r) => checkedIds.includes(r.id));
  const someChecked = references.some((r) => checkedIds.includes(r.id));

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <>
      <div className="sidebar-filters">
        <div className="search-box">
          <input
            type="text"
            placeholder="搜索文献..."
            value={filters.search || ''}
            onChange={(e) => onFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-row">
          <select
            className="filter-select"
            value={filters.year || ''}
            onChange={(e) => onFilterChange('year', e.target.value)}
          >
            <option value="">所有年份</option>
            {stats?.years?.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.sortBy || 'created_at'}
            onChange={(e) => onFilterChange('sortBy', e.target.value)}
          >
            <option value="created_at">按添加时间</option>
            <option value="year">按年份</option>
            <option value="title">按标题</option>
          </select>
        </div>
        <div className="filter-row">
          <select
            className="filter-select"
            value={filters.tag || ''}
            onChange={(e) => onFilterChange('tag', e.target.value)}
          >
            <option value="">所有标签</option>
            {stats?.tags?.map((tag) => (
              <option key={tag.id} value={tag.name}>
                {tag.name} ({tag.reference_count})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="stats-bar">
        <span>
          {checkedIds.length > 0
            ? `已选择 ${checkedIds.length} 项`
            : `共 ${references.length} 篇文献`}
        </span>
        {references.length > 0 && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={allChecked}
              ref={(el) => el && (el.indeterminate = someChecked && !allChecked)}
              onChange={() => onToggleAll()}
            />
            <span>全选</span>
          </label>
        )}
      </div>

      <div className="sidebar-list">
        {references.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📚</div>
            <h3>暂无文献</h3>
            <p>点击上方"上传PDF"按钮添加文献</p>
          </div>
        ) : (
          references.map((ref) => (
            <ReferenceItem
              key={ref.id}
              reference={ref}
              isSelected={selectedId === ref.id}
              isChecked={checkedIds.includes(ref.id)}
              onSelect={onSelect}
              onToggleCheck={onToggleCheck}
            />
          ))
        )}
      </div>
    </>
  );
};

export default ReferenceList;
