import React from 'react';
import { ListIcon, ListOrderedIcon, FontSizeIncreaseIcon, FontSizeDecreaseIcon } from './icons';

interface WysiwygToolbarProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

export const WysiwygToolbar: React.FC<WysiwygToolbarProps> = ({ iframeRef }) => {
  const execCmd = (command: string, value: string | null = null) => {
    const doc = iframeRef.current?.contentDocument;
    if (doc) {
      doc.execCommand(command, false, value);
      iframeRef.current?.focus();
    }
  };

  const formatBlock = (tag: string) => execCmd('formatBlock', `<${tag}>`);

  // Function to change font size step-by-step
  const changeFontSize = (direction: 'increase' | 'decrease') => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;

    // Get the current font size of the selection. It returns a string "1" through "7".
    const currentSizeStr = doc.queryCommandValue('fontSize');
    let currentSize = parseInt(currentSizeStr, 10);
    
    // If a size can't be determined (e.g., mixed sizes), default to 3 (normal).
    if (isNaN(currentSize)) {
      currentSize = 3;
    }

    // Calculate the new size, keeping it within the 1-7 range.
    let newSize = currentSize;
    if (direction === 'increase') {
      newSize = Math.min(7, currentSize + 1);
    } else {
      newSize = Math.max(1, currentSize - 1);
    }

    // Apply the new font size.
    execCmd('fontSize', String(newSize));
  };

  return (
    <div className="flex items-center gap-1 p-2 bg-accent/50 border border-border rounded-md mb-2 no-print flex-wrap">
      <select 
        onChange={(e) => formatBlock(e.target.value)} 
        className="p-1.5 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        title="텍스트 스타일"
      >
        <option value="p">본문</option>
        <option value="h2">제목 2</option>
        <option value="h3">제목 3</option>
        <option value="h4">제목 4</option>
      </select>
      <div className="w-px h-5 bg-border mx-1"></div>
      <button onClick={() => execCmd('bold')} className="font-bold w-8 h-8 hover:bg-background rounded" title="굵게">B</button>
      <button onClick={() => execCmd('italic')} className="italic w-8 h-8 hover:bg-background rounded" title="기울임꼴">I</button>
      <button onClick={() => execCmd('underline')} className="underline w-8 h-8 hover:bg-background rounded" title="밑줄">U</button>
      <button onClick={() => execCmd('strikeThrough')} className="line-through w-8 h-8 hover:bg-background rounded" title="취소선">S</button>
      
      <div className="w-px h-5 bg-border mx-1"></div>
      <button onClick={() => changeFontSize('decrease')} className="w-8 h-8 hover:bg-background rounded flex items-center justify-center" title="글자 작게">
        <FontSizeDecreaseIcon className="w-5 h-5" />
      </button>
      <button onClick={() => changeFontSize('increase')} className="w-8 h-8 hover:bg-background rounded flex items-center justify-center" title="글자 크게">
        <FontSizeIncreaseIcon className="w-5 h-5" />
      </button>

      <div className="w-px h-5 bg-border mx-1"></div>
      <button onClick={() => execCmd('insertUnorderedList')} className="w-8 h-8 hover:bg-background rounded flex items-center justify-center" title="순서 없는 목록"><ListIcon className="w-5 h-5" /></button>
      <button onClick={() => execCmd('insertOrderedList')} className="w-8 h-8 hover:bg-background rounded flex items-center justify-center" title="순서 있는 목록"><ListOrderedIcon className="w-5 h-5" /></button>
    </div>
  );
};

export default WysiwygToolbar;