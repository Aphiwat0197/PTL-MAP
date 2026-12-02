# แผนที่ 3 มิติ วิทยาลัยเทคนิคพัทลุง (Interactive 3D Campus Map)

เว็บแอปพลิเคชันแผนที่ 3 มิติแบบโต้ตอบได้ของวิทยาลัยเทคนิคพัทลุง สร้างด้วย React, TypeScript, Tailwind CSS และ Three.js รองรับการใช้งานทั้งบนคอมพิวเตอร์และโทรศัพท์มือถือ (Touch 360° / Pinch-to-Zoom)

## วิธีนำขึ้น GitHub และเปิดใช้งานลิงก์บนมือถือ (GitHub Pages)

1. กด **Download** โค้ดโปรเจกต์จาก Google AI Studio แล้วแตกไฟล์ (Unzip)
2. สร้าง Repository ใหม่บน [GitHub](https://github.com/new) (ตั้งเป็น Public)
3. อัปโหลดไฟล์ทั้งหมดขึ้น GitHub (สามารถอัปโหลดผ่านหน้าเว็บ GitHub หรือใช้คำสั่ง Git):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Phatthalung Technical College 3D Map"
   git branch -M main
   git remote add origin https://github.com/<ชื่อผู้ใช้ของคุณ>/<ชื่อ-repo>.git
   git push -u origin main
   ```
4. เปิดหน้า Repository บน GitHub แล้วไปที่ **Settings → Pages**
5. ตรง **Build and deployment → Source** เลือกเป็น **GitHub Actions**
6. รอประมาณ 1–2 นาที ระบบจะ Build อัตโนมัติ และจะได้ลิงก์ `https://<ชื่อผู้ใช้ของคุณ>.github.io/<ชื่อ-repo>/` ที่สามารถส่งให้ผู้อื่นเปิดบนมือถือได้ทันที

## การรันทดสอบบนเครื่อง (Local Development)

```bash
npm install
npm run dev
```

สร้างไฟล์พร้อมใช้งานจริง:

```bash
npm run build
```
