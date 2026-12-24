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

## Phase 4 · Interactive Steering Wheel 3D Experience

- ฐานงาน 10b42d7 ตรงกับ origin/main ที่มีในเครื่อง ใช้ Next.js, Three.js และ Animation Toggle เดิม
- รองรับไฟล์ public/models/f1_steering_wheel_w11.glb หรือ .gltf ที่จัดหาอย่างถูกสิทธิ์ เมื่อไฟล์หายหรืออ่านไม่สำเร็จใช้แบบจำลองเพื่อการศึกษา พร้อมผิวคาร์บอน กริป ปุ่ม ไฟ หน้าจอ ตัวเรือนด้านหลังและแป้น ส่วนรูปทรงและตำแหน่งอ้างอิงโดยประมาณ
- มุมหน้า หลัง ข้าง สามส่วน หมุนและซูมด้วยปุ่มหรือนิ้ว เต็มจอเมื่อเบราว์เซอร์รองรับ เลือกจุดแล้วหมุนให้เห็นส่วนที่เลือก ควบคุมการเคลื่อนไหวด้วยค่าของเว็บไซต์
- จุดกด 44px ซ่อนเมื่ออยู่นอกกรอบ ซ้อนจุดอื่น หรือหมุนไปด้านหลัง เลือกได้ครบ 25 รายการจากแผงข้อมูล
- โหมดสำรวจ ทัวร์ 7 ขั้น และ LCD จำลองพร้อมเกียร์ รอบเครื่อง และไฟเปลี่ยนเกียร์ ค่า Lap, Delta และพลังงานเป็นค่าตัวอย่าง
- เมื่อใช้ WebGL2 ไม่ได้หรือ context หลุด มีผังและตัวเลือก 2D พร้อมปุ่มลองใหม่ กราฟิกสี่ระดับปรับ DPR หยุดวาดเมื่ออยู่นอกจอหรือแท็บไม่ทำงาน และคืนทรัพยากรเมื่อออก
- lint, typecheck, build และ unit tests เดิม 20 รายการผ่าน ตรวจ Chromium SwiftShader 9 ขนาดจอและ smoke test อีก 8 เส้นทางด้วยการจำลอง API ตอบ 403 ตรวจมุมหลังและรีเซ็ต ทัวร์ เกียร์ กราฟิก context lost/ retry และ WebGL2 ไม่พร้อม
- เวลา navigation ถึงพร้อมแสดง 3D ประมาณ 2.35 วินาทีในรอบ Chromium ที่วัด ไม่มีค่าหน่วยความจำหรือ FPS ไม่มีผล Firefox, WebKit, GPU จริง หรือไฟล์ GLB/GLTF ที่ใช้สิทธิ์ได้
- ยืนยันตำแหน่งเฉพาะแบบจำลองของเว็บไซต์ ไม่มีการยืนยันชิ้นส่วนเทียบพวงมาลัยจริง คุณภาพกราฟิกปรับ DPR โดยใช้แสงสตูดิโอร่วมกัน ไม่มี soft shadow map แยกตามระดับ
- สถานะ Phase 4 พัฒนาและทดสอบในเครื่อง รอคำสั่งก่อนเริ่ม Phase 5

## Phase 5 · Interactive F1 Car Explorer

- เปิด /technology, /technology/car และ /technology/power-unit เชื่อมจากหน้าแรก Navbar และเมนูมือถือ ใช้ SiteHeader, ธีม และ Animation Toggle เดิม
- โมเดล Three.js แบบแยก 20 กลุ่ม รองรับไฟล์ที่มีสิทธิ์ public/models/f1_concept_2026.glb หรือ .gltf ในโหมดโมเดลภายนอก ปรับขนาดโดยถือว่าท้ายรถอยู่ทาง -Z และหน้ารถทาง +Z โหมดแยกชิ้นและ hotspot ใช้เฉพาะ procedural geometry ที่มีจุดอ้างอิง
- เพิ่ม OrbitControls, preset 6 มุม, ซูม, focus, เต็มจอ, auto rotate, ระดับกราฟิกแบบปรับ DPR, ผัง 2D และ retry เมื่อ WebGL2 ล้มเหลว หยุดวาดเมื่อหลุดจอหรือแท็บซ่อนและคืนทรัพยากรเมื่อปิด
- เพิ่มทัวร์ 8 ขั้น, Exterior, Exploded, Cutaway, Conceptual Airflow, ปีกปรับสองตำแหน่ง, ผังช่วงล่างและเบรก, power flow 4 สถานการณ์ เชื่อมพวงมาลัย W11 ปี 2020 จาก cockpit แยกบริบทยุคของรถไว้บนลิงก์
- แหล่งอ้างอิง FIA 2026 Section C ฉบับ 21 (19 ต.ค. 2026) และ Formula 1 2026 power unit explainer ไม่มีตัวเลขจำลองแรงกด ความเร็ว หรือเวลาต่อรอบ
- lint, typecheck, build และ unit tests 23/23 ผ่าน Playwright Chromium แบบ SwiftShader ตรวจ Car Explorer ที่ 320, 360, 375, 390, 430, 768, 1024, 1440 และ 1920 px พร้อม flow หลัก ผัง 2D และการกู้ context ตรวจอีก 11 เส้นทาง รวมทุกเส้นทางเดิม โดยจำลอง API ตอบ 403
- ชุดทดสอบ tests/phase5-browser.cjs ใช้ Playwright จากสภาพแวดล้อมทดสอบ ตั้ง F1_PLAYWRIGHT_MODULE เป็น path ของโมดูลหากไม่ได้อยู่ใน node_modules หลัง build แล้วรัน node tests/phase5-browser.cjs ต้องมี Chromium ของ Playwright และพอร์ต 3979 ว่าง
- รอบที่วัดจาก navigation จนโมเดลพร้อมบน SwiftShader ใช้ประมาณ 2.26 วินาที ยังไม่มีตัวเลข FPS, memory, bundle size เฉพาะหน้า ผล Hardware GPU, Firefox, WebKit หรือผลทดสอบไฟล์ GLB/GLTF จริง
- สถานะ Phase 5 พัฒนาและทดสอบในเครื่อง รอคำสั่งก่อนเริ่ม Phase 6 การเปลี่ยนแปลง Phase 4 ยังอยู่ครบ

## Phase 6 · Race Engineer & Interactive Experience

- เปิด /simulator, /simulator/strategy, /circuits, /circuits/[circuitId] และ /telemetry พร้อมทางเข้าจากหน้าแรก เมนู Race Center และ Technology
- 6A แยก engine ใน app/_engineer/strategy.ts เวลาเป็นผลรวมของ baseline, compound, อายุยาง, อุณหภูมิ, fuel load, สภาพพื้น, traffic, neutralization และ pit loss แบบ deterministic; SC และ VSC มีช่วงชะลอและตัวคูณ pit loss ต่างกัน พารามิเตอร์ทั้งหมดเป็นแบบจำลอง พร้อมกราฟเวลาต่อรอบ ยางเสื่อม เวลาสะสม จุดพิท และโจทย์สี่แบบ
- ตรวจ FIA Sporting Section B ฉบับ 09 ข้อ B6.3.6 ใช้การเตือนเรื่องชนิดยางแห้ง ไม่ตัดสิน mandatory compound ของสนามหรือสิทธิ์จัดสรรยางแทนผู้จัด
- 6B ใช้ปฏิทินและผลรายสนามตามฤดูกาลจาก Jolpica ใช้ Globe ของหน้าแรก รูปแบบปี 2026 มีสถิติจาก Formula 1 สำหรับ Monza และ Monaco เท่านั้น ยังไม่มี geometry ของสนามพร้อมสิทธิ์และหมายเลขโค้งที่ยืนยันแล้ว จึงใช้ตำแหน่งสนามและลิงก์แผนที่โดยไม่วาดแทร็กสมมติ
- 6C app/_engineer/openf1.ts เรียก historical endpoints แบบ read-only จาก server เท่านั้น ตั้งแต่ 2023 ตามเงื่อนไข Community ตรวจ session จบแล้วก่อน 1 ชั่วโมงและจับคู่รหัสระดับ meeting/session/driver/lap ข้อมูลรถและตำแหน่งจำกัดที่ช่วงหนึ่งรอบต่อคน จำกัดขนาด response 1.8 MB คิวเว้น 400ms จำกัด 25 คำขอ/นาทีต่อ instance, dedup, cache สูงสุด 180 keys, timeout 6s, เคารพ Retry-After ไม่มี token หรือบริการเสียเงิน
- เทเลเมทรีเปรียบเทียบตามวินาทีหลังเริ่มรอบ เลือก sample ใกล้ที่สุดใน 0.45s ไม่ interpolate และตัดกราฟเมื่อช่องว่างเกิน 0.8s สามารถขอตำแหน่งของรถ A แยกได้ ส่วน intervals, stints, pit และ weather ยังไม่ได้เชื่อม
- 6D ยังไม่เปิด /race-center/replay การตรวจจริงครอบคลุมตำแหน่งหนึ่งนักขับหนึ่งรอบ ยังไม่ได้ยืนยันความครบของหลายคน เหตุการณ์ และต้นทุนคำขอสำหรับ replay เต็มเรซ ลิงก์ใน Race Center เปิดการค้นหาตามฤดูกาล ไม่มีการเดาจับคู่ Jolpica กับ OpenF1 และไม่ได้เพิ่ม deep link โปรไฟล์นักขับไปยัง session ที่ไม่ยืนยัน
- QA lint, typecheck, build ผ่าน unit tests 31/31 รวมใหม่ 8 tests; tests/phase6-browser.cjs ตรวจ 45 คู่ของ 5 หน้าใหม่กับ 9 ขนาดจอ พร้อม smoke test 12 route ก่อนหน้า โดยใช้ HTTP fixtures และ Chromium SwiftShader รวม API 403, search, globe, compare และ playback
- OpenF1 จริงผ่าน meetings, sessions, drivers, laps, car_data และ location กับ Singapore GP Practice 1 ปี 2023 รอบ 2 ของรถหมายเลข 1 มีตัวอย่างรถ 353 และตำแหน่ง 372 ใช้ประมาณ 2.78 วินาทีสำหรับลำดับคำขอทั้งหมด เวลาเปิด Strategy Simulator ถึงพบแผงเปรียบเทียบประมาณ 313 ms ใน Chromium ที่ใช้ fixture ไม่ใช่ benchmark production
- ยังคงอยู่ในเครื่อง รอคำสั่งก่อน Phase 7

## Phase 6.5 · Premium Liquid Glass Redesign

- ใช้ขอบเขต Phase 6.5 กับเว็บปัจจุบันทั้งหมด รวม Phase 6 ใน working tree ไม่มีการแก้ Jolpica, OpenF1 หรือสูตร Simulation
- แฟ้มแนบในรอบนี้มี brief แบบข้อความ ใช้ภาพกระจกฝ้าพื้นดำที่คุยไว้ก่อนหน้านี้ประกอบกับพาเลตใน brief ภาพ Pricing สามภาพไม่ได้อยู่ในแฟ้มแนบรอบนี้
- app/liquid.css รวมพาเลต วัสดุ smoked glass ขอบสะท้อน เงา รัศมี และค่าการเคลื่อนไหว ใช้ CSS จำลองวัสดุ จำกัด backdrop blur ไว้ส่วน Navbar และเมนูบนจอที่เหมาะสม มีพื้นทึบรองรับเบราว์เซอร์ที่ไม่มี backdrop-filter พื้นที่ WebGL ไม่เพิ่ม blur ทับ
- หน้าแรกจัดหัวเรื่องใหม่พร้อม Globe และชอร์ตคัต Car Explorer, W11, Race Engineer ใช้ Navbar แบบแคปซูล เมนูจัดกลุ่ม และ Motion indicator ตาม Animation Toggle ส่วน Dock คงเป็นทางลัดบนมือถือในหน้าที่มีอยู่เดิม
- ปรับแผงข้อมูลและตัวเลือกใน Race Center, ตารางคะแนน, โปรไฟล์ และหน้า 3D คงพื้นตารางทึบและสีทีม Simulator ใช้แผงตั้งค่าแบบ sticky บนจอใหญ่และสัญลักษณ์ยางบน timeline Circuit Profile ปรับหัวเรื่องและแผงข้อมูล Telemetry ใช้แผง playback และกราฟหลายคอลัมน์ตามความกว้าง ยังไม่มี Race Replay หรือชุดแผนผังสนามใน Phase 6
- npm run lint, npm run typecheck, npm run build ผ่าน npm test 31/31 ผ่าน Playwright Chromium เก็บ Before 68 ภาพและ After 68 ภาพ จาก 17 routes × 375, 768, 1440, 1920 px ตรวจ layout 153 คู่ต่อรอบที่ 320, 360, 375, 390, 430, 768, 1024, 1440, 1920 px ไม่พบองค์ประกอบหลักล้นแนวนอนในชุดตรวจ
- Playwright คีย์บอร์ดเปิดเมนูด้วย Enter ปิดด้วย Escape กลับ focus ที่ปุ่มเมนู และทดสอบ Animation Toggle ผ่าน สคริปต์ Phase 5 และ Phase 6 ผ่าน รวมบริบท WebGL สูญหายและตัวเลือกเทเลเมทรี ใช้ข้อมูล fixture ในเบราว์เซอร์ทดสอบ
- Contrast จากคู่สี token ที่วัดมี 17.46:1 สำหรับข้อความหลัก, 8.72:1 สำหรับข้อความรองบนกราไฟต์, 7.58:1 สำหรับปุ่มแดง ยังไม่ได้ทำ WCAG audit เต็มระบบหรือทดสอบ GPU และมือถือจริง
- ค่ากลาง navigation-to-ready 195 ms ก่อน และ 231 ms หลัง จากรอบ Chromium localhost แบบ fixture อย่างละหนึ่งรอบ ใช้เทียบเชิงสังเกต ไม่ใช่คะแนน Lighthouse หรือผลวัดต้นทุน GPU
- แกลเลอรีเทียบภาพอยู่ที่ %TEMP%/f1-liquid/comparison.html มีตัวเลือกกว้างจอสี่ระดับ สถานะรอตรวจ Visual Design ก่อน Phase 7
