import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useApi } from '../../lib/hooks';
import { date, joursRestants, libelleMission } from '../../lib/format';
import { Badge, EnTete, Erreur, Retard, Spinner, Vide } from '../../components/ui';
import { useToast } from '../../components/Toast';

export default function RetouchesGerant() {
  const [onglet, setOnglet] = useState('actives');
  const { data, erreur, recharger } = useApi('/commandes?retouche=1');
  const params = useApi('/parametres/public');
  const toast = useToast();

  const delaiMax = Number(params.data?.DELAI_TRAITEMENT_RETOUCHE_JOURS) || 1;
  const actives = (data || []).filter((c) => ['RETOUCHE_DEMANDEE', 'EN_CONFECTION'].includes(c.statut));
  const terminees = (data || []).filter((c) => !['RETOUCHE_DEMANDEE', 'EN_CONFECTION', 'ANNULEE'].includes(c.statut));
  const liste = onglet === 'actives' ? actives : terminees;

  const marquerPrete = async (c) => {
    try {
      await api(`/commandes/${c.id}/statut`, { method: 'PATCH', body: { statut: 'PRETE' } });
      toast(`${c.numero} prête : livraison à planifier.`);
      recharger();
    } catch (e) { toast(e.message, 'erreur'); }
  };

  return (
    <>
      <EnTete
        titre="Retouches & retours"
        sousTitre={`Suivi prioritaire : chaque retouche doit être traitée en ${delaiMax} jour maximum après réception à l’atelier`}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          ['actives', `À traiter (${actives.length})`],
          ['terminees', `Traitées (${terminees.length})`],
        ].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setOnglet(k)} className={`rounded-full px-4 py-2 text-sm font-medium ${onglet === k ? 'bg-nuit text-white' : 'border border-nuit/15 bg-white'}`}>
            {l}
          </button>
        ))}
      </div>
      {erreur ? <Erreur erreur={erreur} onRetry={recharger} /> : !data ? <Spinner /> : liste.length === 0 ? (
        <Vide titre={onglet === 'actives' ? 'Aucune retouche en cours' : 'Aucune retouche terminée'} texte="Les demandes de retouche envoyées par les clients apparaissent ici." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {liste.map((c) => {
            const j = joursRestants(c.deadline);
            const enAtelier = c.statut === 'EN_CONFECTION';
            return (
              <article key={c.id} className={`carte p-4 text-sm ${c.en_retard ? 'border-red-300 bg-red-50/40' : onglet === 'actives' ? 'border-orange-200' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/gerant/commandes/${c.id}`} className="font-semibold text-or-600 hover:underline">{c.numero}</Link>
                    <Badge statut={c.statut} />
                    {onglet === 'actives' && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
                        {delaiMax} jour max
                      </span>
                    )}
                    {c.en_retard && <Retard />}
                  </div>
                  <span className="text-xs text-nuit/60">MàJ {date(c.updated_at, true)}</span>
                </div>

                <div className="mt-3 flex gap-3">
                  <img src={c.modele_photo} alt="" className="h-20 w-16 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.modele_nom} · Taille {c.taille}</p>
                    <p className="text-nuit/70">Client : {c.client_prenom} {c.client_nom} · <a href={`tel:${c.client_telephone}`} className="text-or-600">{c.client_telephone}</a></p>
                    <p className="text-nuit/70">Tailleur : <strong>{c.tailleur_nom || 'Non attribué'}</strong></p>
                    {enAtelier && c.deadline && (
                      <p className="mt-1">
                        Deadline retouche : <strong className={j !== null && j <= 0 ? 'text-red-700' : ''}>{date(c.deadline)}</strong>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-orange-50 p-3 text-orange-950">
                  <p className="text-xs font-semibold uppercase tracking-wide text-orange-800">Motif du retour</p>
                  <p className="mt-1">{c.motif_retouche}</p>
                  {c.photo_retouche_url && (
                    <a href={c.photo_retouche_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-or-600 underline">
                      Voir la photo envoyée par le client
                    </a>
                  )}
                </div>

                {c.collecte_type === 'RETOUCHE' && (
                  <p className="mt-2 text-xs text-nuit/70">
                    Récupération livreur : <strong>{libelleMission({ statut: c.collecte_statut, type: c.collecte_type }) || c.collecte_statut}</strong>
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {c.statut === 'RETOUCHE_DEMANDEE' && (
                    <Link to="/gerant/collectes" className="btn-or">PLANIFIER / SUIVRE RÉCUPÉRATION</Link>
                  )}
                  {enAtelier && (
                    <button type="button" className="btn-primaire" onClick={() => marquerPrete(c)}>MARQUER PRÊTE</button>
                  )}
                  <Link to={`/gerant/commandes/${c.id}`} className="btn-contour">Détails</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
