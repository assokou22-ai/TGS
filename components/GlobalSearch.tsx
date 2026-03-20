
import React, { useState, useEffect, useRef, useMemo } from 'react';
import useRepairTickets from '../hooks/useRepairTickets.ts';
import { dbGetStock, dbGetFactures, dbGetCommandes } from '../services/dbService.ts';
import { Role, RepairTicket, StockItem, Facture, Commande } from '../types.ts';
import { MacbookIcon, DocumentDuplicateIcon, ShoppingCartIcon, WrenchScrewdriverIcon, MagnifyingGlassIcon, XCircleIcon } from './icons.tsx';

type SearchResult =
  | { type: 'Fiche'; item: RepairTicket }
  | { type: 'Stock'; item: StockItem }
  | { type: 'Facture'; item: Facture }
  | { type: 'Commande'; item: Commande };

const GlobalSearch: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);

    const { tickets } = useRepairTickets();
    const [stock, setStock] = useState<StockItem[]>([]);
    const [factures, setFactures] = useState<Facture[]>([]);
    const [commandes, setCommandes] = useState<Commande[]>([]);

    useEffect(() => {
        const fetchAllSearchableData = async () => {
            try {
                const [allStock, allFactures, allCommandes] = await Promise.all([
                    dbGetStock(),
                    dbGetFactures(),
                    dbGetCommandes()
                ]);
                setStock(allStock);
                setFactures(allFactures);
                setCommandes(allCommandes);
            } catch (error) {
                console.error("GlobalSearch failed to fetch all data:", error);
            }
        };
        
        if (isOpen) {
            fetchAllSearchableData();
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    // Raccourcis clavier (Slash pour ouvrir, Echap pour fermer)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === '/' && !isOpen && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
                e.preventDefault();
                setIsOpen(true);
            }
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    const results = useMemo(() => {
        if (query.length < 2) {
            return [];
        }

        const lowerQuery = query.toLowerCase();
        const sanitizedPhoneQuery = lowerQuery.replace(/[\s-/]/g, '');
        const newResults: SearchResult[] = [];

        // 1. Recherche dans les Tickets (Visible pour tous sauf Finance pure selon les besoins, mais ici global)
        tickets.forEach(t => {
            if (
                t.id.toLowerCase().includes(lowerQuery) ||
                t.client.name.toLowerCase().includes(lowerQuery) ||
                t.client.phone.replace(/[\s-/]/g, '').includes(sanitizedPhoneQuery) ||
                t.macModel.toLowerCase().includes(lowerQuery)
            ) {
                newResults.push({ type: 'Fiche', item: t });
            }
        });

        // 2. Recherche Stock
        stock.forEach(s => {
            if (s.name.toLowerCase().includes(lowerQuery) || (s.reference || '').toLowerCase().includes(lowerQuery)) {
                newResults.push({ type: 'Stock', item: s });
            }
        });

        // 3. Recherche Factures & Commandes
        factures.forEach(f => {
            if (f.numero.toLowerCase().includes(lowerQuery) || f.clientName.toLowerCase().includes(lowerQuery)) {
                newResults.push({ type: 'Facture', item: f });
            }
        });
        commandes.forEach(c => {
            if (c.numero.toLowerCase().includes(lowerQuery) || c.supplierName.toLowerCase().includes(lowerQuery)) {
                newResults.push({ type: 'Commande', item: c });
            }
        });

        return newResults.slice(0, 10);
    }, [query, tickets, stock, factures, commandes]);

    const handleResultClick = (result: SearchResult) => {
        const url = new URL(window.location.href);
        
        // Navigation intelligente basée sur le type de résultat
        if (result.type === 'Fiche') {
            // On reste dans le rôle actuel si c'est un rôle technique, sinon on bascule en technicien
            if (!['accueil', 'technicien', 'editeur'].includes(url.searchParams.get('role') || '')) {
                url.searchParams.set('role', 'technicien');
            }
            url.searchParams.set('ticketId', result.item.id);
        } else if (result.type === 'Stock') {
            url.searchParams.set('role', 'editeur');
            url.searchParams.set('view', 'stock');
            url.searchParams.set('stockFilter', result.item.name);
        } else if (result.type === 'Facture') {
            url.searchParams.set('role', 'factureetcommande');
            url.searchParams.set('view', 'factures');
            url.searchParams.set('editId', result.item.id);
        } else if (result.type === 'Commande') {
            url.searchParams.set('role', 'factureetcommande');
            url.searchParams.set('view', 'commandes');
            url.searchParams.set('editId', result.item.id);
        }
        
        window.history.pushState({}, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
        setIsOpen(false);
        setQuery('');
    };

    if (!isOpen) {
        return (
            <button 
                onClick={() => setIsOpen(true)}
                className="flex items-center justify-center sm:justify-start gap-3 px-3 sm:px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all group w-10 sm:w-40 lg:w-64"
                title="Rechercher (Appuyez sur /)"
            >
                <MagnifyingGlassIcon className="w-4 h-4 text-apple-muted group-hover:text-apple-blue transition-colors shrink-0" />
                <span className="hidden sm:block text-[11px] font-black uppercase text-apple-muted tracking-widest truncate">Rechercher...</span>
                <span className="hidden md:block ml-auto text-[9px] font-black text-white/20 bg-white/5 px-1.5 py-0.5 rounded-md border border-white/5">/</span>
            </button>
        );
    }

    return (
        <div 
            ref={overlayRef}
            className="fixed inset-0 z-[100] flex justify-center items-start pt-[12vh] px-4 animate-fade-in backdrop-blur-2xl bg-black/60"
            onClick={(e) => e.target === overlayRef.current && setIsOpen(false)}
        >
            <div className="w-full max-w-2xl bg-apple-surface border border-white/10 rounded-[32px] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] overflow-hidden animate-slide-up">
                <div className="relative flex items-center p-6 border-b border-white/5 bg-white/[0.02]">
                    <MagnifyingGlassIcon className="absolute left-8 w-6 h-6 text-apple-blue" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Dossier, client, pièce ou facture..."
                        className="w-full bg-transparent pl-12 pr-12 text-xl font-bold text-white outline-none placeholder:text-slate-700"
                    />
                    <button onClick={() => setIsOpen(false)} className="absolute right-6 p-2 hover:bg-white/5 rounded-full transition-colors">
                        <XCircleIcon className="w-6 h-6 text-apple-muted hover:text-white" />
                    </button>
                </div>

                <div className="max-h-[55vh] overflow-y-auto custom-scrollbar p-3">
                    {results.length > 0 ? (
                        <div className="space-y-1">
                            <p className="px-4 py-2 text-[10px] font-black uppercase tracking-[0.3em] text-apple-muted/50">Résultats de recherche</p>
                            {results.map((res, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleResultClick(res)}
                                    className="w-full flex items-center gap-4 px-4 py-3 hover:bg-apple-blue rounded-2xl transition-all group text-left"
                                >
                                    <div className="p-2.5 bg-white/5 rounded-xl group-hover:bg-white/20 transition-colors">
                                        {res.type === 'Fiche' && <MacbookIcon className="w-5 h-5 text-blue-400 group-hover:text-white" />}
                                        {res.type === 'Stock' && <WrenchScrewdriverIcon className="w-5 h-5 text-yellow-400 group-hover:text-white" />}
                                        {res.type === 'Facture' && <DocumentDuplicateIcon className="w-5 h-5 text-green-400 group-hover:text-white" />}
                                        {res.type === 'Commande' && <ShoppingCartIcon className="w-5 h-5 text-purple-400 group-hover:text-white" />}
                                    </div>
                                    <div className="flex-1 overflow-hidden">
                                        <div className="flex items-center gap-2">
                                            <p className="font-black text-white uppercase text-sm truncate">
                                                {res.type === 'Fiche' ? `${res.item.id} • ${res.item.client.name}` : 
                                                 res.type === 'Stock' ? res.item.name : 
                                                 res.item.numero}
                                            </p>
                                        </div>
                                        <p className="text-[10px] text-apple-muted group-hover:text-white/70 truncate uppercase font-bold tracking-tight">
                                            {res.type === 'Fiche' ? res.item.macModel : 
                                             res.type === 'Stock' ? `${res.item.category} • Qté: ${res.item.quantity}` : 
                                             res.type === 'Facture' ? `Client: ${res.item.clientName} • ${res.item.total.toLocaleString()} F` : 
                                             `Fournisseur: ${res.item.supplierName} • ${res.item.total.toLocaleString()} F`}
                                        </p>
                                    </div>
                                    <span className="text-[9px] font-black uppercase text-apple-muted group-hover:text-white/50 tracking-widest bg-white/5 px-2 py-1 rounded-md">{res.type}</span>
                                </button>
                            ))}
                        </div>
                    ) : query.length >= 2 ? (
                        <div className="py-20 text-center space-y-4">
                            <div className="text-slate-700 uppercase font-black tracking-widest text-xs">Aucune correspondance pour "{query}"</div>
                        </div>
                    ) : (
                        <div className="py-20 text-center space-y-4 opacity-30">
                             <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                                <MagnifyingGlassIcon className="w-8 h-8 text-apple-muted" />
                             </div>
                            <div className="text-apple-muted uppercase font-black tracking-[0.4em] text-[10px]">Tapez pour explorer la base TGS-CI</div>
                        </div>
                    )}
                </div>
                
                <div className="bg-white/[0.02] p-4 border-t border-white/5 flex justify-center gap-8">
                    <div className="flex items-center gap-2 text-[9px] font-black text-apple-muted uppercase tracking-widest">
                        <span className="bg-white/10 px-1.5 py-1 rounded-md text-white/50 border border-white/10">↑↓</span> Naviguer
                    </div>
                    <div className="flex items-center gap-2 text-[9px] font-black text-apple-muted uppercase tracking-widest">
                        <span className="bg-white/10 px-1.5 py-1 rounded-md text-white/50 border border-white/10">Entrée</span> Ouvrir
                    </div>
                    <div className="flex items-center gap-2 text-[9px] font-black text-apple-muted uppercase tracking-widest">
                        <span className="bg-white/10 px-1.5 py-1 rounded-md text-white/50 border border-white/10">Echap</span> Fermer
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GlobalSearch;
