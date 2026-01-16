import React from 'react';

interface ClinicalContextInputProps {
  context: string;
  onContextChange: (context: string) => void;
  disabled: boolean;
}

const ClinicalContextInput: React.FC<ClinicalContextInputProps> = ({ context, onContextChange, disabled }) => {
  return (
    <div>
      <div className="text-left mb-3">
          <h3 className="text-lg font-semibold text-foreground">텍스트 소견 추가 (선택)</h3>
          <p className="text-sm text-muted-foreground">진맥, 복진, 설진 등 텍스트로 표현되는 검진 내용을 입력하세요.</p>
      </div>
      <textarea
        value={context}
        onChange={(e) => onContextChange(e.target.value)}
        placeholder="여기에 활력 징후, 검사 결과, 이전 진료 기록 등 추가 정보를 붙여넣으세요."
        className="w-full h-32 p-3 bg-surface border border-input rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-accent"
        aria-label="Additional clinical context"
        disabled={disabled}
      />
    </div>
  );
};

export default ClinicalContextInput;