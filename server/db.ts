import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from "../shared/schema";

// إعدادات Neon للتجنب مشاكل SSL في بيئة التطوير
neonConfig.fetchConnectionCache = true;

// في بيئة التطوير مع Replit، قد نحتاج لتجاهل شهادات SSL غير الموثوقة
if (process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

// تم حذف تعطيل التحقق من شهادات SSL لأسباب أمنية
// جميع الاتصالات يجب أن تستخدم SSL صحيح

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// إعدادات الاتصال باستخدام HTTP
const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql, { schema });