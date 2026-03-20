
import React, { useRef, useState, useEffect } from 'react';
import Modal from './Modal.tsx';
import { exportElementToPdf } from '../services/exportService.ts';
import { ArrowDownTrayIcon, XCircleIcon, PrinterIcon } from './icons.tsx';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  fileName: string;
}

const PreviewModal: React.FC<PreviewModalProps> = ({ isOpen, onClose, children, fileName }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        const padding = 32;
        const availableWidth = containerWidth - padding;
        const a4WidthPx = 793.7; 
        
        if (availableWidth < a4WidthPx) {
          setScale(availableWidth / a4WidthPx);
        } else {
          setScale(1);
        }
      }
    };

    if (isOpen) {
      updateScale();
      window.addEventListener('resize', updateScale);
    }
    return () => window.removeEventListener('resize', updateScale);
  }, [isOpen]);

  const handleDownload = () => {
    if (contentRef.current) {
      exportElementToPdf(contentRef.current, fileName);
    }
  };

  const handlePrint = () => {
    if (contentRef.current) {
      const printWindow = window.open('', '_blank', 'height=900,width=850');
      if (printWindow) {
        const styleTags = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map(style => style.outerHTML)
          .join('\n');

        const content = contentRef.current.innerHTML;
        
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <title>Export TGS-CI - ${fileName}</title>
              ${styleTags}
              <style>
                @page { 
                  size: A4 portrait; 
                  margin: 0 !important; 
                }
                body { 
                  margin: 0 !important; 
                  padding: 0 !important; 
                  background: #fff !important; 
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                .printable-page { 
                  border: none !important; 
                  box-shadow: none !important; 
                  width: 210mm !important;
                  height: auto !important;
                  min-height: 297mm !important;
                }
                * { box-sizing: border-box; }
              </style>
            </head>
            <body>
              ${content}
              <script>
                window.onload = () => {
                  setTimeout(() => {
                    window.print();
                    // window.close(); // Optionnel: fermer après impression
                  }, 800);
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    }
  };

  // Fix: Removed the undefined 'isRendered' check. The 'Modal' component handles its own mounting state and animation lifecycle via its own internal 'isRendered' state.
  return (
    <Modal isOpen={isOpen} onClose={onClose} containerClassName="bg-apple-surface rounded-2xl shadow-2xl w-full max-w-[98vw] h-[98vh] flex flex-col border border-white/10 overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-center px-4 py-3 sm:px-6 sm:py-4 border-b border-white/5 glass z-10 gap-3">
        <div className="text-center sm:text-left">
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">Aperçu Impression Certifiée</h2>
            <p className="hidden sm:block text-[10px] text-apple-muted font-bold uppercase tracking-widest">{fileName}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handlePrint} className="flex items-center gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-white text-black rounded-full text-[10px] sm:text-xs font-black hover:bg-gray-200 transition-all shadow-lg active:scale-95">
            <PrinterIcon className="w-3 h-3 sm:w-4 h-4" /> <span className="hidden xs:inline">Imprimer maintenant</span>
          </button>
          <button onClick={handleDownload} className="flex items-center gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-apple-blue text-white rounded-full text-[10px] sm:text-xs font-black hover:bg-blue-600 transition-all shadow-xl active:scale-95">
            <ArrowDownTrayIcon className="w-3 h-3 sm:w-4 h-4" /> <span className="hidden xs:inline">Générer PDF</span>
          </button>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/5 transition-colors">
            <XCircleIcon className="w-6 h-6 sm:w-8 sm:h-8 text-apple-muted hover:text-white" />
          </button>
        </div>
      </header>
      <main 
        ref={containerRef}
        className="flex-1 overflow-auto p-2 sm:p-8 bg-[#0a0a0a] flex justify-center items-start custom-scrollbar"
      >
        <div 
            style={{ 
                transform: `scale(${scale})`, 
                transformOrigin: 'top center',
                transition: 'transform 0.15s ease-out'
            }}
        >
            <div 
                ref={contentRef} 
                className="bg-white shadow-[0_0_100px_rgba(0,0,0,0.9)] border border-white/5" 
                style={{ width: '210mm', minHeight: '297mm', position: 'relative' }}
            >
              {children}
            </div>
        </div>
      </main>
    </Modal>
  );
};

export default PreviewModal;
