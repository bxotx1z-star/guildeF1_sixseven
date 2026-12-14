# F1 Guide — แผนเชื่อมต่อ API

สถานะ: ฉบับเสนออนุมัติ ณ 1 ธันวาคม 2026 อ้างอิง `develop` ที่ commit `6efe82c` ขอบเขตรอบนี้คือสำรวจโค้ด ตรวจเอกสารและทดสอบ API แบบอ่านอย่างเดียว และจัดทำแผน

## ข้อเสนอสำหรับรอบแรก

ใช้ Jolpica จากฝั่งเซิร์ฟเวอร์ของ Next.js เพื่ออัปเดตแถบการแข่งขันล่าสุดและกริดนักขับกับทีมบน `/` โดยอ้างอิงผลกรังด์ปรีซ์สนามล่าสุดที่ผู้ให้บริการเผยแพร่ในฤดูกาลที่เลือก การ์ดนักขับและการ์ดทีมใช้ผลชุดเดียวกัน หน้าคู่มือและโมเดล W11 ใช้เนื้อหาและสื่อในโปรเจกต์ ส่วน OpenF1 มีแผนสำหรับข้อมูลย้อนหลังในฟีเจอร์ที่อนุมัติภายหลัง

## 1. Existing Project Assessment

| เรื่อง | สิ่งที่พบใน checkout |
| --- | --- |
| Stack | Next.js 16.4.6 App Router, React/React DOM 19.3.1, TypeScript 7.0.2, Three.js 0.187.0, Fontsource สำหรับ Kanit และ Chakra Petch ตาม `package.json` และ `package-lock.json` ใช้ CSS ของโปรเจกต์และ `next/image` |
| Routes | `/` → `Home` (`app/page.tsx`), `/basics` → `BasicsPage` (`app/basics/page.tsx`), `/basics/steering-wheel` → `SteeringWheelPage` (`app/basics/steering-wheel/page.tsx`) ส่วน `#drivers`, `#teams`, `#weekend`, `#qualifying`, `#points` และ `#flags` เป็น anchor ในหน้า |
| Layout และ components | `RootLayout` (`app/layout.tsx`) ตั้งภาษาไทย ฟอนต์ และ metadata เริ่มต้น, `BasicsLayout` (`app/basics/layout.tsx`) โหลด CSS, `SiteHeader` และ `Arrow` (`app/site-header.tsx`) ใช้ร่วมกัน กริดและแถบผลแข่งเป็น markup ใน `Home` |
| Data flow และ state | `Home` และ `BasicsPage` render ข้อมูลที่ import หรือเขียนในไฟล์ฝั่ง server `WheelViewer` เป็น Client Component ใช้ `useState` สำหรับสถานะและปุ่มที่เลือก และ `useRef` สำหรับ canvas, scene และ drag ไม่มี global store หรือไลบรารีจัดการ request state |
| API integration | ไม่พบ route handler, server action สำหรับข้อมูลแข่ง, env key ของ API หรือฐานข้อมูล การเรียก `fetch` ที่พบอยู่ใน `mountWheel` (`app/basics/steering-wheel/wheel-scene.ts`) สำหรับ GLB แบบ same-origin และมี `AbortSignal` |
| UI/UX | พื้นมืด แถบผลแข่งพื้นสว่าง กริดและลิงก์ข้ามระหว่างทีมและนักขับ `app/globals.css` และ `app/tokens.css` คุมสีและ breakpoint หน้าพวงมาลัยรองรับเมาส์ สัมผัส คีย์บอร์ด และรายการปุ่มเมื่อ WebGL ใช้ไม่ได้ |
| Deployment | `package.json` มี `dev`, `build`, `start`, `typecheck` และ `next.config.ts` ตั้งเพียง `devIndicators: false` ตรวจไม่พบ static export config, CI, provider manifest หรือ URL production ใน checkout สาขา `origin/main` ที่มีในเครื่องมีเพียง `index.html` ซึ่งเป็น HTML เปล่า ส่วนแอป Next.js อยู่ใน `develop` จึงต้องยืนยัน host และ branch สำหรับ deploy ก่อน rollout |
| สื่อและ baseline | `README.md` และ `.gitignore` ระบุการจัดหา `/drivers/*.webp`, `/cars/*.webp` และ GLB แยกจาก Git สื่อเหล่านี้และ `node_modules` ไม่อยู่ใน checkout ที่ตรวจ `npm ls --depth=0` ยืนยันว่า dependencies ยังไม่ได้ติดตั้ง การตรวจ UI รอบนี้อ้างอิงโค้ดและ `DESIGN.md` ส่วน build และ responsive regression อยู่ในช่วงทดสอบหลังอนุมัติ |

## 2. Current Data Source Analysis และ 3. Mock / Hardcoded Data

| ไฟล์จริง | ข้อมูลปัจจุบัน | ประเภทในแผน |
| --- | --- | --- |
| `app/page.tsx` | `season = 2026`, ชื่อและวันที่กาตาร์, ข้อความอ้างอิงช่วงท้ายฤดูกาล, จำนวน 11 ทีม, HTML ของแถบและกริด | Dynamic สำหรับชื่อสนาม ฤดูกาล วันที่ และรายชื่อ ส่วนจำนวนทีมและข้อความอ้างอิงสนามได้จากข้อมูลชุดเดียวกัน |
| `app/season.ts` | snapshot กาตาร์ 2026 ของ 22 นักขับ 11 ทีม พร้อมหมายเลข ชื่อ และรหัสไฟล์สื่อ ใช้เป็นทั้งรายชื่อและ presentation lookup | แยก Dynamic API roster ออกจาก static media mapping เก็บ snapshot เดิมสำหรับ fallback ที่ระบุสนามและฤดูกาลชัดเจนเมื่อแหล่งข้อมูลล่มและไม่มี cache ที่ใช้ได้ |
| `app/site-header.tsx`, `app/layout.tsx` | ลิงก์ผลการแข่งขันเจาะจงกาตาร์ใน `raceResult` และ metadata root ระบุปี 2026/22 นักขับ/11 ทีม | ลิงก์ตามบริบทและ metadata หน้าแรกตาม season หรือใช้ title/description กลางที่ถูกต้องทุกฤดูกาล |
| `app/globals.css`, `app/tokens.css` | `data-team` และโทเคนสีผูกกับรหัสการ์ดเดิม ชื่อไฟล์ภาพอ้างอิงรหัสใน `app/season.ts` | Static งานออกแบบและสื่อ ใช้ mapping และเวอร์ชันสื่อตามฤดูกาล กรณีไม่มีภาพตรงรายการใช้พื้นที่ภาพเดิมกับ fallback แบบข้อความ/พื้นสี |
| `app/basics/page.tsx` | ข้อความฤดูกาล 2026, ตัวอย่างวันแข่งและ Q1/Q2/Q3, `racePoints`, `flags`, ภาพ RB22, ลิงก์อ้างอิง | Static Educational Content ตามบริบทเดิม คะแนนตามกติกาเป็นคนละข้อมูลกับคะแนนที่ API บันทึกในแต่ละการแข่งขัน |
| `app/basics/steering-wheel/controls.ts`, `wheel-scene.ts`, `wheel-viewer.tsx` | คำอธิบาย control/hotspot, GLB, ตัวเลขรอบ ความเร็ว เกียร์ delta, ERS, STRAT และ brake bias บนจอ `DEMO` | Static Educational Content สำหรับ W11 ปี 2020 ตัวอย่าง `DEMO` เป็นข้อมูลจำลองที่ติดป้ายอยู่แล้ว ค่าการตั้งค่าของรถคันนั้นเป็น Unavailable Data สำหรับแหล่งข้อมูลที่ประเมิน |

Snapshot กาตาร์มีแหล่งอ้างอิงใน `DESIGN.md` และ `GLOSSARY.md` ลิงก์ผลแข่งเดิมเปิดได้และยืนยันว่ารายชื่อนักขับอ้างอิงสนามจริง หน้าจอของโมเดล W11 แสดงค่าตัวอย่างพร้อมป้าย `DEMO`. [ผลกาตาร์กรังด์ปรีซ์ 2026](https://www.formula1.com/en/results/2026/races/1301/qatar/race-result)

## 4–15. รายละเอียดสำหรับพัฒนาและตรวจรับ

| หัวข้อ | เอกสาร |
| --- | --- |
| 4. API Capability Matrix, 5. Page-to-API Mapping และ 14. API Limitations | [API_MAPPING.md](API_MAPPING.md) รวมผลทดสอบ endpoint และความแตกต่างของข้อมูลจริงกับเอกสาร |
| 6. Architecture, 7. Mermaid data flow, 8. Proposed file changes | [API_ARCHITECTURE.md](API_ARCHITECTURE.md) รวม unified models และกติกาการจับคู่รหัส |
| 9. Cache strategy, 10. Rate limit strategy, 11. Workflow และ 15. Estimated API usage | [API_WORKFLOW.md](API_WORKFLOW.md) รวม TTL, fallback, สถานะ UI และเกณฑ์ deploy |
| 12. Prioritized task checklist | [TASKS.md](../TASKS.md) ระบุสถานะ ลำดับพึ่งพา และเกณฑ์ตรวจรับราย task |

## 13. Risk Assessment

| ความเสี่ยง | ผลกระทบ | วิธีรับมือและเกณฑ์ก่อนปล่อย |
| --- | --- | --- |
| `last` เคลื่อนตามปฏิทินหรือผลเผยแพร่ช้า | แถบและรายชื่ออาจชี้คนละสนาม หรือแสดงวันแข่งแล้วเข้าใจว่าได้ผลแล้ว | รับเฉพาะผลที่ตรวจแล้วและใช้ dataset เดียวกับทั้งสองกริด ตรวจ fixture ช่วงก่อนสนามแรก ผลล่าช้า และสนามสุดท้าย |
| หมายเลข รถ ทีม และชื่อเปลี่ยนตามสนาม | เชื่อมภาพผิดคนหรือแสดงนักขับผิดทีม โดยเฉพาะแชมป์ใช้เลข 1 นักขับสำรอง และทีมเปลี่ยนชื่อ | ใช้ Driver ID, Constructor ID, season และ round แยกจากหมายเลข ห้าม join ข้ามฤดูกาลด้วยหมายเลข ทดสอบชื่อรูปแบบต่างกันและผู้ที่มีสถานะ NC/DNF |
| สื่อท้องถิ่นขาดหรือแสดงผิดฤดูกาล | เกิดรูปเสียหรือเข้าใจว่า livery เก่าเป็นของฤดูกาลที่เลือก | ทดสอบทั้งมีและไม่มีไฟล์ ใช้ชื่อและพื้นหลังเดิมเป็น fallback ลิงก์ทีมยังทำงาน |
| Upstream 429, outage, schema drift | หน้าแรกช้า หรือ refresh ทับข้อมูลที่ใช้ได้ | ใช้ timeout, budget, dedup และ stale ที่แสดงเวลาเดิม ยืนยันข้อมูลก่อนเขียน cache และทดสอบความผิดพลาดด้วย response จำลอง |
| ผู้ให้บริการ hosting ยังไม่ยืนยัน | cache, ISR, streaming หรือ image optimization อาจทำงานต่างจาก local | ตรวจ host, branch, จำนวน instance/region, egress, การคงอยู่ของ cache และ public assets ก่อนเปิด traffic ใช้แผน static-only หาก host ไม่มี runtime |
| เงื่อนไขสิทธิ์ใช้ข้อมูลและสื่อ | ไม่สามารถใช้ Free Tier ในบางลักษณะการเผยแพร่ | Jolpica ระบุ non-commercial และ CC BY-NC-SA 4.0 ส่วน OpenF1 ระบุขอบเขต personal/educational/non-commercial ในหน้า access ตรวจรูปแบบเผยแพร่ ใส่เครดิต และตรวจสิทธิ์สื่อแยกก่อน deploy. [Jolpica Terms](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md) · [OpenF1 Access](https://openf1.org/) |

## 16. Optional Future Features

- **ต่อยอดหน้า `/` ตามลำดับที่เสนอ** ปฏิทินและตารางสุดสัปดาห์จริง → สนามถัดไปและ countdown → คะแนนสะสมนักขับและทีม → ตารางผลแข่งในเว็บ ฟีเจอร์เหล่านี้ต้องอนุมัติตำแหน่งและขอบเขต UI ก่อน ส่วนลิงก์ผลการแข่งขันเดิมยังอยู่ในรอบแรก
- **รายละเอียดเพิ่ม** ข้อมูลสนาม ควอลิฟายและ Sprint ผลแต่ละเซสชัน และสถิติย้อนหลัง เสนอเมื่อมีจุดแสดงข้อมูลในเว็บที่ได้รับอนุมัติ โดยไม่จำเป็นต้องเพิ่ม route รอบแรก
- **OpenF1 archive** Lap/sector times, tyre strategy, pit stops, weather, race control, driver comparison, telemetry, positions และ team radio พิจารณาทีละกลุ่มหลังอนุมัติ UI ตรวจความครอบคลุมย้อนหลังตั้งแต่ 2023 และตรวจสิทธิ์สื่อสำหรับ radio ตามการใช้งานจริง

## ประเด็นสำหรับอนุมัติ

1. ให้แถบผลแข่งและการ์ดแสดงสนามล่าสุดที่ Jolpica มีผลเผยแพร่ในฤดูกาลที่เลือกหรือไม่ ข้อเสนอคือใช้คำนิยามนี้เพื่อคงลักษณะ snapshot รายสนาม และแสดงชื่อสนามกำกับเสมอ
2. หากไม่มีผลของฤดูกาลที่เลือกและบริการล่ม ให้ใช้ snapshot กาตาร์เฉพาะเมื่อยืนยันได้ว่าหน้ากำลังแสดงฤดูกาล 2026 หรือไม่ ข้อเสนอคือเก็บทางเลือกนี้เพื่อให้ผู้ใช้ยังอ่านข้อมูลเดิมได้ พร้อมป้ายวันที่และแหล่งอ้างอิง หน้า season อื่นแสดงสถานะตามจริง
3. ให้รอบแรกใช้ Next.js runtime บน host เดิมและคงลิงก์ผล Formula 1 หรือไม่ ข้อเสนอคือใช้ลิงก์ตรงกาตาร์เมื่อข้อมูลตรงกับ snapshot และใช้หน้าผลรวมฤดูกาลของ Formula 1 สำหรับสนามที่ยังไม่มี deep link ที่ตรวจแล้ว ยืนยัน host และ deploy branch ก่อนเลือกวิธี cache ฝั่ง production
