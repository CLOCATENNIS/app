// Paiement en ligne HelloAsso des commandes de cartes CLOC'ARENA (décisions de Dorian du 06-07/12/2026).
// Secrets (Supabase → Edge Functions → Secrets) : HELLOASSO_CLIENT_ID, HELLOASSO_CLIENT_SECRET, HELLOASSO_ORG (facultatif : slug de l'association).
// Actions :
//  - POST { action: "payer", commande_id }  (famille connectée) → { url } page de paiement HelloAsso
//  - GET  ?retour=1&c=<commande>&checkoutIntentId=… (retour HelloAsso) → vérifie auprès d'HelloAsso puis renvoie vers l'appli
//  - POST notification HelloAsso (URL de notification du compte) → vérifie auprès d'HelloAsso, ne croit jamais le contenu reçu
//  - POST { action: "etat" } → secrets présents ou non (jamais leur valeur) et associations rattachées aux clés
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

// vérifie l'intention de paiement auprès d'HelloAsso et marque la commande payée
async function verifier(commandeId: string) {
  const db = admin();
  const { data: c } = await db.from("arena_cartes_commandes").select("id, personne_id, total, paye, paiement_ref").eq("id", commandeId).maybeSingle();
  if (!c) return { ok: false, raison: "commande introuvable" };
  if (c.paye) return { ok: true, c };
  const ci = String(c.paiement_ref || "").replace(/^ci:/, "");
  if (!ci) return { ok: false, raison: "pas de paiement lancé", c };
  const slug = await orgSlug();
  const it = await ha(`/v5/organizations/${slug}/checkout-intents/${ci}`);
  const o = it?.order;
  // La contribution volontaire à HelloAsso (facultative, choisie par le payeur) s'ajoute au montant : on ne compte que la part du club.
  // Le montant de l'intention de paiement est fixé ici, côté serveur : la famille ne peut pas le baisser.
  const items = (o?.items || []).reduce((s: number, i: any) => s + (+i.amount || 0), 0);
  const pourboire = (o?.payments || []).reduce((s: number, p: any) => s + (+p.amountTip || 0), 0) + (+o?.amount?.tip || 0);
  const montant = items || Math.max(0, (+o?.amount?.total || 0) - pourboire);
  const okEtat = o && (o.payments || []).every((p: any) => !p.state || ["Authorized", "Processed", "Registered"].includes(p.state));
  if (!o || !okEtat) return { ok: false, raison: "pas encore payé", c };
  if (Math.round(+montant) < Math.round(+c.total * 100)) { console.warn("montant", JSON.stringify(o?.amount), items, pourboire); return { ok: false, raison: "montant insuffisant", c }; }
  await db.from("arena_cartes_commandes").update({ paye: true, paye_le: new Date().toISOString(), paiement_ref: `ci:${ci}|order:${o.id}` }).eq("id", c.id).eq("paye", false);
  return { ok: true, c };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  try {
    // retour de la page HelloAsso (le navigateur de la famille)
    if (req.method === "GET") {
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

    if (b.action === "payer") {
      // la famille ne voit que ses commandes (règles de la base)
      const { data: c } = await moi.from("arena_cartes_commandes").select("id, personne_id, total, paye, statut, detail_prix, items, affiche").eq("id", b.commande_id).maybeSingle();
      if (!c) return json({ erreur: "commande introuvable" }, 404);
      if (c.paye) return json({ deja: true });
      if (c.statut === "annulee") return json({ erreur: "commande annulée" }, 400);
      if (!c.detail_prix?.complet || !(+c.total > 0)) return json({ erreur: "tarif pas encore fixé" }, 400);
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
      await db.from("arena_cartes_commandes").update({ paiement_ref: "ci:" + it.id }).eq("id", c.id).eq("paye", false);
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
