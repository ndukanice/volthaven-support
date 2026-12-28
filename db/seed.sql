-- Invented data. Dates are relative to now(), so "delivered 2 days ago" stays
-- true whenever the database is reset, and tests do not go stale.

insert into public.customers (full_name, email, state) values
  ('Ada Okafor',     'ada.okafor@example.com',     'Lagos'),
  ('Tunde Bakare',   'tunde.bakare@example.com',   'Oyo'),
  ('Zainab Musa',    'zainab.musa@example.com',    'Kano'),
  ('Chidi Nwosu',    'chidi.nwosu@example.com',    'Lagos'),
  ('Blessing Etim',  'blessing.etim@example.com',  'Rivers');

insert into public.products (sku, name, category, price_naira) values
  ('CHG-20W',  '20W USB-C charger',        'charger',     8500),
  ('CBL-C1M',  'USB-C cable, 1 metre',     'cable',       3500),
  ('PWB-10K',  '10,000mAh power bank',     'power_bank', 18000),
  ('EAR-AIR',  'Wireless earbuds',         'earbuds',    25000),
  ('SPK-MINI', 'Mini Bluetooth speaker',   'speaker',    22000),
  ('WCH-FIT',  'Fitness smartwatch',       'smartwatch', 45000);

insert into public.orders (order_number, customer_id, status, payment_method,
  delivery_fee_naira, placed_at, delivered_at)
select o.number, c.id, o.status, o.payment, o.fee,
       now() - o.placed, now() - o.delivered
from (values
  -- number,   email,                        status,             payment,           fee,  placed ago,         delivered ago
  ('VH-1001', 'ada.okafor@example.com',    'processing',       'card',            2000, interval '3 hours', null::interval),
  ('VH-1002', 'ada.okafor@example.com',    'delivered',        'bank_transfer',   2000, interval '4 days',  interval '2 days'),
  ('VH-1003', 'tunde.bakare@example.com',  'shipped',          'card',            4500, interval '2 days',  null),
  ('VH-1004', 'zainab.musa@example.com',   'delivered',        'card',            4500, interval '25 days', interval '20 days'),
  ('VH-1005', 'chidi.nwosu@example.com',   'out_for_delivery', 'pay_on_delivery', 2000, interval '1 day',   null),
  ('VH-1006', 'chidi.nwosu@example.com',   'cancelled',        'card',            2000, interval '10 days', null),
  ('VH-1007', 'blessing.etim@example.com', 'returned',         'bank_transfer',   4500, interval '30 days', interval '26 days'),
  ('VH-1008', 'blessing.etim@example.com', 'processing',       'card',               0, interval '1 day',   null)
) as o(number, email, status, payment, fee, placed, delivered)
join public.customers c on c.email = o.email;

insert into public.order_items (order_id, sku, quantity, unit_price_naira)
select o.id, p.sku, i.quantity, p.price_naira
from (values
  ('VH-1001', 'CHG-20W',  1), ('VH-1001', 'CBL-C1M', 2),
  ('VH-1002', 'EAR-AIR',  1),
  ('VH-1003', 'PWB-10K',  1),
  ('VH-1004', 'WCH-FIT',  1),
  ('VH-1005', 'SPK-MINI', 1),
  ('VH-1006', 'CBL-C1M',  1),
  ('VH-1007', 'SPK-MINI', 1),
  ('VH-1008', 'WCH-FIT',  2), ('VH-1008', 'PWB-10K', 1)
) as i(number, sku, quantity)
join public.orders o on o.order_number = i.number
join public.products p on p.sku = i.sku;
