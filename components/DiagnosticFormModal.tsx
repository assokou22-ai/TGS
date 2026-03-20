
import React, { useState, useRef } from 'react';
import Modal from './Modal.tsx';
import { DiagnosticCheck, RepairTicket, EntryCondition } from '../types.ts';
import { PlusCircleIcon, ExclamationTriangleIcon, TrashIcon, CloudArrowDownIcon } from './icons.tsx';
import SmartAutocompleteInput from './SmartAutocompleteInput.tsx';
import { learnFromData } from '../services/suggestionService.ts';

interface DiagnosticFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (report: DiagnosticCheck[], images: string[]) => void;
  ticket: RepairTicket;
}

const MANDATORY_COMPONENTS = [
  'Écran (Affichage/Rétro)', 'Clavier (Toutes touches)', 'Trackpad (Clic/Force)', 'Batterie (Cycles/Santé)', 
  'Ports USB-C / Thunderbolt', 'Wi-Fi / Bluetooth', 'Haut-parleurs (L/R)', 'Webcam / Micro', 'Touch Bar / ID', 'SSD (Vitesse/Santé)'
];

const DiagnosticFormModal: React.FC<DiagnosticFormModalProps> = ({ isOpen, onClose, onSave, ticket }) => {
  const [report, setReport] = useState<DiagnosticCheck[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [newComponentName, setNewComponentName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const entryCondition = ticket.diagnosticSheetB?.entryCondition || EntryCondition.NO_POWER;

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      const initialReport = ticket.diagnosticReport && ticket.diagnosticReport.length > 0
        ? [...ticket.diagnosticReport]
        : MANDATORY_COMPONENTS.map(name => ({
            component: name,
            status: (entryCondition === EntryCondition.NO_POWER) ? 'Non testable (état machine)' : 'Non testé' as any,
            notes: '',
          }));
      setReport(initialReport);
      setImages(ticket.diagnosticImages || []);
    }
  }

  const handleItemChange = (index: number, field: keyof DiagnosticCheck, value: string) => {
    const updatedReport = [...report];
    updatedReport[index] = { ...updatedReport[index], [field]: value };
    setReport(updatedReport);
  };

  const handleAddNewComponent = () => {
    if (newComponentName.trim() && !report.some(item => item.component === newComponentName.trim())) {
      setReport([...report, { component: newComponentName.trim(), status: 'Non testé', notes: '' }]);
      setNewComponentName('');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target?.result as string;
            setImages(prev => [...prev, base64].slice(0, 6));
        };
        reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    // Apprendre des notes saisies
    for (const item of report) {
        if (item.notes.length > 3) {
            await learnFromData({ notes: item.notes }, { notes: 'diagnostic_notes' });
        }
    }
    onSave(report, images);
  };
  
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} containerClassName="bg-apple-surface rounded-3xl shadow-2xl w-full max-w-4xl m-4 p-6 border border-white/10">
      <div className="flex flex-col h-[85vh]">
        <div className="flex justify-between items-start mb-6">
            <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Rapport Technique</h2>
                <div className="mt-1 inline-flex items-center gap-2 px-2 py-0.5 bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded text-[9px] font-black uppercase">
                    <ExclamationTriangleIcon className="w-3 h-3" />
                    <span>Mode : {entryCondition}</span>
                </div>
            </div>
            <button onClick={onClose} className="text-apple-muted hover:text-white transition-colors text-2xl font-bold">&times;</button>
        </div>

        <div className="flex-grow overflow-y-auto pr-2 space-y-6 custom-scrollbar">
          <div className="space-y-2">
            {report.map((item, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 bg-white/[0.02] rounded-2xl border border-white/5 hover:border-white/10 transition-colors group">
                    <div className="md:col-span-4 flex items-center">
                        <span className="font-bold text-slate-200 text-xs uppercase tracking-tight">{item.component}</span>
                    </div>
                    <div className="md:col-span-3">
                        <select
                            value={item.status}
                            onChange={(e) => handleItemChange(index, 'status', e.target.value)}
                            className={`block w-full text-[10px] font-black uppercase rounded-lg border-white/10 shadow-sm focus:ring-apple-blue focus:border-apple-blue bg-black/40 text-white p-2 ${
                                item.status === 'OK' ? 'text-green-400' : 
                                item.status === 'Problème' ? 'text-red-400' : 
                                item.status === 'Non testable (état machine)' ? 'text-orange-400' : 'text-slate-500'
                            }`}
                        >
                            <option value="Non testé">Non testé</option>
                            <option value="OK">OK / Fonctionnel</option>
                            <option value="Problème">Défaut / Problème</option>
                            <option value="Non testable (état machine)">Non testable</option>
                        </select>
                    </div>
                    <div className="md:col-span-5">
                        <SmartAutocompleteInput
                            category="diagnostic_notes"
                            value={item.notes}
                            onChange={(v) => handleItemChange(index, 'notes', v)}
                            placeholder="Observations techniques..."
                            className="block w-full text-xs rounded-lg border-white/10 shadow-sm focus:border-apple-blue focus:ring-apple-blue bg-black/40 text-white p-2"
                        />
                    </div>
                </div>
            ))}
          </div>

          <div className="bg-white/5 p-5 rounded-2xl border border-white/10 shadow-inner">
              <div className="flex justify-between items-center mb-6">
                  <h3 className="text-[10px] font-black text-apple-muted uppercase tracking-[0.2em] flex items-center gap-2">
                      <CloudArrowDownIcon className="w-4 h-4 text-apple-blue"/> Preuves visuelles ({images.length}/6)
                  </h3>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-apple-blue text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-blue-900/20">Ajouter photos</button>
                  <input type="file" ref={fileInputRef} onChange={handleImageUpload} multiple accept="image/*" className="hidden" />
              </div>

              {images.length > 0 ? (
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                      {images.map((img, idx) => (
                          <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-white/10 bg-black shadow-lg">
                              <img src={img} alt="Expertise" className="w-full h-full object-cover" />
                              <button onClick={() => removeImage(idx)} className="absolute top-1 right-1 bg-red-600 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"><TrashIcon className="w-3 h-3" /></button>
                          </div>
                      ))}
                  </div>
              ) : (
                  <div className="py-8 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center opacity-30 text-apple-muted">
                      <CloudArrowDownIcon className="w-8 h-8 mb-2" />
                      <p className="text-[9px] font-black uppercase tracking-widest">Documents visuels requis</p>
                  </div>
              )}
          </div>
        </div>
        
        <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
            <div>
                <h3 className="text-[9px] font-black text-apple-muted uppercase tracking-widest mb-2 ml-1">Autre composant</h3>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newComponentName}
                        onChange={(e) => setNewComponentName(e.target.value)}
                        placeholder="Ex: Touch Bar..."
                        className="flex-grow p-2.5 text-xs bg-black/40 border border-white/10 rounded-xl text-white outline-none"
                    />
                    <button type="button" onClick={handleAddNewComponent} className="p-2.5 bg-white/5 text-white rounded-xl hover:bg-white/10 border border-white/10" disabled={!newComponentName.trim()}><PlusCircleIcon className="w-5 h-5" /></button>
                </div>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={onClose} className="px-6 py-3 text-apple-muted font-black uppercase text-[10px] tracking-widest hover:text-white transition-colors">Annuler</button>
              <button type="button" onClick={handleSubmit} className="px-8 py-3 bg-apple-blue text-white font-black rounded-xl uppercase text-[10px] tracking-widest shadow-xl shadow-blue-900/40">Certifier le Diagnostic</button>
            </div>
        </div>
      </div>
    </Modal>
  );
};

export default DiagnosticFormModal;
