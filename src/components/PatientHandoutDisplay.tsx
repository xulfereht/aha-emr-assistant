import React, { useState, useRef, useEffect } from 'react';
import { useSessionStore } from '../stores';
import { CopyIcon, DownloadIcon, WandIcon, SpinnerIcon, CheckCircleIcon, PencilSquareIcon, SaveIcon } from './icons';
import WysiwygToolbar from './WysiwygToolbar';

interface PatientHandoutDisplayProps {
  handout: string | null;
  handoutType: 'patient' | 'prescription';
  onSave: () => void;
  onRefine: (request: string) => Promise<void>;
  isRefining: boolean;
  error: string | null;
}

const PatientHandoutDisplay: React.FC<PatientHandoutDisplayProps> = ({ handout, handoutType, onSave, onRefine, isRefining, error }) => {
    const { updateCurrentSession, autoSaveSession } = useSessionStore();
    const [isCopied, setIsCopied] = useState(false);
    const [refineRequest, setRefineRequest] = useState('');
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        const iframe = iframeRef.current;
        if (!iframe) return;
    
        const setupEditor = () => {
            const doc = iframe.contentDocument;
            if (doc && doc.body) {
                doc.body.contentEditable = isEditing ? 'true' : 'false';
                if (isEditing) {
                    doc.body.focus();
                    // Style the body to indicate editing mode
                    doc.body.style.outline = '2px solid hsl(var(--primary))';
                    doc.body.style.margin = 'calc(2cm - 2px)';
                    doc.body.style.border = '2px solid transparent';
                } else {
                    doc.body.style.outline = 'none';
                    doc.body.style.margin = '2cm';
                     doc.body.style.border = 'none';
                }
            }
        };
    
        iframe.addEventListener('load', setupEditor);
    
        // If the iframe is already loaded (e.g., on re-render), just toggle the mode
        if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
            setupEditor();
        }
    
        return () => {
            iframe.removeEventListener('load', setupEditor);
        };
    }, [isEditing]);
    
    const handleStartEdit = () => setIsEditing(true);

    const handleCancelEdit = () => {
        setIsEditing(false);
        // Reload iframe with original content to discard changes
        if (iframeRef.current && handout) {
            iframeRef.current.srcdoc = handout;
        }
    };

    const handleSaveEdit = () => {
        const iframe = iframeRef.current;
        if (iframe && iframe.contentDocument) {
            // Revert temporary editing styles before saving
            iframe.contentDocument.body.style.outline = 'none';
            iframe.contentDocument.body.style.margin = '2cm';
            iframe.contentDocument.body.style.border = 'none';

            const updatedHtml = iframe.contentDocument.documentElement.outerHTML;
            
            const updatePayload = handoutType === 'prescription'
              ? { prescriptionHandout: updatedHtml, isSoapNoteManuallyEdited: true }
              : { patientHandout: updatedHtml, isSoapNoteManuallyEdited: true };
              
            updateCurrentSession(updatePayload);
            autoSaveSession();
            setIsEditing(false);
            alert('안내문이 수정되었습니다.');
        }
    };

    const handleCopy = () => {
        let textToCopy = '';
        const iframe = iframeRef.current;
        if (iframe && iframe.contentWindow && iframe.contentWindow.document.body) {
            textToCopy = iframe.contentWindow.document.body.innerText;
        } else if (handout) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = handout;
            textToCopy = tempDiv.textContent || tempDiv.innerText || "";
        }

        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy handout: ', err);
            alert('안내문 복사에 실패했습니다.');
        });
    };

    const handlePrint = () => {
        if (!handout) return;
  
        const contentToPrint = isEditing && iframeRef.current?.contentDocument 
            ? iframeRef.current.contentDocument.documentElement.outerHTML 
            : handout;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(contentToPrint);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
              try {
                  printWindow.print();
              } finally {
                  printWindow.close();
              }
          }, 500);
        } else {
          alert('팝업 차단 기능이 활성화되어 PDF 저장을 할 수 없습니다. 브라우저 설정에서 팝업을 허용해주세요.');
        }
      };
    
    const handleRefineClick = async () => {
        if (!refineRequest.trim()) return;
        await onRefine(refineRequest);
        setRefineRequest('');
    };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Panel: Preview */}
        <div className="lg:col-span-3 space-y-4">
            <div className="flex justify-between items-center no-print">
                <h3 className="text-xl font-bold text-foreground">안내문 미리보기{isEditing && <span className="text-primary ml-2">(편집 중)</span>}</h3>
                <div className="flex items-center gap-2">
                    {isEditing ? (
                        <>
                            <button onClick={handleSaveEdit} className="flex items-center justify-center px-3 py-2 text-sm font-semibold rounded-lg bg-success text-success-foreground hover:bg-success/90">
                                <SaveIcon className="w-4 h-4 mr-2" /> 저장
                            </button>
                             <button onClick={handleCancelEdit} className="flex items-center justify-center px-3 py-2 text-sm font-semibold rounded-lg bg-background border border-border hover:bg-accent">
                                취소
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={handleStartEdit} disabled={!handout} className="flex items-center justify-center px-3 py-2 text-sm font-semibold rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 disabled:opacity-50">
                                <PencilSquareIcon className="w-4 h-4 mr-2" /> 직접 편집
                            </button>
                            <button
                                onClick={handleCopy}
                                disabled={isCopied || !handout}
                                className={`flex items-center justify-center px-3 py-2 text-sm font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring disabled:opacity-50 ${
                                    isCopied
                                        ? 'bg-success text-success-foreground'
                                        : 'bg-primary text-primary-foreground hover:bg-primary/90'
                                }`}
                            >
                                <CopyIcon className="w-4 h-4 mr-2" />
                                {isCopied ? '복사 완료!' : '텍스트 복사'}
                            </button>
                            <button
                                onClick={handlePrint}
                                disabled={!handout}
                                className="flex items-center justify-center px-3 py-2 text-sm font-semibold bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring disabled:opacity-50"
                            >
                                <DownloadIcon className="w-4 h-4 mr-2" />
                                PDF로 저장
                            </button>
                        </>
                    )}
                </div>
            </div>
            {isEditing && <WysiwygToolbar iframeRef={iframeRef} />}
             <div className="a4-page-container rounded-md">
                <div className="a4-page">
                    {!handout ? (
                        <div className="flex items-center justify-center h-full min-h-[297mm]">
                            <p className="text-muted-foreground">환자 안내문이 여기에 표시됩니다.</p>
                        </div>
                    ) : (
                        <iframe
                            ref={iframeRef}
                            srcDoc={handout}
                            title="환자 치료 계획 안내문"
                        />
                    )}
                </div>
            </div>
        </div>
        
        {/* Right Panel: AI Editor */}
        <div className="lg:col-span-2 space-y-4 lg:sticky lg:top-24">
             <div className="p-4 bg-accent/50 rounded-lg border border-border h-full flex flex-col">
                 <h3 className="text-xl font-bold text-foreground mb-3">AI 어시스턴트</h3>
                 <p className="text-sm text-muted-foreground mb-4">
                    아래 입력창에 수정하고 싶은 내용을 자연스러운 문장으로 요청해보세요.
                 </p>
                 {error && <p className="text-sm text-destructive bg-destructive-subtle p-2 rounded-md mb-2">{error}</p>}
                 <textarea
                    value={refineRequest}
                    onChange={(e) => setRefineRequest(e.target.value)}
                    placeholder="예: 조금 더 부드러운 말투로 바꿔줘.&#10;예: 생활 관리법에 스트레칭을 추가해줘."
                    className="w-full flex-grow p-3 bg-surface border border-input rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-accent"
                    disabled={isEditing || isRefining || !handout}
                    rows={5}
                />
                <div className="mt-4 space-y-2">
                    <button
                        onClick={handleRefineClick}
                        disabled={isEditing || isRefining || !refineRequest.trim() || !handout}
                        className="w-full flex items-center justify-center px-4 py-3 bg-secondary text-secondary-foreground font-bold rounded-lg hover:bg-secondary/90 transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                    >
                        {isRefining ? (
                            <><SpinnerIcon className="w-5 h-5 mr-2 animate-spin" /> 수정 중...</>
                        ) : (
                            <><WandIcon className="w-5 h-5 mr-2" /> AI에게 수정 요청하기</>
                        )}
                    </button>
                    <button
                        onClick={onSave}
                        disabled={isEditing || isRefining || !handout}
                        className="w-full flex items-center justify-center px-4 py-3 bg-success text-success-foreground font-bold rounded-lg hover:bg-success/90 transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
                    >
                        <CheckCircleIcon className="w-5 h-5 mr-2" />
                        확정 및 저장
                    </button>
                </div>
             </div>
        </div>
    </div>
  );
};

export default PatientHandoutDisplay;