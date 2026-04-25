import React, { useState } from 'react';
import DropZone from './DropZone';
import { api } from '../services/api';
import '../styles/UploadModal.css';

const UploadModal = ({ onClose, onUploadSuccess }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [parsedData, setParsedData] = useState(null);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRIES = 3;

  const handleFileSelect = async (file) => {
    setSelectedFile(file);
    setError(null);
    setRetryCount(0);
    await uploadAndParse(file);
  };

  const uploadAndParse = async (file) => {
    setIsUploading(true);
    setIsParsing(true);
    setUploadProgress(0);

    try {
      const result = await api.parsePDFWithProgress(file, (progress) => {
        setUploadProgress(progress);
      });
      setParsedData(result);
      setError(null);
    } catch (err) {
      console.error('上传失败:', err);
      setError(err.message || '上传失败，请重试');
      setParsedData(null);
    } finally {
      setIsUploading(false);
      setIsParsing(false);
    }
  };

  const handleRetry = () => {
    if (selectedFile && retryCount < MAX_RETRIES) {
      setRetryCount(prev => prev + 1);
      uploadAndParse(selectedFile);
    }
  };

  const handleConfirm = async () => {
    if (!parsedData) return;

    try {
      await api.createReference({
        title: parsedData.title || '未命名文献',
        authors: parsedData.authors,
        year: parsedData.year,
        journal: parsedData.journal,
        volume: parsedData.volume,
        issue: parsedData.issue,
        pages: parsedData.pages,
        doi: parsedData.doi,
        document_type: parsedData.document_type,
        publisher: parsedData.publisher,
        book_title: parsedData.book_title,
        city: parsedData.city,
        notes: '',
        tags: [],
      });
      onUploadSuccess();
      onClose();
    } catch (err) {
      setError('保存失败，请重试');
      console.error(err);
    }
  };

  const handleManualAdd = () => {
    onUploadSuccess();
    onClose();
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="upload-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="upload-modal">
        <div className="upload-modal-header">
          <h3>上传PDF文献</h3>
          <button onClick={onClose}>×</button>
        </div>

        {selectedFile && (
          <div style={{
            padding: '8px 12px',
            background: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '12px',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span style={{ fontWeight: '500' }}>📄 {selectedFile.name}</span>
            <span style={{ color: 'var(--text-muted)' }}>{formatFileSize(selectedFile.size)}</span>
          </div>
        )}

        {isUploading && (
          <div className="progress-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <div className="progress-text">
              <span>{uploadProgress < 100 ? '上传中...' : '解析中...'}</span>
              <span>{uploadProgress}%</span>
            </div>
          </div>
        )}

        {error && (
          <div className="retry-section">
            <p>⚠️ {error}</p>
            {retryCount < MAX_RETRIES && (
              <>
                <div className="retry-actions">
                  <button className="btn btn-primary" onClick={handleRetry}>
                    🔄 重试 ({MAX_RETRIES - retryCount} 次机会)
                  </button>
                  <button className="btn btn-secondary" onClick={() => {
                    setSelectedFile(null);
                    setError(null);
                    setParsedData(null);
                  }}>
                    重新选择
                  </button>
                </div>
                <p className="error-details">提示：请确保文件是有效的PDF格式，且不超过50MB</p>
              </>
            )}
            {retryCount >= MAX_RETRIES && (
              <>
                <p className="error-details">已达到最大重试次数。您可以：</p>
                <div className="retry-actions" style={{ marginTop: '12px' }}>
                  <button className="btn btn-secondary" onClick={() => {
                    setSelectedFile(null);
                    setError(null);
                    setParsedData(null);
                    setRetryCount(0);
                  }}>
                    重新选择文件
                  </button>
                  <button className="manual-add-link" onClick={handleManualAdd}>
                    手动添加
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {!error && (
          <DropZone
            onFileSelect={handleFileSelect}
            isParsing={isParsing}
            parsedData={parsedData}
          />
        )}

        {parsedData && (
          <div className="upload-modal-footer">
            <button className="manual-add-link" onClick={handleManualAdd}>
              手动添加
            </button>
            <button
              className="btn btn-primary"
              onClick={handleConfirm}
              disabled={!parsedData || isParsing}
            >
              ✓ 添加到文献库
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadModal;
