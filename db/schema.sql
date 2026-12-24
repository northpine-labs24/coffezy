-- Coffezy database schema (PostgreSQL). Safe to run more than once.

create table if not exists users (
  id serial primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('admin','warehouse','sales')),
  active boolean not null default true,
  token_version int not null default 0,
  failed_logins int not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value jsonb not null
);

create table if not exists products (
  id serial primary key,
  slug text not null unique,
  name text not null,
  brand text not null default '',
  category text not null check (category in ('beans','ground','capsules','tea','machines','accessories')),
  description text not null default '',
  image text,
  bag_color text not null default '#6E3A2B',
  top_color text not null default '#3E1E16',
  badge text,
  retail_price numeric(10,2) not null default 0,
  stock int not null default 0,
  low_stock_at int not null default 10,
  active boolean not null default true,
  bundle2_discount numeric(5,2) not null default 0,
  bundle3_discount numeric(5,2) not null default 0,
  wholesale_enabled boolean not null default false,
  wholesale_min int not null default 6,
  wholesale_step int not null default 1,
  personal_offer_over int not null default 200,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists product_tiers (
  id serial primary key,
  product_id int not null references products(id) on delete cascade,
  min_qty int not null,
  price numeric(10,2) not null
);
create index if not exists product_tiers_product on product_tiers(product_id);

create table if not exists customers (
  id serial primary key,
  type text not null default 'retail' check (type in ('retail','business')),
  name text not null,
  email text not null,
  phone text,
  company text,
  eik text,
  eik_verified boolean not null default false,
  price_group text not null default 'Стандартни нива',
  newsletter boolean not null default false,
  has_account boolean not null default false,
  internal_note text,
  created_at timestamptz not null default now()
);
create unique index if not exists customers_email on customers (lower(email));

create table if not exists addresses (
  id serial primary key,
  customer_id int not null references customers(id) on delete cascade,
  kind text not null check (kind in ('econt_office','speedy_office','address')),
  city text not null default '',
  line text not null default '',
  used_count int not null default 1,
  last_used_at timestamptz not null default now(),
  unique (customer_id, kind, city, line)
);

create sequence if not exists order_number_seq start 2001;
create sequence if not exists request_number_seq start 1001;

create table if not exists wholesale_requests (
  id serial primary key,
  number int not null unique default nextval('request_number_seq'),
  token text not null unique,
  customer_id int not null references customers(id),
  status text not null default 'new' check (status in ('new','personal','sent','paid','expired','rejected')),
  company text not null,
  eik text not null,
  eik_valid boolean not null default false,
  contact_name text not null,
  phone text,
  email text not null,
  extra_discount numeric(5,2) not null default 0,
  valid_until date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists wholesale_items (
  id serial primary key,
  request_id int not null references wholesale_requests(id) on delete cascade,
  product_id int not null references products(id),
  qty int not null check (qty > 0)
);

create table if not exists orders (
  id serial primary key,
  number int not null unique default nextval('order_number_seq'),
  token text not null unique,
  customer_id int not null references customers(id),
  type text not null default 'retail' check (type in ('retail','wholesale')),
  status text not null default 'new' check (status in ('new','processing','shipped','delivered','returned','cancelled')),
  payment_method text not null check (payment_method in ('card','apple_pay','google_pay','cod','bank')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  delivery_method text not null check (delivery_method in ('econt_office','speedy_office','address')),
  delivery_city text not null default '',
  delivery_line text not null default '',
  recipient_name text not null,
  recipient_phone text,
  email text not null,
  customer_note text,
  invoice_requested boolean not null default false,
  invoice_company text,
  invoice_eik text,
  invoice_mol text,
  invoice_address text,
  subtotal numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  cod_fee numeric(10,2) not null default 0,
  vat numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  tracking_number text,
  wholesale_request_id int references wholesale_requests(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_customer on orders(customer_id);
create index if not exists orders_created on orders(created_at);

create table if not exists order_items (
  id serial primary key,
  order_id int not null references orders(id) on delete cascade,
  product_id int references products(id),
  name text not null,
  brand text not null default '',
  variant text,
  qty int not null,
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null
);

create table if not exists order_events (
  id serial primary key,
  order_id int not null references orders(id) on delete cascade,
  kind text not null check (kind in ('created','message','payment','email','note','status','shipment','reply')),
  text text not null default '',
  author text,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order on order_events(order_id);

create table if not exists request_events (
  id serial primary key,
  request_id int not null references wholesale_requests(id) on delete cascade,
  kind text not null,
  text text not null default '',
  author text,
  created_at timestamptz not null default now()
);

create table if not exists newsletter (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  hits int not null,
  resets_at timestamptz not null
);
