import React from 'react';
import { RepairTicket } from '../types.ts';
import { AppleLogo } from './icons.tsx';

interface PrintableDiagnosticSheetBProps {
  ticket: RepairTicket;
}

const PrintableDiagnosticSheetB: React.FC<PrintableDiagnosticSheetBProps> = ({ ticket }) => {
  const data = ticket.diagnosticSheetB;
  const totalCost = (ticket.costs?.diagnostic || 0) + (ticket.costs?.repair || 0);
  const balance = totalCost - (ticket.costs?.advance || 0);

  const tableStyle: React.CSSProperties = {
    width: '100%',
    borderCollapse: 'collapse',
    margin: '8px 0',
  };

  const thStyle: React.CSSProperties = {
    backgroundColor: '#f2f2f2',
    padding: '4px 8px',
    border: '0.8pt solid #000',
    textAlign: 'left',
    fontSize: '7.5pt',
    fontWeight: 'bold'
  };

  const tdStyle: React.CSSProperties = {
    padding: '4px 8px',
    border: '0.8pt solid #000',
    fontSize: '8.5pt'
  };

  if (!data) {
      return <div className="printable-page">Aucune expertise électronique disponible pour cette fiche.</div>;
  }

  return (
    <div className="printable-page" style={{ fontFamily: 'monospace', color: '#000' }}>
      <header style={{ borderBottom: '2pt solid #000', paddingBottom: '10px', marginBottom: '15px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '5px' }}>
            <AppleLogo style={{ width: '22px', height: '22px', color: '#000' }} />
        </div>
        <div style={{ fontSize: '14pt', fontWeight: 'bold', textAlign: 'center', letterSpacing: '0.5px' }}>TGS-CI - EXPERTISE ÉLECTRONIQUE (P3)</div>
        <div style={{ fontSize: '9pt', textAlign: 'center', marginTop: '3px' }}>Dossier Technique : <strong>#{ticket.id}</strong></div>
      </header>

      {/* BLOC D'IDENTIFICATION P3 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px', border: '1pt solid #000', padding: '8px' }}>
          <div>
              <div style={{ fontSize: '7pt', fontWeight: 'bold', textTransform: 'uppercase' }}>Client</div>
              <div style={{ fontSize: '10pt', fontWeight: 'bold' }}>{ticket.client.name}</div>
              <div style={{ fontSize: '8pt' }}>Tél : {ticket.client.phone}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '7pt', fontWeight: 'bold', textTransform: 'uppercase' }}>Appareil</div>
              <div style={{ fontSize: '10pt', fontWeight: 'bold' }}>{ticket.macBrand} {ticket.macModel}</div>
              <div style={{ fontSize: '8pt' }}>S/N : {ticket.serialNumber || 'Inconnu'}</div>
          </div>
      </div>

      <div style={{ marginBottom: '12px', border: '0.8pt solid #000', padding: '6px', backgroundColor: '#f9f9f9' }}>
          <div style={{ fontWeight: 'bold', textDecoration: 'underline', marginBottom: '3px', fontSize: '8pt' }}>ÉTAT INITIAL À LA RÉCEPTION :</div>
          <div style={{ fontSize: '9pt', fontWeight: 'bold', color: '#c53030' }}>{data.entryCondition}</div>
      </div>

      <div style={{ fontWeight: 'bold', marginBottom: '3px', fontSize: '8.5pt' }}>RELEVÉS DE TENSIONS (RAILS CARTE MÈRE):</div>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thStyle}>LIGNE / RAIL</th>
            <th style={{ ...thStyle, width: '25%', textAlign: 'center' }}>VALEUR MESURÉE</th>
            <th style={{ ...thStyle, width: '25%', textAlign: 'center' }}>ÉTAT</th>
          </tr>
        </thead>
        <tbody>
          {data.tensionValues.map((t, i) => (
            <tr key={i}>
              <td style={tdStyle}>{t.line}</td>
              <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 'bold' }}>{t.value || 'N.C.'}</td>
              <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 'bold', color: t.status === 'Correct' ? '#2F855A' : '#C53030' }}>{t.status.toUpperCase()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ fontWeight: 'bold', marginTop: '8px', marginBottom: '3px', fontSize: '8.5pt' }}>POINTS D'EXPERTISE CRITIQUES:</div>
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thStyle}>POINT DE CONTRÔLE</th>
            <th style={thStyle}>OBSERVATIONS TECHNIQUES</th>
          </tr>
        </thead>
        <tbody>
          {data.diagnosticPoints.map((p, i) => (
            <tr key={i}>
              <td style={{ ...tdStyle, width: '40%', fontWeight: 'bold' }}>{p.item}</td>
              <td style={tdStyle}>{p.notes || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: '8px', border: '0.8pt solid #000', padding: '8px' }}>
          <div style={{ fontWeight: 'bold', marginBottom: '3px', fontSize: '8pt' }}>CONCLUSION D'INSPECTION VISUELLE :</div>
          <div style={{ minHeight: '50px', fontSize: '8.5pt' }}>{data.visualInspection || "Pas d'anomalie visuelle majeure signalée."}</div>
      </div>

      {data.images && data.images.length > 0 && (
          <div style={{ marginTop: '12px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '3px', fontSize: '8pt' }}>PHOTOS DE L'EXPERTISE (MICROSCOPIE / ÉTAT) :</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {data.images.slice(0, 3).map((img, idx) => (
                      <div key={idx} style={{ border: '0.5pt solid #000', height: '100px', overflow: 'hidden' }}>
                          <img src={img} alt="Expertise" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                  ))}
              </div>
          </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
          <div style={{ border: '0.8pt solid #000', padding: '6px' }}>
              <div style={{ fontWeight: 'bold', fontSize: '7.5pt', borderBottom: '0.5pt solid #000', marginBottom: '3px' }}>MODALITÉS</div>
              <div style={{ fontSize: '8pt' }}>Durée Expertise : <strong>{data.testDuration || 'N/A'}</strong></div>
              <div style={{ fontSize: '8pt' }}>Délai Réparation : <strong>{data.repairDelay || 'N/A'}</strong></div>
          </div>
          <div style={{ border: '0.8pt solid #000', padding: '6px' }}>
              <div style={{ fontWeight: 'bold', fontSize: '7.5pt', borderBottom: '0.5pt solid #000', marginBottom: '3px' }}>SYNTHÈSE FINANCIÈRE</div>
              <div style={{ textAlign: 'right', fontSize: '8.5pt' }}>Total Dossier : <strong>{totalCost.toLocaleString('fr-FR')} F</strong></div>
              <div style={{ textAlign: 'right', fontSize: '10pt', borderTop: '0.5pt solid #000', marginTop: '2px', fontWeight: 'bold' }}>SOLDE : {balance.toLocaleString('fr-FR')} F CFA</div>
          </div>
      </div>

      <div style={{ marginTop: 'auto', textAlign: 'center', borderTop: '1.5pt solid #000', paddingTop: '8px' }}>
          <div style={{ fontSize: '7.5pt', color: '#444' }}>
              Expert responsable : __________________________ Signature : __________________________
          </div>
      </div>
    </div>
  );
};

export default PrintableDiagnosticSheetB;