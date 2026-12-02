// Notification générale envoyée depuis l'espace gestion (actu, séance annulée ou déplacée…).
// Cibles : tout le monde, des groupes, ou les familles concernées par un événement.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erreur: "méthode" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const b = await req.json();
    // Message programmé : appelé par la base (tâche automatique) avec le secret partagé, à la place d'un utilisateur connecté
    const secretCron = req.headers.get("x-cron-secret");
    let auteurId: string | null = null;
    let cronQuestionnaire = false;
    let cronResultat = false; // résultat de double interne saisi ou validé : appelé automatiquement par la base
    if (secretCron) {
      const attendu = (await admin.rpc("reglage_prive", { c: "cron_secret" })).data as string;
      if (!attendu || secretCron !== attendu || (b.mode !== "programme" && b.mode !== "questionnaire_rappel" && b.mode !== "resultat_double" && b.mode !== "resultat_valide")) return json({ erreur: "non autorisé" }, 401);
    }
    if (secretCron && b.mode === "questionnaire_rappel") {
      cronQuestionnaire = true; // rappel automatique la veille de la date limite
    } else if (secretCron && (b.mode === "resultat_double" || b.mode === "resultat_valide")) {
      cronResultat = true;
    } else if (secretCron) {
      const { data: m0 } = await admin.from("messages").select("auteur").eq("id", b.message_id).maybeSingle();
      if (!m0) return json({ erreur: "message introuvable" }, 404);
      auteurId = m0.auteur as string;
      b.mode = "message";
    }
    const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const u = (cronQuestionnaire || cronResultat) ? { user: { id: "cron" } } : auteurId ? { user: { id: auteurId } } : (await admin.auth.getUser(jeton)).data;
    if (!u?.user) return json({ erreur: "non connecté" }, 401);
    const direction = async () => ((await admin.from("responsabilites").select("user_id").eq("role", "direction").is("groupe_id", null)).data || []).map((r) => r.user_id as string);
    let titre = String(b.titre || "CLOCA Tennis").slice(0, 80);
    let texte = String(b.texte || "").slice(0, 200);
    let url = typeof b.url === "string" && b.url.startsWith("/app/") ? b.url : "/app/";
    let users: string[] = [];
    let perso: Record<string, string> = {}; // texte personnalisé par destinataire (messagerie)
    const persoTitre: Record<string, string> = {}; // titre personnalisé par destinataire (questionnaire : « pour Emma »)

    if (b.mode === "questionnaire" || b.mode === "questionnaire_rappel") {
      // Questionnaire à remplir : familles des personnes concernées qui n'ont pas encore répondu
      if (!cronQuestionnaire) {
        const { data: roles } = await admin.from("responsabilites").select("role").eq("user_id", u.user.id).is("groupe_id", null).eq("role", "direction");
        if (!roles?.length) return json({ erreur: "réservé à la direction" }, 403);
      }
      const { data: qz } = await admin.from("questionnaires").select("id, titre, date_limite").eq("id", b.questionnaire_id).maybeSingle();
      if (!qz) return json({ erreur: "questionnaire introuvable" }, 404);
      const { data: cs, error } = await admin.rpc("questionnaire_a_notifier", { qid: qz.id });
      if (error) return json({ erreur: error.message }, 500);
      const limite = qz.date_limite ? new Date(qz.date_limite + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }) : "";
      const rappel = b.mode === "questionnaire_rappel" || b.rappel === true;
      titre = (rappel ? "Rappel · questionnaire à remplir" : "Questionnaire à remplir 📋").slice(0, 80);
      texte = ("« " + qz.titre + " »" + (b.mode === "questionnaire_rappel" ? " · dernier jour demain" : limite ? " · avant le " + limite : "") + " · 1 minute dans l'appli").slice(0, 200);
      url = "/app/#/questionnaire/" + qz.id;
      users = ((cs || []) as { user_id: string; pour: string | null }[]).map((x) => x.user_id);
      // La notification dit pour qui : « Questionnaire pour Emma 📋 » (le texte de la cloche garde « Pour Emma : … »)
      ((cs || []) as { user_id: string; pour: string | null }[]).forEach((x) => {
        if (!x.pour) return;
        perso[x.user_id] = ("Pour " + x.pour + " : " + texte).slice(0, 200);
        persoTitre[x.user_id] = ((rappel ? "Rappel · questionnaire pour " : "Questionnaire pour ") + x.pour.replace(/, ([^,]*)$/, " et $1") + (rappel ? "" : " 📋")).slice(0, 80);
      });
      if (b.mode === "questionnaire") await admin.from("questionnaires").update({ notifie_le: new Date().toISOString() }).eq("id", qz.id);
    } else if (b.mode === "message") {
      // Message de la messagerie : seul son auteur peut déclencher les notifications
      const { data: m } = await admin.from("messages").select("id, auteur, expediteur, titre, texte").eq("id", b.message_id).maybeSingle();
      if (!m || m.auteur !== u.user.id) return json({ erreur: "message introuvable" }, 404);
      const { data: ds } = await admin.from("message_destinataires").select("user_id, pour").eq("message_id", m.id);
      titre = (m.expediteur + " · " + m.titre).slice(0, 80);
      texte = String(m.texte).replace(/\s+/g, " ").slice(0, 200);
      url = "/app/#/message/" + m.id;
      users = (ds || []).map((d) => d.user_id as string);
      (ds || []).forEach((d) => { if (d.pour) perso[d.user_id as string] = ("Pour " + d.pour + " : " + texte).slice(0, 200); });
    } else if (b.mode === "absence_ng") {
      // Un jeune Next Gen (ou sa famille) signale une absence : la direction est prévenue tout de suite
      const { data: abs } = await admin.from("nextgen_absences").select("id, jour, motif, cree_par, nextgen(grade, libelle, personne_id, personnes(prenom, nom, foyer_id), groupes(nom))").eq("id", b.absence_id).maybeSingle();
      const ng = abs?.nextgen as unknown as { libelle: string | null; personne_id: string; personnes: { prenom: string; nom: string; foyer_id: string | null }; groupes: { nom: string } | null } | null;
      if (!abs || !ng || abs.cree_par !== u.user.id) return json({ erreur: "absence introuvable" }, 404);
      const jour = new Date(abs.jour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
      titre = "Absence Next Gen : " + ng.personnes.prenom + " " + ng.personnes.nom.charAt(0) + ".";
      texte = (jour + " · " + (ng.libelle || (ng.groupes ? ng.groupes.nom.replace(/^.*?·\s*/, "") : "")) + (abs.motif ? " · " + abs.motif : "")).slice(0, 200);
      url = "/app/gestion/#/nextgen";
      users = await direction();
    } else if (b.mode === "resultat_double" || b.mode === "resultat_valide") {
      // Double interne : résultat saisi (la direction est prévenue pour valider) ou validé (les joueurs du match sont prévenus)
      if (!cronResultat) return json({ erreur: "non autorisé" }, 403);
      const { data: r } = await admin.from("double_resultats").select("*").eq("id", b.resultat_id).maybeSingle();
      if (!r) return json({ erreur: "résultat introuvable" }, 404);
      if (r.statut !== (b.mode === "resultat_double" ? "en attente" : "validé")) return json({ envoyes: 0, appareils: 0 });
      const { data: eqs } = await admin.from("double_equipes").select("id, joueur1, joueur2, personne1, personne2").in("id", [r.gagnant, r.perdant]);
      const eq = (id: string) => (eqs || []).find((x) => x.id === id);
      const nomEq = (id: string) => { const e = eq(id); return e ? e.joueur1 + (e.joueur2 ? " / " + e.joueur2 : "") : "?"; };
      const score = r.forfait ? "par forfait" : (r.score || "");
      if (b.mode === "resultat_double") {
        titre = "Résultat à valider · Double interne";
        texte = ((r.categorie || "") + (r.poule ? " poule " + r.poule : "") + " · " + nomEq(r.gagnant) + " bat " + nomEq(r.perdant) + " " + score + (r.saisi_nom ? " · saisi par " + r.saisi_nom : "")).slice(0, 200);
        url = "/app/gestion/#/double";
        b.tag = "double-resultats";
        users = await direction();
      } else {
        titre = "Match validé ✅ · Double interne";
        url = "/app/#/double";
        const comptes = async (id: string) => {
          const e = eq(id);
          const pids = e ? [e.personne1, e.personne2].filter(Boolean) : [];
          return pids.length ? (((await admin.rpc("comptes_concernes", { pids })).data || []) as { user_id: string; pour: string | null }[]) : [];
        };
        const gagnants = await comptes(r.gagnant), perdants = await comptes(r.perdant);
        const txtG = ("🎉 Victoire contre " + nomEq(r.perdant) + " " + score + " · classement mis à jour").slice(0, 200);
        const txtP = ("Match pris en compte : défaite contre " + nomEq(r.gagnant) + " " + score + " · classement mis à jour").slice(0, 200);
        texte = txtG;
        const ajouter = (cs: { user_id: string; pour: string | null }[], t: string) => cs.forEach((x) => {
          if (perso[x.user_id]) return;
          users.push(x.user_id);
          perso[x.user_id] = (x.pour ? "Pour " + x.pour + " : " + t : t).slice(0, 200);
        });
        ajouter(gagnants, txtG);
        ajouter(perdants, txtP);
        b.tag = "double-valide-" + r.id;
      }
    } else if (b.mode === "resa_double") {
      // Réservation d'un terrain pour un match du double interne
      const { data: r } = await admin.from("double_reservations").select("*").eq("id", b.reservation_id).maybeSingle();
      if (!r) return json({ erreur: "réservation introuvable" }, 404);
      const { data: eqs } = await admin.from("double_equipes").select("id, joueur1, joueur2, personne1, personne2, categorie, poule").in("id", [r.equipe_a, r.equipe_b]);
      const nomEq = (id: string) => { const e = (eqs || []).find((x) => x.id === id); return e ? e.joueur1 + (e.joueur2 ? " / " + e.joueur2 : "") : "?"; };
      const quand = new Date(r.jour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" });
      const h = String(r.heure).slice(0, 5).split(":"), hd = +h[0], md = h[1];
      const creneau = quand + " · " + hd + "h" + (md !== "00" ? md : "") + "–" + (hd + 2) + "h" + (md !== "00" ? md : "") + " · " + r.terrain;
      const match = nomEq(r.equipe_a) + " contre " + nomEq(r.equipe_b);
      url = "/app/#/double";
      if (r.statut === "demande") {
        if (r.cree_par !== u.user.id) return json({ erreur: "non autorisé" }, 403);
        titre = "Demande de réservation · Double";
        texte = (creneau + " · " + match).slice(0, 200);
        url = "/app/gestion/#/double";
        users = ((await admin.from("responsabilites").select("user_id").in("role", ["direction", "accueil"]).is("groupe_id", null)).data || []).map((x) => x.user_id as string);
      } else {
        const { data: roles } = await admin.from("responsabilites").select("role").eq("user_id", u.user.id).is("groupe_id", null).in("role", ["direction", "accueil"]);
        if (!roles?.length) return json({ erreur: "réservé à l'équipe du club" }, 403);
        const pids = (eqs || []).flatMap((e) => [e.personne1, e.personne2]).filter(Boolean);
        const { data: cs } = pids.length ? await admin.rpc("comptes_concernes", { pids }) : { data: [] };
        users = ((cs || []) as { user_id: string }[]).map((x) => x.user_id);
        if (r.cree_par) users.push(r.cree_par);
        users = [...new Set(users)];
        if (r.statut === "confirmee") { titre = "Terrain réservé ✅ · Double"; texte = (creneau + " · " + match).slice(0, 200); }
        else if (r.statut === "refusee") { titre = "Réservation impossible · Double"; texte = (creneau + (r.motif ? " · " + r.motif : "") + " · Faites une nouvelle demande.").slice(0, 200); }
        else return json({ envoyes: 0, appareils: 0 });
      }
    } else {
      const { data: roles } = await admin.from("responsabilites").select("role").eq("user_id", u.user.id).is("groupe_id", null).in("role", ["direction", "bureau", "accueil"]);
      if (!roles?.length) return json({ erreur: "réservé à l'équipe du club" }, 403);
      if (b.mode === "mission") {
        // Nouvelle mission : le coach visé, ou tous les comptes coach
        const q = admin.from("comptes").select("user_id, nom_coach").not("nom_coach", "is", null);
        const { data: cs } = await q;
        users = (cs || []).filter((c) => !b.pour_nom || String(c.nom_coach).toLowerCase() === String(b.pour_nom).toLowerCase()).map((c) => c.user_id as string);
      } else {
        const groupes = Array.isArray(b.groupes) && b.groupes.length ? b.groupes : null;
        const evt = b.evenement_id || null;
        const { data: ids, error } = await admin.rpc("destinataires_notif", { groupes, evt });
        if (error) return json({ erreur: error.message }, 500);
        users = (ids || []).map((x: unknown) => (typeof x === "string" ? x : (x as Record<string, string>).destinataires_notif));
      }
    }
    if (!users.length) return json({ envoyes: 0, appareils: 0 });

    // Cloche de l'appli : la notification est gardée pour chaque compte, même sans notifications activées sur le téléphone
    const cleNotif = b.mode === "message" ? "msg:" + b.message_id : (b.mode === "questionnaire" || b.mode === "questionnaire_rappel") ? "q:" + b.questionnaire_id : b.mode === "resultat_double" ? "double:resultats" : null;
    await admin.rpc("notif_ajouter", { users: [...new Set(users)], p_titre: titre, p_texte: texte, p_url: url, p_cle: cleNotif, perso });

    const abos: { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }[] = [];
    for (let i = 0; i < users.length; i += 200) {
      const { data } = await admin.from("push_abonnements").select("id, user_id, endpoint, p256dh, auth").in("user_id", users.slice(i, i + 200));
      abos.push(...(data || []));
    }
    if (!abos.length) return json({ envoyes: 0, appareils: 0, comptes: users.length });

    const cle = async (c: string) => (await admin.rpc("reglage_prive", { c })).data as string;
    webpush.setVapidDetails(await cle("vapid_sujet"), await cle("vapid_public"), await cle("vapid_prive"));
    const corps = (uid: string) => JSON.stringify({ title: persoTitre[uid] || titre, body: persoTitre[uid] ? texte : perso[uid] || texte, url, tag: b.tag || undefined });
    let envoyes = 0;
    await Promise.all(abos.map(async (a) => {
      try {
        await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, corps(a.user_id), { TTL: 60 * 60 * 24, urgency: "high" });
        envoyes++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_abonnements").delete().eq("id", a.id);
      }
    }));
    return json({ envoyes, appareils: abos.length, comptes: users.length });
  } catch (e) {
    return json({ erreur: String((e as Error).message || e) }, 500);
  }
});
