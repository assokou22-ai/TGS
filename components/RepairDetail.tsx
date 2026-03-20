
import React, { useState, useMemo } from 'react';
import { RepairTicket, RepairStatus, Role, HistoryEntry, Attachment, LegalTemplateId } from '../types.ts';
import { 
    PencilIcon, PrinterIcon, ChatBubbleLeftRightIcon, 
    ArrowLeftIcon, UserIcon, MacbookIcon,
    ShieldCheckIcon as LegalIcon,
    ClipboardDocumentListIcon,
    DocumentMagnifyingGlassIcon,
    ChevronDownIcon,
    CloudArrowDownIcon,
    DocumentArrowDownIcon,
    SparklesIcon,
    WrenchScrewdriverIcon,
    ShoppingCartIcon,
    BuildingStorefrontIcon,
    ExclamationTriangleIcon,
    ClockIcon,
    CalendarDaysIcon,
    CheckBadgeIcon
} from './icons.tsx';
import NotificationModal from './NotificationModal.tsx';
import PrintableTicket from './PrintableTicket.tsx';
import PrintableLegalFolder from './PrintableLegalFolder.tsx';
import PrintableDiagnosticReport from './PrintableDiagnosticReport.tsx';
import PrintableDiagnosticSheetB from './PrintableDiagnosticSheetB.tsx';
import PrintableEnterpriseBon from './PrintableEnterpriseBon.tsx';
import PrintableLegalDocument from './PrintableLegalDocument.tsx';
import PrintableFunctionalTestsSheet from './PrintableFunctionalTestsSheet.tsx';
import PrintableWarrantyReport from './PrintableWarrantyReport.tsx';
import PreviewModal from './PreviewModal.tsx';
import StockUsageModal from './StockUsageModal.tsx';
import ExternalPurchaseModal from './ExternalPurchaseModal.tsx';
import useStock from '../hooks/useStock.ts';
import useExternalPurchases from '../hooks/useExternalPurchases.ts';
import { useAppSettings } from '../hooks/useAppSettings.ts';
import { playTone } from '../utils/audio.ts';
import { backupSpecificData } from '../services/backupService.ts';

interface RepairDetailProps {
  ticket: RepairTicket;
  onBack: () => void;
  onUpdate: (ticket: RepairTicket) => void;
  onDelete: (ticketId: string) => void;
  role: Role;
  onEdit?: (ticket: RepairTicket) => void;
}

const RepairDetail: React.FC<RepairDetailProps> = ({ ticket, onBack, onUpdate, onDelete, role, onEdit }) => {
    const [isNotificationModalOpen, setNotificationModalOpen] = useState(false);
    const [isStockUsageOpen, setStockUsageOpen] = useState(false);
    const [isExternalPurchaseOpen, setExternalPurchaseOpen] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewType, setPreviewType] = useState<'standard' | 'legal'>('standard');
    const [isUpdating, setIsUpdating] = useState(false);
    const [isEditingWarrantyReport, setIsEditingWarrantyReport] = useState(false);
    const [warrantyReportText, setWarrantyReportText] = useState(ticket.warrantyInterventionReport || '');
    
    const { settings, isFeatureEnabled } = useAppSettings();
    const { movements } = useStock();
    const { purchases } = useExternalPurchases();

    const usedParts = useMemo(() => {
        return movements.filter(m => m.ticket_id === ticket.id);
    }, [movements, ticket.id]);

    const externalParts = useMemo(() => {
        return purchases.filter(p => p.ticket_id === ticket.id);
    }, [purchases, ticket.id]);

    const handleUpdateWithFeedback = async (updatedTicket: RepairTicket, actionDescription: string) => {
        if (isUpdating) return;
        setIsUpdating(true);
        try {
            await onUpdate(updatedTicket);
            playTone(660, 100);
        } catch (error) { console.error(`Failed to ${actionDescription}:`, error); } finally { setIsUpdating(false); }
    };

    const handleStatusChange = async (newStatus: RepairStatus) => {
        if (newStatus === ticket.status) return;
        const newHistoryEntry: HistoryEntry = { timestamp: new Date().toISOString(), user: role as any, action: `Changement de statut : ${ticket.status} ➔ ${newStatus}` };
        const updatedTicket: RepairTicket = { ...ticket, status: newStatus, updatedAt: new Date().toISOString(), history: [...ticket.history, newHistoryEntry] };
        await handleUpdateWithFeedback(updatedTicket, 'mettre à jour le statut');
    };

    const handleTogglePrintOption = async (option: 'printDiagnosticIntegrated' | 'showExpertiseB' | 'multimediaEnabled' | 'printLegalDocument' | 'printFunctionalTests') => {
        const newValue = !ticket[option];
        const labelMap = { 
            printDiagnosticIntegrated: 'Rapport Technique (P2)', 
            showExpertiseB: 'Expertise Électronique (P3)', 
            printFunctionalTests: 'Rapport de tests Fonctionnels (P4)',
            multimediaEnabled: 'Module Multimédia',
            printLegalDocument: 'Document Juridique'
        };
        const label = labelMap[option];
        const newHistoryEntry: HistoryEntry = { timestamp: new Date().toISOString(), user: role as any, action: `${newValue ? 'Inclusion' : 'Retrait'} de ${label} dans le dossier.` };
        
        const updateData: Partial<RepairTicket> = { [option]: newValue, history: [...ticket.history, newHistoryEntry] };
        
        if (option === 'printLegalDocument' && newValue && !ticket.selectedLegalTemplate) {
            updateData.selectedLegalTemplate = 'bon';
        }

        await handleUpdateWithFeedback({ ...ticket, ...updateData }, 'basculer option');
    };

    const handleSelectLegalTemplate = async (templateId: LegalTemplateId) => {
        const updatedTicket = { 
            ...ticket, 
            selectedLegalTemplate: templateId,
            history: [
                ...ticket.history, 
                { timestamp: new Date().toISOString(), user: role as any, action: `Changement de modèle juridique : ${templateId}` }
            ]
        };
        await handleUpdateWithFeedback(updatedTicket, 'changer template juridique');
    };

    const handleNotified = async (notificationType: string) => {
        const now = new Date().toISOString();
        const newHistoryEntry: HistoryEntry = { timestamp: now, user: role as any, action: `Notification client envoyée : ${notificationType}` };
        await handleUpdateWithFeedback({ ...ticket, lastNotifiedAt: now, history: [...ticket.history, newHistoryEntry] }, 'enregistrer notification');
    };

    const handleSaveWarrantyReport = async () => {
        if (!warrantyReportText.trim()) return;
        const newHistoryEntry: HistoryEntry = { timestamp: new Date().toISOString(), user: role as any, action: `Mise à jour du Rapport d'Intervention SAV` };
        const updatedTicket: RepairTicket = { 
            ...ticket, 
            warrantyInterventionReport: warrantyReportText, 
            updatedAt: new Date().toISOString(), 
            history: [...ticket.history, newHistoryEntry] 
        };
        await handleUpdateWithFeedback(updatedTicket, 'sauvegarder rapport SAV');
        setIsEditingWarrantyReport(false);
    };
    
    const totalCost = (ticket.costs.diagnostic || 0) + (ticket.costs.repair || 0);
    const balance = Math.abs(totalCost - (ticket.costs.advance || 0));

    const hasDiagnosticData = !!(ticket.diagnosticReport?.length || ticket.customFields?.diagnostic || ticket.customFields?.constatsParticuliers);
    const hasExpertiseBData = !!ticket.diagnosticSheetB;

    return (
        <div className="max-w-7xl mx-auto space-y-4 md:space-y-6 pb-20 animate-fade-in">
            {/* Action Bar */}
            <div className="apple-card p-3 md:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-4 sticky top-16 md:top-20 z-40 glass shadow-2xl transition-all">
                <div className="flex items-center gap-3 md:gap-4 w-full md:w-auto">
                    <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-xl transition-all shrink-0">
                        <ArrowLeftIcon className="w-5 h-5 md:w-6 h-6" />
                    </button>
                    <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                            <h2 className="text-sm md:text-xl font-black tracking-tighter uppercase text-white truncate">{ticket.id}</h2>
                            {ticket.isReIntervention && (
                                <span className="px-2 py-0.5 bg-red-600 text-white text-[8px] font-black uppercase rounded shadow-lg animate-pulse shrink-0">RÉ-INTERVENTION</span>
                            )}
                            <div className="relative group shrink-0">
                                <select 
                                    value={ticket.status}
                                    onChange={(e) => handleStatusChange(e.target.value as RepairStatus)}
                                    disabled={isUpdating}
                                    className={`appearance-none pl-3 pr-8 py-0.5 md:py-1 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer outline-none ${
                                        ticket.status === RepairStatus.TERMINE || ticket.status === RepairStatus.RENDU 
                                        ? 'border-green-500 text-green-400 bg-green-500/10 hover:bg-green-500/20' 
                                        : 'border-blue-500 text-blue-400 bg-blue-500/10 hover:bg-blue-500/20'
                                    }`}
                                >
                                    {Object.values(RepairStatus).map(s => (
                                        <option key={s} value={s} className="bg-apple-surface text-white">{s}</option>
                                    ))}
                                </select>
                                <ChevronDownIcon className="w-3 h-3 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    {(ticket.status === RepairStatus.TERMINE || ticket.status === RepairStatus.RENDU) && (
                        <button
                            onClick={async () => {
                                if (!ticket.printFunctionalTests) {
                                    await handleTogglePrintOption('printFunctionalTests');
                                }
                                setPreviewType('standard');
                                setIsPreviewOpen(true);
                            }}
                            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] md:text-[10px] font-black rounded-xl transition-all border border-emerald-500/20 uppercase tracking-widest flex items-center gap-1.5 md:gap-2 shadow-lg shadow-emerald-900/20 shrink-0"
                        >
                            <CheckBadgeIcon className="w-3.5 h-3.5 md:w-4 h-4"/> <span className="hidden xs:inline">Certifier Sortie</span><span className="xs:hidden">Sortie</span>
                        </button>
                    )}
                    
                    <button onClick={() => setNotificationModalOpen(true)} className="px-3 py-2 bg-green-600/10 hover:bg-green-600/20 text-green-400 text-[9px] md:text-[10px] font-black rounded-xl transition-all border border-green-500/20 uppercase tracking-widest flex items-center gap-1.5 md:gap-2 shrink-0">
                        <ChatBubbleLeftRightIcon className="w-3.5 h-3.5 md:w-4 h-4"/> <span className="hidden xs:inline">Notifier</span>
                    </button>
                    <button onClick={() => { setPreviewType('standard'); setIsPreviewOpen(true); }} className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white text-[9px] md:text-[10px] font-black rounded-xl transition-all border border-white/10 uppercase tracking-widest flex items-center gap-1.5 md:gap-2 shrink-0">
                        <PrinterIcon className="w-3.5 h-3.5 md:w-4 h-4"/> <span className="hidden xs:inline">Imprimer</span>
                    </button>
                    <button onClick={() => backupSpecificData('TICKETS', ticket.id, ticket.client.name)} className="px-3 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 text-[9px] md:text-[10px] font-black rounded-xl transition-all border border-blue-500/20 uppercase tracking-widest flex items-center gap-1.5 md:gap-2 shrink-0">
                        <DocumentArrowDownIcon className="w-3.5 h-3.5 md:w-4 h-4"/> <span className="hidden xs:inline">JSON</span>
                    </button>
                    {onEdit && (
                        <button onClick={() => onEdit(ticket)} className="px-4 py-2 btn-apple-primary flex items-center gap-1.5 md:gap-2 shadow-xl shadow-blue-500/20 text-[9px] md:text-[10px] uppercase shrink-0">
                            <PencilIcon className="w-3.5 h-3.5 md:w-4 h-4"/> <span className="hidden xs:inline">Modifier</span>
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
                <div className="lg:col-span-8 space-y-4 md:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                        <div className="apple-card p-6 md:p-8">
                            <h3 className="text-[9px] md:text-[10px] font-black text-apple-muted uppercase tracking-[0.2em] mb-3 md:mb-4">Informations Client</h3>
                            <div className="flex items-center gap-3 mb-2">
                                {ticket.client.isEnterprise ? <BuildingStorefrontIcon className="w-5 h-5 text-purple-400" /> : <UserIcon className="w-5 h-5 text-apple-blue" />}
                                <p className="text-xl md:text-2xl font-black text-white uppercase tracking-tight break-words">{ticket.client.name}</p>
                            </div>
                            <p className="mt-2 text-apple-blue font-mono font-bold text-base md:text-lg">{ticket.client.phone}</p>
                            {ticket.client.isEnterprise && ticket.customFields?.deposantName && (
                                <p className="text-[10px] text-slate-400 mt-2 uppercase font-black">Déposant : {ticket.customFields.deposantName} ({ticket.customFields.deposantFunction || 'Contact'})</p>
                            )}
                        </div>

                        <div className="apple-card p-6 md:p-8">
                            <h3 className="text-[9px] md:text-[10px] font-black text-apple-muted uppercase tracking-[0.2em] mb-3 md:mb-4">Détails Appareil & Accessoires</h3>
                            <div className="flex items-center gap-3 mb-2">
                                <MacbookIcon className="w-5 h-5 text-apple-blue" />
                                <div className="flex flex-col">
                                    <p className="text-xl md:text-2xl font-black text-white uppercase tracking-tight">{ticket.macBrand} {ticket.macModel}</p>
                                    <p className="text-[10px] font-mono font-bold text-apple-muted mt-0.5">
                                        {ticket.modelNumber && <span className="text-blue-400 mr-2 uppercase">MODÈLE : {ticket.modelNumber}</span>}
                                        {ticket.macColor && <span className="text-slate-400 mr-2 uppercase">| {ticket.macColor}</span>}
                                    </p>
                                    <p className="text-[10px] font-mono font-bold text-slate-500 mt-1 uppercase">S/N: {ticket.serialNumber || 'NON SPÉCIFIÉ'}</p>
                                </div>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${ticket.powersOn ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'} border border-white/5`}>
                                    S'allume: {ticket.powersOn ? "OUI" : "NON"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* SECTION SAV / GARANTIE (VISIBLE SEULEMENT SI RE-INTERVENTION) */}
                    {ticket.isReIntervention && (
                        <div className="apple-card p-8 bg-red-900/10 border-red-500/30">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-[10px] font-black text-red-400 uppercase tracking-[0.3em] flex items-center gap-3">
                                    <ExclamationTriangleIcon className="w-6 h-6" /> Suivi SAV / Garantie
                                </h3>
                                {ticket.warrantyInterventionReport && (
                                    <button 
                                        onClick={() => { setPreviewType('standard'); setIsPreviewOpen(true); }}
                                        className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-red-900/40 transition-all flex items-center gap-2"
                                    >
                                        <PrinterIcon className="w-4 h-4" /> Rapport SAV
                                    </button>
                                )}
                            </div>
                            
                            <div className="space-y-4">
                                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                                    <p className="text-[9px] font-black text-red-300 uppercase mb-2">Motif du Retour (Déclaration Client)</p>
                                    <p className="text-sm font-medium text-white italic">"{ticket.reInterventionReason || 'Non spécifié'}"</p>
                                </div>

                                {isEditingWarrantyReport ? (
                                    <div className="animate-fade-in">
                                        <label className="block text-[9px] font-black text-red-400 uppercase mb-2">Rapport d'Intervention Technique (SAV)</label>
                                        <textarea 
                                            value={warrantyReportText}
                                            onChange={(e) => setWarrantyReportText(e.target.value)}
                                            rows={5}
                                            placeholder="Détaillez les actions correctives effectuées pour résoudre le problème..."
                                            className="w-full p-4 bg-black/40 border border-red-500/30 rounded-xl text-white outline-none focus:border-red-500 mb-3"
                                        />
                                        <div className="flex justify-end gap-2">
                                            <button onClick={() => setIsEditingWarrantyReport(false)} className="px-4 py-2 text-slate-400 hover:text-white text-xs font-bold uppercase">Annuler</button>
                                            <button onClick={handleSaveWarrantyReport} className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-black uppercase">Valider le Rapport</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-red-500/20 transition-colors group cursor-pointer" onClick={() => setIsEditingWarrantyReport(true)}>
                                        <div className="flex justify-between items-center mb-2">
                                            <p className="text-[9px] font-black text-slate-400 uppercase">Actions Correctives (Technicien)</p>
                                            <PencilIcon className="w-4 h-4 text-slate-600 group-hover:text-red-400" />
                                        </div>
                                        <p className="text-sm text-slate-300 whitespace-pre-wrap">
                                            {ticket.warrantyInterventionReport || "Cliquez pour rédiger le rapport d'intervention SAV..."}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* SECTION DIAGNOSTIC - NOUVEAU RENDU VISUEL */}
                    {(hasDiagnosticData || hasExpertiseBData) && (
                        <div className="apple-card p-8 bg-purple-900/10 border-purple-500/30">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.3em] flex items-center gap-3">
                                    <DocumentMagnifyingGlassIcon className="w-6 h-6" /> Expertise & Diagnostic Validés
                                </h3>
                                <div className="flex gap-2">
                                    {hasDiagnosticData && (
                                        <button 
                                            onClick={() => { setPreviewType('standard'); setIsPreviewOpen(true); }}
                                            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-purple-900/40 transition-all flex items-center gap-2"
                                        >
                                            <PrinterIcon className="w-4 h-4" /> Rapport P2
                                        </button>
                                    )}
                                    {hasExpertiseBData && (
                                        <button 
                                            onClick={() => { setPreviewType('standard'); setIsPreviewOpen(true); }}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-indigo-900/40 transition-all flex items-center gap-2"
                                        >
                                            <ClipboardDocumentListIcon className="w-4 h-4" /> Expertise P3
                                        </button>
                                    )}
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {ticket.customFields?.constatsParticuliers && (
                                    <div className="p-4 bg-black/40 rounded-2xl border border-white/5">
                                        <p className="text-[8px] font-black text-slate-500 uppercase mb-2">Observations Physiques</p>
                                        <p className="text-xs text-slate-200 italic">"{ticket.customFields.constatsParticuliers}"</p>
                                    </div>
                                )}
                                {ticket.customFields?.diagnostic && (
                                    <div className="p-4 bg-black/40 rounded-2xl border border-white/5">
                                        <p className="text-[8px] font-black text-slate-500 uppercase mb-2">Conclusion Technique</p>
                                        <p className="text-xs text-slate-200 italic">"{ticket.customFields.diagnostic}"</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="apple-card p-6 md:p-8 border-2 border-emerald-500/10 bg-emerald-500/5">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-[9px] md:text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] flex items-center gap-2">
                                <WrenchScrewdriverIcon className="w-5 h-5" /> Pièces & Matériel Assignés
                            </h3>
                            <div className="flex gap-2">
                                <button onClick={() => setStockUsageOpen(true)} className="px-4 py-1.5 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-emerald-500 shadow-lg shadow-emerald-900/30 transition-all flex items-center gap-2">
                                    <PlusCircleIcon className="w-4 h-4" /> Prélever Stock
                                </button>
                                <button onClick={() => setExternalPurchaseOpen(true)} className="px-4 py-1.5 bg-blue-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-blue-500 shadow-lg shadow-blue-900/30 transition-all flex items-center gap-2">
                                    <ShoppingCartIcon className="w-4 h-4" /> Achat Confrère
                                </button>
                            </div>
                        </div>
                        
                        {(usedParts.length > 0 || externalParts.length > 0) ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {usedParts.map(part => (
                                    <div key={part.id} className="p-4 bg-black/40 border border-white/5 rounded-2xl flex justify-between items-center group">
                                        <div className="overflow-hidden">
                                            <p className="text-xs font-black text-white uppercase truncate">{part.stockName || "Pièce Inconnue"}</p>
                                            <p className="text-[9px] text-slate-500 font-bold uppercase">Stock interne • {new Date(part.date).toLocaleDateString('fr-FR')}</p>
                                        </div>
                                        <span className="px-3 py-1 bg-emerald-600/20 text-emerald-400 rounded-lg text-xs font-black shrink-0 ml-3">
                                            x {part.quantite_utilisee}
                                        </span>
                                    </div>
                                ))}
                                {externalParts.map(p => (
                                    <div key={p.id} className="p-4 bg-blue-900/20 border border-blue-500/20 rounded-2xl flex justify-between items-center group">
                                        <div className="overflow-hidden">
                                            <p className="text-xs font-black text-white uppercase truncate">{p.item_name}</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-[8px] px-1.5 py-0.5 bg-blue-600 text-white rounded font-black uppercase tracking-tighter">EXTERNE</span>
                                                <p className="text-[9px] text-blue-400 font-bold uppercase truncate">{p.collaborator_name}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0 ml-3">
                                            <p className="text-[10px] font-black text-emerald-400">{(p.sale_price - p.purchase_price).toLocaleString()} F</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-10 text-center border-2 border-dashed border-white/10 rounded-3xl opacity-30">
                                <p className="text-[10px] font-black uppercase tracking-widest italic">Aucun prélèvement stock ou achat confrère</p>
                            </div>
                        )}
                    </div>

                    <div className="apple-card p-6 md:p-8">
                        <h3 className="text-[9px] md:text-[10px] font-black text-apple-muted uppercase tracking-[0.2em] mb-5 md:mb-6">DÉSIGNATION DES PRESTATIONS</h3>
                        <div className="space-y-2 md:space-y-3">
                            <div className="flex justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                                <span className="text-sm font-bold text-apple-muted uppercase tracking-wider">Expertise & Diagnostic</span>
                                <span className="text-sm font-mono font-black text-white">{(ticket.costs.diagnostic || 0).toLocaleString()} F</span>
                            </div>
                            {ticket.services.map((s, i) => (
                                <div key={i} className="flex justify-between p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-apple-blue/30 transition-all">
                                    <span className="text-sm font-black text-white uppercase tracking-tight truncate mr-2">{s.name}</span>
                                    <span className="text-sm font-mono font-black text-white shrink-0">{s.price.toLocaleString()} F</span>
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 pt-8 border-t border-white/5">
                            <div className="text-center p-4 bg-green-500/5 rounded-2xl border border-green-500/10">
                                <p className="text-[8px] md:text-[9px] font-black text-green-500 uppercase mb-1">Acompte Perçu</p>
                                <p className="text-xl md:text-2xl font-black text-green-400">{ticket.costs.advance.toLocaleString()} F</p>
                            </div>
                            <div className="text-center p-4 bg-apple-blue/10 rounded-2xl border border-apple-blue/20">
                                <p className="text-[8px] md:text-[9px] font-black text-apple-blue uppercase mb-1">SOLDE À RÉGLER</p>
                                <p className="text-xl md:text-3xl font-black text-white tracking-tighter">{balance.toLocaleString()} F</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-4 space-y-4 md:space-y-6">
                    <div className="apple-card p-5 md:p-6 border-2 border-apple-blue/20">
                        <h3 className="text-[9px] md:text-[10px] font-black text-apple-blue uppercase tracking-[0.2em] mb-4">Composition du Dossier (Export)</h3>
                        <div className="space-y-2">
                             <button onClick={() => handleTogglePrintOption('printDiagnosticIntegrated')} className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${ticket.printDiagnosticIntegrated ? 'bg-blue-600/10 border-blue-500/30' : 'bg-white/5 border-white/5 opacity-60'}`}>
                                <div className="flex items-center gap-3"><DocumentMagnifyingGlassIcon className={`w-5 h-5 ${ticket.printDiagnosticIntegrated ? 'text-blue-400' : 'text-slate-600'}`} /><div className="text-left"><p className={`text-[10px] font-black uppercase ${ticket.printDiagnosticIntegrated ? 'text-white' : 'text-slate-400'}`}>Rapport Technique (P2)</p></div></div>
                                <div className={`w-4 h-4 rounded border flex items-center justify-center ${ticket.printDiagnosticIntegrated ? 'bg-blue-600 border-blue-500' : 'border-slate-700'}`}>{ticket.printDiagnosticIntegrated && <span className="text-[8px] text-white">✓</span>}</div>
                             </button>
                             <button onClick={() => handleTogglePrintOption('showExpertiseB')} className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${ticket.showExpertiseB ? 'bg-purple-600/10 border-purple-500/30' : 'bg-white/5 border-white/5 opacity-60'}`}>
                                <div className="flex items-center gap-3"><ClipboardDocumentListIcon className={`w-5 h-5 ${ticket.showExpertiseB ? 'text-purple-400' : 'text-slate-600'}`} /><div className="text-left"><p className={`text-[10px] font-black uppercase ${ticket.showExpertiseB ? 'text-white' : 'text-slate-400'}`}>Expertise Électronique (P3)</p></div></div>
                                <div className={`w-4 h-4 rounded border flex items-center justify-center ${ticket.showExpertiseB ? 'bg-purple-600 border-purple-500' : 'border-slate-700'}`}>{ticket.showExpertiseB && <span className="text-[8px] text-white">✓</span>}</div>
                             </button>
                             <button onClick={() => handleTogglePrintOption('printFunctionalTests')} className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${ticket.printFunctionalTests ? 'bg-green-600/10 border-green-500/30' : 'bg-white/5 border-white/5 opacity-60'}`}>
                                <div className="flex items-center gap-3"><CheckBadgeIcon className={`w-5 h-5 ${ticket.printFunctionalTests ? 'text-green-400' : 'text-slate-600'}`} /><div className="text-left"><p className={`text-[10px] font-black uppercase ${ticket.printFunctionalTests ? 'text-white' : 'text-slate-400'}`}>Tests Fonctionnels Fin (P4)</p></div></div>
                                <div className={`w-4 h-4 rounded border flex items-center justify-center ${ticket.printFunctionalTests ? 'bg-green-600 border-green-500' : 'border-slate-700'}`}>{ticket.printFunctionalTests && <span className="text-[8px] text-white">✓</span>}</div>
                             </button>
                             <div className="space-y-1">
                                <button onClick={() => handleTogglePrintOption('printLegalDocument')} className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${ticket.printLegalDocument ? 'bg-amber-600/10 border-amber-500/30' : 'bg-white/5 border-white/5 opacity-60'}`}>
                                    <div className="flex items-center gap-3"><LegalIcon className={`w-5 h-5 ${ticket.printLegalDocument ? 'text-amber-400' : 'text-slate-600'}`} /><div className="text-left"><p className={`text-[10px] font-black uppercase ${ticket.printLegalDocument ? 'text-white' : 'text-slate-400'}`}>Document Juridique</p></div></div>
                                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${ticket.printLegalDocument ? 'bg-amber-600 border-amber-500' : 'border-slate-700'}`}>{ticket.printLegalDocument && <span className="text-[8px] text-white">✓</span>}</div>
                                </button>
                                {ticket.printLegalDocument && (
                                    <div className="px-2 py-3 bg-amber-600/5 rounded-xl border border-amber-500/10 mt-1 animate-slide-up">
                                        <label className="block text-[8px] font-black text-amber-500 uppercase tracking-widest mb-2 ml-1">Modèle de document</label>
                                        <div className="flex flex-col gap-1">
                                            {[
                                                { id: 'bon', label: 'Bon de Dépôt / Sortie' },
                                                { id: 'attestation', label: 'Attestation de Réparation' },
                                                { id: 'cession', label: 'Acte de Cession' }
                                            ].map(opt => (
                                                <button 
                                                    key={opt.id}
                                                    onClick={() => handleSelectLegalTemplate(opt.id as LegalTemplateId)}
                                                    className={`text-left px-3 py-2 rounded-lg text-[9px] font-black uppercase tracking-tight transition-all ${ticket.selectedLegalTemplate === opt.id ? 'bg-amber-600 text-white' : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'}`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                             </div>
                        </div>
                    </div>
                    
                    <div className="apple-card p-5 md:p-6 bg-white/[0.02]">
                        <h3 className="text-[9px] md:text-[10px] font-black text-apple-muted uppercase tracking-[0.2em] mb-4 flex items-center justify-between">
                            Symptômes déclarés
                            {ticket.isReIntervention && <ExclamationTriangleIcon className="w-4 h-4 text-red-500" />}
                        </h3>
                        <div className="text-sm font-medium text-blue-100 italic leading-relaxed bg-black/30 p-3 rounded-xl border border-white/5">
                            "{ticket.problemDescription}"
                        </div>
                        {ticket.isReIntervention && (
                            <div className="mt-3 p-3 bg-red-900/20 border border-red-500/20 rounded-xl">
                                <p className="text-[8px] font-black text-red-400 uppercase tracking-widest mb-1">Information Traçabilité</p>
                                <p className="text-[10px] text-red-300 font-bold italic">Cet appareil est revenu pour une ré-intervention sur une panne déjà traitée.</p>
                            </div>
                        )}
                    </div>

                    <div className="apple-card p-5 md:p-6">
                        <h3 className="text-[9px] md:text-[10px] font-black text-apple-muted uppercase tracking-[0.2em] mb-5 md:mb-6 flex items-center justify-between">
                            Historique Traçabilité
                            <ClockIcon className="w-4 h-4 text-slate-500" />
                        </h3>
                        <div className="space-y-4 md:space-y-6 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                            {[...ticket.history].reverse().map((entry, idx) => (
                                <div key={idx} className="pl-4 border-l-2 border-white/10 pb-4 relative">
                                    <div className="absolute w-2 h-2 rounded-full bg-apple-blue -left-[5px] top-1 shadow-[0_0_8px_#0071e3]"></div>
                                    <p className="text-[11px] font-black text-white uppercase tracking-tight">{entry.action}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <p className="text-[9px] text-apple-muted uppercase font-black">{entry.user}</p>
                                        <span className="text-[8px] text-slate-700">•</span>
                                        <p className="text-[9px] text-apple-muted font-bold flex items-center gap-1">
                                            <CalendarDaysIcon className="w-3 h-3 opacity-40" /> {new Date(entry.timestamp).toLocaleDateString('fr-FR')}
                                            <ClockIcon className="w-3 h-3 opacity-40 ml-1" /> {new Date(entry.timestamp).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit', second: '2-digit'})}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <NotificationModal isOpen={isNotificationModalOpen} onClose={() => setNotificationModalOpen(false)} ticket={ticket} onNotified={handleNotified} />
            
            {isStockUsageOpen && <StockUsageModal isOpen={isStockUsageOpen} onClose={() => setStockUsageOpen(false)} ticket={ticket} />}
            {isExternalPurchaseOpen && <ExternalPurchaseModal isOpen={isExternalPurchaseOpen} onClose={() => setExternalPurchaseOpen(false)} ticket={ticket} />}

            <PreviewModal isOpen={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} fileName={`TGS_DOSSIER_${ticket.id}.pdf`}>
                {previewType === 'legal' ? <PrintableLegalFolder ticket={ticket} customFieldDefs={settings.customFields.ticket} /> : (
                    <div className="flex flex-col">
                        {/* Option d'impression spécifique pour le rapport SAV s'il est présent */}
                        {ticket.isReIntervention && ticket.warrantyInterventionReport && (
                            <PrintableWarrantyReport ticket={ticket} />
                        )}
                        {!ticket.isReIntervention && (
                            <PrintableTicket ticket={ticket} printSettings={settings.print} customFieldDefs={settings.customFields.ticket} />
                        )}
                        {ticket.printLegalDocument && (
                            ticket.selectedLegalTemplate === 'bon' ? <PrintableEnterpriseBon ticket={ticket} /> : 
                            <PrintableLegalDocument ticket={ticket} template={ticket.selectedLegalTemplate || 'bon'} />
                        )}
                        {ticket.printDiagnosticIntegrated && <PrintableDiagnosticReport ticket={ticket} />}
                        {ticket.showExpertiseB && <PrintableDiagnosticSheetB ticket={ticket} />}
                        {ticket.printFunctionalTests && <PrintableFunctionalTestsSheet ticket={ticket} />}
                    </div>
                )}
            </PreviewModal>
        </div>
    );
};

export default RepairDetail;
