
import React, { useState, useRef, ChangeEvent, useEffect } from 'react';
import { 
    backupData, restoreFullDatabase, mergeDatabaseFromFile, 
    getDatabaseSummary, validateBackupSchema, backupSpecificData 
} from '../services/backupService.ts';
import { 
    ArrowDownTrayIcon, ArrowUpTrayIcon, ArrowPathIcon, 
    ShieldCheckIcon, XCircleIcon as XIcon,
    WrenchScrewdriverIcon, BanknotesIcon, ListBulletIcon,
    DocumentTextIcon, Cog6ToothIcon
} from './icons.tsx';
import ConfirmationModal from './ConfirmationModal.tsx';

const BackupManager: React.FC = () => {
    const [actionProgress, setActionProgress] = useState({ loading: false, message: '' });
    const [restorePreview, setRestorePreview] = useState<any | null>(null);
    const [selectedCategories, setSelectedCategories] = useState<string[]>(['TICKETS', 'STOCK', 'FINANCE', 'DOCUMENTS', 'SETTINGS']);
    const [localStats, setLocalStats] = useState<any>({ tickets: 0, stock: 0, finance: 0, documents: 0 });
    const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean, mode: 'merge' | 'overwrite' | null }>({ isOpen: false, mode: null });
    const restoreInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { refreshStats(); }, []);

    const refreshStats = async () => {
        const stats = await getDatabaseSummary();
        setLocalStats(stats);
    };

    const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setActionProgress({ loading: true, message: 'Audit du fichier...' });
      const reader = new FileReader();
      reader.onload = async (e) => {
          try {
              const raw = JSON.parse(e.target?.result as string);
              const validation = validateBackupSchema(raw);
              
              if (!validation.valid) throw new Error(validation.errors[0]);

              const isV4 = !!raw.identite_export;
              const typeExport = raw.identite_export?.type_export || 'FULL';
              const tickets = isV4 ? raw.registre_technique?.fiches_reparation : raw.tickets;
              const stock = isV4 ? raw.inventaire_materiel?.catalogue_stock : raw.stock;
              const finance = isV4 ? (raw.comptabilite_flux?.factures_clients?.length || 0) + (raw.comptabilite_flux?.bons_commande?.length || 0) : 0;
              
              // Auto-select categories based on what's in the file
              const detected: string[] = [];
              if (tickets?.length > 0) detected.push('TICKETS');
              if (stock?.length > 0) detected.push('STOCK');
              if (finance > 0) detected.push('FINANCE');
              // For documents and settings, we check the V4 structure
              if (isV4) {
                  if (raw.archives_documents?.fichiers_joints?.length > 0 || raw.archives_documents?.courriers_simples?.length > 0) detected.push('DOCUMENTS');
                  if (raw.configuration_systeme) detected.push('SETTINGS');
              } else {
                  // Legacy might have them too
                  if (raw.simpleDocuments?.length > 0 || raw.storedDocuments?.length > 0) detected.push('DOCUMENTS');
                  if (raw.appSettings || raw.appointments?.length > 0) detected.push('SETTINGS');
              }

              setSelectedCategories(detected.length > 0 ? detected : ['TICKETS', 'STOCK', 'FINANCE', 'DOCUMENTS', 'SETTINGS']);

              setRestorePreview({
                  fileName: file.name,
                  version: isV4 ? `V4 Pro (${typeExport})` : "Legacy",
                  type: typeExport,
                  count: tickets?.length || 0,
                  stockCount: stock?.length || 0,
                  financeCount: finance,
                  data: raw
              });
          } catch {
              setActionProgress({ loading: false, message: 'Format incompatible.' });
              setTimeout(() => setActionProgress({ loading: false, message: '' }), 3000);
          } finally {
              setActionProgress({ loading: false, message: '' });
          }
      };
      reader.readAsText(file);
    };

    const toggleCategory = (cat: string) => {
        setSelectedCategories(prev => 
            prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
        );
    };

    const handleImport = async (mode: 'merge' | 'overwrite') => {
        if (!restorePreview) return;
        if (selectedCategories.length === 0) {
            setActionProgress({ loading: false, message: 'Veuillez sélectionner au moins une catégorie.' });
            setTimeout(() => setActionProgress({ loading: false, message: '' }), 3000);
            return;
        }
        setConfirmModal({ isOpen: true, mode });
    };

    const executeImport = async () => {
        const mode = confirmModal.mode;
        if (!mode || !restorePreview) return;
        
        setConfirmModal({ isOpen: false, mode: null });
        setActionProgress({ loading: true, message: mode === 'merge' ? 'Fusion Delta...' : 'Écriture complète...' });
        try {
            const operation = mode === 'merge' ? mergeDatabaseFromFile : restoreFullDatabase;
            await operation(restorePreview.data, (m) => setActionProgress({ loading: true, message: m }), selectedCategories);
            setActionProgress({ loading: false, message: 'Opération terminée avec succès.' });
            setTimeout(() => window.location.reload(), 1500);
        } catch {
            setActionProgress({ loading: false, message: 'Échec de l\'import.' });
            setTimeout(() => setActionProgress({ loading: false, message: '' }), 3000);
        } finally {
            setActionProgress({ loading: false, message: '' });
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-20 animate-fade-in">
            <header className="flex flex-col md:flex-row justify-between items-end gap-6 bg-white/[0.02] p-8 rounded-[40px] border border-white/5 shadow-2xl">
                <div className="flex-1">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="p-3 bg-blue-600 rounded-2xl shadow-xl">
                            <ShieldCheckIcon className="w-8 h-8 text-white"/>
                        </div>
                        <h2 className="text-4xl font-black text-white uppercase tracking-tighter italic">Centre de Sauvegarde</h2>
                    </div>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Standard TGS-CI : Export Interopérable & Fusion Intelligente</p>
                </div>
                
                <div className="bg-blue-600/10 px-6 py-4 rounded-3xl border border-blue-500/20 text-center">
                    <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1">Base Active</p>
                    <p className="text-sm font-black text-white">{localStats.tickets} Fiches</p>
                </div>
            </header>

            {!restorePreview ? (
                <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="group bg-white/[0.03] p-10 rounded-[48px] border border-white/5 hover:border-blue-500/30 transition-all">
                            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-8">
                                <ArrowDownTrayIcon className="w-10 h-10 text-white" />
                            </div>
                            <h3 className="text-2xl font-black text-white uppercase mb-3">Exporter l'Atelier</h3>
                            <p className="text-sm text-slate-400 mb-8 leading-relaxed">Fichier JSON structuré (V4) classable par date. Contient fiches, stock, services et historique.</p>
                            <button onClick={() => backupData('FULL')} className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-3xl font-black uppercase text-xs tracking-widest transition-all">
                                Générer Archive .JSON
                            </button>
                        </div>

                        <div className="group bg-white/[0.03] p-10 rounded-[48px] border border-white/5 hover:border-emerald-500/30 transition-all">
                            <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center mb-8">
                                <ArrowUpTrayIcon className="w-10 h-10 text-white" />
                            </div>
                            <h3 className="text-2xl font-black text-white uppercase mb-3">Importer / Fusionner</h3>
                            <p className="text-sm text-slate-400 mb-8 leading-relaxed">Chargez un fichier pour enrichir votre base actuelle ou restaurer un poste complet.</p>
                            <button onClick={() => restoreInputRef.current?.click()} className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-3xl font-black uppercase text-xs tracking-widest transition-all">
                                Sélectionner un fichier
                            </button>
                            <input type="file" ref={restoreInputRef} className="hidden" accept=".json" onChange={handleFileSelect} />
                        </div>
                    </div>

                    <div className="mt-12">
                        <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-6 flex items-center gap-2">
                            <ArrowDownTrayIcon className="w-5 h-5 text-blue-500" />
                            Exports Spécifiques par Catégorie
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                            <button onClick={() => backupSpecificData('TICKETS')} className="bg-white/5 hover:bg-blue-600/20 p-6 rounded-3xl border border-white/5 hover:border-blue-500/30 transition-all flex flex-col items-center gap-3 text-center">
                                <WrenchScrewdriverIcon className="w-8 h-8 text-blue-500" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Fiches Techniques</span>
                            </button>
                            <button onClick={() => backupSpecificData('STOCK')} className="bg-white/5 hover:bg-emerald-600/20 p-6 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all flex flex-col items-center gap-3 text-center">
                                <ListBulletIcon className="w-8 h-8 text-emerald-500" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Inventaire Stock</span>
                            </button>
                            <button onClick={() => backupSpecificData('FINANCE')} className="bg-white/5 hover:bg-amber-600/20 p-6 rounded-3xl border border-white/5 hover:border-amber-500/30 transition-all flex flex-col items-center gap-3 text-center">
                                <BanknotesIcon className="w-8 h-8 text-amber-500" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Données Finance</span>
                            </button>
                            <button onClick={() => backupSpecificData('DOCUMENTS')} className="bg-white/5 hover:bg-purple-600/20 p-6 rounded-3xl border border-white/5 hover:border-purple-500/30 transition-all flex flex-col items-center gap-3 text-center">
                                <DocumentTextIcon className="w-8 h-8 text-purple-500" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Documents</span>
                            </button>
                            <button onClick={() => backupSpecificData('SETTINGS')} className="bg-white/5 hover:bg-slate-600/20 p-6 rounded-3xl border border-white/5 hover:border-slate-500/30 transition-all flex flex-col items-center gap-3 text-center">
                                <Cog6ToothIcon className="w-8 h-8 text-slate-500" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Paramètres</span>
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="bg-slate-900 rounded-[48px] border-2 border-blue-500/50 p-10 animate-slide-up shadow-3xl">
                    <div className="flex justify-between items-center mb-10">
                        <div>
                            <h3 className="text-3xl font-black text-white uppercase tracking-tighter">Audit avant Import</h3>
                            <p className="text-blue-400 font-mono text-sm">{restorePreview.fileName}</p>
                        </div>
                        <button onClick={() => setRestorePreview(null)} className="p-3 hover:bg-white/10 rounded-full"><XIcon className="w-8 h-8 text-slate-500" /></button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                        <div className="bg-black/40 p-6 rounded-3xl border border-white/5">
                            <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Type d'Archive</p>
                            <p className="text-lg font-black text-white">{restorePreview.version}</p>
                        </div>
                        <div className="bg-black/40 p-6 rounded-3xl border border-white/5">
                            <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Contenu Détecté</p>
                            <div className="space-y-1">
                                {restorePreview.count > 0 && <p className="text-sm font-black text-white">{restorePreview.count} Fiches de réparation</p>}
                                {restorePreview.stockCount > 0 && <p className="text-sm font-black text-white">{restorePreview.stockCount} Articles Stock</p>}
                                {restorePreview.financeCount > 0 && <p className="text-sm font-black text-white">{restorePreview.financeCount} Documents Finance</p>}
                                {restorePreview.count === 0 && restorePreview.stockCount === 0 && restorePreview.financeCount === 0 && (
                                     <p className="text-sm font-black text-blue-400 italic">Données spécifiques (Paramètres/Docs)</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mb-12">
                        <p className="text-[10px] font-black text-slate-500 uppercase mb-4 tracking-widest">Sélectionner les catégories à importer</p>
                        <div className="flex flex-wrap gap-3">
                            {[
                                { id: 'TICKETS', label: 'Technique', icon: WrenchScrewdriverIcon, color: 'blue' },
                                { id: 'STOCK', label: 'Stock', icon: ListBulletIcon, color: 'emerald' },
                                { id: 'FINANCE', label: 'Finance', icon: BanknotesIcon, color: 'amber' },
                                { id: 'DOCUMENTS', label: 'Docs', icon: DocumentTextIcon, color: 'purple' },
                                { id: 'SETTINGS', label: 'Config', icon: Cog6ToothIcon, color: 'slate' }
                            ].map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => toggleCategory(cat.id)}
                                    className={`flex items-center gap-2 px-4 py-3 rounded-2xl border transition-all ${
                                        selectedCategories.includes(cat.id)
                                            ? `bg-${cat.color}-600/20 border-${cat.color}-500/50 text-white shadow-lg shadow-${cat.color}-900/20`
                                            : 'bg-white/5 border-white/5 text-slate-500 opacity-50 grayscale'
                                    }`}
                                >
                                    <cat.icon className={`w-4 h-4 ${selectedCategories.includes(cat.id) ? `text-${cat.color}-400` : ''}`} />
                                    <span className="text-[10px] font-black uppercase tracking-widest">{cat.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row gap-6">
                        <button onClick={() => handleImport('merge')} className="flex-1 py-6 bg-blue-600 hover:bg-blue-500 text-white rounded-3xl font-black uppercase tracking-widest text-sm transition-all shadow-2xl flex flex-col items-center gap-1">
                            <span>Fusion Complémentaire</span>
                            <span className="text-[9px] opacity-60 font-bold">(Sûr : n'efface rien)</span>
                        </button>
                        <button onClick={() => handleImport('overwrite')} className="flex-1 py-6 bg-white/5 hover:bg-red-600/20 text-slate-400 hover:text-red-400 rounded-3xl font-black uppercase tracking-widest text-sm border border-white/10 transition-all flex flex-col items-center gap-1">
                            <span>Remplacer tout</span>
                            <span className="text-[9px] opacity-60 font-bold">
                                {restorePreview.type !== 'FULL' 
                                    ? `(Attention : Efface TOUT le registre ${restorePreview.type})` 
                                    : "(Attention : écrase la base actuelle)"}
                            </span>
                        </button>
                    </div>
                </div>
            )}

            {actionProgress.loading && (
                <div className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-10 text-center backdrop-blur-xl">
                    <div className="space-y-6">
                        <ArrowPathIcon className="w-16 h-16 text-blue-500 animate-spin mx-auto" />
                        <p className="text-2xl font-black text-white uppercase tracking-tighter animate-pulse">{actionProgress.message}</p>
                    </div>
                </div>
            )}

            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ isOpen: false, mode: null })}
                onConfirm={executeImport}
                title={confirmModal.mode === 'merge' ? "Confirmer la Fusion" : "Confirmer le Remplacement"}
                message={
                    <div className="space-y-4">
                        <p className="font-bold">
                            {confirmModal.mode === 'merge' 
                                ? "Les données suivantes seront ajoutées à votre base actuelle :" 
                                : "Les données locales des catégories suivantes seront DÉFINITIVEMENT REMPLACÉES :"}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {selectedCategories.map(cat => (
                                <span key={cat} className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-blue-400 border border-blue-500/20">
                                    {cat}
                                </span>
                            ))}
                        </div>
                        {confirmModal.mode === 'overwrite' && (
                            <p className="text-red-400 text-xs font-black uppercase tracking-widest animate-pulse">
                                Attention : Cette action est irréversible.
                            </p>
                        )}
                    </div>
                }
                confirmText={confirmModal.mode === 'merge' ? "Fusionner" : "Remplacer"}
                confirmButtonClass={confirmModal.mode === 'merge' ? "bg-blue-600 hover:bg-blue-700" : "bg-red-600 hover:bg-red-700"}
            />
        </div>
    );
};

export default BackupManager;
