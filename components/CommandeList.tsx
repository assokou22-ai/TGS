
import React, { useState } from 'react';
import useCommandes from '../hooks/useCommandes.ts';
import { Commande, DocumentItem, PurchaseType } from '../types.ts';
import Modal from './Modal.tsx';
import PrintableDocument from './PrintableDocument.tsx';
import { ArrowLeftIcon, PlusCircleIcon, PrinterIcon, PencilIcon, TrashIcon, PlusIcon, XCircleIcon, SparklesIcon } from './icons.tsx';
import PreviewModal from './PreviewModal.tsx';
import { playTone } from '../utils/audio.ts';
import ConfirmationModal from './ConfirmationModal.tsx';
import { findMacByModel } from '../utils/macModelsData.ts';

interface CommandeFormProps {
    onSave: (data: Omit<Commande, 'id' | 'numero' | 'date' | 'updatedAt'> | Commande) => Promise<void>;
    onCancel: () => void;
    commandeToEdit: Commande | null;
}

const CommandeForm: React.FC<CommandeFormProps> = ({ onSave, onCancel, commandeToEdit }) => {
    const [formData, setFormData] = useState<Omit<Commande, 'id' | 'numero' | 'date' | 'updatedAt'>>(
        commandeToEdit ? { ...commandeToEdit } : {
            supplierName: '',
            clientName: '',
            clientPhone: '',
            macModel: '',
            macColor: '',
            items: [{ description: '', quantity: 1, unitPrice: 0, totalPrice: 0 }],
            total: 0,
            status: 'Brouillon',
            advance: 0,
            isRevenue: false,
            message: '',
            purchaseType: 'Autre',
            deliveryDelay: '15 jours',
            warranty: '1 mois',
            macDetails: { condition: 'Occasion', hasBox: 'Non' },
            partDetails: { condition: 'Occasion' }
        }
    );

    const detectedColors = useMemo(() => {
        if (formData.macModel && formData.macModel.length >= 4) {
            const info = findMacByModel(formData.macModel);
            return info?.colors || [];
        }
        return [];
    }, [formData.macModel]);

    const total = useMemo(() => 
        formData.items.reduce((sum, item) => sum + item.totalPrice, 0)
    , [formData.items]);

    const handleMainChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const newValue = type === 'number' ? Number(value) : (name === 'isRevenue' ? value === 'true' : value);
        
        if (name === 'purchaseType') {
            setFormData(prev => ({ 
                ...prev, 
                [name]: value as PurchaseType,
                macDetails: (value === 'MacBook Pro' || value === 'MacBook Air') ? { condition: 'Occasion', hasBox: 'Non' } : undefined,
                partDetails: (value === 'Écran' || value === 'Batterie' || value === 'Clavier') ? { condition: 'Occasion' } : undefined
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: newValue }));
        }
    };

    const handleNestedChange = (parent: 'macDetails' | 'partDetails', field: string, value: any) => {
        setFormData(prev => ({
            ...prev,
            [parent]: { ...(prev[parent] || {}), [field]: value }
        }));
    };

    const handleItemChange = (index: number, field: keyof DocumentItem, value: string | number) => {
        const newItems = [...formData.items];
        const item = { ...newItems[index], [field]: value };
        if (field === 'quantity' || field === 'unitPrice') {
            item.totalPrice = item.quantity * item.unitPrice;
        }
        newItems[index] = item;
        setFormData(prev => ({ ...prev, items: newItems }));
    };

    const addItem = () => setFormData(prev => ({ ...prev, items: [...prev.items, { description: '', quantity: 1, unitPrice: 0, totalPrice: 0 }] }));
    const removeItem = (index: number) => setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalData = { ...formData, total };
        await onSave(commandeToEdit ? { ...commandeToEdit, ...finalData } : finalData);
        playTone(660, 150);
    };

    const inputStyle = "w-full p-2.5 bg-gray-100 dark:bg-gray-800 rounded-xl text-black dark:text-white border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-blue-500 transition-all";
    const labelStyle = "block text-[10px] font-black uppercase text-gray-500 mb-1 ml-1";
    const balance = total - (formData.advance || 0);

    const isMacbook = formData.purchaseType === 'MacBook Pro' || formData.purchaseType === 'MacBook Air';
    const warrantyOptions = isMacbook 
        ? ['Sans garantie', '1 mois', '2 mois', '3 mois', '6 mois', '12 mois']
        : ['Sans garantie', '1 mois', '2 mois', '3 mois'];

    return (
        <form onSubmit={handleSubmit} className="space-y-6 max-h-[85vh] overflow-y-auto pr-2 custom-scrollbar p-2">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-tighter italic">Gestion Approvisionnement</h2>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Achat matériel & Suivi logistique</p>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <label className={labelStyle}>Type d'opération</label>
                    <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                        <button type="button" onClick={() => setFormData(p => ({...p, isRevenue: false}))} className={`flex-1 py-2 rounded-lg font-black text-[10px] uppercase transition-all ${!formData.isRevenue ? 'bg-white dark:bg-gray-700 text-blue-500 shadow-sm' : 'text-gray-500'}`}>Achat / Dépense</button>
                        <button type="button" onClick={() => setFormData(p => ({...p, isRevenue: true}))} className={`flex-1 py-2 rounded-lg font-black text-[10px] uppercase transition-all ${formData.isRevenue ? 'bg-white dark:bg-gray-700 text-emerald-500 shadow-sm' : 'text-gray-500'}`}>Vente / Revenu</button>
                    </div>
                </div>

                <div>
                    <label className={labelStyle}>{formData.isRevenue ? 'Nom du Client' : 'Nom du Fournisseur'}</label>
                    <input name="supplierName" value={formData.supplierName} onChange={handleMainChange} className={inputStyle} placeholder="Entité" required />
                </div>
                <div>
                    <label className={labelStyle}>Numéro du Client / Contact</label>
                    <input name="clientPhone" value={formData.clientPhone} onChange={handleMainChange} className={inputStyle} placeholder="07 XX XX XX XX" />
                </div>
                
                <div className="md:col-span-2">
                    <label className={labelStyle}>Type de Matériel</label>
                    <select name="purchaseType" value={formData.purchaseType} onChange={handleMainChange} className={inputStyle}>
                        {['Écran', 'MacBook Pro', 'MacBook Air', 'Batterie', 'Clavier', 'Autre'].map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>

                {isMacbook && (
                    <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4 bg-white/5 p-4 rounded-2xl border border-white/5 animate-fade-in shadow-inner">
                        <div className="col-span-full font-black text-[10px] uppercase text-blue-400 mb-2 border-b border-white/5 pb-1">Spécifications MacBook</div>
                        <div>
                            <label className={labelStyle}>Modèle (AXXXX)</label>
                            <input value={formData.macModel} name="macModel" onChange={handleMainChange} className={inputStyle} placeholder="ex: A2442" />
                        </div>
                        <div>
                            <label className={labelStyle}>Puce / CPU</label>
                            <input value={formData.macDetails?.processor || ''} onChange={e => handleNestedChange('macDetails', 'processor', e.target.value)} className={inputStyle} placeholder="ex: M1 Pro" />
                        </div>
                        <div>
                            <label className={labelStyle}>Couleur</label>
                            <input 
                                value={formData.macColor || ''} 
                                name="macColor"
                                onChange={handleMainChange} 
                                className={inputStyle} 
                                placeholder="Sideral" 
                                list="macbook-colors"
                            />
                            {detectedColors.length > 0 && (
                                <div className="text-[9px] text-emerald-400 font-bold mt-1 flex items-center gap-1 animate-fade-in">
                                    <SparklesIcon className="w-3 h-3" /> Couleurs : {detectedColors.join(', ')}
                                </div>
                            )}
                        </div>
                        <div>
                            <label className={labelStyle}>RAM (Go)</label>
                            <input value={formData.macDetails?.ram || ''} onChange={e => handleNestedChange('macDetails', 'ram', e.target.value)} className={inputStyle} placeholder="16" />
                        </div>
                        <div>
                            <label className={labelStyle}>SSD (Go/To)</label>
                            <input value={formData.macDetails?.ssd || ''} onChange={e => handleNestedChange('macDetails', 'ssd', e.target.value)} className={inputStyle} placeholder="512" />
                        </div>
                        <div>
                            <label className={labelStyle}>État / Boîte</label>
                            <div className="flex gap-1">
                                <select value={formData.macDetails?.condition || ''} onChange={e => handleNestedChange('macDetails', 'condition', e.target.value)} className={inputStyle}>
                                    <option value="Neuf">Neuf</option>
                                    <option value="Occasion">Occasion</option>
                                </select>
                                <select value={formData.macDetails?.hasBox || ''} onChange={e => handleNestedChange('macDetails', 'hasBox', e.target.value)} className={inputStyle}>
                                    <option value="Non">Sans Boîte</option>
                                    <option value="Oui">Avec Boîte</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}

                {formData.purchaseType === 'Écran' && (
                    <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white/5 p-4 rounded-2xl border border-white/5 animate-fade-in shadow-inner">
                        <div className="col-span-full font-black text-[10px] uppercase text-yellow-500 mb-2 border-b border-white/5 pb-1">Détails de l'Écran</div>
                        <div>
                            <label className={labelStyle}>Taille</label>
                            <input value={formData.partDetails?.size || ''} onChange={e => handleNestedChange('partDetails', 'size', e.target.value)} className={inputStyle} placeholder="ex: 13.3 pouces" />
                        </div>
                        <div>
                            <label className={labelStyle}>MacBook Cible</label>
                            <input value={formData.macModel} name="macModel" onChange={handleMainChange} className={inputStyle} placeholder="AXXXX" />
                        </div>
                        <div>
                            <label className={labelStyle}>Couleur</label>
                            <input 
                                value={formData.partDetails?.color || ''} 
                                onChange={e => handleNestedChange('partDetails', 'color', e.target.value)} 
                                className={inputStyle} 
                                placeholder="Silver" 
                                list="screen-colors"
                            />
                            {detectedColors.length > 0 && (
                                <div className="text-[9px] text-emerald-400 font-bold mt-1 flex items-center gap-1 animate-fade-in">
                                    <SparklesIcon className="w-3 h-3" /> Dispo : {detectedColors.join('/')}
                                </div>
                            )}
                        </div>
                        <div>
                            <label className={labelStyle}>État</label>
                            <select value={formData.partDetails?.condition || ''} onChange={e => handleNestedChange('partDetails', 'condition', e.target.value)} className={inputStyle}>
                                <option value="Neuf">Neuf</option>
                                <option value="Occasion">Occasion</option>
                            </select>
                        </div>
                    </div>
                )}

                {(formData.purchaseType === 'Batterie' || formData.purchaseType === 'Clavier') && (
                    <div className="md:col-span-2 grid grid-cols-2 gap-4 bg-white/5 p-4 rounded-2xl border border-white/5 animate-fade-in shadow-inner">
                        <div className="col-span-full font-black text-[10px] uppercase text-emerald-400 mb-2 border-b border-white/5 pb-1">Détails Composant</div>
                        <div>
                            <label className={labelStyle}>MacBook Cible (AXXXX)</label>
                            <input value={formData.macModel} name="macModel" onChange={handleMainChange} className={inputStyle} placeholder="ex: A2337" />
                        </div>
                        <div>
                            <label className={labelStyle}>État Matériel</label>
                            <select value={formData.partDetails?.condition || ''} onChange={e => handleNestedChange('partDetails', 'condition', e.target.value)} className={inputStyle}>
                                <option value="Neuf">Neuf</option>
                                <option value="Occasion">Occasion</option>
                            </select>
                        </div>
                    </div>
                )}

                <datalist id="macbook-colors">
                    {detectedColors.map(c => <option key={c} value={c} />)}
                </datalist>
                <datalist id="screen-colors">
                    {detectedColors.map(c => <option key={c} value={c} />)}
                </datalist>

                <div className="grid grid-cols-2 gap-4 md:col-span-2">
                    <div>
                        <label className={labelStyle}>Délai de Livraison</label>
                        <select name="deliveryDelay" value={formData.deliveryDelay} onChange={handleMainChange} className={inputStyle}>
                            {['15 jours', '20 jours', '20 jours ouvrables', 'Immédiat'].map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={labelStyle}>Garantie Proposée</label>
                        <select name="warranty" value={formData.warranty} onChange={handleMainChange} className={inputStyle}>
                            {warrantyOptions.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                    </div>
                </div>

                <div>
                    <label className={labelStyle}>Statut Actuel</label>
                    <select name="status" value={formData.status} onChange={handleMainChange} className={inputStyle}>
                        {['Brouillon', 'Commandé', 'Reçu', 'Payé', 'Annulé'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
            </div>

            <div className="space-y-3 border-t border-white/5 pt-6">
                <h3 className="font-black text-xs text-white uppercase tracking-widest flex items-center gap-2">
                    <PlusIcon className="w-4 h-4 text-blue-500" />
                    Lignes de Commandes
                </h3>
                {formData.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 items-center p-3 bg-white/5 rounded-2xl border border-white/5 group hover:border-white/20 transition-all">
                        <input type="text" value={item.description} onChange={e => handleItemChange(index, 'description', e.target.value)} placeholder="Description" className="col-span-6 bg-transparent text-white text-sm outline-none font-bold" required />
                        <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} className="col-span-2 bg-gray-800 rounded-lg p-2 text-center text-white text-sm font-mono" />
                        <input type="number" value={item.unitPrice} onChange={e => handleItemChange(index, 'unitPrice', Number(e.target.value))} className="col-span-3 bg-gray-800 rounded-lg p-2 text-right text-white text-sm font-mono" />
                        <button type="button" onClick={() => removeItem(index)} className="col-span-1 flex justify-center text-gray-600 hover:text-red-500 transition-colors"><XCircleIcon className="w-5 h-5"/></button>
                    </div>
                ))}
                <button type="button" onClick={addItem} className="flex items-center gap-2 text-[10px] font-black text-blue-400 uppercase tracking-widest hover:text-blue-300 px-2 py-1">
                    + Ajouter une ligne
                </button>
            </div>

            <div className="border-t border-white/5 pt-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                <div className="bg-emerald-500/5 p-6 rounded-3xl border border-emerald-500/10">
                    <label className={labelStyle}>Avance Versée (F CFA)</label>
                    <input 
                        type="number" 
                        name="advance" 
                        value={formData.advance} 
                        onChange={handleMainChange} 
                        className="w-full p-4 bg-black/40 border border-emerald-500/30 rounded-2xl text-emerald-400 font-mono font-black text-2xl outline-none" 
                        placeholder="Acompte"
                    />
                </div>
                <div className="flex flex-col items-end">
                    <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-4 mb-2">
                        <span>Total: {formData.total.toLocaleString()} F</span>
                        <span>Avance: - {formData.advance.toLocaleString()} F</span>
                    </div>
                    <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.2em] mb-1">RESTE À RÉGLER (SOLDE)</p>
                    <p className={`text-5xl font-black tracking-tighter ${balance <= 0 ? 'text-emerald-500' : 'text-blue-500'}`}>
                        {balance.toLocaleString()} <span className="text-xl">F CFA</span>
                    </p>
                </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-white/5">
                <button type="button" onClick={onCancel} className="px-6 py-3 bg-gray-800 text-slate-400 font-black rounded-2xl text-xs uppercase hover:text-white transition-all">Annuler</button>
                <button type="submit" className="px-12 py-3 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl text-xs uppercase shadow-xl shadow-blue-900/40 transition-all">Valider la Commande</button>
            </div>
        </form>
    );
};

interface CommandeListProps {
  onBack: () => void;
  initialEditId?: string | null;
}

const CommandeList: React.FC<CommandeListProps> = ({ onBack, initialEditId }) => {
    const { commandes, loading, addCommande, updateCommande, deleteCommande } = useCommandes();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [commandeToEdit, setCommandeToEdit] = useState<Commande | null>(null);
    const [commandeToPrint, setCommandeToPrint] = useState<Commande | null>(null);
    const [commandeToDelete, setCommandeToDelete] = useState<Commande | null>(null);

    const [prevInitialEditId, setPrevInitialEditId] = useState(initialEditId);
    const [prevCommandesLength, setPrevCommandesLength] = useState(commandes.length);

    if (prevInitialEditId !== initialEditId || (prevCommandesLength === 0 && commandes.length > 0)) {
        setPrevInitialEditId(initialEditId);
        setPrevCommandesLength(commandes.length);
        if (initialEditId && commandes.length > 0) {
            const cmd = commandes.find(c => c.id === initialEditId);
            if (cmd) {
                setCommandeToEdit(cmd);
                setIsFormOpen(true);
            }
        }
    }

    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'Payé': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
            case 'Reçu': return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
            case 'Commandé': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
            case 'Brouillon': return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
            case 'Annulé': return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
            default: return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
        }
    };

    const confirmDelete = async () => {
        if (commandeToDelete) {
            await deleteCommande(commandeToDelete.id);
            setCommandeToDelete(null);
        }
    };

    if (loading) return <div className="text-center py-20 text-slate-500 animate-pulse font-black uppercase tracking-widest">Accès aux serveurs logistiques...</div>;

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center gap-4">
                <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-black uppercase text-xs tracking-widest">
                    <ArrowLeftIcon className="w-5 h-5"/> Retour
                </button>
                <button onClick={() => { setCommandeToEdit(null); setIsFormOpen(true); }} className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl transition-all shadow-xl shadow-indigo-900/20 uppercase text-xs tracking-widest">
                    <PlusCircleIcon className="w-5 h-5"/> Nouvelle Commande
                </button>
            </div>

            <div className="glass rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
                <table className="w-full text-sm text-left">
                    <thead className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-white/5 border-b border-white/10">
                        <tr>
                            <th className="px-6 py-4">Référence</th>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4">Provenance / Destination</th>
                            <th className="px-6 py-4">Modèle</th>
                            <th className="px-6 py-4">Matériel & Type</th>
                            <th className="px-6 py-4">Garantie & Délai</th>
                            <th className="px-6 py-4">Total (Solde)</th>
                            <th className="px-6 py-4">Statut</th>
                            <th className="px-6 py-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300 font-medium">
                        {commandes.map(c => {
                            const balance = c.total - (c.advance || 0);
                            return (
                                <tr key={c.id} className="hover:bg-white/5 transition-colors group">
                                    <td className="px-6 py-4 font-mono text-indigo-400 font-bold">{c.numero}</td>
                                    <td className="px-6 py-4 font-mono text-[10px] text-slate-400">{new Date(c.date).toLocaleDateString('fr-FR')}</td>
                                    <td className="px-6 py-4">
                                        <p className="font-black text-white uppercase">{c.supplierName}</p>
                                        <p className="text-[10px] text-slate-500 uppercase tracking-wider">{c.clientName || 'STOCK INTERNE'}</p>
                                        {c.clientPhone && <p className="text-[9px] text-blue-400 font-mono font-bold mt-0.5">{c.clientPhone}</p>}
                                    </td>
                                    <td className="px-6 py-4">
                                        {c.macModel ? (
                                            <span className="px-2 py-1 bg-white/5 rounded text-[10px] border border-white/5 font-black text-blue-400 uppercase">{c.macModel}</span>
                                        ) : (
                                            <span className="text-slate-600">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="font-black text-white text-xs uppercase">{c.purchaseType || 'MATÉRIEL'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-[10px] font-bold text-emerald-400 uppercase">Gar: {c.warranty || '30J'}</p>
                                        <p className="text-[9px] text-slate-500 uppercase font-black">{c.deliveryDelay}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="font-mono font-black text-white text-xs">{c.total.toLocaleString()} F</p>
                                        {balance > 0 && <p className="text-[9px] text-orange-400 font-bold">Dû: {balance.toLocaleString()} F</p>}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 text-[10px] font-black rounded-lg border uppercase tracking-widest ${getStatusStyles(c.status)}`}>
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => {setCommandeToEdit(c); setIsFormOpen(true);}} className="p-2 bg-white/5 hover:bg-indigo-600 rounded-xl text-slate-400 hover:text-white transition-all"><PencilIcon className="w-4 h-4"/></button>
                                            <button onClick={() => setCommandeToPrint(c)} className="p-2 bg-white/5 hover:bg-slate-700 rounded-xl text-slate-400 hover:text-white transition-all"><PrinterIcon className="w-4 h-4"/></button>
                                            <button onClick={() => setCommandeToDelete(c)} className="p-2 bg-white/5 hover:bg-rose-600 rounded-xl text-slate-400 hover:text-white transition-all"><TrashIcon className="w-4 h-4"/></button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} containerClassName="bg-slate-900 border border-white/10 rounded-3xl shadow-2xl w-full max-w-5xl m-4 p-8">
                <CommandeForm 
                    commandeToEdit={commandeToEdit} 
                    onCancel={() => setIsFormOpen(false)} 
                    onSave={async (data) => {
                        if ('id' in data) await updateCommande(data as Commande);
                        else await addCommande(data);
                        setIsFormOpen(false);
                    }} 
                />
            </Modal>
            
            {commandeToPrint && (
                <PreviewModal isOpen={!!commandeToPrint} onClose={() => setCommandeToPrint(null)} fileName={`CMD-${commandeToPrint.numero}.pdf`}>
                    <PrintableDocument
                        title="Bon de Commande"
                        numero={commandeToPrint.numero}
                        date={commandeToPrint.date}
                        clientLabel={commandeToPrint.isRevenue ? "Destinataire" : "Fournisseur"}
                        clientName={commandeToPrint.supplierName}
                        clientPhone={commandeToPrint.clientPhone}
                        macModel={commandeToPrint.macModel}
                        items={commandeToPrint.items}
                        total={commandeToPrint.total}
                        advance={commandeToPrint.advance}
                        warranty={commandeToPrint.warranty}
                        message={commandeToPrint.message}
                    />
                </PreviewModal>
            )}

            <ConfirmationModal
                isOpen={!!commandeToDelete}
                onClose={() => setCommandeToDelete(null)}
                onConfirm={confirmDelete}
                title="Supprimer la commande ?"
                message={`Cette action effacera définitivement le document N° ${commandeToDelete?.numero}. Confirmer ?`}
                confirmText="Oui, Supprimer"
            />
        </div>
    );
};

export default CommandeList;
