
begin;

-- 1. PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  category text,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'archived')),
  cover_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. PRODUCT PRICES
create table public.product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null
    references public.products(id) on delete restrict,
  currency text not null
    check (currency ~ '^[A-Z]{3}$'),
  amount_minor bigint not null check (amount_minor > 0),
  compare_at_minor bigint
    check (compare_at_minor is null or compare_at_minor >= amount_minor),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, currency)
);

-- 3. PRODUCT FILES
create table public.product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null
    references public.products(id) on delete restrict,
  storage_path text not null unique,
  file_name text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index one_primary_file_per_product
on public.product_files(product_id)
where is_primary = true;

-- 4. CUSTOMERS
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  first_name text,
  last_name text,
  phone text,
  country_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index customers_email_unique
on public.customers(lower(email));

-- 5. ORDERS
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customers(id) on delete restrict,
  customer_email text not null,
  customer_name text,
  customer_phone text,
  country_code text,
  currency text not null
    check (currency ~ '^[A-Z]{3}$'),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0
    check (discount_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  status text not null default 'pending'
    check (status in (
      'pending', 'paid', 'failed', 'cancelled',
      'partially_refunded', 'refunded'
    )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. ORDER ITEMS
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null
    references public.orders(id) on delete restrict,
  product_id uuid not null
    references public.products(id) on delete restrict,
  product_title text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_amount_minor bigint not null check (unit_amount_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  created_at timestamptz not null default now()
);

-- 7. PAYMENT ATTEMPTS
create table public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null
    references public.orders(id) on delete restrict,
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null
    check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'created'
    check (status in (
      'created', 'authorized', 'captured',
      'failed', 'refunded'
    )),
  signature_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. WEBHOOK EVENTS
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  provider_event_id text not null,
  event_type text not null,
  payload jsonb not null,
  processing_status text not null default 'received'
    check (processing_status in (
      'received', 'processing', 'processed', 'failed'
    )),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

-- 9. DOWNLOAD GRANTS
create table public.download_grants (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null
    references public.order_items(id) on delete restrict,
  token_hash text not null unique,
  expires_at timestamptz not null,
  max_downloads integer not null default 5
    check (max_downloads > 0),
  download_count integer not null default 0
    check (download_count >= 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- INDEXES
create index product_prices_product_idx
on public.product_prices(product_id);

create index product_files_product_idx
on public.product_files(product_id);

create index orders_customer_idx
on public.orders(customer_id);

create index orders_status_created_idx
on public.orders(status, created_at desc);

create index order_items_order_idx
on public.order_items(order_id);

create index payment_attempts_order_idx
on public.payment_attempts(order_id);

create index webhook_events_status_idx
on public.webhook_events(processing_status);

create index download_grants_expiry_idx
on public.download_grants(expires_at);

-- UPDATED AT FUNCTION
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create trigger customers_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

create trigger orders_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create trigger payment_attempts_updated_at
before update on public.payment_attempts
for each row execute function public.set_updated_at();

-- ENABLE RLS ON EVERY COMMERCE TABLE
alter table public.products enable row level security;
alter table public.product_prices enable row level security;
alter table public.product_files enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.webhook_events enable row level security;
alter table public.download_grants enable row level security;

-- NO DIRECT CUSTOMER/BROWSER ACCESS.
-- Backend uses the server-only Supabase secret key.
revoke all on table
  public.products,
  public.product_prices,
  public.product_files,
  public.customers,
  public.orders,
  public.order_items,
  public.payment_attempts,
  public.webhook_events,
  public.download_grants
from anon, authenticated;

grant all on table
  public.products,
  public.product_prices,
  public.product_files,
  public.customers,
  public.orders,
  public.order_items,
  public.payment_attempts,
  public.webhook_events,
  public.download_grants
to service_role;

-- PRIVATE DIGITAL PRODUCT STORAGE
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit
)
values (
  'digital-products',
  'digital-products',
  false,
  52428800
)
on conflict (id) do nothing;

commit;
