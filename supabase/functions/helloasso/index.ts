// Paiement en ligne HelloAsso des commandes de cartes CLOC'ARENA (décisions de Dorian du 06-07/12/2026).
// Secrets (Supabase → Edge Functions → Secrets) : HELLOASSO_CLIENT_ID, HELLOASSO_CLIENT_SECRET, HELLOASSO_ORG (facultatif : slug de l'association).
// Actions :
//  - POST { action: "payer", commande_id }  (famille connectée) → { url } page de paiement HelloAsso
//  - GET  ?retour=1&c=<commande>&checkoutIntentId=… (retour HelloAsso) → vérifie auprès d'HelloAsso puis renvoie vers l'appli
//  - POST notification HelloAsso (URL de notification du compte) → vérifie auprès d'HelloAsso, ne croit jamais le contenu reçu
//  - POST { action: "etat" } → secrets présents ou non (jamais leur valeur) et associations rattachées aux clés
//  - tickets de tombola (08/12/2026) : mêmes actions avec tombola_id au lieu de commande_id (retour : ?t=<réservation>) ; seul le règlement est en ligne
//  - panier de la Boutique (08/12/2026) : { action, panier: <commande ou "tickets">, total, tickets } (retour : ?p=<commande>) ; articles, cartes et tickets en un seul paiement
// Le paiement n'est marqué qu'après vérification auprès d'HelloAsso (commande payée et montant identique).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const API = "https://api.helloasso.com";
const UA = { "User-Agent": "CLOCA-Tennis-App/1.0 (+https://clocatennis.fr)", Accept: "application/json" };
const APP = "https://clocatennis.fr/app/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (...k: string[]) => k.map((x) => Deno.env.get(x)).find(Boolean) || "";
const ID = () => env("HELLOASSO_CLIENT_ID", "HELLOASSO_ID", "HA_CLIENT_ID", "HELLO_ASSO_CLIENT_ID");
const SECRET = () => env("HELLOASSO_CLIENT_SECRET", "HELLOASSO_SECRET", "HA_CLIENT_SECRET", "HELLO_ASSO_CLIENT_SECRET");
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

let jeton: { v: string; fin: number } | null = null;
async function token() {
  if (jeton && jeton.fin > Date.now()) return jeton.v;
  const r = await fetch(API + "/oauth2/token", {
    method: "POST",
    headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: ID(), client_secret: SECRET() }),
  });
  if (!r.ok) throw new Error("token " + r.status + " " + (await r.text()).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 300));
  const t = await r.json();
  jeton = { v: t.access_token, fin: Date.now() + Math.max(60, (t.expires_in || 1800) - 120) * 1000 };
  return jeton.v;
}
async function ha(chemin: string, init: RequestInit = {}) {
  const r = await fetch(API + chemin, { ...init, headers: { ...UA, ...(init.headers || {}), Authorization: "Bearer " + (await token()), "Content-Type": "application/json" } });
  const txt = await r.text();
  if (!r.ok) throw new Error(chemin.split("?")[0] + " " + r.status + " " + txt.slice(0, 300));
  return txt ? JSON.parse(txt) : null;
}
async function organisations() {
  const l = await ha("/v5/users/me/organizations");
  return (Array.isArray(l) ? l : l?.data || []).map((o: any) => ({ slug: o.organizationSlug, nom: o.name }));
}
async function orgSlug() {
  const f = env("HELLOASSO_ORG", "HELLOASSO_ORGANIZATION_SLUG");
  if (f) return f;
  const l = await organisations();
  if (!l.length) throw new Error("aucune association rattachée aux clés");
  return (l.find((o: any) => /tennis/i.test(o.slug + " " + o.nom)) || l[0]).slug;
}

// une page de paiement : renvoie le numéro de commande HelloAsso si elle est payée au bon montant
async function payee(slug: string, ci: string, total: number) {
  const it = await ha(`/v5/organizations/${slug}/checkout-intents/${ci}`);
  const o = it?.order;
  // La contribution volontaire à HelloAsso (facultative, choisie par le payeur) s'ajoute au montant : on ne compte que la part du club.
  // Le montant de l'intention de paiement est fixé ici, côté serveur : la famille ne peut pas le baisser.
  const items = (o?.items || []).reduce((s: number, i: any) => s + (+i.amount || 0), 0);
  const pourboire = (o?.payments || []).reduce((s: number, p: any) => s + (+p.amountTip || 0), 0) + (+o?.amount?.tip || 0);
  const montant = items || Math.max(0, (+o?.amount?.total || 0) - pourboire);
  const okEtat = o && (o.payments || []).every((p: any) => !p.state || ["Authorized", "Processed", "Registered"].includes(p.state));
  if (!o || !okEtat) return { order: null, raison: "pas encore payé" };
  if (Math.round(+montant) < Math.round(+total * 100)) { console.warn("montant", JSON.stringify(o?.amount), items, pourboire); return { order: null, raison: "montant insuffisant" }; }
  return { order: String(o.id), raison: null };
}
// relit chez HelloAsso TOUTES les pages de paiement ouvertes pour la commande (pas seulement la dernière) et marque la commande payée
async function verifier(commandeId: string) {
  const db = admin();
  const { data: c, error } = await db.from("arena_cartes_commandes").select("id, personne_id, total, paye, statut, paiement_liens").eq("id", commandeId).maybeSingle();
  if (error) throw new Error("lecture commande : " + error.message);
  if (!c) return { ok: false, raison: "commande introuvable" };
  const liens = (c.paiement_liens || []).filter((l: any) => l.ci && !l.order);
  if (!liens.length) return c.paye ? { ok: true, c } : { ok: false, raison: "pas de paiement lancé", c };
  const slug = await orgSlug();
  let ok = !!c.paye, raison: string | null = null;
  for (const l of liens.reverse()) { // la plus récente d'abord
    try {
      const p = await payee(slug, l.ci, +c.total);
      if (!p.order) { raison = raison || p.raison; continue; }
      const { data: etat, error: e } = await db.rpc("cartes_paiement_recu", { p_commande: c.id, p_ci: String(l.ci), p_order: p.order });
      if (e) throw new Error("enregistrement : " + e.message);
      if (etat === "double" || etat === "annulee") console.warn("paiement à traiter", etat, c.id, p.order);
      ok = true;
    } catch (e) { raison = raison || "vérification impossible"; console.warn("page " + l.ci, (e as Error).message); } // une page illisible ne bloque pas les autres
  }
  return ok ? { ok, c } : { ok, raison, c };
}

// même principe pour une réservation de tickets de tombola
async function verifierTickets(id: string) {
  const db = admin();
  const { data: c, error } = await db.from("tombola_commandes").select("id, edition, montant, statut, paiement_liens").eq("id", id).maybeSingle();
  if (error) throw new Error("lecture réservation : " + error.message);
  if (!c) return { ok: false, raison: "réservation introuvable" };
  const liens = (c.paiement_liens || []).filter((l: any) => l.ci && !l.order);
  let ok = c.statut === "paye", raison: string | null = liens.length ? null : "pas de paiement lancé";
  if (!liens.length) return { ok, raison, c };
  const slug = await orgSlug();
  for (const l of liens.reverse()) {
    try {
      const p = await payee(slug, l.ci, +l.montant);
      if (!p.order) { raison = raison || p.raison; continue; }
      const { data: etat, error: e } = await db.rpc("tombola_paiement_recu", { p_id: c.id, p_ci: String(l.ci), p_order: p.order });
      if (e) throw new Error("enregistrement : " + e.message);
      if (etat === "double" || etat === "annulee") console.warn("tickets à traiter", etat, c.id, p.order);
      ok = true;
    } catch (e) { raison = raison || "vérification impossible"; console.warn("page " + l.ci, (e as Error).message); }
  }
  return { ok, raison: ok ? null : raison, c };
}

// même principe pour une commande de la Boutique
async function verifierPanier(id: string) {
  const db = admin();
  const { data: c, error } = await db.from("boutique_commandes").select("id, paye, paiement_liens").eq("id", id).maybeSingle();
  if (error) throw new Error("lecture panier : " + error.message);
  if (!c) return { ok: false, raison: "commande introuvable" };
  const liens = (c.paiement_liens || []).filter((l: any) => l.ci && !l.order);
  let ok = !!c.paye, raison: string | null = liens.length ? null : "pas de paiement lancé";
  if (!liens.length) return { ok, raison };
  const slug = await orgSlug();
  for (const l of liens.reverse()) {
    try {
      const p = await payee(slug, l.ci, +l.montant);
      if (!p.order) { raison = raison || p.raison; continue; }
      const { data: etat, error: e } = await db.rpc("panier_paiement_recu", { p_commande: c.id, p_ci: String(l.ci), p_order: p.order });
      if (e) throw new Error("enregistrement : " + e.message);
      if (etat === "ecart") { raison = "paiement reçu, à vérifier par le club"; console.warn("panier à vérifier", c.id, p.order); continue; }
      ok = true;
    } catch (e) { raison = raison || "vérification impossible"; console.warn("page " + l.ci, (e as Error).message); }
  }
  return { ok, raison: ok ? null : raison };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  try {
    // retour de la page HelloAsso (le navigateur de la famille)
    if (req.method === "GET") {
      const bid = url.searchParams.get("p") || "";
      if (bid) {
        const v = url.searchParams.get("retour") ? await verifierPanier(bid).catch(() => null) : null;
        const etat = v?.ok ? "ok" : url.searchParams.get("code") === "succeeded" ? "attente" : "annule";
        return new Response(null, { status: 302, headers: { Location: `${APP}?paiement=${etat}&pour=panier#/panier` } });
      }
      const tid = url.searchParams.get("t") || "";
      if (tid) {
        const v = url.searchParams.get("retour") ? await verifierTickets(tid).catch(() => null) : null;
        const etat = v?.ok ? "ok" : url.searchParams.get("code") === "succeeded" ? "attente" : "annule";
        return new Response(null, { status: 302, headers: { Location: `${APP}?paiement=${etat}&pour=tombola#/fete/${encodeURIComponent(v?.c?.edition || "noel")}` } });
      }
      const cid = url.searchParams.get("c") || "";
      let etat = "annule", pid = "";
      if (cid && url.searchParams.get("retour")) {
        const v = await verifier(cid).catch(() => null);
        pid = v?.c?.personne_id || "";
        etat = v?.ok ? "ok" : url.searchParams.get("code") === "succeeded" ? "attente" : "annule";
      }
      return new Response(null, { status: 302, headers: { Location: `${APP}?paiement=${etat}#/joueur/${pid}/cartes` } });
    }
    if (req.method !== "POST") return json({ erreur: "méthode" }, 405);
    const b = await req.json().catch(() => ({}));

    // notification HelloAsso : on relit tout chez HelloAsso
    if (b.eventType) {
      const cid = b.metadata?.commande_id || b.data?.meta?.commande_id || b.data?.metadata?.commande_id;
      const tid = b.metadata?.tombola_id || b.data?.meta?.tombola_id || b.data?.metadata?.tombola_id;
      const bid = b.metadata?.panier_id || b.data?.meta?.panier_id || b.data?.metadata?.panier_id;
      if (bid) await verifierPanier(String(bid)).catch((e) => console.warn("notif panier", e.message));
      if (tid) await verifierTickets(String(tid)).catch((e) => console.warn("notif tickets", e.message));
      if (cid) await verifier(String(cid)).catch((e) => console.warn("notif", e.message));
      return json({ ok: true });
    }

    const db = admin();
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    // état de la configuration (aucun secret renvoyé : seulement présent / absent et les associations rattachées)
    if (b.action === "etat") {
      const out: any = { client_id: !!ID(), client_secret: !!SECRET(), org_force: env("HELLOASSO_ORG", "HELLOASSO_ORGANIZATION_SLUG") || null };
      try { out.organisations = await organisations(); out.org = await orgSlug(); } catch (e) { out.erreur = (e as Error).message.slice(0, 200); }
      return json(out);
    }
    const { data: u } = await db.auth.getUser(jwt);
    if (!u?.user) return json({ erreur: "non connecté" }, 401);
    const moi = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: "Bearer " + jwt } }, auth: { persistSession: false } });

    if (b.panier) {
      const id = b.panier === "tickets" ? null : String(b.panier);
      if (b.action === "verifier") {
        const { data: droit } = await db.rpc("panier_peut_verifier", { p_commande: id, p_user: u.user.id });
        if (!droit) return json({ erreur: "commande introuvable" }, 404);
        const v = await verifierPanier(id!);
        return json({ paye: v.ok, raison: v.raison || null });
      }
      if (b.action !== "payer") return json({ erreur: "action inconnue" }, 400);
      // déjà payé sur une page ouverte avant ? on ne fait pas payer deux fois
      if (id) {
        const { data: droit } = await db.rpc("panier_peut_verifier", { p_commande: id, p_user: u.user.id });
        if (!droit) return json({ erreur: "panier introuvable" });
        if ((await verifierPanier(id)).ok) return json({ deja: true });
      }
      const { data: c, error: ec } = await db.rpc("panier_a_payer", { p_commande: id, p_user: u.user.id, p_total: +b.total || 0, p_tickets: Array.isArray(b.tickets) ? b.tickets.slice(0, 30) : [] });
      if (ec) throw new Error("panier : " + ec.message);
      if (c?.erreur || !c?.id) return json({ erreur: c?.erreur || "panier introuvable" }); // message lisible par la famille
      const slug = await orgSlug();
      const cents = Math.round(+c.montant * 100);
      const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/helloasso?p=${c.id}`;
      const it = await ha(`/v5/organizations/${slug}/checkout-intents`, {
        method: "POST",
        body: JSON.stringify({
          totalAmount: cents, initialAmount: cents, itemName: `Boutique CLOCA Tennis, commande n° ${c.numero}`, containsDonation: false,
          backUrl: `${APP}?paiement=annule&pour=panier#/panier`,
          errorUrl: `${base}&retour=1&erreur=1`,
          returnUrl: `${base}&retour=1`,
          payer: u.user.email ? { email: u.user.email } : undefined,
          metadata: { panier_id: c.id },
        }),
      });
      const { data: garde, error: eg } = await db.rpc("panier_lien_ajouter", { p_commande: c.id, p_ci: String(it.id), p_montant: +c.montant, p_empreinte: c.empreinte });
      if (eg) throw new Error("page de paiement non enregistrée : " + eg.message);
      if (!garde) return json({ erreur: "le panier a changé : vérifie-le et réessaie" });
      return json({ url: it.redirectUrl });
    }

    if (b.tombola_id) {
      const staff = async () => !!(await moi.from("tombola_commandes").select("id").eq("id", b.tombola_id).maybeSingle()).data; // règles de la base : équipe du club
      const jeton = /^[0-9a-f-]{36}$/i.test(b.jeton || "") ? b.jeton : null;
      const { data: c, error: ec } = await db.rpc("tombola_a_payer", { p_id: b.tombola_id, p_user: u.user.id, p_jeton: jeton });
      if (ec) throw new Error("réservation : " + ec.message);
      if (b.action === "verifier") {
        if (!c?.id && !(await staff())) return json({ erreur: "réservation introuvable" }, 404);
        const v = await verifierTickets(b.tombola_id);
        return json({ paye: v.ok, raison: v.raison || null });
      }
      if (b.action !== "payer") return json({ erreur: "action inconnue" }, 400);
      if (c?.deja) return json({ deja: true });
      if (!c?.id || c.erreur) return json({ erreur: c?.erreur || "réservation introuvable" }); // message lisible par la famille
      if ((await verifierTickets(c.id)).ok) return json({ deja: true });
      const slug = await orgSlug();
      const cents = Math.round(+c.montant * 100);
      const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/helloasso?t=${c.id}`;
      const it = await ha(`/v5/organizations/${slug}/checkout-intents`, {
        method: "POST",
        body: JSON.stringify({
          totalAmount: cents, initialAmount: cents, itemName: `Tombola ${c.titre} (${c.nb} ticket${c.nb > 1 ? "s" : ""})`.slice(0, 250), containsDonation: false,
          backUrl: `${APP}?paiement=annule&pour=tombola#/fete/${encodeURIComponent(c.edition)}`,
          errorUrl: `${base}&retour=1&erreur=1`,
          returnUrl: `${base}&retour=1`,
          payer: u.user.email ? { email: u.user.email } : undefined,
          metadata: { tombola_id: c.id },
        }),
      });
      const { data: garde, error: eg } = await db.rpc("tombola_lien_ajouter", { p_id: c.id, p_ci: String(it.id), p_montant: +c.montant });
      if (eg) throw new Error("page de paiement non enregistrée : " + eg.message);
      if (!garde) return json({ erreur: "réservation modifiée ou déjà payée : recharge la page" });
      return json({ url: it.redirectUrl });
    }

    if (b.action === "payer") {
      // la famille ne voit que ses commandes (règles de la base)
      const { data: c } = await moi.from("arena_cartes_commandes").select("id, personne_id, total, paye, statut, detail_prix, items, affiche, commande_id").eq("id", b.commande_id).maybeSingle();
      if (!c) return json({ erreur: "commande introuvable" }, 404);
      if (c.paye) return json({ deja: true });
      if (c.statut === "annulee") return json({ erreur: "commande annulée" }, 400);
      if (c.commande_id) return json({ erreur: "à régler dans Mon panier" });
      if ((await moi.rpc("suis_compte_jeune")).data === true) return json({ erreur: "c'est à tes parents de payer, depuis leur compte" });
      if (!c.detail_prix?.complet || !(+c.total > 0)) return json({ erreur: "tarif pas encore fixé" }, 400);
      // déjà payée sur une page ouverte avant ? on ne fait pas payer deux fois
      if ((await verifier(c.id)).ok) return json({ deja: true });
      const slug = await orgSlug();
      const cents = Math.round(+c.total * 100);
      const nb = (c.items || []).reduce((n: number, i: any) => n + Math.min(9, Math.max(1, +i.qte || 1)), 0);
      const nom = `Cartes CLOC'ARENA (${nb} carte${nb > 1 ? "s" : ""}${c.affiche ? " + affiche " + c.affiche : ""})`;
      const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/helloasso?c=${c.id}`;
      const it = await ha(`/v5/organizations/${slug}/checkout-intents`, {
        method: "POST",
        body: JSON.stringify({
          totalAmount: cents, initialAmount: cents, itemName: nom.slice(0, 250), containsDonation: false,
          backUrl: `${APP}?paiement=annule#/joueur/${c.personne_id}/cartes`,
          errorUrl: `${base}&retour=1&erreur=1`,
          returnUrl: `${base}&retour=1`,
          payer: u.user.email ? { email: u.user.email } : undefined,
          metadata: { commande_id: c.id, personne_id: c.personne_id },
        }),
      });
      // la page est enregistrée avant d'être donnée à la famille ; refus si la commande a été retirée ou payée entre-temps
      const { data: garde, error: eg } = await db.rpc("cartes_lien_ajouter", { p_commande: c.id, p_ci: String(it.id) });
      if (eg) throw new Error("page de paiement non enregistrée : " + eg.message);
      if (!garde) return json({ erreur: "commande retirée ou déjà payée" }, 409);
      return json({ url: it.redirectUrl });
    }

    if (b.action === "verifier") {
      const { data: c } = await moi.from("arena_cartes_commandes").select("id").eq("id", b.commande_id).maybeSingle();
      if (!c) return json({ erreur: "commande introuvable" }, 404);
      const v = await verifier(c.id);
      return json({ paye: v.ok, raison: v.raison || null });
    }
    return json({ erreur: "action inconnue" }, 400);
  } catch (e) {
    console.error("helloasso", (e as Error).message);
    return json({ erreur: "HelloAsso indisponible", detail: (e as Error).message.slice(0, 300) }, 502);
  }
});
