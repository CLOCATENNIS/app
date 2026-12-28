-- Souvenirs : la demande d'accès est possible sur tous les dossiers et sous-dossiers réservés à des groupes (demande de Dorian du 28/12/2026).
-- L'option par dossier reste, mais cochée au départ : on la décoche pour cacher complètement un dossier.
-- Complète souvenirs-demandes.sql.
alter table public.souvenirs_dossiers alter column demande_acces set default true;
update public.souvenirs_dossiers set demande_acces = true where not demande_acces;

-- Lien direct vers un sous-dossier rangé dans un dossier fermé : renvoie le dossier sur lequel demander l'accès
-- (le dossier lui-même, sinon le premier dossier au-dessus qui accepte les demandes ; rien si aucun)
create or replace function public.souv_verrou(p_dossier uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare cur uuid := p_dossier; n int := 0;
begin
  if auth.uid() is null then return null; end if;
  while cur is not null and n < 20 loop
    if prive.souv_demandable(cur) then return cur; end if;
    n := n + 1;
    select s.parent_id into cur from public.souvenirs_dossiers s where s.id = cur;
  end loop;
  return null;
end $$;
revoke execute on function public.souv_verrou(uuid) from public, anon;
grant execute on function public.souv_verrou(uuid) to authenticated;
