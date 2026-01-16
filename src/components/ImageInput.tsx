import React, { useRef, useState, useCallback, useEffect } from 'react';
import type { ImageData } from '../types';
import { UploadIcon, XCircleIcon } from './icons';

interface ImageInputProps {
    images: ImageData[];
    onImagesChange: (images: ImageData[]) => void;
    disabled: boolean;
}

const fileToBase64 = (file: File): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result !== 'string') {
                return reject(new Error("File could not be read as a string."));
            }
            resolve({
                base64: reader.result.split(',')[1],
                mimeType: file.type,
            });
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
};


const ImageInput: React.FC<ImageInputProps> = ({ images, onImagesChange, disabled }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDraggingOver, setIsDraggingOver] = useState(false);

    const processFiles = useCallback(async (files: File[]) => {
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        if (imageFiles.length === 0) return;

        try {
            const newImages = await Promise.all(imageFiles.map(fileToBase64));
            onImagesChange([...images, ...newImages]);
        } catch (error) {
            console.error("Error converting files to Base64:", error);
            alert("이미지 파일을 처리하는 중 오류가 발생했습니다.");
        }
    }, [images, onImagesChange]);

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files) return;
        processFiles(Array.from(files));
        event.target.value = '';
    };

    const handleRemoveImage = (indexToRemove: number) => {
        onImagesChange(images.filter((_, index) => index !== indexToRemove));
    };
    
    const handleDrag = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
    const handleDragIn = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) setIsDraggingOver(true);
    };
    const handleDragOut = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDraggingOver(false); };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            processFiles(Array.from(e.dataTransfer.files));
            e.dataTransfer.clearData();
        }
    };
    
    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            if (e.clipboardData) {
                processFiles(Array.from(e.clipboardData.files));
            }
        };
        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [processFiles]);

    return (
        <section aria-labelledby="image-input-heading">
            <h3 id="image-input-heading" className="text-lg font-semibold text-foreground mb-2">검사 기록 등 이미지 자료</h3>
            <div 
                className={`p-4 bg-accent/50 rounded-lg border border-border transition-colors ${isDraggingOver ? 'bg-primary-subtle border-primary-border' : ''}`}
                onDragEnter={handleDragIn}
                onDragLeave={handleDragOut}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {images.map((image, index) => (
                        <div key={index} className="relative group aspect-square">
                            <img
                                src={`data:${image.mimeType};base64,${image.base64}`}
                                alt={`Uploaded image ${index + 1}`}
                                className="w-full h-full object-cover rounded-md border border-border"
                            />
                            <button
                                onClick={() => handleRemoveImage(index)}
                                className="absolute -top-2 -right-2 bg-surface rounded-full text-muted hover:text-destructive transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                                aria-label={`Remove image ${index + 1}`}
                                disabled={disabled}
                            >
                                <XCircleIcon className="w-6 h-6" />
                            </button>
                        </div>
                    ))}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={disabled}
                        className={`flex flex-col items-center justify-center aspect-square w-full h-full bg-surface border-2 border-dashed border-border rounded-md hover:border-primary hover:text-primary transition-colors text-muted disabled:opacity-50 disabled:cursor-not-allowed ${isDraggingOver ? 'border-primary text-primary' : ''}`}
                    >
                        <UploadIcon className="w-8 h-8 mb-1" />
                        <span className="text-sm font-semibold text-center">이미지 업로드</span>
                    </button>
                </div>
                <p className="text-xs text-center text-muted-foreground mt-3">
                    이미지를 끌어다 놓거나, 클릭하여 업로드, 또는 붙여넣기 (Ctrl+V)
                </p>
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    className="hidden"
                    accept="image/*"
                    multiple
                    aria-hidden="true"
                />
            </div>
        </section>
    );
};

export default ImageInput;