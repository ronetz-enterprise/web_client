/**
 * Commandes RouterOS à coller dans le terminal d'un routeur révoqué pour retirer Ronetz.
 * Remet aussi la page de connexion que le gérant avait avant Ronetz (gardée par l'installation).
 * Sans secret, idempotent, testé sur CHR 7.23.8 ; épargne le RADIUS propre au gérant.
 * Ne pas modifier sans repasser par l'équipe MikroTik (le test vérifie le texte au caractère près).
 */
export const ROUTER_REMOVAL_COMMANDS = `:put "Ronetz: retrait en cours..."
/system scheduler remove [find where name="ronetz-heartbeat"]
/ip firewall filter remove [find where comment="ronetz-coa"]
/radius remove [find where comment="ronetz-radius"]
/ip route remove [find where comment="ronetz-radius"]
/ip hotspot walled-garden remove [find where !dynamic and comment~"^ronetz"]
/ip hotspot walled-garden ip remove [find where !dynamic and comment~"^ronetz"]
:foreach f in=[/file find where name~"login-avant-ronetz.html"] do={ :local old [/file get $f name]; :local page ([:pick $old 0 [:find $old "login-avant-ronetz"]] . "login.html"); /file remove [find where name=$page]; /file set $f name=$page }
:if ([:len [/interface wireguard find where name="wg0"]] > 0) do={ /interface wireguard peers remove [find where interface=wg0]; /ip address remove [find where interface=wg0]; /interface wireguard remove [find where name="wg0"] }
:if ([:len [/radius find where service~"hotspot"]] = 0) do={ /ip hotspot profile set [find where use-radius=yes] use-radius=no; /radius incoming set accept=no }
:put "Ronetz: retire de ce routeur. Votre portail Wi-Fi n'utilise plus Ronetz : creez vos propres comptes (IP > Hotspot > Users) ou desactivez le portail (IP > Hotspot)."
`;
