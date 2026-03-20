
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { RepairTicket, Costs, Client, RepairServiceItem, RepairStatus, Role } from '../types.ts';
import SignaturePad from './SignaturePad.tsx';
import ServiceSelectionModal from './ServiceSelectionModal.tsx';
import { MacbookIcon, UserIcon, BanknotesIcon, ShieldCheckIcon, ExclamationTriangleIcon, PlusIcon, TrashIcon, CloudArrowDownIcon, DocumentArrowDownIcon, SparklesIcon, CalendarDaysIcon, ChevronDownIcon, ArrowPathIcon } from './icons.tsx';
import { playTone } from '../utils/audio.ts';
import { useAppSettings } from '../hooks/useAppSettings.ts';
import SmartAutocompleteInput from './SmartAutocompleteInput.tsx';
import { learnFromData } from '../services/suggestionService.ts';
import { findMacByModel } from '../utils/macModelsData.ts';

interface RepairFormProps {
  tickets: RepairTicket[];
  ticketToEdit?: RepairTicket | null;
  onSave: (ticket: Partial<RepairTicket>, action: 'new' | 'close' | 'print', oldId?: string) => Promise<RepairTicket | void>;
  onCancel: () => void;
  role: Role;
}

const initialTicketState: Partial<RepairTicket> = {
  status: RepairStatus.A_DIAGNOSTIQUER,
  client: { name: '', phone: '', email: '', id: '', customFields: {} },
  macBrand: 'APPLE',
  macModel: '',
  modelNumber: '',
  macColor: '',
  serialNumber: '',
  problemDescription: '',
  costs: { diagnostic: 5000, repair: 0, advance: 0 },
  powersOn: false,
  powerOnStatus: 'non',
  chargerIncluded: false,
  bagIncluded: false,
  bagDescription: '',
  caseIncluded: false,
  caseColor: '',
  batteryFunctional: 'unknown',
  warrantyVoidAgreed: true,
  dataBackupAck: true,
  services: [],
  history: [],
  attachments: [],
  customFields: {},
  isReIntervention: false,
  reInterventionReason: '',
};

const RepairForm: React.FC<RepairFormProps> = ({ tickets, ticketToEdit, onSave, onCancel, role }) => {
  const { settings } = useAppSettings();
  const [ticket, setTicket] = useState<Partial<RepairTicket>>({
    ...initialTicketState,
    ...(ticketToEdit || {}),
    attachments: ticketToEdit?.attachments || []
  });
  
  const [fullTicketId, setFullTicketId] = useState('');
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [quickServiceName, setQuickServiceName] = useState('');
  const [quickServicePrice, setQuickServicePrice] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const signaturePadRef = useRef<{ getSignature: () => string; clear: () => void }>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [manualDate, setManualDate] = useState<string>(
    ticketToEdit?.createdAt ? new Date(ticketToEdit.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  );

  const foundMacInfo = useMemo(() => {
    if (!ticket.modelNumber || ticket.modelNumber.length < 4) return null;
    const searchCode = ticket.modelNumber.startsWith('A') ? ticket.modelNumber : `A${ticket.modelNumber}`;
    return findMacByModel(searchCode);
  }, [ticket.modelNumber]);

  const handleApplyDetectedModel = () => {
    if (foundMacInfo) {
      setTicket(prev => ({
        ...prev,
        macModel: foundMacInfo.name,
      }));
      playTone(880, 50);
    }
  };

  const availableColors = useMemo(() => {
    return foundMacInfo ? foundMacInfo.colors : [];
  }, [foundMacInfo]);

  useEffect(() => {
    if (ticketToEdit) {
        setFullTicketId(ticketToEdit.id);
    } else if (!isManualEdit && fullTicketId === '') {
        const currentYear = new Date().getFullYear().toString().slice(-2);
        const prefix = `${currentYear}-RM-`;
        const yearTickets = tickets.filter(t => t.id.startsWith(prefix));
        const sequences = yearTickets.map(t => {
            const part = t.id.split('-RM-')[1];
            return part ? parseInt(part, 10) : 0;
        }).filter(n => !isNaN(n));
        const maxSeq = sequences.length > 0 ? Math.max(...sequences) : 0;
        setFullTicketId(`${prefix}${String(maxSeq + 1).padStart(4, '0')}`);
    }
  }, [ticketToEdit, tickets, isManualEdit, fullTicketId]);

  const isDuplicateId = useMemo(() => {
      if (ticketToEdit && fullTicketId === ticketToEdit.id) return false;
      return tickets.some(t => t.id.trim().toUpperCase() === fullTicketId.trim().toUpperCase());
  }, [fullTicketId, tickets, ticketToEdit]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newAttachments: Attachment[] = [...(ticket.attachments || [])];
    const fileList = Array.from(files) as File[];
    for (const file of fileList) {
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => { reader.onload = (ev) => resolve(ev.target?.result as string); });
        reader.readAsDataURL(file);
        const data = await base64Promise;
        let type: Attachment['type'] = 'image';
        if (file.type.includes('video')) type = 'video';
        else if (file.type.includes('pdf')) type = 'pdf';
        else if (file.type.includes('audio')) type = 'audio';
        newAttachments.push({
            id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            name: file.name,
            type,
            data,
            createdAt: new Date().toISOString()
        });
    }
    setTicket(p => ({ ...p, attachments: newAttachments }));
  };

  const removeAttachment = (id: string) => { setTicket(p => ({ ...p, attachments: p.attachments?.filter(a => a.id !== id) })); };
  
  const handleQuickAddService = () => {
      const price = parseInt(quickServicePrice);
      if (quickServiceName && !isNaN(price)) {
          const newService: RepairServiceItem = {
              id: `quick-${Date.now()}`,
              updatedAt: new Date().toISOString(),
              name: quickServiceName.toUpperCase(),
              price: price,
              category: 'Prestation Rapide'
          };
          setTicket(p => ({ ...p, services: [...(p.services || []), newService] }));
          setQuickServiceName('');
          setQuickServicePrice('');
      }
  };

  const handleSave = async (action: 'new' | 'close' | 'print') => {
      setFormError(null);
      if (isDuplicateId) {
          setFormError("Cet ID de fiche existe déjà.");
          return;
      }
      if (!ticket.client?.name || !ticket.client?.phone) {
          setFormError("Nom et téléphone client requis.");
          return;
      }
      
      setIsSaving(true);
      try {
          const signature = signaturePadRef.current?.getSignature() || ticket.clientSignature;
          const servicesSum = ticket.services?.reduce((sum, s) => sum + s.price, 0) || 0;

          const finalTicket = {
              ...ticket,
              id: fullTicketId,
              costs: {
                  ...ticket.costs!,
                  repair: servicesSum
              },
              createdAt: ticketToEdit ? ticketToEdit.createdAt : new Date(manualDate + 'T' + new Date().toLocaleTimeString('fr-FR')).toISOString(),
              clientSignature: signature
          };
          
          if (ticket.isReIntervention && !ticketToEdit?.isReIntervention) {
              finalTicket.history = [
                  ...(finalTicket.history || []),
                  { timestamp: new Date().toISOString(), user: role, action: `Marqué comme RÉ-INTERVENTION / RETOUR SAV. Motif: ${ticket.reInterventionReason || 'Non spécifié'}` }
              ];
          }
          
          await onSave(finalTicket, action, ticketToEdit?.id);

          await learnFromData(finalTicket, { 
              problemDescription: 'problem_description',
              macModel: 'mac_models',
              macColor: 'mac_colors',
              bagDescription: 'bag_descriptions',
              caseColor: 'case_colors'
          });

          playTone(880, 150);
      } catch (err) {
          console.error(err);
      } finally {
          setIsSaving(false);
      }
  };

  const totalCost = (ticket.costs?.diagnostic || 0) + (ticket.services?.reduce((sum, s) => sum + s.price, 0) || 0);

  const checkboxClass = "w-6 h-6 rounded border-white/10 bg-black/40 accent-apple-blue transition-all cursor-pointer";
  const labelSubStyle = "text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2";

  return (
    <div className="space-y-6 animate-fade-in pb-20">
        <div className="flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4 bg-apple-surface p-4 md:p-6 rounded-2xl md:rounded-[32px] sticky top-16 md:top-20 z-40 border border-white/10 glass shadow-2xl transition-all">
            <div className="flex items-center gap-3 md:gap-4 w-full md:w-auto">
                <div className="p-2 md:p-3 bg-apple-blue rounded-xl md:rounded-2xl shadow-lg shrink-0">
                    <MacbookIcon className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <div className="min-w-0">
                    <h2 className="text-sm md:text-xl font-black text-white uppercase tracking-tighter italic truncate">Réception MacBook</h2>
                    <p className="text-[8px] md:text-[10px] text-apple-muted font-bold uppercase tracking-widest truncate">Atelier TGS - Côte d'Ivoire</p>
                </div>
            </div>
            {formError && (
                <div className="bg-red-600/20 border border-red-500/50 px-4 py-2 rounded-xl animate-pulse">
                    <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">{formError}</p>
                </div>
            )}
            <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                <button onClick={onCancel} className="px-4 py-2 md:px-6 md:py-3 text-slate-400 hover:text-white uppercase font-black text-[9px] md:text-[10px] tracking-widest transition-colors shrink-0">Annuler</button>
                <button onClick={() => handleSave('close')} disabled={isSaving || isDuplicateId} className="px-4 py-2 md:px-8 md:py-3 bg-white text-black rounded-xl md:rounded-2xl font-black text-[9px] md:text-[10px] uppercase tracking-widest hover:bg-gray-200 transition-all shadow-xl disabled:opacity-50 shrink-0">Enregistrer</button>
                <button onClick={() => handleSave('print')} disabled={isSaving || isDuplicateId} className="px-4 py-2 md:px-8 md:py-3 bg-apple-blue text-white rounded-xl md:rounded-2xl font-black text-[9px] md:text-[10px] uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl shadow-blue-900/40 disabled:opacity-50 shrink-0">Enr. & Imprimer</button>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
                {/* DOSSIER & DATE */}
                <div className="apple-card p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                        <label className="block text-[10px] font-black text-apple-blue uppercase tracking-widest mb-2 ml-1">Numéro de Fiche</label>
                        <div className={`flex items-center bg-black/40 border rounded-xl px-4 py-2.5 transition-all ${isDuplicateId ? 'border-red-500' : 'border-white/10 focus-within:border-apple-blue'}`}>
                            <input 
                                type="text" 
                                value={fullTicketId} 
                                onChange={(e) => { setFullTicketId(e.target.value.toUpperCase()); setIsManualEdit(true); }} 
                                className="bg-transparent border-none outline-none font-mono font-black text-white text-lg w-full" 
                            />
                            {isDuplicateId && <span className="ml-2 text-[9px] font-black text-red-500 uppercase animate-pulse">Doublon</span>}
                        </div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-apple-blue uppercase tracking-widest mb-2 ml-1">Date de dépôt</label>
                        <div className="flex items-center gap-3 bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 focus-within:border-apple-blue transition-all">
                            <CalendarDaysIcon className="w-5 h-5 text-apple-muted" />
                            <input 
                                type="date" 
                                value={manualDate} 
                                onChange={e => setManualDate(e.target.value)} 
                                className="bg-transparent border-none outline-none text-white text-sm w-full font-mono font-bold" 
                            />
                        </div>
                    </div>
                    <div className="flex flex-col justify-end">
                        <label className="flex items-center gap-3 p-3 bg-red-600/5 border border-red-500/20 rounded-xl cursor-pointer hover:bg-red-600/10 transition-all">
                            <input 
                                type="checkbox" 
                                checked={ticket.isReIntervention} 
                                onChange={e => setTicket({...ticket, isReIntervention: e.target.checked})}
                                className="w-5 h-5 accent-red-600"
                            />
                            <div>
                                <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">Ré-intervention</p>
                                <p className="text-[8px] text-slate-500 font-bold uppercase">Retour SAV / Garantie</p>
                            </div>
                        </label>
                    </div>
                    {/* CHAMP RAISON DU RETOUR SAV (VISIBLE SI COCHÉ) */}
                    {ticket.isReIntervention && (
                        <div className="md:col-span-3 animate-slide-up">
                            <label className="block text-[10px] font-black text-red-400 uppercase tracking-widest mb-2 ml-1">Motif du Retour SAV (Pourquoi la machine revient-elle ?)</label>
                            <input 
                                type="text"
                                value={ticket.reInterventionReason || ''}
                                onChange={e => setTicket(p => ({...p, reInterventionReason: e.target.value}))}
                                placeholder="Ex: L'écran scintille toujours, la batterie ne charge pas..."
                                className="w-full p-4 bg-red-900/10 border border-red-500/30 rounded-xl text-white outline-none focus:border-red-500 transition-all placeholder:text-red-200/30"
                            />
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* PROPRIÉTAIRE */}
                    <div className="apple-card p-8">
                        <h3 className="text-[10px] font-black text-apple-blue uppercase tracking-[0.2em] mb-6 flex items-center gap-3"><UserIcon className="w-5 h-5"/> Propriétaire</h3>
                        <div className="space-y-5">
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase mb-1 ml-1">Nom complet *</label>
                                <input placeholder="NOM ET PRÉNOM" value={ticket.client?.name} onChange={e => setTicket(p => ({...p, client: {...p.client!, name: e.target.value.toUpperCase()}}))} className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white font-bold outline-none focus:border-apple-blue transition-all" />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase mb-1 ml-1">Numéro WhatsApp *</label>
                                <input placeholder="07 XX XX XX XX" value={ticket.client?.phone} onChange={e => setTicket(p => ({...p, client: {...p.client!, phone: e.target.value}}))} className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white font-mono font-bold outline-none focus:border-apple-blue transition-all" />
                            </div>
                        </div>
                    </div>

                    {/* APPAREIL AVEC DÉTECTION AXXXX */}
                    <div className="apple-card p-8">
                        <h3 className="text-[10px] font-black text-apple-blue uppercase tracking-[0.2em] mb-6 flex items-center gap-3"><MacbookIcon className="w-5 h-5"/> Appareil</h3>
                        <div className="space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-1 ml-1">Model Number (A2485)</label>
                                    <div className="relative">
                                        <input 
                                            placeholder="ex: A2485" 
                                            value={ticket.modelNumber} 
                                            onChange={e => setTicket(p => ({ ...p, modelNumber: e.target.value.toUpperCase() }))}
                                            className={`w-full p-3 bg-black/40 border rounded-xl text-sm text-white font-black outline-none transition-all placeholder:text-slate-700 ${foundMacInfo ? 'border-green-500/50' : 'border-white/10 focus:border-apple-blue'}`} 
                                        />
                                        {foundMacInfo && (
                                            <div className="absolute right-3 top-3 animate-fade-in">
                                                <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {foundMacInfo && (
                                        <div className="mt-2 animate-slide-up">
                                            <button 
                                                type="button"
                                                onClick={handleApplyDetectedModel}
                                                className="w-full flex items-center justify-center gap-2 p-2 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 rounded-lg text-[9px] font-black uppercase tracking-widest border border-blue-500/30 transition-all group"
                                            >
                                                <SparklesIcon className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform" />
                                                Utiliser : {foundMacInfo.name}
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-1 ml-1">Couleur</label>
                                    <div className="relative">
                                        <select 
                                            value={ticket.macColor} 
                                            onChange={e => setTicket(p => ({...p, macColor: e.target.value}))}
                                            className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white font-bold outline-none focus:border-apple-blue transition-all appearance-none"
                                        >
                                            <option value="">-- Choisir --</option>
                                            {availableColors.length > 0 ? (
                                                availableColors.map(c => <option key={c} value={c}>{c}</option>)
                                            ) : (
                                                <>
                                                    <option value="Gris sidéral">Gris sidéral</option>
                                                    <option value="Argent">Argent</option>
                                                    <option value="Minuit">Minuit</option>
                                                    <option value="Or">Or</option>
                                                    <option value="Noir sidéral">Noir sidéral</option>
                                                    <option value="Lumière stellaire">Lumière stellaire</option>
                                                </>
                                            )}
                                            <option value="Autre">Autre...</option>
                                        </select>
                                        <div className="absolute right-3 top-3.5 pointer-events-none opacity-40">
                                            <ChevronDownIcon className="w-4 h-4" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase mb-1 ml-1">Désignation du Modèle *</label>
                                <SmartAutocompleteInput 
                                    category="mac_models" 
                                    value={ticket.macModel || ''} 
                                    onChange={v => setTicket(p => ({...p, macModel: v}))} 
                                    placeholder="ex: MacBook Air 13" 
                                    className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white font-bold outline-none focus:border-apple-blue transition-all" 
                                />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-slate-500 uppercase mb-1 ml-1">Numéro de série (S/N)</label>
                                <input placeholder="S/N" value={ticket.serialNumber} onChange={e => setTicket(p => ({...p, serialNumber: e.target.value.toUpperCase()}))} className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white font-mono font-bold outline-none focus:border-apple-blue transition-all" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ÉTAT TECHNIQUE DÉTAILLÉ */}
                <div className="apple-card p-8 bg-apple-blue/[0.02]">
                    <h3 className="text-[10px] font-black text-apple-blue uppercase tracking-[0.2em] mb-6">État à la réception & Inventaire</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            {/* Allumage */}
                            <div>
                                <label className={labelSubStyle}>L'appareil s'allume-t-il ?</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setTicket(p => ({...p, powersOn: true}))}
                                        className={`p-3 rounded-xl text-[10px] font-black uppercase transition-all border ${ticket.powersOn ? 'bg-apple-blue border-apple-blue text-white shadow-lg' : 'bg-black/40 border-white/5 text-slate-500'}`}
                                    >Oui</button>
                                    <button
                                        type="button"
                                        onClick={() => setTicket(p => ({...p, powersOn: false, powerOnStatus: 'non'}))}
                                        className={`p-3 rounded-xl text-[10px] font-black uppercase transition-all border ${!ticket.powersOn ? 'bg-red-600 border-red-600 text-white shadow-lg' : 'bg-black/40 border-white/5 text-slate-500'}`}
                                    >Non</button>
                                </div>
                                {!ticket.powersOn && (
                                    <div className="mt-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl animate-fade-in">
                                        <p className="text-[10px] text-red-400 font-bold leading-tight">
                                            ⚠️ Attention : Le diagnostic basique de 5.000 F CFA ne permet pas de savoir ce qui fonctionne ou pas sur les reste des elements ( ecran, clavier, batterie, touchbar,trackpad,etc ) tant que la carte mère ne démarre pas.
                                        </p>
                                    </div>
                                )}
                            </div>

                            {ticket.powersOn && (
                                <div className="space-y-2 animate-fade-in">
                                    <label className={labelSubStyle}>Comportement à l'allumage</label>
                                    <div className="grid grid-cols-1 gap-2">
                                        {[
                                            {id: 'charge_systeme', label: "Charge le système"},
                                            {id: 'ne_charge_pas', label: "Ne charge pas le système"},
                                            {id: 'bootloop', label: "Affiche mais redémarre en boucle"},
                                            {id: 'ecran_casse', label: "Écran cassé"},
                                            {id: 'ecran_non_fonctionnel', label: "Écran non fonctionnel"},
                                            {id: 'rien_ne_saffiche', label: "Rien ne s'affiche à l'écran"}
                                        ].map(opt => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setTicket(p => ({...p, powerOnStatus: opt.id as PowerOnStatus}))}
                                                className={`p-3 text-left rounded-xl text-[10px] font-black uppercase transition-all border ${ticket.powerOnStatus === opt.id ? 'bg-white text-black border-white' : 'bg-black/20 border-white/5 text-slate-400'}`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className={labelSubStyle}>Santé Batterie déclarée</label>
                                <select 
                                    value={ticket.batteryFunctional} 
                                    onChange={e => setTicket(p => ({...p, batteryFunctional: e.target.value as any}))}
                                    className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white font-bold outline-none"
                                >
                                    <option value="unknown">Inconnu / À tester</option>
                                    <option value="yes">Fonctionnelle (Bonne)</option>
                                    <option value="no">Dégradée / HS</option>
                                </select>
                                {ticket.batteryFunctional === 'unknown' && (
                                    <div className="mt-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl animate-fade-in">
                                        <p className="text-[10px] text-yellow-400 font-bold leading-tight">
                                            ℹ️ C'est uniquement lorsque la carte mère pourra démarrer et charger que nous pourrons vérifier l'état réel de la batterie.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-6">
                            {/* Accessoires */}
                            <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                                <label className="text-[10px] font-black uppercase text-slate-300">Chargeur inclus ?</label>
                                <div className="flex items-center gap-3">
                                    {ticket.chargerIncluded && <span className="text-[8px] font-black text-yellow-500 uppercase animate-pulse">À Tester</span>}
                                    <input type="checkbox" checked={ticket.chargerIncluded} onChange={e => setTicket(p => ({...p, chargerIncluded: e.target.checked}))} className={checkboxClass} />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                                    <label className="text-[10px] font-black uppercase text-slate-300">Sac de transport ?</label>
                                    <input type="checkbox" checked={ticket.bagIncluded} onChange={e => setTicket(p => ({...p, bagIncluded: e.target.checked}))} className={checkboxClass} />
                                </div>
                                {ticket.bagIncluded && (
                                    <input
                                        placeholder="Décrire le sac (marque, couleur...)"
                                        value={ticket.bagDescription || ''}
                                        onChange={e => setTicket(p => ({...p, bagDescription: e.target.value}))}
                                        className="w-full p-3 bg-black/60 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-apple-blue"
                                    />
                                )}
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                                    <label className="text-[10px] font-black uppercase text-slate-300">Coque de protection ?</label>
                                    <input type="checkbox" checked={ticket.caseIncluded} onChange={e => setTicket(p => ({...p, caseIncluded: e.target.checked}))} className={checkboxClass} />
                                </div>
                                {ticket.caseIncluded && (
                                    <SmartAutocompleteInput
                                        category="case_colors"
                                        value={ticket.caseColor || ''}
                                        onChange={v => setTicket(p => ({...p, caseColor: v}))}
                                        placeholder="Couleur de la coque (ex: Transparent, Noir)"
                                        className="w-full p-3 bg-black/60 border border-white/10 rounded-xl text-xs text-white outline-none"
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="apple-card p-8">
                    <h3 className="text-[10px] font-black text-apple-blue uppercase tracking-[0.2em] mb-6">Symptômes déclarés</h3>
                    <SmartAutocompleteInput 
                        multiline rows={3} category="problem_description" 
                        value={ticket.problemDescription || ''} 
                        onChange={v => setTicket(p => ({...p, problemDescription: v}))} 
                        placeholder="Description de la panne..." 
                        className="w-full p-4 bg-black/40 border border-white/10 rounded-xl text-sm text-slate-200 outline-none focus:border-apple-blue transition-all" 
                    />
                </div>

                {/* DÉTAILS DEVIS & PRESTATIONS - AJOUTABLE / MODIFIABLE */}
                <div className="apple-card p-8">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-[10px] font-black text-apple-blue uppercase tracking-[0.2em]">Détails Devis & Prestations</h3>
                        <button type="button" onClick={() => setIsServiceModalOpen(true)} className="px-4 py-1.5 bg-white/5 border border-white/10 rounded-lg text-[9px] font-black text-blue-400 hover:bg-blue-600/10 uppercase tracking-widest transition-all">Catalogue Pro</button>
                    </div>
                    
                    <div className="space-y-3 mb-6">
                        {ticket.services?.length ? ticket.services.map((s, i) => (
                            <div key={i} className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-blue-500/20 transition-all">
                                <div className="flex-1 mr-4">
                                    <input 
                                        value={s.name} 
                                        onChange={e => {
                                            const newSvcs = [...ticket.services!];
                                            newSvcs[i] = {...newSvcs[i], name: e.target.value.toUpperCase()};
                                            setTicket(p => ({...p, services: newSvcs}));
                                        }}
                                        className="bg-transparent border-none text-xs font-black text-white uppercase outline-none w-full"
                                    />
                                </div>
                                <div className="flex items-center gap-4">
                                    <input 
                                        type="number"
                                        value={s.price} 
                                        onChange={e => {
                                            const newSvcs = [...ticket.services!];
                                            newSvcs[i] = {...newSvcs[i], price: Number(e.target.value)};
                                            setTicket(p => ({...p, services: newSvcs}));
                                        }}
                                        className="bg-gray-900 px-3 py-1 rounded-lg border border-white/10 text-sm font-mono font-black text-blue-400 w-24 text-right"
                                    />
                                    <button onClick={() => setTicket(p => ({...p, services: p.services?.filter((_, idx) => idx !== i)}))} className="p-2 text-red-500 hover:bg-red-600/20 rounded-xl transition-all"><TrashIcon className="w-4 h-4"/></button>
                                </div>
                            </div>
                        )) : (
                            <div className="py-6 text-center border-2 border-dashed border-white/5 rounded-2xl opacity-20">
                                <p className="text-[10px] font-black uppercase italic">Aucune prestation chiffrée</p>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 bg-black/40 p-2 rounded-2xl border border-white/5">
                        <input placeholder="Libellé libre..." value={quickServiceName} onChange={e => setQuickServiceName(e.target.value.toUpperCase())} className="flex-1 bg-transparent px-4 py-2 text-xs text-white outline-none font-bold" />
                        <input type="number" placeholder="Prix" value={quickServicePrice} onChange={e => setQuickServicePrice(e.target.value)} className="w-24 bg-gray-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono font-black text-center" />
                        <button onClick={handleQuickAddService} className="p-3 bg-apple-blue text-white rounded-xl hover:bg-blue-600 shadow-lg transition-all"><PlusIcon className="w-5 h-5"/></button>
                    </div>
                </div>
            </div>

            <div className="lg:col-span-4 space-y-8">
                {/* FINANCE */}
                <div className="apple-card p-8 bg-apple-blue/5 border-apple-blue/20">
                    <h3 className="text-[10px] font-black text-apple-blue uppercase tracking-widest mb-6">Synthèse Financière</h3>
                    <div className="space-y-6">
                        <div className="space-y-1">
                            <label className="block text-[9px] font-black text-slate-500 uppercase ml-1">Expertise fixe (F CFA)</label>
                            <input 
                                type="number" 
                                value={ticket.costs?.diagnostic} 
                                onChange={e => setTicket(p => ({...p, costs: {...p.costs!, diagnostic: Number(e.target.value)}}))} 
                                className="w-full p-3 bg-black/40 border border-white/10 rounded-xl text-white font-mono font-bold outline-none focus:border-apple-blue transition-all" 
                            />
                        </div>
                        <div className="flex justify-between items-center py-4 border-y border-white/5">
                            <span className="text-xs font-black text-white uppercase tracking-widest">Total Estimé</span>
                            <span className="text-2xl font-black text-apple-blue font-mono">{totalCost.toLocaleString()} F</span>
                        </div>
                        <div>
                            <label className="block text-[9px] font-black text-emerald-500 uppercase mb-2 ml-1 tracking-widest">Acompte perçu</label>
                            <input 
                                type="number" 
                                value={ticket.costs?.advance} 
                                onChange={e => setTicket(p => ({...p, costs: {...p.costs!, advance: Number(e.target.value)}}))} 
                                className="w-full p-4 bg-black/60 border border-emerald-500/30 rounded-2xl text-2xl font-black text-emerald-400 font-mono outline-none" 
                            />
                        </div>
                        <div className="bg-white p-6 rounded-[24px] shadow-2xl flex flex-col items-center">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Reste à régler</span>
                            <span className="text-3xl font-black text-black font-mono tracking-tighter">{(totalCost - (ticket.costs?.advance || 0)).toLocaleString()} F CFA</span>
                        </div>
                    </div>
                </div>

                {/* SIGNATURE */}
                <div className="apple-card p-8">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Signature Client</h3>
                    <div className="bg-black/40 rounded-2xl border border-white/10 overflow-hidden mb-4 shadow-inner">
                        <SignaturePad ref={signaturePadRef} />
                    </div>
                </div>

                {/* PHOTOS */}
                <div className="apple-card p-8">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Preuves Visuelles</h3>
                    <div className="grid grid-cols-3 gap-3 mb-6">
                        {ticket.attachments?.map(att => (
                            <div key={att.id} className="relative aspect-square rounded-xl overflow-hidden bg-black border border-white/5 group">
                                <img src={att.data} className="w-full h-full object-cover" />
                                <button onClick={() => removeAttachment(att.id)} className="absolute inset-0 bg-red-600/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                    <TrashIcon className="w-6 h-6 text-white"/>
                                </button>
                            </div>
                        ))}
                    </div>
                    <button 
                        onClick={() => fileInputRef.current?.click()} 
                        className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-[9px] font-black uppercase text-slate-400 hover:text-white transition-all flex items-center justify-center gap-3"
                    >
                        <CloudArrowDownIcon className="w-5 h-5 text-apple-blue" />
                        Ajouter Photos Appareil
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleFileUpload} />
                </div>
            </div>
        </div>

        <ServiceSelectionModal 
            isOpen={isServiceModalOpen} 
            onClose={() => setIsServiceModalOpen(false)} 
            ticket={ticket as RepairTicket} 
            onSave={svcs => {setTicket(p => ({...p, services: svcs})); setIsServiceModalOpen(false);}} 
        />
    </div>
  );
};

export default RepairForm;
