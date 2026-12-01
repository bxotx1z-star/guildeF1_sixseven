# F1 Guide

เว็บ Next.js ภาษาไทยสำหรับคนเริ่มดู Formula 1 มีหน้ารายชื่อนักขับและทีม หน้าเบสิค F1 และหน้าสำรวจพวงมาลัย Mercedes W11 แบบ 3D

## รันในเครื่อง

```sh
npm ci
npm run dev
```

เปิด [เว็บในเครื่อง](http://localhost:3000) หรือใช้พอร์ตที่ Next.js แสดงในเทอร์มินัล ใช้ `npm run build` เมื่อต้องการตรวจ production build

## สาขา Git

- `main` เก็บเวอร์ชันที่ทดสอบแล้วและพร้อมใช้งาน
- `develop` รวมงานของทีมเพื่อทดสอบก่อนนำขึ้น `main`
- `feature/<ชื่อฟีเจอร์>` แตกจาก `develop` และเปิด pull request กลับเข้า `develop` เมื่อพร้อมให้ทีมทดสอบ

## ไฟล์สื่อสำหรับรันในเครื่อง

ใช้ไฟล์ที่มีสิทธิ์ใช้งานและวางตามเส้นทางด้านล่างก่อนรันเว็บหรือ build ข้อมูลข้อความและรายการคำอธิบายปุ่มยังอ่านได้โดยไม่มีไฟล์สื่อ

- รูปนักขับใน `public/drivers/<id>.webp` รหัส `id` อยู่ใน `app/season.ts`
- รูปรถใน `public/cars/<team-id>.webp` รหัสทีมอยู่ในไฟล์เดียวกัน หน้าเบสิค F1 ใช้ `redbullracing.webp`
- โมเดลพวงมาลัยใน `public/models/f1_steering_wheel_w11.glb`

ไฟล์สื่อเหล่านี้เก็บในเครื่องตามเงื่อนไขของแหล่งที่มา [เงื่อนไข Formula 1](https://www.formula1.com/en/information/legal-notices.7egvZU48hzrypubGBNcQKt) [สัญญาอนุญาต Sketchfab](https://sketchfab.com/licenses)
