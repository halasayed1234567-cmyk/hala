import { pgTable, serial, varchar, timestamp, text, boolean, integer, decimal, uuid, index, jsonb } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// جدول العملاء
export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  companyName: varchar('company_name', { length: 255 }).notNull(),
  contactPerson: varchar('contact_person', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  address: text('address'),
  country: varchar('country', { length: 100 }),
  city: varchar('city', { length: 100 }),
  registrationDate: timestamp('registration_date').defaultNow(),
  isActive: boolean('is_active').default(true),
  notes: text('notes'),
});

// جدول أنواع التراخيص
export const licenseTypes = pgTable('license_types', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  features: text('features'), // JSON string للمميزات
  maxDevices: integer('max_devices').default(1),
  validityDays: integer('validity_days').default(365),
  price: decimal('price', { precision: 10, scale: 2 }),
  currency: varchar('currency', { length: 3 }).default('LBP'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// جدول التراخيص
export const licenses = pgTable('licenses', {
  id: serial('id').primaryKey(),
  licenseKey: varchar('license_key', { length: 255 }).notNull().unique(),
  customerId: integer('customer_id').references(() => customers.id),
  licenseTypeId: integer('license_type_id').references(() => licenseTypes.id),
  issueDate: timestamp('issue_date').defaultNow(),
  expiryDate: timestamp('expiry_date').notNull(),
  isActive: boolean('is_active').default(true),
  isRevoked: boolean('is_revoked').default(false),
  maxActivations: integer('max_activations').default(1),
  currentActivations: integer('current_activations').default(0),
  lastActivationDate: timestamp('last_activation_date'),
  revokedDate: timestamp('revoked_date'),
  revokedReason: text('revoked_reason'),
  metadata: text('metadata'), // JSON string للبيانات الإضافية
  createdBy: varchar('created_by', { length: 255 }),
  notes: text('notes'),
});

// جدول تفعيلات التراخيص
export const licenseActivations = pgTable('license_activations', {
  id: serial('id').primaryKey(),
  licenseId: integer('license_id').references(() => licenses.id),
  deviceId: varchar('device_id', { length: 255 }).notNull(),
  deviceName: varchar('device_name', { length: 255 }),
  deviceFingerprint: text('device_fingerprint'),
  ipAddress: varchar('ip_address', { length: 45 }),
  activationDate: timestamp('activation_date').defaultNow(),
  lastHeartbeat: timestamp('last_heartbeat'),
  isActive: boolean('is_active').default(true),
  deactivationDate: timestamp('deactivation_date'),
  userAgent: text('user_agent'),
  osInfo: text('os_info'),
  hardwareInfo: text('hardware_info'),
});

// جدول استخدام التراخيص
export const licenseUsage = pgTable('license_usage', {
  id: serial('id').primaryKey(),
  licenseId: integer('license_id').references(() => licenses.id),
  activationId: integer('activation_id').references(() => licenseActivations.id),
  usageDate: timestamp('usage_date').defaultNow(),
  actionType: varchar('action_type', { length: 50 }), // login, feature_use, transaction, etc.
  featureUsed: varchar('feature_used', { length: 100 }),
  usageCount: integer('usage_count').default(1),
  sessionDuration: integer('session_duration'), // مدة الجلسة بالدقائق
  additionalData: text('additional_data'), // JSON string
});

// جدول دفعات التراخيص
export const licensePayments = pgTable('license_payments', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id').references(() => customers.id),
  licenseId: integer('license_id').references(() => licenses.id),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 3 }).default('LBP'),
  paymentMethod: varchar('payment_method', { length: 50 }), // cash, bank_transfer, credit_card
  paymentStatus: varchar('payment_status', { length: 20 }).default('pending'), // pending, completed, failed, refunded
  paymentDate: timestamp('payment_date'),
  transactionId: varchar('transaction_id', { length: 255 }),
  receiptNumber: varchar('receipt_number', { length: 100 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// جدول سجل العمليات
export const licenseAuditLog = pgTable('license_audit_log', {
  id: serial('id').primaryKey(),
  licenseId: integer('license_id').references(() => licenses.id),
  action: varchar('action', { length: 100 }).notNull(), // created, activated, deactivated, revoked, renewed
  performedBy: varchar('performed_by', { length: 255 }),
  timestamp: timestamp('timestamp').defaultNow(),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  oldValues: text('old_values'), // JSON string للقيم القديمة
  newValues: text('new_values'), // JSON string للقيم الجديدة
  notes: text('notes'),
});

// جدول الموظفين
export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(), // اسم الموظف كما يظهر
  username: varchar('username', { length: 100 }).notNull().unique(), // اسم المستخدم للدخول
  passwordHash: varchar('password_hash', { length: 255 }).notNull(), // كلمة المرور مشفرة
  isActive: boolean('is_active').default(true), // هل الموظف نشط
  createdAt: timestamp('created_at').defaultNow(), // تاريخ الإضافة
  createdBy: varchar('created_by', { length: 255 }), // من أضاف الموظف
  lastLoginAt: timestamp('last_login_at'), // آخر تسجيل دخول
  notes: text('notes'), // ملاحظات إضافية
});

// جدول الموردين/الشركات
export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(), // اسم الشركة المورده
  contactPerson: varchar('contact_person', { length: 255 }), // الشخص المسؤول
  email: varchar('email', { length: 255 }), // البريد الإلكتروني
  phone: varchar('phone', { length: 50 }), // رقم الهاتف
  address: text('address'), // العنوان الكامل
  city: varchar('city', { length: 100 }), // المدينة
  country: varchar('country', { length: 100 }), // البلد
  taxNumber: varchar('tax_number', { length: 100 }), // الرقم الضريبي
  paymentTerms: varchar('payment_terms', { length: 100 }), // شروط الدفع
  notes: text('notes'), // ملاحظات إضافية
  isActive: boolean('is_active').default(true), // هل المورد نشط
  createdAt: timestamp('created_at').defaultNow(), // تاريخ الإضافة
  createdBy: varchar('created_by', { length: 255 }), // من أضاف المورد
});

// جدول المنتجات
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  barcode: varchar('barcode', { length: 255 }).notNull().unique(), // الباركود
  name: varchar('name', { length: 255 }).notNull(), // اسم المنتج
  description: text('description'), // وصف المنتج
  categoryId: integer('category_id'), // فئة المنتج (للمستقبل)
  supplierId: integer('supplier_id').references(() => suppliers.id), // المورد الأساسي
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(), // سعر الوحدة
  salePrice: decimal('sale_price', { precision: 10, scale: 2 }).notNull(), // سعر البيع
  currentStock: integer('current_stock').default(0), // المخزون الحالي
  minStock: integer('min_stock').default(5), // الحد الأدنى للمخزون
  maxStock: integer('max_stock'), // الحد الأقصى للمخزون
  unit: varchar('unit', { length: 50 }).default('قطعة'), // وحدة القياس
  isActive: boolean('is_active').default(true), // هل المنتج نشط
  createdAt: timestamp('created_at').defaultNow(), // تاريخ الإضافة
  updatedAt: timestamp('updated_at').defaultNow(), // تاريخ آخر تحديث
  createdBy: varchar('created_by', { length: 255 }), // من أضاف المنتج
});

// جدول أوامر الشراء من الموردين
export const purchaseOrders = pgTable('purchase_orders', {
  id: serial('id').primaryKey(),
  orderNumber: varchar('order_number', { length: 100 }).notNull().unique(), // رقم أمر الشراء
  supplierId: integer('supplier_id').references(() => suppliers.id).notNull(), // المورد
  orderDate: timestamp('order_date').defaultNow(), // تاريخ الطلب
  expectedDelivery: timestamp('expected_delivery'), // تاريخ التسليم المتوقع
  actualDelivery: timestamp('actual_delivery'), // تاريخ التسليم الفعلي
  status: varchar('status', { length: 50 }).default('pending'), // pending, ordered, received, cancelled
  totalAmount: decimal('total_amount', { precision: 12, scale: 2 }), // إجمالي المبلغ
  paidAmount: decimal('paid_amount', { precision: 12, scale: 2 }).default('0'), // المبلغ المدفوع
  paymentStatus: varchar('payment_status', { length: 50 }).default('pending'), // pending, partial, paid
  paymentMethod: varchar('payment_method', { length: 50 }), // طريقة الدفع
  notes: text('notes'), // ملاحظات
  createdAt: timestamp('created_at').defaultNow(),
  createdBy: varchar('created_by', { length: 255 }),
});

// جدول عناصر أوامر الشراء
export const purchaseOrderItems = pgTable('purchase_order_items', {
  id: serial('id').primaryKey(),
  purchaseOrderId: integer('purchase_order_id').references(() => purchaseOrders.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(), // الكمية المطلوبة
  receivedQuantity: integer('received_quantity').default(0), // الكمية المستلمة
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(), // سعر الوحدة
  totalPrice: decimal('total_price', { precision: 12, scale: 2 }).notNull(), // السعر الإجمالي
  expiryDate: timestamp('expiry_date'), // تاريخ انتهاء الصلاحية
  batchNumber: varchar('batch_number', { length: 100 }), // رقم الدفعة
  notes: text('notes'), // ملاحظات
});

// جدول حركات المخزون
export const stockMovements = pgTable('stock_movements', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id).notNull(),
  movementType: varchar('movement_type', { length: 50 }).notNull(), // incoming, outgoing, adjustment, return
  quantity: integer('quantity').notNull(), // الكمية (موجبة للداخل، سالبة للخارج)
  previousStock: integer('previous_stock').notNull(), // المخزون السابق
  newStock: integer('new_stock').notNull(), // المخزون الجديد
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }), // سعر الوحدة
  reference: varchar('reference', { length: 255 }), // رقم المرجع (فاتورة، أمر شراء، إلخ)
  referenceType: varchar('reference_type', { length: 50 }), // sale, purchase, adjustment, return
  supplierId: integer('supplier_id').references(() => suppliers.id), // المورد (في حالة الشراء)
  movementDate: timestamp('movement_date').defaultNow(), // تاريخ الحركة
  notes: text('notes'), // ملاحظات
  createdAt: timestamp('created_at').defaultNow(),
  createdBy: varchar('created_by', { length: 255 }), // من سجل الحركة
});

// العلاقات بين الجداول
export const customersRelations = relations(customers, ({ many }) => ({
  licenses: many(licenses),
  payments: many(licensePayments),
}));

export const licenseTypesRelations = relations(licenseTypes, ({ many }) => ({
  licenses: many(licenses),
}));

export const licensesRelations = relations(licenses, ({ one, many }) => ({
  customer: one(customers, {
    fields: [licenses.customerId],
    references: [customers.id],
  }),
  licenseType: one(licenseTypes, {
    fields: [licenses.licenseTypeId],
    references: [licenseTypes.id],
  }),
  activations: many(licenseActivations),
  usageRecords: many(licenseUsage),
  payments: many(licensePayments),
  auditLogs: many(licenseAuditLog),
}));

export const licenseActivationsRelations = relations(licenseActivations, ({ one, many }) => ({
  license: one(licenses, {
    fields: [licenseActivations.licenseId],
    references: [licenses.id],
  }),
  usageRecords: many(licenseUsage),
}));

export const licenseUsageRelations = relations(licenseUsage, ({ one }) => ({
  license: one(licenses, {
    fields: [licenseUsage.licenseId],
    references: [licenses.id],
  }),
  activation: one(licenseActivations, {
    fields: [licenseUsage.activationId],
    references: [licenseActivations.id],
  }),
}));

export const licensePaymentsRelations = relations(licensePayments, ({ one }) => ({
  customer: one(customers, {
    fields: [licensePayments.customerId],
    references: [customers.id],
  }),
  license: one(licenses, {
    fields: [licensePayments.licenseId],
    references: [licenses.id],
  }),
}));

export const licenseAuditLogRelations = relations(licenseAuditLog, ({ one }) => ({
  license: one(licenses, {
    fields: [licenseAuditLog.licenseId],
    references: [licenses.id],
  }),
}));

// علاقات الموردين والمنتجات
export const suppliersRelations = relations(suppliers, ({ many }) => ({
  products: many(products),
  purchaseOrders: many(purchaseOrders),
  stockMovements: many(stockMovements),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [products.supplierId],
    references: [suppliers.id],
  }),
  stockMovements: many(stockMovements),
  purchaseOrderItems: many(purchaseOrderItems),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [purchaseOrders.supplierId],
    references: [suppliers.id],
  }),
  items: many(purchaseOrderItems),
}));

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  purchaseOrder: one(purchaseOrders, {
    fields: [purchaseOrderItems.purchaseOrderId],
    references: [purchaseOrders.id],
  }),
  product: one(products, {
    fields: [purchaseOrderItems.productId],
    references: [products.id],
  }),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  product: one(products, {
    fields: [stockMovements.productId],
    references: [products.id],
  }),
  supplier: one(suppliers, {
    fields: [stockMovements.supplierId],
    references: [suppliers.id],
  }),
}));

// أنواع TypeScript
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

export type LicenseType = typeof licenseTypes.$inferSelect;
export type InsertLicenseType = typeof licenseTypes.$inferInsert;

export type License = typeof licenses.$inferSelect;
export type InsertLicense = typeof licenses.$inferInsert;

export type LicenseActivation = typeof licenseActivations.$inferSelect;
export type InsertLicenseActivation = typeof licenseActivations.$inferInsert;

export type LicenseUsage = typeof licenseUsage.$inferSelect;
export type InsertLicenseUsage = typeof licenseUsage.$inferInsert;

export type LicensePayment = typeof licensePayments.$inferSelect;
export type InsertLicensePayment = typeof licensePayments.$inferInsert;

export type LicenseAuditLog = typeof licenseAuditLog.$inferSelect;
export type InsertLicenseAuditLog = typeof licenseAuditLog.$inferInsert;

export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = typeof employees.$inferInsert;

// أنواع الموردين والمنتجات
export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = typeof suppliers.$inferInsert;

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = typeof purchaseOrders.$inferInsert;

export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = typeof purchaseOrderItems.$inferInsert;

export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = typeof stockMovements.$inferInsert;

// ======================================
// جداول نظام المصادقة الآمن (Replit Auth)  
// ======================================

// جدول حفظ جلسات المستخدمين (مطلوب لـ Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// جدول المستخدمين المصدق عليهم (مطلوب لـ Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { length: 50 }).default('user'), // user, admin, employee
  permissions: jsonb("permissions"), // صلاحيات مخصصة
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// تحديد أنواع البيانات للجداول الجديدة
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;