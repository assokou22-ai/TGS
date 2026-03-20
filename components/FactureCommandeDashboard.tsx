
import React, { useState, useMemo } from 'react';
import FactureList from './FactureList.tsx';
import ProformaList from './ProformaList.tsx';
import CommandeList from './CommandeList.tsx';
import MonthlyRevenueChart from './MonthlyRevenueChart.tsx';
import OrdersBySupplierChart from './OrdersBySupplierChart.tsx';
import BackupManager from './BackupManager.tsx';
import SimpleDocumentGenerator from './SimpleDocumentGenerator.tsx';
import useFactures from '../hooks/useFactures.ts';
import useCommandes from '../hooks/useCommandes.ts';
import { DocumentDuplicateIcon, BanknotesIcon, ShoppingCartIcon, ArrowPathIcon, ChartBarIcon, BookOpenIcon } from './icons.tsx';
import DashboardLayout, { NavItem } from './DashboardLayout.tsx';


type View = 'dashboard' | 'factures' | 'proformas' | 'commandes' | 'backup' | 'documents';

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode }> = ({ title, value, icon }) => (
    <div className="glass-card p-6 rounded-2xl flex items-center shadow-xl border border-white/5">
        <div className="p-4 mr-5 bg-white/5 rounded-2xl">
            {icon}
        </div>
        <div>
            <p className="text-[10px] font-black text-apple-muted uppercase tracking-widest mb-1">{title}</p>
            <p className="text-2xl font-black text-white">{value}</p>
        </div>
    </div>
);

const DashboardContent: React.FC = () => {
    const { factures, loading: facturesLoading } = useFactures();
    const { commandes, loading: commandesLoading } = useCommandes();

    const stats = useMemo(() => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const invoiceRevenue = factures
            .filter(f => (f.status === 'Finalisé' || f.status === 'Payé') && new Date(f.date) >= startOfMonth)
            .reduce((sum, f) => sum + f.total, 0);
            
        const orderRevenue = commandes
            .filter(c => c.isRevenue && (c.status === 'Payé' || c.status === 'Reçu') && new Date(c.date) >= startOfMonth)
            .reduce((sum, c) => sum + c.total, 0);

        const revenueThisMonth = invoiceRevenue + orderRevenue;
        const pendingInvoices = factures.filter(f => f.status === 'Brouillon').length;
        const ordersThisMonth = commandes
            .filter(c => !c.isRevenue && (c.status === 'Commandé' || c.status === 'Reçu' || c.status === 'Payé') && new Date(c.date) >= startOfMonth)
            .reduce((sum, c) => sum + c.total, 0);

        return { revenueThisMonth, pendingInvoices, ordersThisMonth };
    }, [factures, commandes]);

    if (facturesLoading || commandesLoading) return <div className="py-20 text-center animate-pulse text-apple-muted font-bold uppercase tracking-widest">Calcul des indicateurs...</div>;

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Entrées (Mois)" value={`${stats.revenueThisMonth.toLocaleString('fr-FR')} F`} icon={<BanknotesIcon className="h-6 w-6 text-green-400" />} />
                <StatCard title="Factures Brouillon" value={stats.pendingInvoices.toString()} icon={<DocumentDuplicateIcon className="h-6 w-6 text-yellow-400" />} />
                <StatCard title="Dépenses (Mois)" value={`${stats.ordersThisMonth.toLocaleString('fr-FR')} F`} icon={<ShoppingCartIcon className="h-6 w-6 text-blue-400" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="glass-card p-6 rounded-2xl border border-white/5">
                    <MonthlyRevenueChart factures={factures} />
                </div>
                <div className="glass-card p-6 rounded-2xl border border-white/5">
                    <OrdersBySupplierChart commandes={commandes} />
                </div>
            </div>
        </div>
    );
};


const FactureCommandeDashboard: React.FC = () => {
  const [view, setView] = useState<View>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const viewFromUrl = urlParams.get('view') as View;
    if (viewFromUrl && ['factures', 'proformas', 'commandes', 'backup', 'documents'].includes(viewFromUrl)) {
        return viewFromUrl;
    }
    return 'dashboard';
  });

  const [initialEditId] = useState<string | null>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('editId');
  });

  const handleBack = () => {
      if (view !== 'dashboard') {
          setView('dashboard');
          const url = new URL(window.location.href);
          url.searchParams.delete('view');
          url.searchParams.delete('editId');
          window.history.pushState({}, '', url);
      }
  };

  const handleExitRole = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('role');
      window.history.pushState({}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const navItems: NavItem[] = [
      { id: 'dashboard', label: 'Vue Globale', icon: ChartBarIcon, isActive: view === 'dashboard', onClick: () => setView('dashboard') },
      { id: 'factures', label: 'Factures', icon: BanknotesIcon, isActive: view === 'factures', onClick: () => setView('factures') },
      { id: 'proformas', label: 'Proformas', icon: DocumentDuplicateIcon, isActive: view === 'proformas', onClick: () => setView('proformas') },
      { id: 'commandes', label: 'Commandes', icon: ShoppingCartIcon, isActive: view === 'commandes', onClick: () => setView('commandes') },
      { id: 'documents', label: 'Courriers', icon: BookOpenIcon, isActive: view === 'documents', onClick: () => setView('documents') },
      { id: 'backup', label: 'Sauvegarde', icon: ArrowPathIcon, isActive: view === 'backup', onClick: () => setView('backup') },
  ];

  const viewLabels: Record<View, string | undefined> = {
      dashboard: undefined,
      factures: 'Facturation',
      proformas: 'Devis Proforma',
      commandes: 'Approvisionnement',
      documents: 'Registre Courriers',
      backup: 'Archivage Cloud'
  };

  const renderContent = () => {
    switch (view) {
      case 'factures': return <FactureList onBack={handleBack} initialEditId={initialEditId} />;
      case 'proformas': return <ProformaList onBack={handleBack} />;
      case 'commandes': return <CommandeList onBack={handleBack} initialEditId={initialEditId} />;
      case 'documents': return <SimpleDocumentGenerator onBack={handleBack} />;
      case 'backup': return <BackupManager />;
      case 'dashboard':
      default: return <DashboardContent />;
    }
  };

  return (
    <DashboardLayout 
        title="Finance" 
        subtitle={viewLabels[view]}
        navItems={navItems}
        onBack={view !== 'dashboard' ? handleBack : undefined}
        onExitRole={handleExitRole}
    >
        {renderContent()}
    </DashboardLayout>
  );
};

export default FactureCommandeDashboard;
