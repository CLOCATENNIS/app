// Souvenirs du club (12/12/2026) : envois de photos et vidéos chez Bunny, liens signés, suppressions, nettoyage.
// Les clés Bunny restent ici (secrets Supabase → Edge Functions → Secrets) :
//   BUNNY_STORAGE_ZONE, BUNNY_STORAGE_PASSWORD, BUNNY_STORAGE_HOST, BUNNY_CDN_HOST, BUNNY_CDN_TOKEN_KEY,
//   BUNNY_STREAM_LIBRARY_ID, BUNNY_STREAM_API_KEY, BUNNY_STREAM_CDN_HOST, BUNNY_STREAM_TOKEN_KEY
// Les droits sont ceux de la base (souv_mon_droit, règles d'accès des tables), lus avec la session de la personne.
// Actions (POST, JSON sauf « photo » en multipart) :
//   photo (dossier_id, photo, vignette, largeur, hauteur, legende, couverture) · video (dossier_id, nom, taille, duree) → droits d'envoi TUS
//   video_ok (media_id) · etat (medias) · liens (dossiers) · lecture (medias) · supprimer (medias | dossier_id) · retrait (media_id, motif)
//   test, nettoyer et videos : diagnostic et tâches automatiques, appelés par la base avec le secret partagé
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (k: string) => (Deno.env.get(k) || "").trim();
const hote = (h: string) => h.replace(/^https?:\/\//i, "").split("/")[0]; // nom d'hôte seul, même si un chemin a été collé avec
const B = {
  zone: env("BUNNY_STORAGE_ZONE"), pass: env("BUNNY_STORAGE_PASSWORD"), stock: hote(env("BUNNY_STORAGE_HOST") || "storage.bunnycdn.com"),
  cdn: hote(env("BUNNY_CDN_HOST")), cdnCle: env("BUNNY_CDN_TOKEN_KEY"),
  lib: env("BUNNY_STREAM_LIBRARY_ID"), api: env("BUNNY_STREAM_API_KEY"), vcdn: hote(env("BUNNY_STREAM_CDN_HOST")), vcle: env("BUNNY_STREAM_TOKEN_KEY"),
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ids = (l: unknown) => (Array.isArray(l) ? l : []).map(String).filter((x) => UUID.test(x)).slice(0, 500);

// ---------- Signatures ----------
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const b64u = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const sha256 = (s: string) => crypto.subtle.digest("SHA-256", enc.encode(s));
async function hmac(cle: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(cle), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(msg));
}
// Jeton CDN Bunny (« Authentification par jeton » de la Pull Zone). chemin = fichier ; dossier = jeton valable pour tout un dossier.
// mode « sha256 » : Base64URL(SHA256(clé + chemin signé + expiration + paramètres)) ; mode « hs256 » : « HS256- » + HMAC-SHA256.
const MODE = env("BUNNY_TOKEN_MODE") || "sha256";
async function signer(cle: string, chemin: string, expire: number, dossier?: string, mode = MODE) {
  const signe = dossier || chemin, params = dossier ? "token_path=" + dossier : "";
  const token = mode === "hs256" ? "HS256-" + b64u(await hmac(cle, signe + expire + params)) : b64u(await sha256(cle + signe + expire + params));
  return "token=" + token + (dossier ? "&token_path=" + encodeURIComponent(dossier) : "") + "&expires=" + expire;
}
const dans = (s: number) => Math.floor(Date.now() / 1000) + s;

// ---------- Bunny ----------
const stockUrl = (chemin: string) => `https://${B.stock}/${B.zone}/${chemin}`;
async function deposer(chemin: string, corps: Uint8Array<ArrayBuffer>) {
  const r = await fetch(stockUrl(chemin), { method: "PUT", headers: { AccessKey: B.pass, "Content-Type": "application/octet-stream" }, body: corps });
  if (!r.ok) throw new Error("dépôt Bunny " + r.status);
}
async function effacerFichier(chemin: string) {
  const r = await fetch(stockUrl(chemin), { method: "DELETE", headers: { AccessKey: B.pass } });
  if (!r.ok && r.status !== 404) throw new Error("suppression Bunny " + r.status);
}
const flux = (suite = "") => `https://video.bunnycdn.com/library/${B.lib}/videos${suite}`;
async function videoBunny(guid: string) {
  const r = await fetch(flux("/" + guid), { headers: { AccessKey: B.api, Accept: "application/json" } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("Bunny Stream " + r.status);
  return await r.json();
}
async function effacerVideo(guid: string) {
  const r = await fetch(flux("/" + guid), { method: "DELETE", headers: { AccessKey: B.api } });
  if (!r.ok && r.status !== 404) throw new Error("suppression vidéo " + r.status);
}
type Media = { id: string; dossier_id: string; type: string; chemin: string | null; video_id: string | null; statut: string; statut_final: string | null; auteur: string | null; mp4: string | null; duree: number | null };
async function effacerMedias(admin: SupabaseClient, l: Media[]) {
  const ok: string[] = [];
  for (const m of l) {
    try {
      if (m.chemin) { await effacerFichier(m.chemin); await effacerFichier(m.chemin.replace(/\.jpg$/, "_v.jpg")); }
      if (m.video_id) await effacerVideo(m.video_id);
      ok.push(m.id);
    } catch (_e) { /* on réessaiera au prochain nettoyage */ }
  }
  for (let i = 0; i < ok.length; i += 200) await admin.from("souvenirs_medias").delete().in("id", ok.slice(i, i + 200));
  return ok.length;
}
// Tous les médias d'un dossier et de ses sous-dossiers
async function arbre(admin: SupabaseClient, racine: string) {
  const dossiers = [racine]; let front = [racine];
  for (let n = 0; n < 20 && front.length; n++) {
    const { data } = await admin.from("souvenirs_dossiers").select("id").in("parent_id", front);
    front = (data || []).map((x) => x.id as string); dossiers.push(...front);
  }
  const medias: Media[] = [];
  for (let i = 0; i < dossiers.length; i += 100) {
    const { data } = await admin.from("souvenirs_medias").select("*").in("dossier_id", dossiers.slice(i, i + 100));
    medias.push(...((data || []) as Media[]));
  }
  return { dossiers, medias };
}
async function supprimerDossier(admin: SupabaseClient, id: string) {
  const { medias } = await arbre(admin, id);
  const n = await effacerMedias(admin, medias);
  if (n < medias.length) return { ok: false, effaces: n, restant: medias.length - n };
  await admin.from("souvenirs_dossiers").delete().eq("id", id);
  return { ok: true, effaces: n };
}
// Vidéos converties par Bunny : statut final, durée, version MP4 téléchargeable
async function verifierVideos(admin: SupabaseClient, l: Media[]) {
  const res: Record<string, string> = {};
  for (const m of l) {
    if (m.statut !== "traitement" || !m.video_id) { res[m.id] = m.statut; continue; }
    try {
      const v = await videoBunny(m.video_id);
      if (!v || v.status === 5 || v.status === 6) {
        await admin.from("souvenirs_medias").update({ statut: "refuse", legende: "Vidéo illisible : envoi à refaire" }).eq("id", m.id);
        res[m.id] = "refuse"; continue;
      }
      if (v.status !== 4) { res[m.id] = "traitement"; continue; }
      const resol = String(v.availableResolutions || "").split(",").map((x: string) => parseInt(x)).filter((x: number) => x > 0 && x <= 720).sort((a: number, b: number) => b - a)[0];
      const maj = { statut: m.statut_final || "publie", duree: Math.round(v.length || 0) || null, largeur: v.width || null, hauteur: v.height || null, taille: v.storageSize || null, mp4: v.hasMP4Fallback && resol ? "play_" + resol + "p.mp4" : null };
      await admin.from("souvenirs_medias").update(maj).eq("id", m.id);
      if (maj.statut === "attente") await admin.rpc("souv_systeme", { p_action: "attente", p_dossier: m.dossier_id });
      res[m.id] = maj.statut;
    } catch (_e) { res[m.id] = "traitement"; }
  }
  return res;
}

// ---------- Serveur ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erreur: "méthode" }, 405);
  try {
    const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    const multipart = (req.headers.get("content-type") || "").includes("multipart/form-data");
    const form = multipart ? await req.formData() : null;
    const b = multipart ? Object.fromEntries([...form!.entries()].filter(([, v]) => typeof v === "string")) as Record<string, unknown> : await req.json().catch(() => ({}));
    const action = String(b.action || "");

    // Tâches automatiques (appelées par la base avec le secret partagé)
    if (action === "nettoyer" || action === "videos" || action === "test") {
      const secret = req.headers.get("x-cron-secret"), attendu = (await admin.rpc("reglage_prive", { c: "cron_secret" })).data as string;
      if (!secret || !attendu || secret !== attendu) return json({ erreur: "non autorisé" }, 401);
      // Diagnostic (lancé depuis la base) : secrets présents, dépôt d'un petit fichier, lecture signée selon les deux formules, accès Stream
      if (action === "test") {
        const manque = Object.entries(B).filter(([, v]) => !v).map(([k]) => k);
        const rapport: Record<string, unknown> = { secrets_manquants: manque };
        if (manque.length) return json(rapport);
        // Photo : dépôt d'un petit fichier, lecture signée (fichier seul et dossier entier, deux formules), suppression
        const chemin = `_test/${crypto.randomUUID()}.jpg`;
        try {
          await deposer(chemin, new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) as Uint8Array<ArrayBuffer>);
          rapport.depot = "ok";
          const exp = dans(600), essais: Record<string, string> = {};
          const lire = async (u: string) => { const r = await fetch(u, { headers: { Referer: "https://clocatennis.fr/" } }); const t = r.ok ? "" : (await r.text()).replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140); return r.status + (t ? " " + t : ""); };
          for (const mode of ["sha256", "hs256"]) {
            essais[mode + "_fichier"] = await lire(`https://${B.cdn}/${chemin}?${await signer(B.cdnCle, "/" + chemin, exp, undefined, mode)}`);
            essais[mode + "_dossier"] = await lire(`https://${B.cdn}/${chemin}?${await signer(B.cdnCle, "/_test/", exp, "/_test/", mode)}`);
          }
          const md5 = new Uint8Array(await (await import("jsr:@std/crypto@1")).crypto.subtle.digest("MD5", enc.encode(B.cdnCle + "/" + chemin + exp)));
          essais.md5_fichier = await lire(`https://${B.cdn}/${chemin}?token=${b64u(md5.buffer as ArrayBuffer)}&expires=${exp}`);
          essais.sans_jeton = await lire(`https://${B.cdn}/${chemin}`);
          const forme = (x: string) => x.length + " car. " + x.replace(/[0-9a-z]/gi, "x").replace(/x+/g, (m) => String(m.length));
          essais.cle = forme(B.cdnCle) + " · clé vidéo " + forme(B.vcle) + " · mot de passe stockage " + forme(B.pass) + " · api vidéo " + forme(B.api);
          essais.cdn = B.cdn + " · stockage " + B.stock;
          rapport.lecture = essais;
        } catch (e) { rapport.depot = String((e as Error).message); }
        await effacerFichier(chemin).catch(() => {});
        // Vidéo : accès à la bibliothèque
        const r = await fetch(flux("?page=1&itemsPerPage=1"), { headers: { AccessKey: B.api, Accept: "application/json" } });
        rapport.stream = r.status;
        rapport.mode_actuel = MODE;
        return json(rapport);
      }

      const { data: enCours } = await admin.from("souvenirs_medias").select("*").eq("statut", "traitement").limit(100);
      const videos = await verifierVideos(admin, (enCours || []) as Media[]);
      if (action === "videos") return json({ videos: Object.keys(videos).length });
      const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
      const { data: expires } = await admin.from("souvenirs_dossiers").select("id").lt("expire_le", aujourdhui);
      let dossiers = 0;
      for (const d of expires || []) { const r = await supprimerDossier(admin, d.id as string); if (r.ok) dossiers++; }
      const hier = new Date(Date.now() - 86400e3).toISOString();
      const { data: vieux } = await admin.from("souvenirs_medias").select("*").or(`and(statut.eq.envoi,cree_le.lt.${hier}),and(statut.eq.refuse,valide_le.lt.${hier}),and(statut.eq.refuse,valide_le.is.null,cree_le.lt.${hier})`).limit(300);
      const medias = await effacerMedias(admin, (vieux || []) as Media[]);
      const rappels = (await admin.rpc("souv_systeme", { p_action: "rappels" })).data;
      return json({ dossiers, medias, rappels, videos: Object.keys(videos).length });
    }

    // Personne connectée
    const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jeton);
    if (!u?.user) return json({ erreur: "Connecte-toi pour continuer" }, 401);
    const moi = u.user.id;
    const perso = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), { auth: { persistSession: false }, global: { headers: { Authorization: "Bearer " + jeton } } });
    const droitDe = async (dossier: string) => ((await perso.rpc("souv_mon_droit", { p_dossier: dossier })).data || {}) as { droit: string | null; statut: string; telechargement: boolean; valider: boolean };
    const manque = Object.entries(B).filter(([, v]) => !v).map(([k]) => k);
    if (manque.length) return json({ erreur: "Le module Souvenirs n'est pas encore relié à Bunny (réglage manquant)" }, 503);

    if (action === "photo") {
      const dossier = String(b.dossier_id || "");
      if (!UUID.test(dossier)) return json({ erreur: "Dossier manquant" }, 400);
      const d = await droitDe(dossier);
      const couverture = b.couverture === "1";
      if (!d.droit || (couverture && d.droit !== "gerer")) return json({ erreur: "Tu ne peux pas ajouter de souvenirs dans ce dossier" }, 403);
      const photo = form!.get("photo"), vignette = form!.get("vignette");
      if (!(photo instanceof File) || !(vignette instanceof File)) return json({ erreur: "Photo manquante" }, 400);
      if (photo.size > 8e6 || vignette.size > 1e6) return json({ erreur: "Photo trop lourde" }, 413);
      const p = new Uint8Array(await photo.arrayBuffer()) as Uint8Array<ArrayBuffer>, v = new Uint8Array(await vignette.arrayBuffer()) as Uint8Array<ArrayBuffer>;
      const jpeg = (x: Uint8Array<ArrayBuffer>) => x[0] === 0xff && x[1] === 0xd8 && x[2] === 0xff;
      if (!jpeg(p) || !jpeg(v)) return json({ erreur: "Format de photo non reconnu" }, 415);
      const id = crypto.randomUUID(), chemin = `${dossier}/${id}.jpg`;
      const num = (x: unknown) => { const n = parseInt(String(x || "")); return n > 0 && n < 20000 ? n : null; };
      const legende = String(b.legende || "").trim().slice(0, 200) || null;
      const { error: e1 } = await admin.from("souvenirs_medias").insert({ id, dossier_id: dossier, type: "photo", chemin, largeur: num(b.largeur), hauteur: num(b.hauteur), taille: p.length, statut: "envoi", auteur: moi, legende });
      if (e1) return json({ erreur: "Enregistrement impossible" }, 500);
      try { await deposer(chemin, p); await deposer(chemin.replace(/\.jpg$/, "_v.jpg"), v); }
      catch (_e) { await effacerMedias(admin, [{ id, chemin } as Media]); return json({ erreur: "Envoi de la photo impossible, réessaie" }, 502); }
      const statut = couverture ? "couverture" : d.statut === "attente" ? "attente" : "publie";
      await admin.from("souvenirs_medias").update({ statut }).eq("id", id);
      if (couverture) {
        const { data: av } = await admin.from("souvenirs_dossiers").select("couverture_media").eq("id", dossier).maybeSingle();
        await admin.from("souvenirs_dossiers").update({ couverture_media: id }).eq("id", dossier);
        if (av?.couverture_media) {
          const { data: anc } = await admin.from("souvenirs_medias").select("*").eq("id", av.couverture_media).eq("statut", "couverture");
          if (anc?.length) await effacerMedias(admin, anc as Media[]);
        }
      }
      if (statut === "attente") await admin.rpc("souv_systeme", { p_action: "attente", p_dossier: dossier });
      return json({ id, statut, chemin });
    }

    if (action === "video") {
      const dossier = String(b.dossier_id || "");
      if (!UUID.test(dossier)) return json({ erreur: "Dossier manquant" }, 400);
      const d = await droitDe(dossier);
      if (!d.droit) return json({ erreur: "Tu ne peux pas ajouter de souvenirs dans ce dossier" }, 403);
      const taille = Number(b.taille) || 0, duree = Math.round(Number(b.duree) || 0);
      const { data: rg } = await admin.from("reglages_publics").select("valeur").eq("cle", "souvenirs").maybeSingle();
      const max = d.droit === "gerer" ? 30 : Math.max(1, Number(rg?.valeur?.video_max_min) || 3);
      if (duree > max * 60 + 5) return json({ erreur: `Vidéo trop longue : ${max} min maximum` }, 413);
      if (taille > 4e9) return json({ erreur: "Vidéo trop lourde (4 Go maximum)" }, 413);
      const { data: dos } = await admin.from("souvenirs_dossiers").select("titre").eq("id", dossier).maybeSingle();
      const titre = `${dos?.titre || "Souvenir"} · ${new Date().toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}`;
      const r = await fetch(flux(), { method: "POST", headers: { AccessKey: B.api, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ title: titre.slice(0, 120) }) });
      if (!r.ok) return json({ erreur: "Création de la vidéo impossible (" + r.status + ")" }, 502);
      const guid = String((await r.json()).guid || "");
      const id = crypto.randomUUID();
      const { error: e1 } = await admin.from("souvenirs_medias").insert({ id, dossier_id: dossier, type: "video", video_id: guid, taille: taille || null, duree: duree || null, statut: "envoi", statut_final: d.statut === "attente" ? "attente" : "publie", auteur: moi, legende: String(b.legende || "").trim().slice(0, 200) || null });
      if (e1) { await effacerVideo(guid).catch(() => {}); return json({ erreur: "Enregistrement impossible" }, 500); }
      const expire = dans(86400);
      return json({ media_id: id, video_id: guid, library_id: B.lib, expire, signature: hex(await sha256(B.lib + B.api + expire + guid)) });
    }

    if (action === "video_ok") {
      const id = String(b.media_id || "");
      const { data: m } = await admin.from("souvenirs_medias").select("*").eq("id", id).maybeSingle();
      if (!m || m.statut !== "envoi") return json({ erreur: "Vidéo introuvable" }, 404);
      if (m.auteur !== moi && (await droitDe(m.dossier_id)).droit !== "gerer") return json({ erreur: "Non autorisé" }, 403);
      await admin.from("souvenirs_medias").update({ statut: "traitement" }).eq("id", id);
      const r = await verifierVideos(admin, [{ ...(m as Media), statut: "traitement" }]);
      return json({ statut: r[id] });
    }

    if (action === "etat") {
      const { data: l } = await perso.from("souvenirs_medias").select("id").in("id", ids(b.medias)); // ce que la personne voit
      const { data: m } = await admin.from("souvenirs_medias").select("*").in("id", (l || []).map((x) => x.id));
      return json({ etats: await verifierVideos(admin, (m || []) as Media[]) });
    }

    if (action === "liens") {
      const { data: l } = await perso.from("souvenirs_dossiers").select("id").in("id", ids(b.dossiers)); // dossiers visibles seulement
      const expire = dans(6 * 3600), photos: Record<string, string> = {};
      for (const d of l || []) photos[d.id] = await signer(B.cdnCle, "/" + d.id + "/", expire, "/" + d.id + "/");
      return json({ cdn: "https://" + B.cdn, photos, expire });
    }

    if (action === "lecture") {
      const { data: l } = await perso.from("souvenirs_medias").select("id, dossier_id, video_id, mp4").in("id", ids(b.medias)).eq("type", "video");
      const droits: Record<string, boolean> = {};
      for (const dos of [...new Set((l || []).map((x) => x.dossier_id as string))]) droits[dos] = !!(await droitDe(dos)).telechargement;
      const expire = dans(6 * 3600), videos: Record<string, unknown> = {};
      for (const m of l || []) {
        if (!m.video_id) continue;
        const g = m.video_id as string, dir = "/" + g + "/", q = await signer(B.vcle, dir, expire, dir);
        videos[m.id] = {
          embed: `https://player.mediadelivery.net/embed/${B.lib}/${g}?token=${hex(await sha256(B.vcle + g + expire))}&expires=${expire}&autoplay=true&preload=true&responsive=true`,
          vignette: `https://${B.vcdn}/${g}/thumbnail.jpg?${q}`,
          mp4: droits[m.dossier_id] && m.mp4 ? `https://${B.vcdn}/${g}/${m.mp4}?${q}` : null,
        };
      }
      return json({ videos });
    }

    if (action === "supprimer") {
      if (b.dossier_id) {
        const id = String(b.dossier_id);
        if (!UUID.test(id) || (await droitDe(id)).droit !== "gerer") return json({ erreur: "Non autorisé" }, 403);
        const r = await supprimerDossier(admin, id);
        return r.ok ? json(r) : json({ erreur: "Une partie des fichiers n'a pas pu être supprimée, réessaie", ...r }, 502);
      }
      const { data: l } = await admin.from("souvenirs_medias").select("*").in("id", ids(b.medias));
      const gere: Record<string, boolean> = {}, ok: Media[] = [];
      for (const m of (l || []) as Media[]) {
        if (gere[m.dossier_id] === undefined) gere[m.dossier_id] = (await droitDe(m.dossier_id)).droit === "gerer";
        if (gere[m.dossier_id] || m.auteur === moi) ok.push(m);
      }
      const n = await effacerMedias(admin, ok);
      return json({ effaces: n, refuses: (l || []).length - ok.length });
    }

    if (action === "retrait") {
      const { data: m } = await perso.from("souvenirs_medias").select("id, dossier_id, type").eq("id", String(b.media_id || "")).maybeSingle();
      if (!m) return json({ erreur: "Souvenir introuvable" }, 404);
      const motif = String(b.motif || "").trim().slice(0, 160);
      await admin.rpc("souv_systeme", { p_action: "retrait", p_dossier: m.dossier_id, p_texte: `Retrait demandé (${m.type === "video" ? "vidéo" : "photo"})` + (motif ? " : " + motif : "") });
      return json({ ok: true });
    }

    return json({ erreur: "Action inconnue" }, 400);
  } catch (e) {
    return json({ erreur: String((e as Error)?.message || e) }, 500);
  }
});
