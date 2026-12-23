# F1 Guide • Roadmap

ฐาน 6746ecd บน develop มี .agents/ นอก Git ก่อนเริ่มงาน ไม่มีการเปลี่ยนไฟล์ที่ติดตาม
Next App Router 16, React 19, TypeScript 7, Three.js, COBE, Motion, CSS Modules
เส้นทางเดิม /, /basics, /basics/steering-wheel ใช้ breakpoints 359, 416, 576, 660, 700, 912 และ 1024 px
Jolpica ฝั่ง server มี timeout, cooldown, cache และ retry แต่ 403 ไม่ใช่ความผิดพลาดที่ควรยิงซ้ำทันที
Production หน้าแรก 200, RB22 และ W11 GLB 404 ตรงกับ .gitignore และ public ว่าง จึงไม่มีหลักฐานว่า CORS เป็นสาเหตุของไฟล์หาย
Skeleton เดิมใช้ id จริงทำให้ hash เลื่อนไปยัง section ชั่วคราว ตารางเดิมมี sticky column ที่กินพื้นที่มือถือ
WebGL2 เดิมต้องใช้ GLB เสมอ ไม่มีการทดสอบ Lighthouse ก่อนเริ่ม

## ลำดับงาน
1. สื่อและการกู้คืนเมื่อ API หรืออุปกรณ์ไม่พร้อม
2. โครงสร้างหน้าแรกและการนำทาง
3. ข้อมูลฤดูกาล ผลแข่งและโปรไฟล์
4. พวงมาลัย W11 ปี 2020
5. ผังรถปี 2026
6. ยาง สนามและเทเลเมทรี
7. SEO, accessibility, ประสิทธิภาพและ QA

## สถานะหลังทดสอบในเครื่อง

| Phase | สถานะ | ผลลัพธ์ |
|---|---|---|
| 1 | ผ่านการตรวจในเครื่อง มีข้อจำกัดภายนอก | รูป local ก่อน CDN และข้อความสำรอง, ไม่ยิง GLB ที่ไม่มี, Three.js แบบย่อจากพิกัดปุ่มเดิม, คำอธิบายเมื่อไม่มี WebGL2, ลองโหลดผลตามปีไทยเมื่อปฏิทินล้มเหลว, ปุ่มลองใหม่, ตารางเลื่อนแนวนอน |
| 2 | ผ่านการตรวจใน Chromium | ธีมดำแดงขาว, หน้าแรกและทางลัด, sticky header, เมนูมือถือ, breadcrumb, ลิงก์ข้ามหน้า, ปุ่มกลับด้านบน รองรับลดการเคลื่อนไหว |
| 3 | พัฒนาและตรวจในเครื่องแล้ว | Race Center, คะแนน, โปรไฟล์, Top 3 ใช้ Jolpica ไม่เปิดข้อมูลสด |
| 4–7 | ยังไม่เริ่ม | ตามลำดับงานข้างต้น |

## หลักฐานและข้อจำกัดของ Phase 1–2

- npm run lint (Oxlint เฉพาะ app), npm run typecheck, npm test และ npm run build ผ่านหลัง Phase 1 และ 2 ตรวจซ้ำรอบสุดท้าย 9 tests ผ่าน รวม 2 กรณีใหม่สำหรับ calendar ล้มเหลว, cooldown และผลต่างปี
- Node ในเครื่อง 26.13.1 ต่างจาก 24.x ที่ package.json ระบุ ไม่เปลี่ยน engines หรือ secrets
- Playwright Chromium headless กับ Next production build, เส้นทาง /, /basics และ /basics/steering-wheel ที่ 320, 360, 375, 390, 430, 768, 1024, 1440, 1920 px รวม 27 คู่ ตรวจกรอบหลัก การ์ด เมนู และปุ่ม ไม่มีล้นแนวนอนในกลุ่มที่ตรวจ พบ h1 หน้าเดียวละหนึ่ง ไม่พบ console error หรือปลายทางภายในเสียในการทดสอบ
- ทดสอบด้วยข้อมูลสำรอง Qatar 2026 เมื่อ API ตอบ 403 โหลดภาพหน้าแรกได้ 33 ภาพ และ RB22 ในหน้าเบสิคจาก media.formula1.com ภาพ CDN อาจถูกจำกัดหรือเปลี่ยน URL ควรยืนยันสิทธิ์ก่อนเปิดใช้จริง
- ทดสอบมือถือจำลอง 375 px เปิดเมนูด้วย Enter ปิดด้วย Escape ลิงก์จากเบสิคไป #drivers, #teams, #race-results ตรงกับ Dock ปุ่มกลับด้านบนทำงาน ทดสอบ retry จาก 403 ไปผลสำเร็จและฤดูกาลว่างด้วย HTTP fixture เฉพาะใน test process ไม่ใส่ข้อมูลจำลองในเว็บ
- พวงมาลัยบน WebGL2 ผ่าน SwiftShader แสดงแบบจำลองย่อ มี 25 จุด ทดสอบ focus ที่ LCD, Escape, หมุน และ reset กรณีปิด WebGL ตรวจรายการ 25 ปุ่มเปิดให้อ่านอัตโนมัติ และลูกโลกซ่อนเมื่อใช้ไม่ได้
- ยังไม่มี GLB ต้นฉบับ จึงไม่รับรองตำแหน่งเทียบโมเดลจริงหรือความแม่นยำของรูปทรง ขนาดจุดบนพวงมาลัยเดิมบางจุดต่ำกว่า 44px ต้องประเมินใน Phase 4
- API จริงจากเครื่องนี้ตอบ 403 ไม่สามารถยืนยันผลสดครบวงจรหรือระบุสาเหตุการปฏิเสธจากเซิร์ฟเวอร์ได้ ไม่มีการวัด Lighthouse, ตรวจอุปกรณ์ iOS/Android จริง หรือยืนยัน WCAG ทั้งระบบ ไม่ push หรือ deploy

## Phase 3 · Race Center & Data — 23 ธันวาคม 2026

เริ่มจาก develop ที่มีงาน Phase 1–2 ยังไม่ commit ไม่แตะ .agents/ ไม่มีการ push/deploy หรือเปลี่ยน secrets, engines และ dependencies ใน Phase 3

### โครงสร้างและหน้าจอ
- app/(data) เป็น route group สำหรับ /race-center, /standings, /drivers, /drivers/[driverId], /teams, /teams/[teamId] ใช้ layout, loading, _dashboard/controls, shared, ranking, profiles, directory และ panel.module.css ร่วมกัน
- app/page.tsx เพิ่ม Top 3 สองประเภทและทางลัดตามฤดูกาล ใช้ RaceHero, ปฏิทินและผลล่าสุดเดิม เก็บ #drivers #teams #race-results; app/navigation.tsx, app/site-header.tsx และ app/motorsport.css เชื่อมหน้าหลักและเมนู
- Race Center แปลงเวลาใน browser เริ่มจาก Asia/Bangkok ไม่แสดง Live ไม่อนุมานกริดจากอันดับควอลิฟาย แสดงกริดจากผลจริงเท่านั้น รองรับ Sprint ตามปฏิทิน และไม่สร้างเวลาถอยหลังให้วันที่ไม่มีเวลาเริ่ม
- อันดับและโปรไฟล์มาจาก standings ตามปี อาจไม่รวมนักขับที่ไม่ถูกจัดไว้ในข้อมูลผู้ให้บริการ แสดงทุกทีมที่ลงแข่งในปีนั้น ผู้ขับของทีมอ้างอิงผลสนามล่าสุดของทีม ไม่ยืนยันสัญญาปัจจุบัน สีใช้ธีมทีมในเว็บ ทีมที่ไม่มีสีใช้สีเทา
- app/media.tsx เพิ่ม localOnly สำหรับโปรไฟล์ใหม่ ใช้รูปที่จัดหาไว้หรืออักษรย่อ ไม่มีการเพิ่มรูปจากภายนอก หน้าเดิมยังใช้ fallback เดิม ข้อมูลรถใส่เฉพาะ [Red Bull RB22 ปี 2026](https://www.redbullracing.com/int-en/cars/rb22) ที่ยืนยันได้

### ชั้นข้อมูลและข้อจำกัด
- app/_f1/jolpica.ts ใช้ transport เดิมร่วมกัน, app/_f1/dashboard.ts ตรวจ schema, ปี รอบ รหัส และ pagination ก่อนคืนข้อมูล, home-data.ts ใช้ mapping เดิม
- Timeout สูงสุด 2.5 วินาทีต่อครั้ง, deadline ดึงชุดข้อมูลใหม่ 10 วินาที, retry เฉพาะข้อผิดพลาดเครือข่ายชั่วคราวและ 408/500/502/503/504 สูงสุด 3 ครั้งรวมครั้งแรกบน endpoint ใหม่ หน่วง 250/500 ms บวก jitter และเว้นช่วง request 500 ms
- 403 พัก 5 นาที ไม่เปลี่ยนเส้นทางหรือปลอมตัวตน 429 และ 503 ที่กำหนด Retry-After เคารพเวลารอ มี cooldown แบบทวีคูณหากไม่มีเวลาที่ใช้ได้ เพดานภายใน 350 requests/hour/process
- แคชใน process รวมคำขอพร้อมกันตาม key, standings/result/history ตรวจใหม่หลัง 15 นาที ข้อมูลว่าง 1 นาที เก็บผลเคยตรวจแล้วสูงสุด 3 วันเมื่อ refresh ผิดพลาด แสดงเวลาของข้อมูลเดิม ปฏิทินใช้ TTL เดิม หน้าหลักคง Vercel cache เดิม แคชและงบ request ของหน้าข้อมูลใหม่ไม่ได้แชร์ข้าม instance
- [Jolpica terms](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md) และ [rate limits](https://github.com/jolpica/jolpica-f1/blob/main/docs/rate_limits.md) ข้อมูลใช้ภายใต้ CC BY-NC-SA 4.0 ต้องตรวจสิทธิ์การใช้เชิงพาณิชย์ก่อนเปิดบริการลักษณะนั้น
- [OpenF1](https://openf1.org/) และ [เอกสาร](https://openf1.org/docs/) ย้อนหลังตั้งแต่ 2023 ฟรี 3 ครั้งต่อวินาที 30 ครั้งต่อนาทีสำหรับ free tier ข้อมูล real-time ต้องสมัครสมาชิก จึงยังไม่เรียกจากแอป เพื่อหลีกเลี่ยงการจับคู่รหัสและผลต่างแหล่งที่ยังไม่ได้ยืนยัน

### ผลตรวจ API จริง
- Phase เดิมเคยได้ HTTP 403 ผ่าน PowerShell ในเครื่องนี้ รอบนี้ใช้ Node fetch ตาม URL และ headers เดิมของแอป ได้ 200 JSON สำหรับ current/races จำนวน 23 รอบ ไม่มีหลักฐานพอชี้ว่า 403 เกิดจากอะไรหรือหายถาวร
- 2026 ปฏิทิน 23 รอบ, standings นักขับ 25 ทีม 11, รอบ 23 ผลแข่งและควอลิฟายอย่างละ 22, ประวัติ Norris 23 แถว McLaren 46 แถว สปรินต์รอบ 21/22 ว่าง การดึง Sprint ระดับฤดูกาลตรวจเฉพาะหน้าแรก 100 จาก 132 แถว
- 2025 driver standings ผ่าน data layer 21 คน ปี 1950 HTTP 200 มี 59 แถว positionText เป็นขีด ไม่มีเลขอันดับ ปรับ parser และทดสอบข้อมูลที่บันทึกไว้ซ้ำได้ครบ 81 คน โดยไม่สร้างอันดับเทียม

### QA ในเครื่อง
- npm run lint, npm run typecheck, npm run build ผ่าน npm test ผ่าน 20/20 (เดิม 9 ใหม่ 11) ชุดใหม่ app/_f1/dashboard.test.mjs รวมการกรองปีและรอบ, unclassified, pagination, stale, empty, timeout, 403, 429 และ session times แก้ script ใน package.json ให้รันทุกไฟล์ *.test.mjs
- Playwright Chromium headless กับ production build บน localhost, HTTP fixtures ในโปรเซสทดสอบเท่านั้น ใช้ JSON บันทึกจาก API ร่วมกับกรณีทดสอบที่สร้างขึ้น ไม่ใช่การทดสอบ live end-to-end ตัว script อยู่ใน TEMP ของเครื่อง
- 9 หน้า (เดิม 3 และใหม่ 6 รวม /drivers/norris และ /teams/mclaren) × 320, 360, 375, 390, 430, 768, 1024, 1440, 1920 px ตรวจกรอบเนื้อหาและตัวควบคุมหลัก 81 คู่ ไม่พบ overflow นอกตารางหรือ console error ในรอบสุดท้าย
- ผ่านการเปลี่ยนฤดูกาลและสนาม, สปรินต์, ควอลิฟายและกริด, แท็บด้วยลูกศร, ค้นหาและกรองทีม, เปิดโปรไฟล์, เมนูและ #teams, เวลา Asia/Bangkok และ America/New_York, countdown สนามจำลอง และสถานะ success/403/429/timeout/empty/stale
- ยังไม่ทดสอบ Safari หรือ Android เครื่องจริง ไม่อ้างผล Lighthouse หรือการรองรับทุกฤดูกาล ยังไม่ได้ทดสอบหลาย serverless instance พร้อมกัน
- หยุดที่ Phase 3 รอคำสั่งก่อนเริ่ม Phase 4
