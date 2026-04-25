import React, { useRef, useState, useEffect } from 'react';

const DropZone = ({ onFileSelect, isParsing, parsedData }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
      onFileSelect(files[0]);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      onFileSelect(files[0]);
    }
  };

  return (
    <div>
      <div
        className={`drop-zone ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        {isParsing ? (
          <div>
            <div className="spinner" style={{ margin: '0 auto 16px' }} />
            <h4>正在解析PDF...</h4>
            <p>请稍候，正在提取文献元数据</p>
          </div>
        ) : (
          <div>
            <div className="drop-zone-icon">📄</div>
            <h4>拖拽PDF文件到这里</h4>
            <p>或点击选择文件</p>
          </div>
        )}
      </div>

      {parsedData && (
        <div className="parsed-preview">
          <h4>解析结果预览</h4>
          <div className="parsed-item">
            <span className="parsed-label">标题</span>
            <span className="parsed-value">
              {parsedData.title || '未能提取，可手动添加'}
            </span>
          </div>
          <div className="parsed-item">
            <span className="parsed-label">作者</span>
            <span className="parsed-value">
              {parsedData.authors || '未能提取'}
            </span>
          </div>
          <div className="parsed-item">
            <span className="parsed-label">年份</span>
            <span className="parsed-value">
              {parsedData.year || '未能提取'}
            </span>
          </div>
          <div className="parsed-item">
            <span className="parsed-label">期刊</span>
            <span className="parsed-value">
              {parsedData.journal || '未能提取'}
            </span>
          </div>
          <div className="parsed-item">
            <span className="parsed-label">类型</span>
            <span className="parsed-value">
              {parsedData.document_type === 'journal'
                ? '期刊论文'
                : parsedData.document_type === 'conference'
                ? '会议论文'
                : parsedData.document_type === 'book'
                ? '图书'
                : parsedData.document_type === 'thesis'
                ? '学位论文'
                : '其他'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default DropZone;
