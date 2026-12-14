# F1 Guide — API Architecture

สถานะ: ข้อเสนอสำหรับ Next.js App Router ใน `develop` ดู [ขอบเขตการอนุมัติ](API_INTEGRATION_PLAN.md) และ [endpoint ที่ตรวจแล้ว](API_MAPPING.md)

## 6. สถาปัตยกรรมที่เสนอ

| ชั้น | หน้าที่ |
| --- | --- |
| API client ฝั่ง server | สร้าง URL จาก endpoint allowlist แยกฐาน `https://api.jolpi.ca/ergast/f1/` และ `https://api.openf1.org/v1/` กำหนด timeout และ transport errors ส่ง `Accept: application/json` และ User-Agent ระบุชื่อ/เวอร์ชันแอปให้ Jolpica ตรวจการ redirect หรือปฏิเสธ redirect ที่ออกนอก provider |
| API services | ให้บริการ race calendar และ last published results เป็นสอง resource ผ่าน client กลาง จัด pagination ใน Jolpica และบังคับประเภทรายการ/filters สำหรับ OpenF1 เมื่ออนุมัติ |
| Validation | รับ payload เป็น `unknown` ตรวจ HTTP, content type, limit/offset/total และ shape ของรายการ ตรวจ season/round ที่ตอบกลับ ตรวจ field ที่ใช้จริงและปฏิเสธค่าผิดรูป เช่น numeric string ว่าง วันที่เกินจริง หรือ NaN ข้อมูลเสริมที่ขาดเก็บเป็น `null` พร้อมบันทึกสาเหตุเมื่อมีผลต่อ UI |
| Normalization | แปลง DTO เป็น models ตามด้านล่าง เก็บ source ID และหน่วยเวลาให้ชัดเจน แปลง ISO timestamp มี offset เป็น UTC และคง date-only แยก รวมหน้าผลแข่งที่แบ่งมาจาก race เดียวกัน |
| Cache และ errors | cache เฉพาะข้อมูลที่ validate/normalize แล้วและเก็บเวลา `fetchedAt` ควบคุม request budget, retry, cooldown และ dedup ข้าม component ภายใน instance ขอบเขตและ TTL อยู่ใน [workflow](API_WORKFLOW.md) |
| Page mapping | สร้าง view model สำหรับ race strip, driver grid และ team grid จากผลสนามชุดเดียวกัน รวมชื่อไทยที่ตรวจแล้ว ลิงก์ทางการและ media alias จากข้อมูลใน repo |
| UI | `Home` เป็น Server Component เรียก service ใน process เดียว ใช้ Suspense ล้อมส่วนข้อมูลเพื่อ stream shell หาก host รองรับ ส่วน retry ใช้ client ขนาดเล็กเพื่อเรียก `router.refresh()` และแสดง pending ส่วน countdown ในฟีเจอร์เสริมอ่านค่า target จาก server และนับในเครื่อง |

`app/layout.tsx` เป็นที่เก็บ metadata กลางและ font imports ส่วน `Home` รับ `searchParams` แบบ async สำหรับ `?season=YYYY` ค่าเริ่มต้นอ่านจาก `current/races.json` แล้วใช้ปีที่ resolve เป็นตัวเลขใน key และ endpoint ผลแข่ง ตรวจ query ให้เป็นปีหนึ่งค่าแบบสี่หลัก ระหว่าง 1950 ถึงปีปัจจุบันที่กรุงเทพฯ บวกหนึ่งเพื่อให้เข้าถึงฤดูกาลที่ประกาศล่วงหน้า ใช้ปฏิทินของปีที่ขอเป็นหลักฐานว่า API มีฤดูกาลนั้น ถ้าปฏิทินตอบสำเร็จแต่ไม่มีข้อมูลให้แสดง empty โดยไม่เรียกผลแข่งต่อ ตัวเลือกที่แสดงบน UI ใน Phase 3 อิง `seasons.json` ที่อ่านแบบแบ่งหน้าและใช้ URL เดิม ป้ายปีของคู่มือยังอิงบริบทการเขียนของหน้านั้น. [Next.js Page API](https://nextjs.org/docs/app/api-reference/file-conventions/page) · [Formula 1 season index](https://www.formula1.com/en/results/2026/races)

### การเลือกสนามล่าสุดและสนามถัดไป

1. อ่านปฏิทินที่ validate แล้วสำหรับฤดูกาลนั้น ใช้ response ของ `current/races.json` ซ้ำในกรณีค่าเริ่มต้น เทียบ `season` และ `round` ของผล `{season}/last/results.json` กับปฏิทิน รับสนามเมื่อได้ผลที่ parse ครบและอยู่ในฤดูกาลที่ขอ แสดงคำว่า “สนามล่าสุดที่มีผล” พร้อมรอบและวันที่เมื่อ upstream ยังส่งผลสนามก่อนหน้า
2. เมื่อ `last` สำเร็จแต่ผลยังว่างหรือชี้ไปยังสนามที่ยังไม่ประกาศ ให้ใช้ last-known-good ฤดูกาลเดียวกัน หรือ probe ผลตาม round ล่าสุดที่ตารางระบุว่าเริ่มไปแล้ว สูงสุด 2 รอบตาม budget เรียงจากใหม่ไปเก่า เมื่อยังไม่มีผลให้แสดง empty หรือ unavailable ตามหลักฐาน หากปฏิทินล่มและมีผล `last` ที่ยืนยันได้ว่าเป็นฤดูกาลที่ขอ ใช้ผลชุดนั้นกับ roster และงดการคำนวณที่ต้องใช้ปฏิทิน
3. เมื่อเปิดฟีเจอร์สนามถัดไป ให้เลือกกรังด์ปรีซ์แรกที่ยังไม่เริ่มจากปฏิทินที่ validate แล้ว ใช้เวลาปัจจุบันเทียบ UTC ถ้ามีเพียงวันที่ที่ยังไม่ผ่าน แสดงวันและป้ายว่ารอประกาศเวลาโดยไม่เปิด countdown เมื่อจบปฏิทินให้แสดงสถานะไม่มีสนามถัดไปในฤดูกาลนั้น การเปลี่ยนวันหรือยกเลิกอิง schedule ที่รับมาและป้าย as-of ของข้อมูล

`SiteHeader` รับผลลิงก์ตามบริบทผ่าน prop จากหน้าแรก หน้าคู่มือและ W11 ใช้ลิงก์ผลรวมทางการ `https://www.formula1.com/en/results` จึงไม่มี upstream call ของสองหน้า ลิงก์ลึกกาตาร์ใช้เมื่อ match จาก `season` และ `circuitId` ที่ตรวจแล้ว กรณีอื่นใช้ `https://www.formula1.com/en/results/{season}/races` เป็น fallback โดยปรับข้อความลิงก์ให้ตรงหน้าปลายทาง `Race.url` ของ Jolpica เป็นลิงก์ข้อมูลสนามจาก Wikipedia. [Jolpica Results](https://github.com/jolpica/jolpica-f1/blob/main/docs/endpoints/results.md) · [Formula 1 2026 Results](https://www.formula1.com/en/results/2026/races) · [Formula 1 2025 Results](https://www.formula1.com/en/results/2025/races)

Route Handler แบบ same-origin ใช้เมื่อมี client ที่ต้องโหลดข้อมูลตามตัวกรองหลัง render เช่น OpenF1 telemetry ที่อนุมัติแล้ว ให้ handler เรียก services และ limiter เดียวกับการ render จำกัด query ที่อนุญาต และคืนเฉพาะข้อมูลสำหรับ UI พร้อม metadata หน้า Server Component เรียก service ใน process เพื่อลด HTTP hop. [Next.js Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)

## 7. Data Flow Diagram

```mermaid
flowchart LR
    Visitor[Browser] --> Home[Home Server Component]
    Home --> Overview[Roster and latest race service]
    Overview --> Cache[Validated cache and in-flight dedup]
    Cache -->|Miss or expired entry| Client[Rate-limited provider client]
    Client --> Jolpica[Jolpica calendar and results]
    Jolpica --> Normalize[Validate and normalize response]
    Normalize -->|Write validated result| Cache
    Cache -->|Fresh or eligible stale result| Overview
    Overview -->|Race and roster view model| Home
    Home -->|Race strip and grids| Visitor
    Visitor -->|Approved archive request| Handler[Optional same-origin Route Handler]
    Handler --> Archive[Optional archive service]
    Archive --> Cache
    Client -.->|Historical requests only| OpenF1[OpenF1]
    OpenF1 -.-> Normalize
```

## Unified models

เครื่องหมาย `?` ด้านล่างหมายถึง field ที่อาจไม่มี ค่าเวลา timestamp เก็บเป็น ISO UTC และ duration เก็บหน่วยระบุชัดเจน เก็บ `source` และ `fetchedAt` ใน envelope พร้อม `asOfRace` หรือ `asOfSession` เมื่อมีข้อมูลชุดนั้น เพื่อไม่สับสนระหว่างเวลารับข้อมูลกับวันที่แข่ง

| Model | Identity และ fields หลัก |
| --- | --- |
| `Driver` | canonical `jolpicaDriverId`, `givenName`, `familyName`, `code?`, `permanentNumber?`, `birthDate?`, `nationality?` กรณีมีแต่ OpenF1 เก็บ source identity แบบ scoped พร้อม `canonicalDriverId?` |
| `Constructor` | `constructorId`, `name`, `nationality?` สื่อและสีอ้างอิง media alias ภายนอก model ส่วนทีมที่นักขับสังกัดอิงผลของสนามหรือ roster ใน session |
| `Circuit` | `circuitId`, `name`, `locality?`, `country?`, `latitude?`, `longitude?`, `infoUrl?` และ optional `openF1CircuitKey` ที่ตรวจ mapping แล้ว |
| `Race` | `(season, round)`, `name`, `circuitId`, `raceDate`, `startsAtUtc?`, `officialResultsUrl?`, `sessions[]`, `openF1MeetingKey?` คำว่า last published แยกจากสถานะตามเวลาปฏิทิน |
| `Session` | `raceKey?`, `type`, `sourceSessionName?`, `startsAtUtc?`, `endsAtUtc?`, `localDate?`, `openF1SessionKey?`, `openF1MeetingKey?` ใช้ `raceKey + type` เมื่อชนิดไม่ซ้ำในสุดสัปดาห์ หรือ `source + sessionKey` เมื่อยังไม่จับคู่ |
| `RaceResult` | `raceKey`, `driverId`, `constructorId?`, `carNumber?`, `position?`, `positionText?`, `grid?`, `points?`, `laps?`, `status?`, `elapsedMs?`, `gapText?`, `fastestLapMs?` ใช้ `raceKey + driverId` ใน roster view ส่วนผลรายแถวเก็บ qualifier ของรายการแข่งเมื่อข้อมูลย้อนหลังมีหลายแถว รองรับ NC/DNF/DNS/DSQ และเก็บข้อความ upstream แยกจากอันดับ |
| `DriverStanding` | `(season, asOfRound, driverId)`, `rank?`, `rankText?`, `points?`, `wins?`, `constructorIds[]` เก็บหลายทีมได้ตามข้อมูลจริง |
| `ConstructorStanding` | `(season, asOfRound, constructorId)`, `rank?`, `rankText?`, `points?`, `wins?` |
| `Lap` | `(sessionKey, sessionDriverKey, lapNumber)`, `startedAtUtc?`, `durationMs?`, `sectorMs[3]` ที่สมาชิกเป็น nullable, `pitOut?`, `speedTrapsKph?` |
| `Telemetry` | `(sessionKey, sessionDriverKey, timestampUtc)`, `speedKph?`, `rpm?`, `gear?`, `throttlePct?`, `brakeRaw?`, `drsCode?` เก็บ brake และ DRS ตามความหมายของ provider โดยระบุ encoding |
| `TyreStint` | `(sessionKey, sessionDriverKey, stintNumber)`, `compound?`, `lapStart?`, `lapEnd?`, `tyreAgeAtStart?` เก็บค่าที่ไม่รู้และช่วงที่ยังไม่ครบ |
| `PitStop` | `(sessionKey, sessionDriverKey, timestampUtc)` หรือ `(raceKey, driverId, stopNumber)` สำหรับ Jolpica, `lapNumber?`, `laneDurationMs?`, `stationaryDurationMs?` แยกระยะเวลาใน pit lane จากเวลาหยุดจริง |
| `Weather` | `(sessionKey, timestampUtc)`, `airC?`, `trackC?`, `humidityPct?`, `pressureMbar?`, `rainfall?`, `windDirectionDeg?`, `windSpeedMps?` เวลาตัวอย่างเก็บตามที่บันทึก |

## การจับคู่รหัสและกรณีขอบ

1. **Roster และหมายเลขรถ** ใช้ `Results[].Driver.driverId`, `Constructor.constructorId` และ `Results[].number` จากสนามเดียวกัน ค่า `permanentNumber` เป็นข้อมูลโปรไฟล์ จัดกลุ่มตาม constructor และคงผู้ที่มีผลเช่น NC/DNF โดยอิงจำนวนจริง ถ้า constructor ว่าง แสดงนักขับพร้อมสถานะทีมไม่ระบุ และงดลิงก์ทีมเฉพาะการ์ดนั้น กรณีนักขับมีหลายรายการในสนามเดียวให้คงรายการผลไว้และแสดงความสัมพันธ์ที่ตรวจได้ใน roster ลำดับการ์ดคงลำดับทีมและนักขับที่ mapping รู้จัก แล้วเรียงรายการใหม่อย่างคงที่เพื่อให้ DOM และ anchor เสถียร
2. **Asset และ UI aliases** ใช้ตารางจาก `app/season.ts` เช่น `russell` → `georus01`, `red_bull` → `redbullracing`, `rb` → `racingbulls`, `haas` → `haasf1team`, `aston_martin` → `astonmartin` รหัส CSS/anchor และ media key เป็น presentation identity แยกจาก `constructorId` จัด alias ที่ทับกันแบบรายฤดูกาลและใช้ fallback ของ CSS เมื่อไม่รู้สีหรือไม่มีไฟล์ เคารพชื่อที่ผู้ให้บริการใช้ และให้นามแสดงผลที่ผ่านการตรวจเป็นข้อมูลแยกหากต้องคงชื่อ `Kimi`
3. **Meeting และ circuit** เริ่มจากปีเดียวกันและ curated circuit crosswalk เทียบวันท้องถิ่นของสนามและช่วงเวลา race session โดยใช้ instant ที่ normalize แล้ว ตรวจชื่อ GP/ประเทศเป็นข้อมูลช่วยเมื่อมีหลายสนามที่ circuit เดียวกันในปีเดียวกัน แยก test meeting และ off-calendar records ผลที่กำกวมคง `openF1MeetingKey: null` และบันทึกเหตุผลเพื่อทบทวน
4. **Session** ใช้ `meeting_key` ที่จับคู่แล้วและ match ประเภทพร้อมเวลา `session_key` เป็นรหัสภายใต้ OpenF1 เท่านั้น map label เช่น Race, Qualifying, Sprint และ Sprint Shootout/Sprint Qualifying ตาม season ห้ามใช้ `latest` เป็น cache key ของข้อมูลย้อนหลัง
5. **Driver และ constructor ข้าม API** เก็บ OpenF1 roster ด้วย `(season, meeting_key, session_key, driver_number)` ตรวจชื่อและตัวย่อประกอบกับหมายเลขสนามและทีมของ Jolpica จากรายการใน weekend เดียวกัน ให้ curated override มี season/race range และหลักฐานเมื่อจำเป็น ใช้ team-name crosswalk แบบ season-scoped โดยรักษา constructor identity ของแต่ละยุค กรณีไม่แน่ชัดให้แสดงข้อมูล source เดียวหรือขึ้น `unavailable` สำหรับการเปรียบเทียบข้ามแหล่ง
6. **เวลาและสถานะ** ใช้เวลา UTC สำหรับคำนวณ และแสดง `Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', calendar: 'gregory' })` เพื่อคงปี ค.ศ. ตามหน้าปัจจุบัน เก็บวันอย่างเดียวเป็นวันตามปฏิทินแหล่งข้อมูลพร้อมข้อความว่าเวลายังไม่ประกาศ ระงับ countdown เมื่อเวลาไม่ครบ เมื่อเวลาเปลี่ยนหรือนับถึงศูนย์ใช้สถานะตามข้อมูลที่มีและไม่สรุปผลจากเวลาเริ่ม

## 8. Proposed File Changes

| สถานะ | ไฟล์เป้าหมาย | รายละเอียด |
| --- | --- | --- |
| มีอยู่ | `app/page.tsx` | ใช้ server data, แถบผลแข่งและกริดเดิม แทรก Suspense และ states ในตำแหน่งเดิม รองรับ query ฤดูกาล |
| มีอยู่ | `app/season.ts` | เก็บ editorial snapshot ที่มี provenance และ alias สำหรับสื่อ จัดการกรณี media key ที่ใช้ได้เฉพาะปี |
| มีอยู่ | `app/site-header.tsx`, `app/layout.tsx`, `app/globals.css` | เปลี่ยนผลลิงก์เป็น prop/default ใช้ metadata ที่ถูกต้องสำหรับทุกฤดูกาล เพิ่ม CSS states ขนาดเล็กด้วย token และ breakpoint เดิม |
| มีอยู่ | `README.md`, `PRODUCT.md` | หลัง approve และลงโค้ด อัปเดตวิธีรัน สื่อ ที่มา และความหมายของ roster ล่าสุดให้ตรงกับพฤติกรรมจริง ส่วน `GLOSSARY.md` ใช้บันทึกคำที่ตกลงกันแล้ว |
| เสนอใหม่ใน `app/` | `app/_f1/client.ts`, `app/_f1/jolpica.ts`, `app/_f1/models.ts`, `app/_f1/normalize.ts`, `app/_f1/cache.ts`, `app/_f1/home-data.ts` | โฟลเดอร์ private ของ App Router ใช้รวม client/errors, services, types, validation/normalization, cache/budget และ view mapping ตามลำดับ เพิ่มเฉพาะ model ที่เริ่มใช้จริงหลังอนุมัติ |
| เสนอใหม่ใน `app/` | `app/refresh-data.tsx` | ปุ่ม retry แบบ client ขนาดเล็กหากจำเป็นต้องแสดง pending และป้องกันกดซ้ำระหว่าง `router.refresh()` |
| เสนอใหม่เพื่อทดสอบ | `app/_f1/jolpica.test.ts`, `app/_f1/cache.test.ts`, `app/_f1/home-data.test.ts`, `app/_f1/fixtures/` | ชุด fixture และ tests แยกตามขอบเขตข้อมูล ทดสอบผ่าน `node:test` กับ TypeScript ตามแนวทางใน checklist |
| เสนอเมื่ออนุมัติ OpenF1 | `app/_f1/openf1.ts`, `app/_f1/identities.ts`, `app/api/f1/archive/route.ts` | เพิ่ม archived service, crosswalk และ Route Handler เมื่อมี client feature ที่ต้องโหลดข้อมูลเอง |

`app/basics/page.tsx`, `app/basics/steering-wheel/page.tsx`, `controls.ts`, `wheel-viewer.tsx`, `wheel-scene.ts` และ CSS ของแต่ละหน้าไม่มีการแก้ไขที่คาดว่าจะต้องทำในรอบแรก ผลจากการปรับ `SiteHeader` ถูกตรวจ regression บนทั้งสามหน้า
