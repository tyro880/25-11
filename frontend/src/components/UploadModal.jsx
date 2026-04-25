import React, { useState } from 'react';
import DropZone from './DropZone';
import { api } from '../services/api';

const UploadModal = ({ onClose, onUploadSuccess }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedData, setParsedData] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelect = async (file) => {
    setSelectedFile(file);
    setIsParsing(true);
    setError(null);

    try {
      const result = await api.parsePDF(file);
      setParsedData(result);
    } catch (err) {
      setError('解析失败，请检查文件格式');
      console.error(err);
    } finally {
      setIsParsing(false);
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

  return (
    <div className="upload-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="upload-modal">
        <div className="upload-modal-header">
          <h3>上传PDF文献</h3>
          <button onClick={onClose}>×</button>
        </div>

        {error && (
          <div
            style={{
              padding: '12px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              marginBottom: '16px',
              color: '#dc2626',
              fontSize: '14px',
            }}
          >
            {error}
          </div>
        )}

        <DropZone
          onFileSelect={handleFileSelect}
          isParsing={isParsing}
          parsedData={parsedData}
        />

        <div className="upload-modal-footer">
          <button className="btn btn-secondary" onClick={handleManualAdd}>
            手动添加
          </button>
          <button
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={!parsedData || isParsing}
          >
            添加到文献库
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadModal;
