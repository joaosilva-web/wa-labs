-- ============================================================
-- Wa Labs — Briefings
-- Migration 0001
-- ============================================================

-- ─── Extensões ────────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── Tabela: admins ───────────────────────────────────────────────────────────
create table admins (
  email text primary key
);

-- ─── Tabela: forms ────────────────────────────────────────────────────────────
create table forms (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null
                check (slug ~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$'),
  title       text not null,
  client_name text,
  source_text text not null,
  schema      jsonb not null,
  status      text not null
                default 'rascunho'
                check (status in ('rascunho','publicado','encerrado')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- trigger: atualiza updated_at automaticamente
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger forms_updated_at
  before update on forms
  for each row execute procedure set_updated_at();

-- ─── Tabela: submissions ──────────────────────────────────────────────────────
create table submissions (
  id              uuid primary key default gen_random_uuid(),
  form_id         uuid not null references forms(id) on delete cascade,
  schema_snapshot jsonb not null,  -- cópia do schema no momento do envio
  answers         jsonb not null,
  status          text not null
                    default 'nova'
                    check (status in ('nova','em_analise','virou_projeto','arquivada')),
  notes           text,
  consent_at      timestamptz not null,
  created_at      timestamptz not null default now()
);

-- trigger: preenche schema_snapshot a partir do forms.schema ignorando o que o cliente mandar
create or replace function fill_schema_snapshot()
returns trigger language plpgsql security definer as $$
declare
  v_schema jsonb;
  v_status text;
begin
  select schema, status into v_schema, v_status
  from forms
  where id = new.form_id;

  if v_status <> 'publicado' then
    raise exception 'Formulário não está publicado.';
  end if;

  new.schema_snapshot = v_schema;
  return new;
end;
$$;

create trigger submissions_fill_snapshot
  before insert on submissions
  for each row execute procedure fill_schema_snapshot();

-- ─── Anti-spam via started_at ─────────────────────────────────────────────────
-- O cliente envia started_at junto com answers (campo dentro do jsonb).
-- O trigger verifica se passou pelo menos 5 segundos.
create or replace function check_submission_timing()
returns trigger language plpgsql as $$
declare
  v_started_at timestamptz;
begin
  v_started_at := (new.answers->>'_started_at')::timestamptz;
  if v_started_at is null then
    raise exception 'Campo _started_at ausente.';
  end if;
  if extract(epoch from (now() - v_started_at)) < 5 then
    raise exception 'Envio muito rápido. Aguarde pelo menos 5 segundos.';
  end if;
  return new;
end;
$$;

create trigger submissions_check_timing
  before insert on submissions
  for each row execute procedure check_submission_timing();

-- ─── RLS ──────────────────────────────────────────────────────────────────────
alter table admins     enable row level security;
alter table forms      enable row level security;
alter table submissions enable row level security;

-- helper: verifica se o JWT pertence a um admin
create or replace function is_admin()
returns boolean language sql security definer as $$
  select exists (
    select 1 from admins
    where email = auth.jwt()->>'email'
  );
$$;

-- admins: só admin lê/escreve
create policy "admin full access on admins"
  on admins for all
  using (is_admin())
  with check (is_admin());

-- forms: admin full access; anônimo sem acesso direto
create policy "admin full access on forms"
  on forms for all
  using (is_admin())
  with check (is_admin());

-- submissions: admin full access
create policy "admin full access on submissions"
  on submissions for all
  using (is_admin())
  with check (is_admin());

-- anônimo pode inserir submission somente se o formulário está publicado
-- (a lógica fica no trigger fill_schema_snapshot; a policy deixa o insert passar)
create policy "anon can insert published submission"
  on submissions for insert
  to anon
  with check (
    exists (
      select 1 from forms
      where id = form_id
        and status = 'publicado'
    )
  );

-- ─── RPC pública: get_published_form ─────────────────────────────────────────
-- Retorna id, title, schema de um formulário publicado.
-- security definer: contorna RLS para a leitura controlada.
create or replace function get_published_form(p_slug text)
returns table (id uuid, title text, schema jsonb)
language sql security definer as $$
  select f.id, f.title, f.schema
  from forms f
  where f.slug = p_slug
    and f.status = 'publicado';
$$;

-- ─── Storage: bucket briefing-uploads ────────────────────────────────────────
-- Executar no SQL Editor do Supabase (ou via CLI):
--
-- insert into storage.buckets (id, name, public)
-- values ('briefing-uploads', 'briefing-uploads', false);
--
-- Policies de storage (executar separadamente, pois usam a API de storage):
--
-- Policy: anon pode fazer upload em <form_id>/<uuid>/<arquivo>
--         somente para formulários publicados, max 15 MB,
--         apenas imagens, PDF e vídeo curto.
--
-- create policy "anon upload to published form"
--   on storage.objects for insert
--   to anon
--   with check (
--     bucket_id = 'briefing-uploads'
--     and (storage.foldername(name))[1] in (
--       select id::text from forms where status = 'publicado'
--     )
--     and octet_length(encode(metadata::text::bytea,'hex')) / 2 < 15728640  -- 15 MB
--     and lower(storage.extension(name)) in (
--       'jpg','jpeg','png','gif','webp','pdf','mp4','mov','avi'
--     )
--   );
--
-- create policy "admin read briefing-uploads"
--   on storage.objects for select
--   using (bucket_id = 'briefing-uploads' and is_admin());
