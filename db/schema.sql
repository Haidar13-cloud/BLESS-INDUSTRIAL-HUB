PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 sku TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 category TEXT NOT NULL,
 brand TEXT NOT NULL DEFAULT 'BLESS Selection',
 description TEXT NOT NULL DEFAULT '',
 specifications TEXT NOT NULL DEFAULT '',
 price INTEGER NOT NULL CHECK(price >= 0),
 stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
 fulfillment TEXT NOT NULL DEFAULT 'ready' CHECK(fulfillment IN ('ready','indent')),
 lead_days INTEGER NOT NULL DEFAULT 0,
 min_stock INTEGER NOT NULL DEFAULT 5,
 weight_grams INTEGER NOT NULL DEFAULT 500,
 moq INTEGER NOT NULL DEFAULT 1,
 bulk_min INTEGER NOT NULL DEFAULT 0,
 bulk_price INTEGER NOT NULL DEFAULT 0,
 image TEXT NOT NULL,
 featured INTEGER NOT NULL DEFAULT 0,
 active INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS admins (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 full_name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS customers (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 google_sub TEXT NOT NULL UNIQUE,
 email TEXT NOT NULL COLLATE NOCASE,
 name TEXT NOT NULL,
 avatar TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS customer_passwords (
 customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
 password_hash TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY,
 actor_type TEXT NOT NULL CHECK(actor_type IN ('admin','customer')),
 actor_id INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 code TEXT NOT NULL UNIQUE,
 customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
 buyer_name TEXT NOT NULL,
 email TEXT NOT NULL COLLATE NOCASE,
 phone TEXT NOT NULL,
 company TEXT,
 address TEXT NOT NULL,
 notes TEXT,
 subtotal INTEGER NOT NULL,
 shipping INTEGER NOT NULL DEFAULT 0,
 total INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','processing','shipped','completed','cancelled')),
 payment_method TEXT NOT NULL DEFAULT 'transfer',
 payment_status TEXT NOT NULL DEFAULT 'unpaid',
 shipping_method TEXT NOT NULL DEFAULT 'regular',
 shipping_status TEXT NOT NULL DEFAULT 'pending',
 shipping_courier TEXT NOT NULL DEFAULT '',
 tracking_number TEXT NOT NULL DEFAULT '',
 shipping_quote_status TEXT NOT NULL DEFAULT 'pending',
 paid_at TEXT,
 payment_deadline TEXT,
 stock_allocated INTEGER NOT NULL DEFAULT 0,
 rfq_id INTEGER REFERENCES rfqs(id),
 buyer_po TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
 product_id INTEGER REFERENCES products(id),
 sku TEXT NOT NULL,
 product_name TEXT NOT NULL,
 qty INTEGER NOT NULL CHECK(qty>0),
 unit_price INTEGER NOT NULL CHECK(unit_price>=0),
 line_total INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS stock_movements (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 product_id INTEGER NOT NULL REFERENCES products(id),
 order_id INTEGER REFERENCES orders(id),
 delta INTEGER NOT NULL,
 action TEXT NOT NULL,
 notes TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rfqs (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 code TEXT NOT NULL UNIQUE,
 customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
 name TEXT NOT NULL,
 email TEXT NOT NULL COLLATE NOCASE,
 phone TEXT NOT NULL,
 company TEXT,
 title TEXT NOT NULL,
 category TEXT NOT NULL,
 specifications TEXT NOT NULL,
 quantity INTEGER NOT NULL CHECK(quantity>0),
 budget_min INTEGER,
 budget_max INTEGER,
 needed_by TEXT,
 notes TEXT,
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','review','quoted','revision','accepted','rejected')),
 design_revision INTEGER NOT NULL DEFAULT 1,
 service_type TEXT NOT NULL DEFAULT 'custom',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rfq_files (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 rfq_id INTEGER NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
 original_name TEXT NOT NULL,
 stored_name TEXT NOT NULL,
 mime TEXT NOT NULL,
 byte_size INTEGER NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rfq_quotes (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 rfq_id INTEGER NOT NULL REFERENCES rfqs(id),
 version INTEGER NOT NULL,
 amount INTEGER NOT NULL CHECK(amount >= 0),
 lead_days INTEGER NOT NULL CHECK(lead_days>0),
 notes TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','superseded','accepted','revision')),
 design_revision INTEGER NOT NULL DEFAULT 1,
 spec_snapshot TEXT NOT NULL DEFAULT '',
 expires_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(rfq_id,version)
);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
CREATE INDEX IF NOT EXISTS idx_rfqs_email ON rfqs(email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_rfqs_status ON rfqs(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

CREATE TABLE IF NOT EXISTS payment_submissions (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), amount INTEGER NOT NULL,
 reference TEXT NOT NULL DEFAULT '', stored_name TEXT, original_name TEXT,
 status TEXT NOT NULL DEFAULT 'submitted', note TEXT NOT NULL DEFAULT '',
 submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, reviewed_at TEXT,
 reviewed_by INTEGER REFERENCES admins(id)
);
CREATE TABLE IF NOT EXISTS shipments (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), method TEXT NOT NULL,
 courier TEXT, tracking_number TEXT, shipping_cost INTEGER NOT NULL DEFAULT 0,
 note TEXT NOT NULL DEFAULT '', shipped_at TEXT, delivered_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS refund_requests (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
 reason TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'requested',
 admin_note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 resolved_at TEXT, resolved_by INTEGER REFERENCES admins(id)
);
CREATE TABLE IF NOT EXISTS complaints (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
 kind TEXT NOT NULL, description TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
 admin_reply TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 resolved_at TEXT
);
CREATE TABLE IF NOT EXISTS complaint_messages (
 id INTEGER PRIMARY KEY,
 complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
 sender TEXT NOT NULL CHECK(sender IN ('admin','customer')),
 body TEXT NOT NULL,
 status_after TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_complaint_messages_complaint ON complaint_messages(complaint_id,id);
CREATE TABLE IF NOT EXISTS complaint_files (
 id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id),
 stored_name TEXT NOT NULL, original_name TEXT NOT NULL, byte_size INTEGER NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rfq_messages (
 id INTEGER PRIMARY KEY, rfq_id INTEGER NOT NULL REFERENCES rfqs(id),
 sender TEXT NOT NULL CHECK(sender IN ('admin','customer')),
 body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS design_approvals (
 id INTEGER PRIMARY KEY, rfq_id INTEGER NOT NULL UNIQUE REFERENCES rfqs(id),
 quote_id INTEGER NOT NULL REFERENCES rfq_quotes(id), design_revision INTEGER NOT NULL,
 spec_snapshot TEXT NOT NULL, buyer_email TEXT NOT NULL,
 approved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS suppliers (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS supplier_pos (
 id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
 order_id INTEGER REFERENCES orders(id), product_id INTEGER REFERENCES products(id),
 item_name TEXT NOT NULL, quantity INTEGER NOT NULL, unit_cost INTEGER NOT NULL DEFAULT 0,
 received_quantity INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'ordered',
 expected_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notifications (
 id INTEGER PRIMARY KEY, email TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL,
 event TEXT NOT NULL, ref_code TEXT NOT NULL, delivery_status TEXT NOT NULL DEFAULT 'queued',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, sent_at TEXT
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL,
 details TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS store_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS idx_payments_order ON payment_submissions(order_id);
CREATE INDEX IF NOT EXISTS idx_supplier_pos_order ON supplier_pos(order_id);
CREATE INDEX IF NOT EXISTS idx_notifications_email ON notifications(email);


-- Ulasan produk hanya berasal dari pembelian selesai dan diverifikasi.
-- Kode fulfillment lama 'indent' tetap dipakai agar database pengguna sebelumnya kompatibel.
CREATE TABLE IF NOT EXISTS product_reviews (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 product_id INTEGER NOT NULL REFERENCES products(id),
 order_item_id INTEGER NOT NULL UNIQUE REFERENCES order_items(id),
 customer_id INTEGER NOT NULL REFERENCES customers(id),
 rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
 review_text TEXT NOT NULL CHECK(length(review_text) BETWEEN 10 AND 1200),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','hidden')),
 moderated_by INTEGER REFERENCES admins(id),
 moderated_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON product_reviews(product_id,status);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON product_reviews(customer_id);

-- Profil pelanggan yang terautentikasi; tidak diperlukan untuk checkout tamu.
CREATE TABLE IF NOT EXISTS customer_preferences (
 customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
 company TEXT NOT NULL DEFAULT '',
 phone TEXT NOT NULL DEFAULT '',
 default_address TEXT NOT NULL DEFAULT '',
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
