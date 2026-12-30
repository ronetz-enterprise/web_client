/**
 * Fichiers à installer sur le routeur MikroTik d'un site :
 * - `login.html` : la page de connexion du Wi-Fi (logo Ronetz, nom du site, identifiant et mot de
 *   passe, bouton « Acheter un accès » vers la page d'achat du site). Autonome : le client n'a pas
 *   encore Internet, donc styles, logo et chiffrement CHAP sont dans le fichier.
 * - `ronetz-walled-garden.rsc` : autorise le site Ronetz avant connexion (HTTP et HTTPS), pour que
 *   le client puisse acheter. Relançable sans doublon (entrées marquées « ronetz »).
 *
 * La commande d'installation du routeur pose les deux (modèle `portal-v1.rsc.tpl` de l'agent, qui lit
 * la page sur `/connect/<site>/login.html`) ; garder les mêmes domaines des deux côtés.
 *
 * Les variables `$(…)` sont celles du Hotspot MikroTik ; le routeur les remplace à l'affichage.
 */

/** Adresse de la page d'achat : l'application, pas le site vitrine (ronetz.com), qui n'a pas de /connect. */
export const PUBLIC_ORIGIN = (
  process.env.NEXT_PUBLIC_PUBLIC_ORIGIN ?? "https://platform.ronetz.com"
).replace(/\/+$/, "");

/** Domaines à ouvrir avant connexion : la page d'achat, le site vitrine et l'API. */
export function walledGardenHosts(origin = PUBLIC_ORIGIN) {
  const host = new URL(origin).hostname.replace(/^www\./, "");
  const domain = host.split(".").slice(-2).join(".");
  return [...new Set([host, domain, `www.${domain}`, `api.${domain}`])];
}

const html = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\$/g, "&#36;");

/** Texte sûr pour un commentaire RouterOS : ASCII seulement, sans guillemets ni variables. */
const rscText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/[\\"$]/g, " ");

/**
 * MD5 compact (domaine public, d'après Joseph Myers), nécessaire au mode CHAP du Hotspot :
 * le mot de passe part haché avec le défi du routeur, jamais en clair.
 */
export const MD5_SOURCE = `function md5cycle(x,k){var a=x[0],b=x[1],c=x[2],d=x[3];
a=ff(a,b,c,d,k[0],7,-680876936);d=ff(d,a,b,c,k[1],12,-389564586);c=ff(c,d,a,b,k[2],17,606105819);b=ff(b,c,d,a,k[3],22,-1044525330);
a=ff(a,b,c,d,k[4],7,-176418897);d=ff(d,a,b,c,k[5],12,1200080426);c=ff(c,d,a,b,k[6],17,-1473231341);b=ff(b,c,d,a,k[7],22,-45705983);
a=ff(a,b,c,d,k[8],7,1770035416);d=ff(d,a,b,c,k[9],12,-1958414417);c=ff(c,d,a,b,k[10],17,-42063);b=ff(b,c,d,a,k[11],22,-1990404162);
a=ff(a,b,c,d,k[12],7,1804603682);d=ff(d,a,b,c,k[13],12,-40341101);c=ff(c,d,a,b,k[14],17,-1502002290);b=ff(b,c,d,a,k[15],22,1236535329);
a=gg(a,b,c,d,k[1],5,-165796510);d=gg(d,a,b,c,k[6],9,-1069501632);c=gg(c,d,a,b,k[11],14,643717713);b=gg(b,c,d,a,k[0],20,-373897302);
a=gg(a,b,c,d,k[5],5,-701558691);d=gg(d,a,b,c,k[10],9,38016083);c=gg(c,d,a,b,k[15],14,-660478335);b=gg(b,c,d,a,k[4],20,-405537848);
a=gg(a,b,c,d,k[9],5,568446438);d=gg(d,a,b,c,k[14],9,-1019803690);c=gg(c,d,a,b,k[3],14,-187363961);b=gg(b,c,d,a,k[8],20,1163531501);
a=gg(a,b,c,d,k[13],5,-1444681467);d=gg(d,a,b,c,k[2],9,-51403784);c=gg(c,d,a,b,k[7],14,1735328473);b=gg(b,c,d,a,k[12],20,-1926607734);
a=hh(a,b,c,d,k[5],4,-378558);d=hh(d,a,b,c,k[8],11,-2022574463);c=hh(c,d,a,b,k[11],16,1839030562);b=hh(b,c,d,a,k[14],23,-35309556);
a=hh(a,b,c,d,k[1],4,-1530992060);d=hh(d,a,b,c,k[4],11,1272893353);c=hh(c,d,a,b,k[7],16,-155497632);b=hh(b,c,d,a,k[10],23,-1094730640);
a=hh(a,b,c,d,k[13],4,681279174);d=hh(d,a,b,c,k[0],11,-358537222);c=hh(c,d,a,b,k[3],16,-722521979);b=hh(b,c,d,a,k[6],23,76029189);
a=hh(a,b,c,d,k[9],4,-640364487);d=hh(d,a,b,c,k[12],11,-421815835);c=hh(c,d,a,b,k[15],16,530742520);b=hh(b,c,d,a,k[2],23,-995338651);
a=ii(a,b,c,d,k[0],6,-198630844);d=ii(d,a,b,c,k[7],10,1126891415);c=ii(c,d,a,b,k[14],15,-1416354905);b=ii(b,c,d,a,k[5],21,-57434055);
a=ii(a,b,c,d,k[12],6,1700485571);d=ii(d,a,b,c,k[3],10,-1894986606);c=ii(c,d,a,b,k[10],15,-1051523);b=ii(b,c,d,a,k[1],21,-2054922799);
a=ii(a,b,c,d,k[8],6,1873313359);d=ii(d,a,b,c,k[15],10,-30611744);c=ii(c,d,a,b,k[6],15,-1560198380);b=ii(b,c,d,a,k[13],21,1309151649);
a=ii(a,b,c,d,k[4],6,-145523070);d=ii(d,a,b,c,k[11],10,-1120210379);c=ii(c,d,a,b,k[2],15,718787259);b=ii(b,c,d,a,k[9],21,-343485551);
x[0]=add32(a,x[0]);x[1]=add32(b,x[1]);x[2]=add32(c,x[2]);x[3]=add32(d,x[3]);}
function cmn(q,a,b,x,s,t){a=add32(add32(a,q),add32(x,t));return add32((a<<s)|(a>>>(32-s)),b);}
function ff(a,b,c,d,x,s,t){return cmn((b&c)|((~b)&d),a,b,x,s,t);}
function gg(a,b,c,d,x,s,t){return cmn((b&d)|(c&(~d)),a,b,x,s,t);}
function hh(a,b,c,d,x,s,t){return cmn(b^c^d,a,b,x,s,t);}
function ii(a,b,c,d,x,s,t){return cmn(c^(b|(~d)),a,b,x,s,t);}
function md51(s){var n=s.length,state=[1732584193,-271733879,-1732584194,271733878],i;
for(i=64;i<=n;i+=64){md5cycle(state,md5blk(s.substring(i-64,i)));}
s=s.substring(i-64);var tail=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
for(i=0;i<s.length;i++)tail[i>>2]|=s.charCodeAt(i)<<((i%4)<<3);
tail[i>>2]|=0x80<<((i%4)<<3);
if(i>55){md5cycle(state,tail);for(i=0;i<16;i++)tail[i]=0;}
tail[14]=n*8;md5cycle(state,tail);return state;}
function md5blk(s){var b=[],i;for(i=0;i<64;i+=4){b[i>>2]=s.charCodeAt(i)+(s.charCodeAt(i+1)<<8)+(s.charCodeAt(i+2)<<16)+(s.charCodeAt(i+3)<<24);}return b;}
var hexChr="0123456789abcdef".split("");
function rhex(n){var s="",j=0;for(;j<4;j++)s+=hexChr[(n>>(j*8+4))&15]+hexChr[(n>>(j*8))&15];return s;}
function hexMD5(s){var x=md51(s),i;for(i=0;i<x.length;i++)x[i]=rhex(x[i]);return x.join("");}
function add32(a,b){return(a+b)&0xFFFFFFFF;}`;

const LOGO_PATHS = `<path d="M465 -313Q477 -313 486 -319Q495 -325 498 -336Q501 -346 498 -358Q494 -369 484 -377Q445 -405 388 -402Q331 -398 293 -367Q274 -352 249 -319Q246 -316 245 -315L237 -305L228 -313Q222 -317 210 -327Q168 -360 149 -377L141 -383L146 -392Q156 -409 173 -428Q217 -474 268 -499Q319 -522 383 -526Q411 -528 445 -522Q479 -516 511 -502Q585 -470 609 -416Q637 -354 616 -295Q598 -242 548 -213Q550 -210 553 -206L553 -206Q578 -176 630 -118Q686 -54 713 -21L728 -2L704 -1Q673 0 602 -0Q579 -0 569 -1L564 -1L560 -4Q552 -12 526 -42Q516 -54 513 -58L453 -127L421 -163Q419 -164 415 -169Q392 -196 383 -204Q381 -202 376 -198Q358 -179 353 -158Q349 -144 349 -110Q349 -106 349 -104L349 -43L349 -0L291 -0L224 -1L224 -93Q224 -153 230 -183Q240 -227 271 -268Q292 -295 320 -315Q354 -340 385 -343Q410 -345 430 -336Q442 -330 465 -313ZM307 -571Q242 -555 193 -519Q150 -488 104 -429L96 -419L86 -427Q79 -434 63 -447Q25 -479 8 -495L0 -502L7 -511Q20 -529 35 -546Q100 -619 185 -660Q269 -700 368 -706Q372 -707 382 -707L383 -707Q474 -708 560 -676Q649 -642 713 -581L721 -573L713 -564Q696 -544 658 -504Q649 -495 645 -490L636 -482L628 -490Q489 -612 307 -571ZM878 0V-526H980L990 -443H997Q1007 -468 1022 -490Q1036 -511 1059 -524Q1082 -538 1115 -538Q1131 -538 1145 -535Q1158 -532 1165 -529V-414H1128Q1097 -414 1073 -406Q1049 -397 1033 -379Q1016 -361 1008 -334Q1000 -307 1000 -271V0ZM1439 12Q1353 12 1295 -18Q1237 -47 1208 -108Q1179 -169 1179 -263Q1179 -358 1208 -418Q1237 -479 1295 -508Q1353 -538 1439 -538Q1526 -538 1584 -508Q1641 -479 1670 -418Q1699 -358 1699 -263Q1699 -169 1670 -108Q1641 -47 1584 -18Q1526 12 1439 12ZM1439 -88Q1487 -88 1517 -106Q1546 -125 1560 -162Q1573 -200 1573 -256V-270Q1573 -326 1560 -364Q1546 -401 1517 -420Q1487 -438 1439 -438Q1391 -438 1362 -420Q1332 -401 1319 -364Q1305 -326 1305 -270V-256Q1305 -200 1319 -162Q1332 -125 1362 -106Q1391 -88 1439 -88ZM1768 0V-526H1870L1880 -456H1887Q1905 -480 1930 -498Q1954 -517 1986 -528Q2017 -538 2055 -538Q2105 -538 2144 -520Q2182 -502 2204 -462Q2226 -422 2226 -355V0H2103V-333Q2103 -361 2097 -380Q2090 -398 2078 -410Q2065 -421 2047 -426Q2029 -431 2007 -431Q1974 -431 1948 -415Q1921 -399 1906 -371Q1890 -343 1890 -306V0ZM2543 12Q2459 12 2403 -18Q2347 -47 2319 -108Q2291 -169 2291 -263Q2291 -358 2319 -418Q2347 -479 2403 -508Q2459 -538 2543 -538Q2619 -538 2671 -510Q2722 -481 2748 -422Q2774 -363 2774 -269V-233H2416Q2418 -184 2431 -150Q2444 -117 2472 -100Q2499 -84 2544 -84Q2567 -84 2587 -90Q2607 -96 2622 -108Q2637 -121 2646 -140Q2654 -159 2654 -184H2774Q2774 -134 2757 -97Q2739 -60 2708 -36Q2676 -12 2634 0Q2592 12 2543 12ZM2418 -319H2647Q2647 -352 2640 -375Q2632 -398 2619 -413Q2605 -428 2586 -434Q2567 -441 2543 -441Q2504 -441 2478 -428Q2451 -415 2437 -388Q2423 -361 2418 -319ZM2982 12Q2933 12 2905 -8Q2877 -27 2866 -58Q2854 -88 2854 -120V-426H2791V-526H2857L2879 -673H2976V-526H3067V-426H2976V-132Q2976 -111 2987 -100Q2998 -88 3020 -88H3067V-4Q3057 0 3043 4Q3028 7 3012 10Q2996 12 2982 12ZM3081 0V-57L3347 -426H3098V-526H3525V-470L3258 -100H3536V0Z"/>`;

/** Page de connexion du Hotspot pour un site. */
export function hotspotLoginHtml(
  site: { id: string; name: string },
  origin = PUBLIC_ORIGIN,
) {
  const buy = `${origin}/connect/${encodeURIComponent(site.id)}`;
  const name = html(site.name);
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="pragma" content="no-cache">
<meta http-equiv="expires" content="-1">
<title>Wi-Fi ${name}</title>
<style>
:root{--paper:#fff;--field:#c5d5c2;--ink:#1b3115;--muted:#5b6757;--line:#dde8d8;--bg:#f7fcf2;--brand:#76c741;--brand-ink:var(--ink);--focus:#327400;--danger:#b42318;--danger-bg:#fdecec}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 16px}
main{width:100%;max-width:380px;background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:28px 24px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.brand{display:flex;align-items:center;gap:8px;font-weight:600;font-size:18px;letter-spacing:-.03em}
.brand svg{width:auto;height:24px;fill:var(--brand)}
h1{font-size:21px;line-height:1.3;margin:20px 0 4px}
p.lead{margin:0 0 20px;color:var(--muted)}
label{display:block;font-weight:600;font-size:14px;margin:14px 0 6px}
input{width:100%;height:46px;border:1px solid var(--field);border-radius:9px;padding:0 12px;font:inherit;background:var(--paper);color:var(--ink)}
input:focus{outline:2px solid var(--focus);outline-offset:1px;border-color:var(--focus)}
button,.buy{display:flex;align-items:center;justify-content:center;width:100%;height:48px;border-radius:9px;font:600 15px/1 inherit;text-decoration:none;cursor:pointer}
button{margin-top:20px;border:0;background:var(--brand);color:var(--brand-ink)}
.sep{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13px;margin:22px 0 12px}
.sep:before,.sep:after{content:"";flex:1;height:1px;background:var(--line)}
.buy{border:1px solid var(--line);color:var(--ink);background:var(--paper)}
.error{margin:0 0 4px;padding:10px 12px;border-radius:9px;background:var(--danger-bg);color:var(--danger);font-size:14px}
.note{margin:16px 0 0;color:var(--muted);font-size:13px;text-align:center}
footer{margin-top:18px;text-align:center;color:var(--muted);font-size:12px}
</style>
</head>
<body>
$(if chap-id)
<form name="sendin" action="$(link-login-only)" method="post" style="display:none">
<input type="hidden" name="username"><input type="hidden" name="password">
<input type="hidden" name="dst" value="$(link-orig)"><input type="hidden" name="popup" value="false">
</form>
<script>
${MD5_SOURCE}
function doLogin(){document.sendin.username.value=document.login.username.value;
document.sendin.password.value=hexMD5('$(chap-id)'+document.login.password.value+'$(chap-challenge)');
document.sendin.submit();return false;}
</script>
$(endif)
<main>
<div class="brand"><svg viewBox="0 -708 3537 721" role="img" aria-label="ronetz">${LOGO_PATHS}</svg></div>
<h1>Wi-Fi ${name}</h1>
<p class="lead">Saisissez l’identifiant et le mot de passe de votre accès.</p>
$(if error)<p class="error" role="alert">$(error)</p>$(endif)
<form name="login" action="$(link-login-only)" method="post" $(if chap-id)onsubmit="return doLogin()"$(endif)>
<input type="hidden" name="dst" value="$(link-orig)"><input type="hidden" name="popup" value="false">
<label for="username">Identifiant</label>
<input id="username" name="username" type="text" value="$(username)" autocomplete="username" autocapitalize="none" spellcheck="false" required>
<label for="password">Mot de passe</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Se connecter</button>
</form>
<div class="sep">Pas encore d’accès ?</div>
<a class="buy" href="${html(buy)}">Acheter un accès</a>
<p class="note">Paiement par MTN Mobile Money ou Orange Money. Le temps de l’accès commence dès l’achat.</p>
</main>
<footer>Propulsé par ronetz</footer>
</body>
</html>
`;
}

/** Script RouterOS : ouvre le site Ronetz avant connexion. Relançable sans doublon. */
export function walledGardenScript(
  site: { name: string },
  origin = PUBLIC_ORIGIN,
) {
  const hosts = walledGardenHosts(origin);
  const lines = [
    `# Ronetz : page d'achat accessible avant connexion (site ${rscText(site.name)}).`,
    `# A importer dans le routeur : /import file-name=ronetz-walled-garden.rsc`,
    `# Relancable : les anciennes entrees « ronetz » sont remplacees.`,
    `/ip hotspot walled-garden remove [find where comment~"^ronetz"]`,
    `/ip hotspot walled-garden ip remove [find where comment~"^ronetz"]`,
    ...hosts.map(
      (h) =>
        `/ip hotspot walled-garden add dst-host=${h} action=allow comment="ronetz ${h}"`,
    ),
    // Les pages en HTTPS ne passent pas par le proxy du Hotspot : il faut aussi les ouvrir en IP.
    ...hosts.map(
      (h) =>
        `/ip hotspot walled-garden ip add dst-host=${h} action=accept comment="ronetz https ${h}"`,
    ),
    `:put "Ronetz : ${hosts.length} domaines ouverts avant connexion."`,
    "",
  ];
  return lines.join("\r\n");
}

/** Télécharge un texte comme fichier, dans le navigateur. */
export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
