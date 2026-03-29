// app/register/components/ImageUpload.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import "./ImageUpload.css"

interface ImageUploadProps {
  onFileSelect: (file: File | null) => void; // تحديث: يقبل null
  initialFile?: File | null;
  accept?: string;
  maxSize?: number;
  maxWidth?: number;
  maxHeight?: number;
  label?: string;
  description?: string;
  showPreview?: boolean;
  showFileInfo?: boolean;
  required?: boolean;
}

export default function ImageUpload({
  onFileSelect,
  initialFile = null,
  accept = 'image/*,application/pdf',
  maxSize = 5 * 1024 * 1024,
  maxWidth = 4200,
  maxHeight = 4200,
  label,
  description,
  showPreview = true,
  showFileInfo = true,
  required = false,
}: ImageUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileInfo, setFileInfo] = useState<{
    name: string;
    size: string;
    type: string;
    lastModified: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // حل نهائي: استخدام setTimeout لتأجيل التنفيذ
    if (initialFile instanceof File) {
      handleFileProcessing(initialFile);
    } else {
      handleFileProcessing(null);
    }
  }, [initialFile]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileType = (file: File | null): string => {
    if (!file || !file.type) return 'غير معروف';
    
    if (file.type.startsWith('image/')) {
      return 'صورة';
    } else if (file.type === 'application/pdf') {
      return 'مستند PDF';
    } else {
      return file.type;
    }
  };

  const handleFileProcessing = (file: File | null) => {
    // تحقق شامل من وجود الملف
    if (!file) {
      setFileInfo(null);
      setPreviewUrl('');
      return;
    }

    // تحقق من وجود الخصائص الأساسية
    if (!file.name || !file.size || !file.type || !file.lastModified) {
      console.error('File missing required properties:', file);
      setFileInfo(null);
      setPreviewUrl('');
      return;
    }

    // معالجة الملف إذا كان صالحاً
    try {
      const fileType = getFileType(file);
      
      setFileInfo({
        name: file.name,
        size: formatFileSize(file.size),
        type: fileType,
        lastModified: new Date(file.lastModified).toLocaleDateString('ar-SA'),
      });

      // إنشاء preview للصور فقط
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else if (file.type === 'application/pdf') {
        setPreviewUrl('/pdf-icon.png');
      } else {
        setPreviewUrl('');
      }
    } catch (error) {
      console.error('Error processing file:', error);
      setFileInfo(null);
      setPreviewUrl('');
      toast.error('خطأ في معالجة الملف');
    }
  };

  const validateFile = (file: File | null): boolean => {
    if (!file) {
      toast.error('لم يتم اختيار ملف');
      return false;
    }

    if (!file.type) {
      toast.error('نوع الملف غير معروف');
      return false;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/pdf'
    ];
    
    const isAllowed = allowedTypes.some(type => {
      if (type === 'application/pdf') {
        return file.type === 'application/pdf';
      }
      return file.type.startsWith('image/');
    });
    
    if (!isAllowed) {
      toast.error('نوع الملف غير مدعوم. المسموح: صور (JPG, PNG) أو PDF');
      return false;
    }

    if (file.size > maxSize) {
      const sizeInMB = (maxSize / (1024 * 1024)).toFixed(1);
      toast.error(`حجم الملف كبير جداً. الحد الأقصى ${sizeInMB} ميجابايت`);
      return false;
    }

    return true;
  };

  const validateImageDimensions = (file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (img.width > maxWidth || img.height > maxHeight) {
          toast.error(`أبعاد الصورة كبيرة جداً. الحد الأقصى ${maxWidth}×${maxHeight} بكسل`);
          resolve(false);
        } else {
          resolve(true);
        }
      };
      img.onerror = () => {
        toast.error('خطأ في قراءة الصورة');
        resolve(false);
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileSelect = async (file: File | null) => {
    if (!validateFile(file)) return;

    if (file!.type.startsWith('image/')) {
      const isValidDimensions = await validateImageDimensions(file!);
      if (!isValidDimensions) return;
    }

    handleFileProcessing(file);
    
    if (file) {
      onFileSelect(file);
    } else {
      onFileSelect(null);
    }
    
    const fileType = getFileType(file);
    toast.success(`تم رفع ${fileType} بنجاح`);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      await handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileSelect(file);
    }
  };

  const handleRemove = () => {
    // تحرير URL السابق إذا كان موجوداً
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    
    setPreviewUrl('');
    setFileInfo(null);
    
    // إعلام المكون الأب بأن الملف تمت إزالته
    onFileSelect(null);
    
    // إعادة تعيين حقل الرفع
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    toast.success('تم إزالة الملف');
  };

  const getAcceptString = (): string => {
    if (accept === 'image/*') {
      return '.jpg, .jpeg, .png,';
    } else if (accept.includes('application/pdf')) {
      return '.jpg, .jpeg, .png, .pdf';
    }
    return accept;
  };

  const getMaxSizeMB = (): string => {
    return (maxSize / (1024 * 1024)).toFixed(0);
  };

  const renderFileIcon = () => {
    if (!fileInfo) return null;
    
    if (fileInfo.type === 'مستند PDF') {
      return (
        <div className="file-icon pdf">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="#e74c3c">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/>
            <path d="M14 2v6h6" fill="none" stroke="#fff" strokeWidth="2"/>
            <text x="8" y="18" fill="#fff" fontSize="10" fontWeight="bold">PDF</text>
          </svg>
        </div>
      );
    }
    
    return null;
  };

  return (
    <div className="image-upload-wrapper">
      {label && (
        <div className="upload-label">
          <label className="form-label">
            {label}
            {required && <span className="required-star"> *</span>}
          </label>
          {description && (
            <p className="upload-description">{description}</p>
          )}
        </div>
      )}

      <div className="image-upload-container">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileInputChange}
          accept={accept}
          className="file-input"
          hidden
        />

        {(previewUrl || fileInfo) ? (
          <div className="file-preview-wrapper">
            {showPreview && previewUrl && (
              <div className="file-preview">
                {fileInfo?.type === 'مستند PDF' ? (
                  <div className="pdf-preview">
                    {renderFileIcon()}
                    <div className="pdf-info">
                      <h4 className="pdf-name">{fileInfo?.name || 'غير معروف'}</h4>
                      <p className="pdf-size">{fileInfo?.size || 'غير معروف'}</p>
                    </div>
                  </div>
                ) : previewUrl && previewUrl !== '/pdf-icon.png' ? (
                  <div className="image-preview">
                    <img 
                      src={previewUrl} 
                      alt="معاينة الصورة" 
                      onError={(e) => {
                        console.error('Error loading image:', previewUrl);
                        e.currentTarget.style.display = 'none';
                      }} 
                    />
                    <div className="preview-overlay">
                      <span className="preview-text">معاينة</span>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {showFileInfo && fileInfo && (
              <div className="file-info">
                <div className="info-item">
                  <span className="info-label">اسم الملف:</span>
                  <span className="info-value">{fileInfo.name}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">النوع:</span>
                  <span className="info-value">{fileInfo.type}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">الحجم:</span>
                  <span className="info-value">{fileInfo.size}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">آخر تعديل:</span>
                  <span className="info-value">{fileInfo.lastModified}</span>
                </div>
              </div>
            )}

            <div className="file-actions">
              <button
                type="button"
                onClick={handleClick}
                className="btn-change-file"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                تغيير الملف
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="btn-remove-file"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
                إزالة
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`upload-area ${isDragging ? 'dragover' : ''}`}
            onClick={handleClick}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <div className="upload-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
            </div>
            
            <div className="upload-content">
              <p className="upload-text">
                <span className="upload-link">انقر لاختيار ملف</span>
                <span className="upload-or"> أو </span>
                اسحب وأفلت الملف هنا
              </p>
              
              <div className="upload-details">
                <p className="upload-hint">
                  الأنواع المسموحة: <strong>{getAcceptString()}</strong>
                </p>
                <p className="upload-hint">
                  الحجم الأقصى: <strong>{getMaxSizeMB()} ميجابايت</strong>
                </p>
                {maxWidth && maxHeight && (
                  <p className="upload-hint">
                    أبعاد الصور: <strong>حتى {maxWidth}×{maxHeight} بكسل</strong>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}