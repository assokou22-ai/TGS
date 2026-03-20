
import React from 'react';
import { RepairTicket } from '../types.ts';

interface PrintableEnterpriseBonProps {
  ticket: RepairTicket;
}

const PrintableEnterpriseBon: React.FC<PrintableEnterpriseBonProps> = ({ ticket }) => {
  const dateDepot = new Date(ticket.createdAt).toLocaleDateString('fr-FR');
  const heureDepot = new Date(ticket.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  
  const cf = ticket.customFields || {};

  return (
    <div className="printable-page" style={{ color: '#000', padding: '10mm 15mm', fontSize: '9pt', display: 'block', lineHeight: '1.4' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '13pt', fontWeight: '900', textTransform: 'uppercase', border: '2pt solid #000', padding: '3mm', display: 'inline-block' }}>
            BON DE DÉPÔT / SORTIE DE MATÉRIEL INFORMATIQUE
          </h2>
      </div>

      <section style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '10pt', fontWeight: '800', borderBottom: '1pt solid #000', paddingBottom: '2px', marginBottom: '8px' }}>🏢 Entreprise de réparation</h3>
          <p style={{ margin: '2px 0' }}>Nom : <strong>TGS - CÔTE D'IVOIRE (MacBook Expertise)</strong></p>
          <p style={{ margin: '2px 0' }}>Adresse : <strong>Cocody Faya, Carrefour Coq Ivoir, Abidjan</strong></p>
          <p style={{ margin: '2px 0' }}>Téléphone : <strong>+225 07 57 13 35 07</strong></p>
          <p style={{ margin: '2px 0' }}>Email : <strong>thegoodstoreci@gmail.com</strong></p>
      </section>

      <section style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '10pt', fontWeight: '800', borderBottom: '1pt solid #000', paddingBottom: '2px', marginBottom: '8px' }}>🧾 Références du document</h3>
          <p style={{ margin: '2px 0' }}>N° Bon : <strong>{ticket.id}</strong></p>
          <p style={{ margin: '2px 0' }}>Date & heure du dépôt : <strong>{dateDepot} à {heureDepot}</strong></p>
      </section>

      <section style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '10pt', fontWeight: '800', borderBottom: '1pt solid #000', paddingBottom: '2px', marginBottom: '8px' }}>🏢 Client (Entreprise / Particulier)</h3>
          <p style={{ margin: '2px 0' }}>Nom de l’entreprise : <strong>{ticket.client.name}</strong></p>
          <p style={{ margin: '2px 0' }}>Nom du déposant : <strong>{cf.deposantName || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Fonction : <strong>{cf.deposantFunction || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Téléphone : <strong>{ticket.client.phone || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Email : <strong>{ticket.client.email || '................................'}</strong></p>
      </section>

      <section style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '10pt', fontWeight: '800', borderBottom: '1pt solid #000', paddingBottom: '2px', marginBottom: '8px' }}>💻 Informations sur la machine</h3>
          <div style={{ display: 'flex', gap: '15px', marginBottom: '4px' }}>
              <span>Marque :</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: cf.machineBrand === 'Apple' ? '#000' : 'transparent' }}></div> Apple
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: cf.machineBrand !== 'Apple' ? '#000' : 'transparent' }}></div> Autre : {cf.machineBrand !== 'Apple' ? ticket.macBrand : '................'}
              </div>
          </div>
          <p style={{ margin: '2px 0' }}>Modèle : <strong>{ticket.macModel || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>N° Modèle (AXXXX) : <strong>{ticket.modelNumber || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Couleur : <strong>{ticket.macColor || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Numéro de série : <strong>{ticket.serialNumber || '................................'}</strong></p>
      </section>

      <section style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '10pt', fontWeight: '800', borderBottom: '1pt solid #000', paddingBottom: '2px', marginBottom: '8px' }}>📦 Accessoires remis</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: ticket.chargerIncluded ? '#000' : 'transparent' }}></div> Chargeur {ticket.chargerIncluded && `(${cf.chargerWatts || ''}W)`}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: cf.hasCable === 'oui' ? '#000' : 'transparent' }}></div> Câble
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: ticket.bagIncluded ? '#000' : 'transparent' }}></div> Sac / Housse
              </div>
          </div>
          <p style={{ margin: '5px 0' }}>Autre : <strong>{ticket.bagDescription || '................................'}</strong></p>
      </section>

      <section style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '10pt', fontWeight: '800', borderBottom: '1pt solid #000', paddingBottom: '2px', marginBottom: '8px' }}>🛠 État de la machine au dépôt</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: ticket.powersOn ? '#000' : 'transparent' }}></div> S’allume
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: !ticket.powersOn ? '#000' : 'transparent' }}></div> Ne s’allume pas
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: cf.screenBroken === 'oui' ? '#000' : 'transparent' }}></div> Écran cassé
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: cf.traceChoc === 'oui' ? '#000' : 'transparent' }}></div> Traces de chocs
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '10px', height: '10px', border: '1pt solid #000', background: cf.traceLiquid === 'oui' ? '#000' : 'transparent' }}></div> Traces de liquide
              </div>
          </div>
          <p style={{ margin: '2px 0' }}>Observations allumage : <strong>{cf.powerOnDetails || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Problème signalé : <strong>{ticket.problemDescription || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Constats particuliers : <strong>{cf.constatsParticuliers || '................................'}</strong></p>
          <p style={{ margin: '2px 0' }}>Diagnostic initial : <strong>{cf.diagnostic || '................................'}</strong></p>
      </section>

      <section style={{ marginBottom: '15px', background: '#f9f9f9', padding: '15px', border: '0.5pt solid #ddd' }}>
          <h3 style={{ fontSize: '7px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '5px', lineHeight: '1.5' }}>📄 Conditions TGS - CI</h3>
          <div style={{ fontSize: '6px', fontWeight: 'bold', lineHeight: '1.6', textAlign: 'justify', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <p><strong>Diagnostic :</strong> Forfait fixe de 5 000 F CFA dû dès l'ouverture de l'appareil.</p>
              <p><strong>Garantie Apple :</strong> Le client reconnaît que l'intervention technique sur les circuits logiques et composants propriétaires (Puces Mx, T2 Security) par nos soins annule définitivement la garantie constructeur Apple d'origine.</p>
              <p><strong>Limitation de Responsabilité :</strong> TGS-CI est tenu à une obligation de moyens. En raison de la complexité des cartes mères MacBook, l'atelier ne peut être tenu responsable des pannes intermittentes ou des défauts de structure (oxydation cachée, micro-fissures) révélés lors du démontage.</p>
              <p><strong>Sauvegarde :</strong> La responsabilité des données stockées (SSD soudés) incombe exclusivement au client. TGS-CI ne garantit pas la récupération des données en cas de défaillance critique du circuit logique.</p>
              <p><strong>Abandon :</strong> Tout matériel non récupéré dans un délai de 90 jours après notification est considéré comme abandonné et pourra être recyclé pour couvrir les frais engagés.</p>
          </div>
          <div style={{ marginTop: '5px', fontSize: '7px', fontWeight: '900', color: '#c53030', textAlign: 'center', paddingTop: '3px', borderTop: '1px dashed #DDD' }}>⚠ L'OUVERTURE DE L'APPAREIL ANNULE LA GARANTIE CONSTRUCTEUR APPLE ⚠</div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '10px' }}>
          <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '8pt', fontWeight: '900', marginBottom: '5px' }}>✍️ Client (NOM + SIGNATURE + CACHET)</p>
              <p style={{ fontSize: '7pt', fontStyle: 'italic', marginBottom: '5px' }}>Mention : "{cf.luEtApprouve || '........................'}"</p>
              <div style={{ border: '1pt solid #000', height: '25mm', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {ticket.clientSignature && <img src={ticket.clientSignature} style={{ maxHeight: '90%' }} />}
              </div>
          </div>
          <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '8pt', fontWeight: '900', marginBottom: '10px' }}>✍️ TGS - CI (VISA TECHNIQUE)</p>
              <div style={{ border: '1pt dashed #ccc', height: '25mm', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: '#eee', fontWeight: '900', fontSize: '14pt' }}>TGS - CI</span>
              </div>
          </div>
      </div>
    </div>
  );
};

export default PrintableEnterpriseBon;
