# F1 Guide

เว็บ Next.js ภาษาไทยสำหรับคนเริ่มดู Formula 1 มีหน้ารายชื่อนักขับและทีม หน้าเบสิค F1 และหน้าสำรวจพวงมาลัย Mercedes W11 แบบ 3D

## รันในเครื่อง

```sh
npm ci
npm run dev
```

เปิด [เว็บในเครื่อง](http://localhost:3000) หรือใช้พอร์ตที่ Next.js แสดงในเทอร์มินัล ใช้ `npm run build` เมื่อต้องการตรวจ production build

หน้าแรกดึงผลกรังด์ปรีซ์ล่าสุดจากฝั่งเซิร์ฟเวอร์ผ่าน Jolpica F1 โดยไม่ต้องตั้ง API key เปิด `/?season=2025` เพื่อดูฤดูกาลอื่น เวลาแสดงตาม Asia/Bangkok และการ์ดยังแสดงชื่อได้เมื่อไม่มีไฟล์รูปในเครื่อง

ใช้ Node.js 24.x สำหรับ build และ `npm test` ตัวทดสอบใช้ผลตอบกลับจำลองและไม่เรียก Jolpica การรันเว็บต้องให้ Next.js runtime ออก HTTPS ไปยัง `api.jolpi.ca` ได้ [เงื่อนไข Jolpica F1](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md)

## Deploy บน Vercel

1. Push commit ที่มีแอป Next.js แล้ว Import repository ใน Vercel เลือก Framework Preset **Next.js** และ Root Directory เป็นราก repo ใช้คำสั่งติดตั้งและ build ตามค่าเริ่มต้นของ Vercel โปรเจกต์กำหนด Node.js 24.x ใน `package.json` และใช้ Jolpica แบบไม่ต้องมี environment variable หรือ API key
2. เปิด Preview จากสาขาที่มีการเปลี่ยนแปลงและทดสอบ `/`, `/?season=2025`, `/basics` และ `/basics/steering-wheel` ตั้ง Production Branch เป็นสาขาที่มีแอปและผ่านการตรวจแล้ว โดย workflow ของ repo ใช้ `main` สำหรับ Production และ `develop` สำหรับรวมงาน
3. หากต้องการรูปและโมเดล ให้จัดหาไฟล์ที่มีสิทธิ์ใช้ลงใน build input ตามรายการด้านล่าง Git Integration จะใช้ไฟล์ที่อยู่ใน commit ดังนั้นไฟล์สื่อ local ที่ถูก ignore จะไม่ติดไป หน้าแรกและหน้าคู่มือยังแสดงข้อความได้ ส่วนหน้าพวงมาลัยยังแสดงรายการปุ่มแม้ไม่มีโมเดล

Vercel ใช้แคชข้อมูลของ Next.js สำหรับผล Jolpica ที่ตรวจแล้ว โดย revalidate ทุก 15 นาทีเมื่อมีคำขอ ส่วน rate limiter และ in-flight dedup ยังอยู่ในแต่ละ process ตรวจ Runtime Logs ของ Preview ว่าดึงข้อมูลจริงและไม่มี HTTP 429 สะสมก่อนเปิด Production [Next.js บน Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Node.js บน Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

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
