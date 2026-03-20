
import React, { useState, useMemo } from 'react';
import { RepairTicket } from '../types.ts';
import PaginationControls from './PaginationControls.tsx';
import { DocumentMagnifyingGlassIcon, PrinterIcon, TrashIcon, PencilIcon } from './icons.tsx';

interface TicketArchiveProps {
  tickets: RepairTicket[];
  onSelectTicket: (ticket: RepairTicket) => void;
  onPrintTicket: (ticket: RepairTicket) => void;
  onEditTicket?: (ticket: RepairTicket) => void;
  onDeleteTicket?: (ticketId: string) => void;
}

const PAGE_SIZE = 15;

const TicketArchive: React.FC<TicketArchiveProps> = ({ tickets, onSelectTicket, onPrintTicket, onEditTicket, onDeleteTicket }) => {
  const [filter, setFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredTickets = useMemo(() => {
    const low = filter.toLowerCase();
    return tickets.filter(t => 
        t.client.name.toLowerCase().includes(low) || t.id.toLowerCase().includes(low) ||
        t.macModel.toLowerCase().includes(low) || t.client.phone.includes(filter)
    );
  }, [tickets, filter]);

  const sortedTickets = useMemo(() => {
      return [...filteredTickets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [filteredTickets]);

  const totalPages = Math.ceil(sortedTickets.length / PAGE_SIZE);
  const paginatedTickets = useMemo(() => sortedTickets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE), [sortedTickets, currentPage]);

  return (
    <div className="apple-card p-6 shadow-xl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h2 className="text-xl font-black text-white">Archives Générales</h2>
        <div className="w-full md:w-80">
            <input 
                type="text" 
                placeholder="Rechercher nom, dossier, modèle..." 
                value={filter}
                onChange={(e) => { setFilter(e.target.value); setCurrentPage(1); }}
                className="w-full p-2.5 bg-black/40 border border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-apple-blue/20 text-white"
            />
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-sm text-left">
            <thead className="text-[11px] font-bold text-apple-muted uppercase tracking-wider bg-white/5">
                <tr>
                    <th className="px-4 py-3 rounded-l-xl">Dossier</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Matériel</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-center rounded-r-xl">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
                {paginatedTickets.map(ticket => (
                    <tr key={ticket.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-4 py-4 font-mono font-bold text-apple-blue">{ticket.id}</td>
                        <td className="px-4 py-4 font-bold text-white truncate max-w-[150px] uppercase">{ticket.client.name}</td>
                        <td className="px-4 py-4 font-medium text-slate-300">{ticket.macModel}</td>
                        <td className="px-4 py-4 text-apple-muted">{new Date(ticket.createdAt).toLocaleDateString('fr-FR')}</td>
                        <td className="px-4 py-4">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/5 border border-white/10 text-white uppercase">
                                {ticket.status}
                            </span>
                        </td>
                        <td className="px-4 py-4 flex justify-center gap-1">
                            <button onClick={() => onSelectTicket(ticket)} className="p-2 hover:bg-apple-blue hover:text-white rounded-full transition-all text-apple-muted" title="Voir"><DocumentMagnifyingGlassIcon className="w-4 h-4" /></button>
                            {onEditTicket && <button onClick={() => onEditTicket(ticket)} className="p-2 hover:bg-apple-blue hover:text-white rounded-full transition-all text-apple-muted" title="Éditer"><PencilIcon className="w-4 h-4" /></button>}
                            <button onClick={() => onPrintTicket(ticket)} className="p-2 hover:bg-white/10 hover:text-white rounded-full transition-all text-apple-muted" title="Imprimer"><PrinterIcon className="w-4 h-4" /></button>
                            {onDeleteTicket && (
                              <button 
                                onClick={(e) => { e.stopPropagation(); onDeleteTicket(ticket.id); }} 
                                className="p-2 hover:bg-red-600 hover:text-white rounded-full transition-all text-apple-muted opacity-0 group-hover:opacity-100" 
                                title="Supprimer"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            )}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
      </div>
      
      <div className="mt-6 border-t border-white/5 pt-4">
          <PaginationControls currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
      </div>
    </div>
  );
};

export default TicketArchive;
