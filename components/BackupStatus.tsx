
import React, { useState, useRef } from 'react';
import { ArrowDownTrayIcon, ArrowUpTrayIcon, ArrowPathIcon, ShieldCheckIcon } from './icons.tsx';
import { backupData, mergeDatabaseFromFile, validateBackupSchema } from '../services/backupService.ts';

const formatDisplayDate = (isoString: string | null): string => {
    if (!isoString) return 'Jamais';
    const date = new Date(isoString);
    return date.toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const BackupStatus: React.FC = () => {
    const [lastBackup, setLastBackup] = useState<string | null>(localStorage.getItem('mac-repair-app-lastBackupDate'));
    const [isProcessing, setIsProcessing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleQuickBackup = async () => {
        setIsProcessing(true);
        try {
            await backupData('FULL');
            const now = new Date().toISOString();
            localStorage.setItem('mac-repair-app-lastBackupDate', now);
            setLastBackup(now);
        } catch {
            alert("Erreur lors de la sauvegarde.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsProcessing(true);
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const raw = JSON.parse(event.target?.result as string);
                const validation = validateBackupSchema(raw);
                if (!validation.valid) throw new Error(validation.errors[0]);

                if (window.confirm("FUSIONNER : Souhaitez-vous ajouter les dossiers manquants de ce fichier à votre base actuelle sans rien effacer ?")) {
                    await mergeDatabaseFromFile(raw);
                    alert("Fusion réussie.");
                    window.location.reload();
                }
            } catch {
                alert("Fichier invalide ou corrompu.");
            } finally {
                setIsProcessing(false);
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between bg-[#111418] p-5 rounded-[24px] border border-white/5 shadow-2xl">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-green-500/10 border border-green-500/20">
                        <ShieldCheckIcon className="w-7 h-7 text-green-500" />
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-white/5 px-2 py-0.5 rounded inline-block mb-1">Protection de l'atelier</p>
                        <p className="text-sm font-bold text-white tracking-tight">
                            Dernière archive : {formatDisplayDate(lastBackup)}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-6 py-3.5 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest border border-white/10 transition-all active:scale-95"
                    >
                        <ArrowUpTrayIcon className="w-4 h-4" />
                        Fusionner
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleImportFile} />
                    
                    <button 
                        onClick={handleQuickBackup}
                        disabled={isProcessing}
                        className="flex items-center gap-2 px-8 py-3.5 bg-apple-blue hover:bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-[0_0_20px_rgba(0,113,227,0.3)] transition-all active:scale-95 disabled:opacity-50"
                    >
                        {isProcessing ? (
                            <ArrowPathIcon className="w-4 h-4 animate-spin" />
                        ) : (
                            <ArrowDownTrayIcon className="w-4 h-4" />
                        )}
                        Sauvegarder
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BackupStatus;
