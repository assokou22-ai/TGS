
import React from 'react';
import { RepairTicket } from '../types.ts';
import { AppleLogo } from './icons.tsx';

interface PrintableDiagnosticReportProps {
  ticket: RepairTicket;
}

const PrintableDiagnosticReport: React.FC<PrintableDiagnosticReportProps> = ({ ticket }) => {
  const formatDateTime = (iso?: string) => {
    if (!iso) return 'N/A';
    return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
  };

  const hasLongFormDiagnostic = !!(ticket.customFields?.diagnostic || ticket.customFields?.constatsParticuliers);

  return (
    <div className="printable-page">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2.5pt solid #000', paddingBottom: '15px', marginBottom: '25px' }}>
          <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AppleLogo style={{ width: '26px', height: '26px', color: '#000' }} />
                  <h1 style={{ fontSize: '24pt', fontWeight: '900', letterSpacing: '-1.2px', margin: 0 }}>TGS - CI</h1>
              </div>
              <div style={{ fontSize: '9pt', fontWeight: '900', textTransform: 'uppercase', marginTop: '4px' }}>RAPPORT D'EXPERTISE TECHNIQUE (P2)</div>
          </div>
          <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '7pt', fontWeight: 'bold', color: '#666', textTransform: 'uppercase' }}>Référence Dossier</div>
              <div style={{ fontSize: '18pt', fontWeight: '900', fontFamily: 'monospace' }}>#{ticket.id}</div>
          </div>
      </header>

      {/* SUMMARY INFO */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px', background: '#F5F5F7', padding: '15px', border: '0.5pt solid #EEE' }}>
          <div>
              <div style={{ fontSize: '7pt', color: '#888', textTransform: 'uppercase', marginBottom: '3px' }}>Appareil</div>
              <div style={{ fontSize: '11pt', fontWeight: '900' }}>{ticket.macBrand} {ticket.macModel}</div>
              <div style={{ fontSize: '8pt', color: '#555', marginTop: '2px' }}>S/N: {ticket.serialNumber || 'Inconnu'}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '7pt', color: '#888', textTransform: 'uppercase', marginBottom: '3px' }}>Technicien responsable</div>
              <div style={{ fontSize: '10pt', fontWeight: 'bold' }}>DÉPARTEMENT EXPERTISE MAC</div>
              <div style={{ fontSize: '8pt', color: '#555', marginTop: '2px' }}>Expertise du {formatDateTime(ticket.diagnosticCreatedAt || ticket.updatedAt)}</div>
          </div>
      </div>

      {/* SECTION DIAGNOSTIC TEXTUEL (ENTREPRISE) */}
      {hasLongFormDiagnostic && (
          <div style={{ marginBottom: '25px' }}>
            <h2 style={{ fontSize: '10pt', fontWeight: '900', textTransform: 'uppercase', borderBottom: '1.2pt solid #000', paddingBottom: '3px', marginBottom: '15px' }}>Synthèse de l'Expertise Technique</h2>
            
            {ticket.customFields?.constatsParticuliers && (
                <div style={{ marginBottom: '15px' }}>
                    <div style={{ fontSize: '8pt', fontWeight: 'bold', color: '#666', textTransform: 'uppercase', marginBottom: '5px' }}>🔍 CONSTATS PARTICULIERS :</div>
                    <div style={{ fontSize: '10pt', backgroundColor: '#f9f9f9', padding: '10px', border: '0.5pt solid #DDD', borderRadius: '3px', whiteSpace: 'pre-wrap' }}>
                        {ticket.customFields.constatsParticuliers}
                    </div>
                </div>
            )}

            {ticket.customFields?.diagnostic && (
                <div style={{ marginBottom: '15px' }}>
                    <div style={{ fontSize: '8pt', fontWeight: 'bold', color: '#666', textTransform: 'uppercase', marginBottom: '5px' }}>🧪 RÉSUMÉ DU DIAGNOSTIC :</div>
                    <div style={{ fontSize: '10pt', backgroundColor: '#f0f7ff', padding: '10px', border: '0.5pt solid #bed4eb', borderRadius: '3px', whiteSpace: 'pre-wrap', fontWeight: '500' }}>
                        {ticket.customFields.diagnostic}
                    </div>
                </div>
            )}
          </div>
      )}

      {/* SECTION POINTS DE CONTRÔLE (GRILLE STANDARD SI PRÉSENTE) */}
      {ticket.diagnosticReport && ticket.diagnosticReport.length > 0 && (
          <>
            <h2 style={{ fontSize: '10pt', fontWeight: '900', textTransform: 'uppercase', borderBottom: '1.2pt solid #000', paddingBottom: '3px', marginBottom: '15px' }}>Analyse Détaillée des Composants</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '25px' }}>
                <thead>
                <tr style={{ borderBottom: '1.5pt solid #000', fontSize: '8.5pt', fontWeight: '900' }}>
                    <th style={{ padding: '10px 5px', textAlign: 'left' }}>COMPOSANT / CIRCUIT</th>
                    <th style={{ padding: '10px 5px', textAlign: 'center', width: '120px' }}>STATUT</th>
                    <th style={{ padding: '10px 5px', textAlign: 'left' }}>OBSERVATIONS</th>
                </tr>
                </thead>
                <tbody>
                {ticket.diagnosticReport.map((check, index) => (
                    <tr key={index} style={{ borderBottom: '0.5pt solid #EEE', fontSize: '9pt' }}>
                        <td style={{ padding: '10px 5px', fontWeight: 'bold' }}>{check.component}</td>
                        <td style={{ padding: '10px 5px', textAlign: 'center' }}>
                        <span style={{ 
                            padding: '3px 8px', 
                            borderRadius: '3px', 
                            fontSize: '7.5pt', 
                            fontWeight: '900',
                            background: check.status === 'OK' ? '#EBFBEE' : '#FFF5F5',
                            color: check.status === 'OK' ? '#2F855A' : '#C53030',
                            border: check.status === 'OK' ? '0.5pt solid #C6F6D5' : '0.5pt solid #FED7D7'
                        }}>
                            {check.status.toUpperCase()}
                        </span>
                        </td>
                        <td style={{ padding: '10px 5px', color: '#444' }}>
                        {check.notes || '-'}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
          </>
      )}

      {ticket.technicianNotes && (
        <div style={{ marginBottom: '25px' }}>
            <h2 style={{ fontSize: '10pt', fontWeight: '900', textTransform: 'uppercase', borderBottom: '1.2pt solid #000', paddingBottom: '3px', marginBottom: '10px' }}>Verdict & Notes Supplémentaires</h2>
            <div style={{ fontSize: '10pt', lineHeight: '1.5', padding: '15px', border: '0.8pt solid #DDD', background: '#FAFAFA', borderRadius: '5px' }}>
                {ticket.technicianNotes}
            </div>
        </div>
      )}

      {ticket.diagnosticImages && ticket.diagnosticImages.length > 0 && (
          <div style={{ marginBottom: '25px' }}>
              <h2 style={{ fontSize: '10pt', fontWeight: '900', textTransform: 'uppercase', borderBottom: '1.2pt solid #000', paddingBottom: '3px', marginBottom: '15px' }}>Preuves Visuelles (Expertise interne)</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {ticket.diagnosticImages.slice(0, 6).map((img, idx) => (
                      <div key={idx} style={{ height: '140px', border: '0.5pt solid #EEE', borderRadius: '4px', overflow: 'hidden' }}>
                          <img src={img} alt="Expertise" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                  ))}
              </div>
          </div>
      )}

      <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '40px', borderTop: '1.5pt solid #000', paddingTop: '15px' }}>
          <div>
              <div style={{ fontSize: '8pt', fontWeight: '900', textTransform: 'uppercase', marginBottom: '8px' }}>Certification d'Expertise</div>
              <p style={{ fontSize: '7.5pt', color: '#666', margin: 0, lineHeight: '1.4' }}>
                  Ce rapport atteste de l'état réel des composants de l'appareil à la date de l'expertise. Les dommages cachés ne pouvant être détectés sans démontage complet ne sont pas inclus.
              </p>
          </div>
          <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '9pt', fontWeight: '900', textTransform: 'uppercase', marginBottom: '40px' }}>Visa Expert TGS-CI</div>
              <div style={{ borderBottom: '0.8pt solid #000', width: '150px', margin: '0 auto' }}></div>
          </div>
      </div>
    </div>
  );
};

export default PrintableDiagnosticReport;
