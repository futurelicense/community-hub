-- Mirror OyaDrop (external marketplace) orders into MyVila orders for unified history.

alter table public.orders
  add column if not exists source text not null default 'marketplace',
  add column if not exists external_order_id text,
  add column if not exists label text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

comment on column public.orders.source is 'Order origin: marketplace, oya_buy, oya_eat, oya_med, oya_wash, oya_glow';
comment on column public.orders.external_order_id is 'OyaDrop order / appointment id when source is external';
comment on column public.orders.label is 'Human-readable title shown in order history';
comment on column public.orders.metadata is 'External order snapshot (status, payment, vendor, etc.)';

create unique index if not exists orders_member_source_external_uidx
  on public.orders (member_id, source, external_order_id)
  where external_order_id is not null;
