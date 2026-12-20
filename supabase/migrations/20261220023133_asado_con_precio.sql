-- Cada cosa de la lista del asado puede tener su precio: se guarda como un gasto (lo pagó quien lo lleva)
-- y la lista queda unida a ese gasto. Si se borra el gasto, la cosa queda sin precio.
alter table shop_items add column if not exists expense_id uuid references expenses on delete set null;
create index if not exists shop_items_expense on shop_items (expense_id);
