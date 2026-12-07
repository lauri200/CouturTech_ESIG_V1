import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useApi } from '../../lib/hooks';
import { date, joursRestants } from '../../lib/format';
import { Badge, EnTete, Erreur, Retard, Spinner, Vide } from '../../components/ui';
import { useToast } from '../../components/Toast';

export default function RetouchesTailleur() {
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
      toast('Retouche terminée : le client et le gérant sont prévenus.');
      recharger();
    } catch (e) { toast(e.message, 'erreur'); }
  };

  return (
    <>
      <EnTete
        titre="Retouches prioritaires"
        sousTitre={`Une retouche ne doit pas dépasser ${delaiMax} jour dès réception de la tenue à l’atelier`}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          ['actives', `À traiter (${actives.length})`],
          ['terminees', `Terminées (${terminees.length})`],
        ].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setOnglet(k)} className={`rounded-full px-4 py-2 text-sm font-medium ${onglet === k ? 'bg-nuit text-white' : 'border border-nuit/15 bg-white'}`}>
            {l}
          </button>
        ))}
      </div>
      {erreur ? <Erreur erreur={erreur} onRetry={recharger} /> : !data ? <Spinner /> : liste.length === 0 ? (
        <Vide titre={onglet === 'actives' ? 'Aucune retouche en attente' : 'Aucune retouche terminée'} texte="Les demandes de retouche sur vos tenues apparaissent ici immédiatement." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {liste.map((c) => {
            const j = joursRestants(c.deadline);
            const enAtelier = c.statut === 'EN_CONFECTION';
            return (
              <article key={c.id} className={`carte p-4 text-sm ${c.en_retard ? 'border-red-300 bg-red-50/40' : onglet === 'actives' ? 'border-orange-200' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-nuit">{c.numero}</span>
                    <Badge statut={c.statut} />
                    {onglet === 'actives' && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">
                        PRIORITAIRE · {delaiMax} JOUR MAX
                      </span>
                    )}
                    {c.en_retard && <Retard />}
                  </div>
                </div>

                <div className="mt-3 flex gap-3">
                  <img src={c.modele_photo} alt="" className="h-24 w-[72px] shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.modele_nom}</p>
                    <p>Taille <strong>{c.taille}</strong> · {c.source_tissu === 'MAISON' ? c.tissu_nom : 'Tissu client'}</p>
                    <p className="text-nuit/70">Client(e) : {c.client_prenom}</p>
                    {enAtelier && c.deadline ? (
                      <p className="mt-1">
                        Deadline : <strong className={j !== null && j <= 0 ? 'text-red-700' : ''}>{date(c.deadline)}</strong>
                        {j !== null && !c.en_retard && (
                          <span className="ml-2 text-xs font-bold text-terre">{j === 0 ? 'aujourd’hui' : `J-${j}`}</span>
                        )}
                      </p>
                    ) : c.statut === 'RETOUCHE_DEMANDEE' ? (
                      <p className="mt-1 text-xs font-medium text-amber-800">Tenue en cours de récupération par le livreur</p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-orange-50 p-3 text-orange-950">
                  <p className="text-xs font-semibold uppercase tracking-wide text-orange-800">Retouche demandée</p>
                  <p className="mt-1">{c.motif_retouche}</p>
                  {c.photo_retouche_url && (
                    <a href={c.photo_retouche_url} target="_blank" rel="noreferrer" className="mt-2 inline-block">
                      <img src={c.photo_retouche_url} alt="Photo de la retouche" className="h-24 w-24 rounded-lg object-cover border border-orange-200" />
                    </a>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to={`/tailleur/taches/${c.id}`} className="btn-contour">Ouvrir la fiche</Link>
                  {enAtelier && (
                    <button type="button" className="btn-or" onClick={() => marquerPrete(c)}>RETOUCHE TERMINÉE (PRÊTE)</button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
