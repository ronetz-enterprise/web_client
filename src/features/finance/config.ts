/**
 * Retraits Mobile Money réactivés le 2026-11-17 : les versements passent par Fapshi. Le serveur
 * reste juge (solde, minimum, approbation au-delà du seuil) ; s'il coupe les retraits
 * (RONETZ_WITHDRAWALS_ENABLED=false, par exemple après un écart de rapprochement), il répond
 * WITHDRAWALS_DISABLED et le formulaire l'affiche. Le message dit que c'est temporaire et que
 * l'argent est conservé : le gérant ne doit jamais croire son solde perdu.
 */
export const WITHDRAWALS_ENABLED = true;

export const WITHDRAWALS_UNAVAILABLE_MESSAGE =
  "Les retraits sont momentanément indisponibles. Votre solde est conservé : vous pourrez le retirer dès leur réouverture.";
