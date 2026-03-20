
import React, { useState, useMemo } from 'react';
import { RepairTicket, RepairStatus } from '../types.ts';
// Fix: Added CalendarDaysIcon to the imports to resolve "Cannot find name 'CalendarDaysIcon'" error
import { PencilIcon, PrinterIcon, MacbookIcon, TrashIcon, ClockIcon, CalendarDaysIcon, DocumentArrowDownIcon } from './icons.tsx';
import PaginationControls from './PaginationControls.tsx';
import ListItemSkeleton from './skeletons/ListItemSkeleton.tsx';
import { backupCustomData } from '../services/backupService.ts';

interface RepairListProps {
  title: string;
  tickets: RepairTicket[];
  onSelectTicket: (ticket: RepairTicket) => void;
  onEditTicket: (ticket: RepairTicket) => void;
  onDeleteTicket?: (ticketId: string) => void;
  statusToShow: RepairStatus[];
  loading: boolean;
  onPrintTicket?: (ticket: RepairTicket) => void;
}

const PAGE_SIZE = 8;

const RepairList: React.FC<RepairListProps> = ({ title, tickets, onSelectTicket, onEditTicket, onDeleteTicket, statusToShow, loading, onPrintTicket }) => {
  const [currentPage, setCurrentPage] = useState(1);
  
  const filteredTickets = useMemo(() => 
    tickets.filter(ticket => statusToShow.includes(ticket.status)),
    [tickets, statusToShow]
  );

  const sortedTickets = useMemo(() => {
    return [...filteredTickets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [filteredTickets]);

  const totalPages = Math.ceil(sortedTickets.length / PAGE_SIZE);

  const paginatedTickets = useMemo(() =>
    sortedTickets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [sortedTickets, currentPage]
  );

  const handleExportJson = (e: React.MouseEvent) => {
    e.stopPropagation();
    backupCustomData('TICKETS', sortedTickets, title);
  };

  return (
    <div className="apple-card overflow-hidden flex flex-col h-[620px] bg-white/[0.03]">
      <div className="px-5 py-4 border-b border-white/10 bg-white/[0.02] flex justify-between items-center">
        <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-apple-muted flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-apple-blue shadow-[0_0_8px_#0071e3]"></span>
            {title} <span className="text-white ml-1">({filteredTickets.length})</span>
        </h2>
        <button 
          onClick={handleExportJson}
          className="p-2 hover:bg-white/10 rounded-xl text-apple-muted hover:text-blue-400 transition-all flex items-center gap-2"
          title="Exporter cette liste en JSON"
        >
          <DocumentArrowDownIcon className="w-4 h-4" />
          <span className="text-[9px] font-black uppercase tracking-widest">JSON</span>
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {loading ? (
            Array.from({ length: 5 }).map((_, i) => <ListItemSkeleton key={i} />)
        ) : sortedTickets.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center opacity-20">
                <MacbookIcon className="w-12 h-12 mb-3 text-apple-muted" />
                <p className="text-[10px] font-black text-apple-muted uppercase tracking-widest">Aucun dossier</p>
            </div>
        ) : (
            <div className="divide-y divide-white/5">
                {paginatedTickets.map(ticket => {
                    const total = (ticket.costs.diagnostic || 0) + (ticket.costs.repair || 0);
                    const balance = Math.abs(total - (ticket.costs.advance || 0));
                    const createdAt = new Date(ticket.createdAt);
                    
                    return (
                        <div key={ticket.id} onClick={() => onSelectTicket(ticket)} className="p-5 hover:bg-white/[0.03] cursor-pointer transition-all group relative border-l-4 border-transparent hover:border-apple-blue">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <span className="text-[9px] font-black font-mono bg-white/5 text-apple-muted px-2 py-1 rounded-md">#{ticket.id}</span>
                                    <p className="font-black text-sm text-white truncate uppercase tracking-tight">{ticket.client.name}</p>
                                </div>
                                {balance > 0 && (
                                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                                        (total - (ticket.costs.advance || 0)) < 0 
                                        ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' 
                                        : 'text-red-400 bg-red-400/10 border-red-400/20'
                                    }`}>
                                      {balance.toLocaleString()} F
                                    </span>
                                )}
                            </div>
                            
                            <div className="flex justify-between items-end">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className="text-[11px] font-bold text-apple-blue uppercase tracking-wide">{ticket.macBrand} {ticket.macModel}</p>
                                        {ticket.isReIntervention && (
                                            <span className="px-1.5 py-0.5 bg-red-600 text-white text-[7px] font-black uppercase rounded shadow-lg shadow-red-900/40">SAV</span>
                                        )}
                                    </div>
                                    <p className="text-[9px] text-apple-muted font-bold mt-1 uppercase tracking-widest flex items-center gap-1.5">
                                        <CalendarDaysIcon className="w-3 h-3" /> {createdAt.toLocaleDateString('fr-FR')}
                                        <span className="opacity-40">|</span>
                                        <ClockIcon className="w-3 h-3" /> {createdAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => { e.stopPropagation(); onEditTicket(ticket); }} className="p-2 hover:bg-white/10 rounded-xl text-apple-muted hover:text-white transition-all"><PencilIcon className="w-4 h-4"/></button>
                                    <button onClick={(e) => { e.stopPropagation(); onPrintTicket?.(ticket); }} className="p-2 hover:bg-white/10 rounded-xl text-apple-muted hover:text-white transition-all"><PrinterIcon className="w-4 h-4"/></button>
                                    {onDeleteTicket && (
                                        <button onClick={(e) => { e.stopPropagation(); onDeleteTicket(ticket.id); }} className="p-2 hover:bg-red-600/20 rounded-xl text-apple-muted hover:text-red-400 transition-all" title="Supprimer">
                                            <TrashIcon className="w-4 h-4"/>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        )}
      </div>

      <div className="px-4 py-3 border-t border-white/5 bg-white/[0.01]">
        <PaginationControls currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
      </div>
    </div>
  );
};

export default RepairList;