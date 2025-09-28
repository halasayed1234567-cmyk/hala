// نظام النسخ الاحتياطية الآمن للبيانات مع Object Storage
import { ObjectStorageService } from './objectStorage';
import { storage, licenseStorage } from './storage';
import { format } from 'date-fns';
import * as fs from 'fs';
import * as path from 'path';

export interface BackupData {
  timestamp: string;
  version: string;
  tables: {
    employees: any[];
    customers: any[];
    licenses: any[];
    licenseTypes: any[];
    users: any[];
  };
  statistics: {
    totalProducts: number;
    totalSales: number;
    totalRevenue: number;
    totalPurchases: number;
    backupDate: string;
  };
}

export interface BackupMetadata {
  id: string;
  fileName: string;
  created: Date;
  size: number;
  type: 'manual' | 'automatic';
  description?: string;
}

export class BackupService {
  private objectStorage: ObjectStorageService;

  constructor() {
    this.objectStorage = new ObjectStorageService();
  }

  // إنشاء نسخة احتياطية كاملة للبيانات
  async createFullBackup(type: 'manual' | 'automatic' = 'manual', description?: string): Promise<BackupMetadata> {
    try {
      // جمع جميع البيانات من قاعدة البيانات
      const [
        employees,
        customers,
        licenses,
        licenseTypes,
        users
      ] = await Promise.all([
        licenseStorage.getAllEmployees(),
        licenseStorage.getAllCustomers(),
        licenseStorage.getAllLicenses(),
        licenseStorage.getAllLicenseTypes(),
        storage.getAllUsers()
      ]);

      // حساب الإحصائيات
      const statistics = {
        totalProducts: 0, // سيتم إضافته لاحقاً
        totalSales: 0, // سيتم إضافته لاحقاً
        totalRevenue: 0, // سيتم إضافته لاحقاً
        totalPurchases: 0, // سيتم إضافته لاحقاً
        backupDate: new Date().toISOString()
      };

      // إنشاء بيانات النسخة الاحتياطية
      const backupData: BackupData = {
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        tables: {
          employees,
          customers,
          licenses,
          licenseTypes,
          users
        },
        statistics
      };

      // تحويل البيانات إلى JSON
      const jsonData = JSON.stringify(backupData, null, 2);
      const buffer = Buffer.from(jsonData, 'utf8');

      // إنشاء اسم الملف
      const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
      const fileName = `pos_backup_${timestamp}.json`;

          // رفع النسخة الاحتياطية إلى Object Storage أو حفظها محلياً
      try {
        await this.objectStorage.uploadBackupFile(fileName, buffer);
        console.log(`✅ تم حفظ النسخة الاحتياطية في Object Storage: ${fileName}`);
      } catch (error) {
        // في حالة عدم توفر Object Storage، احفظ النسخة محلياً
        const backupDir = path.join(process.cwd(), 'backups');
        
        // إنشاء مجلد النسخ الاحتياطية إذا لم يكن موجوداً
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }
        
        const filePath = path.join(backupDir, fileName);
        fs.writeFileSync(filePath, buffer);
        console.log(`⚠️  Object Storage غير متاح. تم حفظ النسخة محلياً: ${filePath}`);
      }

      // إرجاع metadata
      return {
        id: timestamp,
        fileName,
        created: new Date(),
        size: buffer.length,
        type,
        description
      };

    } catch (error) {
      console.error('Error creating backup:', error);
      throw new Error('فشل في إنشاء النسخة الاحتياطية');
    }
  }

  // الحصول على قائمة النسخ الاحتياطية
  async listBackups(): Promise<BackupMetadata[]> {
    try {
      // أولاً جرب Object Storage
      try {
        const files = await this.objectStorage.listBackupFiles();
        
        return files.map(file => ({
          id: file.name.replace('.json', '').replace('pos_backup_', ''),
          fileName: file.name,
          created: file.created,
          size: file.size,
          type: (file.name.includes('auto_') ? 'automatic' : 'manual') as 'manual' | 'automatic',
          description: file.name.includes('auto_') ? 'نسخة احتياطية تلقائية' : 'نسخة احتياطية يدوية'
        })).sort((a, b) => b.created.getTime() - a.created.getTime());
      } catch (objectStorageError) {
        // في حالة عدم توفر Object Storage، ابحث في النسخ المحلية
        const backupDir = path.join(process.cwd(), 'backups');
        
        if (!fs.existsSync(backupDir)) {
          return []; // لا توجد نسخ احتياطية
        }
        
        const files = fs.readdirSync(backupDir)
          .filter((file: string) => file.endsWith('.json') && file.startsWith('pos_backup_'))
          .map((file: string) => {
            const filePath = path.join(backupDir, file);
            const stats = fs.statSync(filePath);
            return {
              id: file.replace('.json', '').replace('pos_backup_', ''),
              fileName: file,
              created: stats.birthtime || stats.mtime,
              size: stats.size,
              type: (file.includes('auto_') ? 'automatic' : 'manual') as 'manual' | 'automatic',
              description: file.includes('auto_') ? 'نسخة احتياطية تلقائية (محلية)' : 'نسخة احتياطية يدوية (محلية)'
            };
          })
          .sort((a, b) => b.created.getTime() - a.created.getTime());
        
        return files;
      }
      
    } catch (error) {
      console.error('Error listing backups:', error);
      throw new Error('فشل في الحصول على قائمة النسخ الاحتياطية');
    }
  }

  // استعادة النسخة الاحتياطية
  async restoreBackup(fileName: string): Promise<void> {
    try {
      // هذه الوظيفة تحتاج تطبيق حذر جداً
      // سنتركها للمستقبل لأنها تحتاج موافقة المستخدم الصريحة
      throw new Error('استعادة النسخ الاحتياطية غير متاحة حالياً. يرجى التواصل مع الدعم الفني.');
    } catch (error) {
      console.error('Error restoring backup:', error);
      throw error;
    }
  }

  // حذف نسخة احتياطية
  async deleteBackup(fileName: string): Promise<void> {
    try {
      // في الوقت الحالي، نترك هذه الوظيفة للإدارة اليدوية عبر Object Storage UI
      throw new Error('حذف النسخ الاحتياطية يتم عبر لوحة إدارة Object Storage');
    } catch (error) {
      console.error('Error deleting backup:', error);
      throw error;
    }
  }

  // تنزيل نسخة احتياطية
  async downloadBackup(fileName: string): Promise<Buffer> {
    try {
      const objectPath = `/objects/backups/${fileName}`;
      const file = await this.objectStorage.getObjectEntityFile(objectPath);
      
      return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        const stream = file.createReadStream();
        
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', (error) => reject(error));
      });
      
    } catch (error) {
      console.error('Error downloading backup:', error);
      throw new Error('فشل في تنزيل النسخة الاحتياطية');
    }
  }

  // جدولة النسخ الاحتياطية التلقائية
  async scheduleAutomaticBackups(): Promise<void> {
    // إنشاء نسخة احتياطية تلقائية كل 24 ساعة
    setInterval(async () => {
      try {
        await this.createFullBackup('automatic', 'نسخة احتياطية تلقائية يومية');
        console.log('تم إنشاء نسخة احتياطية تلقائية بنجاح');
      } catch (error) {
        console.error('فشل في إنشاء النسخة الاحتياطية التلقائية:', error);
      }
    }, 24 * 60 * 60 * 1000); // 24 ساعة

    // إنشاء نسخة احتياطية أولية
    try {
      await this.createFullBackup('automatic', 'نسخة احتياطية تلقائية - البداية');
      console.log('تم إنشاء النسخة الاحتياطية الأولية');
    } catch (error) {
      console.error('فشل في إنشاء النسخة الاحتياطية الأولية:', error);
    }
  }
}