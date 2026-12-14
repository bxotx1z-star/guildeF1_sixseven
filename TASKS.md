# F1 Guide — งานเชื่อมต่อ API

4 เอกสารประกอบ: [แผน](docs/API_INTEGRATION_PLAN.md), [API mapping และผลตรวจ endpoint](docs/API_MAPPING.md), [สถาปัตยกรรม](docs/API_ARCHITECTURE.md), [workflow, cache และ quota](docs/API_WORKFLOW.md)

`P0` คือเงื่อนไขก่อนเริ่มหรือก่อนปล่อย `P1` คือขอบเขตข้อมูลจริงของ UI เดิม `P2` คือส่วนขยายของหน้าเดิมที่ต้องอนุมัติขอบเขต UI และ `P3` คือฟีเจอร์เสริมที่ต้องอนุมัติเป็นรายรายการ

## Phase 0 — Audit และอนุมัติ

### F1-00 · P0 · Audit, API verification และแผน

- **Status** เสร็จ ณ 1 ธันวาคม 2026 สำหรับ checkout และ public samples ที่ลงผลแล้ว รายการที่ตรวจได้เพียงจาก docs และ host ที่ยังไม่ยืนยันระบุในเอกสาร
- **Target files** `docs/API_INTEGRATION_PLAN.md`, `docs/API_MAPPING.md`, `docs/API_ARCHITECTURE.md`, `docs/API_WORKFLOW.md`, `TASKS.md`
- **Dependencies** checkout `develop` และเอกสารสาธารณะของ providers
- **Implementation steps** ตรวจ routes/components, state, static/mock, Git/deployment config และสื่อ ทดสอบ public GET แบบไม่ใช้ token แล้วบันทึกสถานะ response, limitations และแผน rollout
- **Acceptance criteria** ระบุ 3 routes จริง รหัสและไฟล์ที่เกี่ยวข้อง mock เทียบกับ editorial snapshot ตาราง capability/mapping, model, Mermaid, cache/quota และรายการงานอนุมัติ
- **Testing requirements** ตรวจ endpoint หลักและตัวอย่าง OpenF1 แบบมีขอบเขต แยก HTTP response ที่เห็นจริงจากเอกสาร และตรวจลิงก์ Markdown กับ diff
- **Risks** endpoint coverage อาจเปลี่ยนตามฤดูกาล ตัวเลขผลการ probe เป็นหลักฐานตามเวลาที่ตรวจ

### F1-01 · P0 · ยืนยันขอบเขตและ deployment

- **Status** รอเจ้าของโครงการอนุมัติแผน Host จริงยังไม่ปรากฏใน repo
- **Target files** `README.md`, `PRODUCT.md`, `GLOSSARY.md`, `next.config.ts`, `package.json`, `docs/API_INTEGRATION_PLAN.md`
- **Dependencies** F1-00, ผู้ดูแล host และการอนุมัติขอบเขตหน้าแรก
- **Implementation steps** ยืนยันคำว่า roster ล่าสุด, fallback กาตาร์, รูปแบบลิงก์ผลแข่ง และ host/branch จริง ตรวจ Node runtime, egress, cache persistence, จำนวน instance, free limits และสิทธิ์ข้อมูล/สื่อ เลือก runtime หรือ static snapshot job ตามสภาพจริง อัปเดต `GLOSSARY.md` เมื่อยืนยันคำศัพท์
- **Acceptance criteria** มีข้อสรุปสำหรับชุดข้อมูลหน้าแรกและ deployment ว่า process/cache/budget ใช้งานได้ภายในทรัพยากรเดิม หรือยืนยันรายละเอียด static fallback ที่ยอมรับได้
- **Testing requirements** smoke test preview host, ตรวจ User-Agent ไปถึง Jolpica และยืนยัน batch ที่ share IP ในกรณีหลาย instances
- **Risks** `origin/main` ที่ตรวจยังเป็น HTML เปล่า deployment อาจใช้ branch หรือ platform อื่นซึ่งต้องยืนยันก่อน rollout

## Phase 1 — API Foundation

### F1-10 · P0 · Jolpica client, services, validation และ types

- **Status** วางแผน รอ F1-01
- **Target files** เสนอ `app/_f1/client.ts`, `app/_f1/jolpica.ts`, `app/_f1/models.ts`, `app/_f1/normalize.ts`, `app/_f1/jolpica.test.ts`, `app/_f1/fixtures/`
- **Dependencies** F1-01 และตัวอย่าง endpoint ใน F1-00
- **Implementation steps** กำหนด allowlist, User-Agent, request timeout, errors และ parsers ของ calendar/results รองรับ `limit/offset` และ grouping ตาม round ใช้ `unknown` ที่ขอบของ API
- **Acceptance criteria** calendar และผลแข่งคืน typed normalized models, parse points/เวลา/date-only ได้, valid empty แยกจาก error, หน้าที่แบ่งมาถูก merge ครบ
- **Testing requirements** `node:test` กับ TypeScript ที่แปลงด้วย compiler ของ repo หรือรองรับโดย Node ที่ยืนยันแล้ว ทดสอบ actual samples แบบ fixture, malformed payload, null/missing fields, time offsets, pagination, 404 และ valid empty
- **Risks** shape เปลี่ยนหรือ provider ส่ง 200 พร้อม dataset ที่ไม่สมบูรณ์ ตรวจ completeness ก่อนส่งเข้า cache

### F1-11 · P0 · Cache, dedup, rate budget และ resilience

- **Status** วางแผน รอ F1-01
- **Target files** เสนอ `app/_f1/cache.ts`, `app/_f1/client.ts`, `app/_f1/cache.test.ts`
- **Dependencies** F1-10, รูปแบบ host และ quota ที่ยืนยันใน F1-01
- **Implementation steps** cache normalized responses, keys/TTL ตาม resource, ล็อก promise ต่อ key, จำกัดขนาด, ใช้ budget/cooldown/backoff และส่ง stale status ให้ caller
- **Acceptance criteria** cache hit ไม่ส่ง upstream, concurrent callers แชร์ request, 429 เคารพ `Retry-After`, ข้อมูลคนละฤดูกาลไม่ปะปน และ refresh error ยังอ่าน last-known-good ได้ตามอายุ
- **Testing requirements** ใช้ fake clock และ stub HTTP สำหรับ burst, parallel misses, deadline, abort, 429 ทั้งสองรูปแบบ, 500/503, network failure, eviction, retry และ stale expiry ไม่ยิง request จำนวนมากใส่ API จริง
- **Risks** cold start/หลาย instances อาจแชร์ IP แต่ไม่แชร์ state ตรวจ aggregate budget ก่อน rollout

## Phase 2 — Core Integration

### F1-20 · P1 · แถบผลแข่งล่าสุดและ URL ฤดูกาล

- **Status** วางแผน รอ F1-01
- **Target files** `app/page.tsx`, `app/site-header.tsx`, `app/layout.tsx`, เสนอ `app/_f1/home-data.ts`, `app/refresh-data.tsx`
- **Dependencies** F1-10, F1-11 และนโยบายลิงก์จาก F1-01
- **Implementation steps** resolve season จาก route query หรือ `current/races` ตรวจ `last/results` กับปฏิทิน แสดงชื่อสนามและเวลา Bangkok ใช้ link policy, anchor และ states ของหน้าเดิม
- **Acceptance criteria** ผลชี้สนามที่เผยแพร่แล้วในฤดูกาลเดียวกัน วันที่แสดงตาม `Asia/Bangkok` ถ้ามี timestamp, metadata ตรงกับบริบท และลิงก์ผลยังเข้าถึงได้จากทั้ง 3 routes
- **Testing requirements** current/archived/invalid season, ไม่มีผลก่อนสนามแรก, ผลประกาศช้า, season rollover, date-only, UTC ข้ามวัน Bangkok และ fallback official URL
- **Risks** `last` อาจเคลื่อนช่วง race weekend ต้องตรวจ round และไม่ให้ชื่อสนามจากปฏิทินแทนผลที่ยังว่าง

### F1-21 · P1 · การ์ดนักขับ ทีม และสื่อ

- **Status** วางแผน รอ F1-01
- **Target files** `app/page.tsx`, `app/season.ts`, `app/globals.css`, `README.md`, `PRODUCT.md`, เสนอ `app/_f1/home-data.ts`, `app/_f1/home-data.test.ts`
- **Dependencies** F1-20, สื่อที่ได้รับอนุญาตและข้อมูล alias จาก F1-00
- **Implementation steps** group `RaceResult` ตาม constructor, map asset ID และชื่อที่เลือกใช้, derive จำนวนทีม, คง anchor/ลำดับการ์ดเดิมเท่าที่ทำได้ เพิ่ม fallback สื่อ ข้อมูล stale และ editorial snapshot เมื่อเข้าเงื่อนไข
- **Acceptance criteria** ผลชุดเดียวเติมทั้งสองกริดและ race strip, หมายเลขยึดผลสนาม, ผู้มี NC/DNF ยังคงอยู่เมื่ออยู่ใน dataset, ไม่มีภาพเสียจาก mapping ที่ไม่รู้จัก และใช้ snapshot กาตาร์เฉพาะฤดูกาลที่ตรงกันพร้อมป้ายกำกับ
- **Testing requirements** 2026/2025 fixtures, นักขับเลข 1 และชื่อรูปแบบต่างกัน, team alias ที่เปลี่ยนชื่อ, จำนวนทีมแปรผัน, missing assets, skeleton/error/stale, ขนาดจอและ keyboard navigation
- **Risks** ภาพชุดเดียวอาจใช้ไม่ถูกฤดูกาล การอนุมานจาก permanent number หรือชื่อเพียงอย่างเดียวทำให้จับคู่ผิด

### F1-22 · P2 · ปฏิทิน สนามถัดไป countdown คะแนนสะสม และผลในหน้า

- **Status** Optional รออนุมัติ UI เพิ่มเติม
- **Target files** `app/page.tsx`, `app/globals.css`, `app/_f1/jolpica.ts`, `app/_f1/home-data.ts` และ client widget ใน `app/` หากอนุมัติ countdown
- **Dependencies** F1-21 และตำแหน่ง UI ที่อนุมัติ
- **Implementation steps** เปิดตามลำดับ calendar/weekend schedule → next Grand Prix → countdown → driver standings → constructor standings → results panel ใช้ข้อมูล calendar ที่ cache อยู่และ lazy-load feeds เพิ่มเมื่อมี UI ใช้งาน
- **Acceptance criteria** countdown ใช้ clock ในเครื่องและไม่มี per-second network, standings แสดง as-of round, ผลในหน้าแยกสถานะจากผลที่ยังไม่ประกาศ
- **Testing requirements** session time null, cancelled/rescheduled round, countdown จบ, ผลหลังประกาศ, standings ก่อนรอบแรกและ integration caches
- **Risks** เพิ่ม network/UI scope และความคาดหวังว่าเป็น live timing ควบคุมด้วยป้าย as-of และข้อมูลตามที่ API มี

## Phase 3 — Extended Integration

### F1-30 · P2 · Season selector และข้อมูลเสริมตามหน้าเดิม

- **Status** Optional รออนุมัติ UI เพิ่มเติม
- **Target files** `app/page.tsx`, `app/globals.css`, `app/_f1/jolpica.ts`, `app/_f1/models.ts`, `app/_f1/normalize.ts`
- **Dependencies** F1-20; F1-22 หากนำ selector ไปใช้ร่วมกับ calendar หรือ standings
- **Implementation steps** โหลด season catalog แบบแบ่งหน้า ผูก selector กับ query เดิม เพิ่ม circuit, race details, qualifying/Sprint/session results หรือ historical statistics เมื่อมีตำแหน่งและเกณฑ์รับข้อมูลที่ตกลงแล้ว
- **Acceptance criteria** เลือกปีที่ API รองรับโดยไม่แก้ source, back/forward เก็บ selection, field ที่ไม่มีแสดง unavailable, ข้อมูลประวัติแจ้งสูตรและ coverage เมื่อเป็น derived statistic
- **Testing requirements** โต้ตอบด้วย keyboard, URL sharing, ย้อนหลายฤดูกาล, qualifying ที่มีอันดับแต่ไม่มี Q1–Q3, non-Sprint round และ partial coverage
- **Risks** บางฤดูกาลให้ผลน้อยหรือ schema แปรผัน การคำนวณสถิติบน dataset ที่แบ่งหน้าไม่ครบอาจให้ค่าผิด

## Phase 4 — OpenF1 archive

### F1-40 · P3 · Historical sessions, strategy และ telemetry

- **Status** Optional รออนุมัติเป็นรายฟีเจอร์
- **Target files** เสนอ `app/_f1/openf1.ts`, `app/_f1/identities.ts`, `app/api/f1/archive/route.ts` และส่วน UI ที่อนุมัติ
- **Dependencies** F1-11, จุดเข้า UI ที่อนุมัติ, สิทธิ์ข้อมูล/สื่อ และผลตรวจ coverage เพิ่มเติม
- **Implementation steps** map meeting/circuit/session/driver IDs, ตรวจ historical window, โหลด laps/sectors, stints, pit, weather, race control, comparison, telemetry หรือ radio ตามที่อนุมัติ ใช้ time ranges และ payload cap
- **Acceptance criteria** ไม่มี token หรือ paid service, ไม่มี query แบบ latest สำหรับ archive, telemetry ทุก request มี session + driver + time window, unknown mapping ไม่แสดงข้อมูลผิดคน และการขาดข้อมูล 404/empty สื่อความหมายได้
- **Testing requirements** fixtures ของสอง seasons, driver number ซ้ำ, circuit เดิมหลาย meeting, session boundaries, null laps, 404 และ rate limit, abort เมื่อเปลี่ยน driver และการลดขนาด chart
- **Risks** key ไม่สอดคล้องกันระหว่าง provider, ข้อมูลบาง endpoint ไม่ครบ และสิทธิ์ team radio ต้องตรวจตามกรณีใช้

## Phase 5 — Optimization

### F1-50 · P1 · Performance และ quota จาก staging

- **Status** วางแผน รอ F1-01
- **Target files** `app/page.tsx`, `app/_f1/client.ts`, `app/_f1/cache.ts`, `docs/API_WORKFLOW.md`
- **Dependencies** F1-21 และ F1-40 เฉพาะเมื่อ OpenF1 อยู่ใน release
- **Implementation steps** วัด hit ratio, workload, latency, payload, 429 และ stale state ลด duplicate calls/payload เท่าที่วัดได้ ปรับ cache TTL และ lazy boundaries ตามผล staging
- **Acceptance criteria** warm page ไม่มี upstream ซ้ำใน TTL, HTML และ navigation ใช้ได้ระหว่าง outage, workload ภายใน budget รวมของ host, chart ที่อนุมัติมีขนาดและเวลาโหลดตามที่ทดสอบ
- **Testing requirements** cold/warm and concurrent requests, client abort, outage/timeout, controlled load บน stub, responsive และตรวจ request logs
- **Risks** cache scope ต่างกันตาม adapter และ prefetch อาจทำให้เกิด misses ต้องวัดบน host จริง

## Phase 6 — Testing & Deployment

### F1-60 · P0 · ตรวจรับและ rollout ผ่านสาขาที่ใช้งานจริง

- **Status** วางแผน รอ F1-01
- **Target files** `package.json`, `next.config.ts`, `README.md`, `app/page.tsx`, `app/site-header.tsx`, `app/basics/page.tsx`, `app/basics/steering-wheel/page.tsx`, test files ใน `app/_f1/`
- **Dependencies** F1-01, F1-21, F1-50 และงาน Optional ที่ได้รับอนุมัติใน release นั้น
- **Implementation steps** ทำ `npm ci`, `npm run typecheck`, suite ตาม tasks และ `npm run build`/`npm run start` หรือ adapter จริง ทดสอบบน preview ของสาขา deploy และทบทวน rollback ตาม Git workflow ก่อนปล่อยหลังตรวจรับ
- **Acceptance criteria** ทั้ง 3 routes render และ navigable, ผ่าน state/error/rate/asset fixtures, ค่าใช้จ่าย API เป็นศูนย์ตามเงื่อนไข Free Tier, attribution ครบ และมี build เดิมให้ rollback ได้
- **Testing requirements** unit, integration, API shape/empty/error, responsive, cross-browser/keyboard regression, rate-limit, unavailable media, production smoke tests และ quota review
- **Risks** host ที่ใช้งานจริงอาจมี cache/streaming limitations และไฟล์สื่อไม่ได้อยู่ใน Git ให้ทดสอบ payload/media pipeline ใน preview ก่อน rollout
