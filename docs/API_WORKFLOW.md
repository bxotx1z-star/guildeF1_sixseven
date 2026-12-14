# F1 Guide — API Workflow

สถานะ: ข้อเสนอสำหรับ implementation หลังอนุมัติ ผลสำรวจและ endpoint probes อยู่ใน [API Mapping](API_MAPPING.md) งานและเกณฑ์ตรวจรับรายข้ออยู่ใน [TASKS.md](../TASKS.md)

## 9. Cache Strategy

เริ่มด้วย bounded in-memory cache ฝั่ง Node ของ Next.js สำหรับ deployment แบบ process เดียว ซึ่งรองรับทั้ง freshness, `fetchedAt`, stale-if-error และ in-flight dedup ด้วย key เดียวกัน เก็บเฉพาะ normalized value ที่ตรวจครบหรือผลว่างที่ยืนยันแล้ว จำกัดจำนวน entry และขนาดรวมด้วย LRU โดยเริ่มที่ 256 entries / 8 MiB และปรับจากการวัดจริง ล้าง pending promise หลังงานเสร็จแม้ถูกยกเลิก เมื่อ runtime มีหลาย instance, region หรือ cold start ให้ตรวจว่ามี cache/rate controls ของ host ที่แชร์และใช้ได้ในแผนเดิมหรือไม่ ทางเลือกคือแบ่งงบรวมต่อ process เมื่อจำนวน egress workers มีเพดานที่ยืนยันได้ การรับประกัน stale ข้าม restart ต้องมี cache ของ host ที่พิสูจน์แล้ว. [Next.js Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting)

| Resource | Fresh TTL ตามแผน | อายุสูงสุดของ stale | นโยบาย |
| --- | --- | --- | --- |
| `current` season alias + calendar | 6 ชม. ปกติ / 1 ชม. ใกล้ weekend | 72 ชม. | reuse response สำหรับ resolve season และปฏิทิน ทำ revalidation เมื่อมี request ถัดไป หลังเปลี่ยนปีใช้ `current` ที่ตรวจแล้วก่อนสรุปว่าข้อมูลเป็นของฤดูกาลใหม่ |
| Calendar ของฤดูกาลที่กำลังแข่ง | 6 ชม. / 1 ชม. ในช่วง 48 ชม. ก่อนถึง 24 ชม. หลังเวลาเริ่ม Race | 72 ชม. | ใช้ latest accepted calendar ภายในอายุรวมจนกว่าข้อมูลใหม่ตรวจผ่าน |
| Last published results ซึ่งเป็น roster feed, standings ที่อนุมัติ และผลของรอบปัจจุบันที่เปิดดู | 1 ชม. / 15 นาที ในช่วงหลัง session ที่เกี่ยวข้องถึง 48 ชม. หลัง Race เริ่ม | 72 ชม. | จุดเริ่มใช้เวลาสุดท้ายที่มีในตารางหรือเวลาของ session จากข้อมูลที่ตรวจแล้ว หากยังไม่มีเวลาให้ใช้ TTL ปกติ |
| เก็บผลตาม round และปีที่ปิดฤดูกาลแล้ว ปฏิทินย้อนหลัง profiles และ circuits | 7 วัน | 30 วัน | อนุญาต revalidation เพื่อรับ corrections รักษา `season` และ `round` ของข้อมูลจริง |
| Seasons list | 24 ชม. | 7 วัน | โหลดเมื่อจำเป็นสำหรับ season selector และ cache ข้ามผู้ใช้ |
| OpenF1 historical ที่เปิดใช้หลังอนุมัติ | 24 ชม. สำหรับ session ช่วง 7 วันล่าสุด / 7 วันสำหรับ session เก่ากว่า | 7 วัน / 30 วันตามลำดับ | แยก key ตาม session, driver และ time window ใช้ server cache สำหรับ payload ที่จัดขนาดแล้ว |
| Empty/404 ที่ตรวจบริบทแล้ว | 5 นาที รอบที่อาจมีข้อมูลเพิ่ม / 24 ชม. สำหรับ session เก่าที่ยืนยันว่าไม่มีข้อมูล | ไม่มี | แยกจาก last-known-good และจากข้อผิดพลาด 5xx/network/validation ไม่ใช้ cache ของข้อมูลว่างมาล้างผลเดิมเมื่ออยู่ระหว่างรอประกาศ |

Key เริ่มจาก `provider + dataset + schemaVersion + season + round/session/driver + canonical filters` ใช้ key ของ season ที่ resolve แล้วกับผลแข่ง เก็บ `current` เป็น alias แยกและจำกัดอายุ ไม่ key ตามภาษาเมื่อเก็บ normalized data การจัดรูปแบบ `Asia/Bangkok` ทำตอน mapping สำหรับ UI แยก time-window keys และ normalize ลำดับ filters เพื่อป้องกัน key แตกจาก query ที่เทียบเท่ากัน จำกัดจำนวน selection ที่ทำ cache miss ได้ผ่าน allowlist และ validation

Cache hit ใช้ข้อมูลทันที เมื่อหมด TTL ให้มี refresh เดียวต่อ key และต่อ instance ด้วย shared promise ใช้ stale ระหว่าง refresh เฉพาะ runtime ที่รับประกัน lifecycle งานเบื้องหลัง หาก host จบงานพร้อม response ให้ revalidate ใน request ภายใน deadline และคืน last-known-good เมื่อ refresh ผิดพลาด เมื่อพ้นอายุสูงสุดหรือ cache หาย ให้ใช้ UI empty/error ที่ตรงสาเหตุ `fetchedAt` หมายถึงเวลาที่รับ payload สำเร็จ และ `asOfRace`/`asOfSession` บอกอายุของเนื้อหาจริง แม้ผู้ให้บริการเพิ่งส่งผลของสนามก่อนหน้า

## 10. Rate Limit Strategy และ Reliability

| Provider | Free tier ตามเอกสาร | งบเริ่มต้นรวมต่อ egress deployment ที่เสนอ |
| --- | --- | --- |
| Jolpica unauthenticated | 4 requests/s และ 500 requests/h ต่อ IP หรือ token ที่แชร์ | 2 requests/s และ 350 requests/h |
| OpenF1 Community | 3 requests/s และ 30 requests/min สำหรับ historical ตั้งแต่ 2023 | 2 requests/s และ 20 requests/min เมื่อฟีเจอร์ได้รับอนุมัติ |

ตรวจ quota อีกครั้งก่อนปล่อย Jolpica ระบุว่าเพดานอาจลดลงได้ กันงบสำหรับ retry และงานที่ใช้ egress ร่วมกัน วัด upstream จริงหลัง dedup และห้ามคูณงบตามจำนวน instance หากหลาย instance แชร์ IP ถ้าควบคุม budget รวมจาก cache/limiter ของ host หรือเพดานจำนวน process ไม่ได้ ให้ประเมิน static snapshot สำหรับ host นั้นก่อนปล่อย. [Jolpica Rate Limits](https://github.com/jolpica/jolpica-f1/blob/main/docs/rate_limits.md) · [OpenF1 Community](https://openf1.org/)

| กรณี | พฤติกรรมที่เสนอ |
| --- | --- |
| Timeout และ abort | 2.5 วินาทีต่อ attempt และ deadline ประมาณ 6 วินาทีต่อ resource รวมคิวและ retry ใช้ `AbortController` กับ request/body client ที่เปลี่ยนตัวกรองยกเลิก subscription ของตัวเอง Shared request ทำต่อเมื่อยังมี consumer หรือยังมีเหตุผลที่จะเติม cache ภายใน deadline |
| 429 | อ่าน `Retry-After` ทั้งแบบวินาทีและ HTTP date ตั้ง cooldown ของ provider ภายในขอบเขต limiter เดิม เมื่อไม่มี header ใช้ cooldown เริ่ม 60 วินาทีแล้วเพิ่มแบบ bounded สำหรับ 429 ซ้ำ ใช้ last-known-good ถ้ามี เคารพเวลาที่ระบุแม้ผู้ใช้กด retry |
| 404 / 200 empty | แยก selection ที่ถูกต้องแต่ยังไม่ประกาศผลหรือไม่มีข้อมูลย้อนหลัง ออกจากเส้นทางผิด/response ผิด contract ให้แสดง unavailable หรือ empty ตามชนิด เก็บ negative cache สั้นตามตารางและระงับ automatic retry |
| 500/502/503/504 และ network | Retry GET ได้สูงสุด 1 ครั้งเมื่อยังอยู่ใน deadline และ budget ใช้ exponential backoff แบบ capped ตาม attempt (base 250ms + jitter) แล้วใช้ stale หรือ error state สำหรับ 503 ที่มี `Retry-After` ให้เคารพกำหนดเวลา |
| 400/401/403 หรือ validation | หยุด automatic retry แยก input validation, access/auth restriction และ contract drift ติดตาม error ตาม provider, status และ resource เก็บข้อมูลสำเร็จเดิมไว้ กรณี OpenF1 อยู่ในช่วง live ให้ status unavailable |
| Pagination ของ Jolpica | `limit=100`, `offset` และ `MRData.limit/offset/total` ตรวจ progression ของ offset และ total รวมหน้าของ race เดียว ตัดแถวซ้ำที่ข้อมูลตรงกันและเก็บผลคนละรายการไว้ หยุดเมื่อถึง total หรือเจอหน้าไม่คืบ ตั้งเพดานตาม resource เช่น 2 หน้าใน home path และโหลดประวัติเพิ่มตามที่ขอ ความผิดพลาดกลางชุดใช้ complete stale data หรือสถานะ partial/unavailable ที่ชัดเจน |
| โหลด OpenF1 ตามบริบท | ใช้ meeting/session ที่เจาะจง เมื่อผู้ใช้เปิดรายละเอียดจึงโหลด driver และช่วงเวลา telemetry เช่น จำกัดช่วงเริ่มต้น 60 วินาทีต่อคน บังคับ start/end ที่อยู่ใน session และ cap bytes/records ฝั่ง server แบ่งตามเวลาเมื่อจำเป็น ไม่มี `limit`/`offset` สมมติสำหรับ OpenF1 เก็บ null gaps และลดความละเอียด chart ตามชนิด channel โดยคง transition ของเกียร์/เบรกและสัญญาณสำคัญ. [OpenF1 Data Filtering](https://openf1.org/docs/#data-filtering) |

วัด cache hit ratio, upstream attempts ต่อ provider, latency p50/p95, status 429/5xx, stale age และ validation failures จาก logs ของ host โดยใช้ metadata ที่ไม่เก็บ payload ใหญ่ Retry button ใช้ policy เดิมและรับผลจาก pending request ได้ Countdown tick ใน browser ได้ตามการแสดงผลโดยไม่เขียน request upstream เมื่อ countdown ถึงศูนย์หรือ tab กลับมาให้ใช้ TTL ปกติและการนำทาง/refresh ของผู้ใช้

## UI states และ regression

| State | ตำแหน่งและพฤติกรรม |
| --- | --- |
| Loading / Skeleton | คง header, skip link, anchor และขนาดการ์ดเดิม แสดง placeholder ใน race strip และกริด ใช้ข้อความ `role="status"` เดียวและไม่ย้าย focus |
| Empty | แสดงเมื่อ API ตอบสำเร็จและยืนยันว่าฤดูกาลหรือ session ยังไม่มีผล แสดงปฏิทินเมื่อฟีเจอร์นั้นเปิดใช้และมีข้อมูล |
| Error และ Retry | แสดง inline ในส่วนที่ล้มเหลว คงส่วนอื่นและลิงก์ทางการ ให้ retry ที่ pending/disabled ระหว่าง refresh ระบุเวลาที่ลองใหม่ได้เมื่อมี cooldown |
| Stale | ใช้ cache ในขอบเขต season เดียวกัน พร้อมวันที่รับข้อมูลและชื่อสนามเดิม สำหรับ snapshot กาตาร์ 2026 แสดงแหล่งอ้างอิงและวันที่แข่งของ snapshot แยกจาก timestamp ของ API |
| Unavailable | แสดงเมื่อ provider ไม่มี field, coverage, ภาพที่ใช้ได้ หรือ access tier ไม่รองรับ สำหรับเวลา date-only แสดงวันและข้อความว่าเวลายังไม่ประกาศ สำหรับภาพใช้ชื่อและพื้นหลังเดิม |

ทดสอบการ์ดและ `data-team` ที่ขนาด 359, 360, 660, 1024 พิกเซลและ desktop ตรวจ anchor, skip link, team cross-links, fallback สื่อ, focus, reader status และ layout shift ขณะโหลด ตรวจ `/basics` และ `/basics/steering-wheel` ด้วยและไม่มี WebGL/GLB ตามพฤติกรรมเดิม เก็บการ attribution สื่อของ Formula 1 และโมเดลตามแหล่งเดิม แสดง Jolpica และเวลาที่รับข้อมูลในส่วนใหม่ตามสมควร

## 11. Development Workflow และ Deployment

| Phase | ขอบเขตและ gate |
| --- | --- |
| 0 — Audit | เสร็จในรอบเอกสาร ตรวจ checkout, routes, data, API docs, public GET samples และข้อจำกัด บันทึก deployment ที่ยังไม่ยืนยัน |
| 1 — API Foundation | หลังอนุมัติ ยืนยัน host/licensing, สร้าง clients, services, models, validation, normalizers, cache และ error handling พร้อม fixture tests |
| 2 — Core Integration | เปลี่ยนแถบผลล่าสุดและกริดนักขับ/ทีมของ `/` ทีละส่วน ใช้ชุดผลเดียวกัน ตรวจ alias, สื่อ, official links และ data states ปฏิทิน/สนามถัดไป/countdown/standings/ตารางผลในหน้าใช้ลำดับที่เสนอเมื่อมีอนุมัติ UI |
| 3 — Extended Integration | เพิ่ม season selector ใน `/` และตรวจข้อมูลอดีตหลังอนุมัติ placement ขยาย circuit info, qualifying/sprint/session results และ historical statistics เมื่อมีตำแหน่ง UI ที่ได้รับอนุมัติ |
| 4 — OpenF1 | หลังอนุมัติฟีเจอร์ เพิ่ม providers/crosswalk และทดลอง archived session จำนวนจำกัดก่อนขยาย |
| 5 — Optimization | ดูขนาด payload, duplicate bursts, `fetchedAt`, quota, loading และ error จาก staging ลด upstream, JS และ chart samples ตามการวัด |
| 6 — Testing & Deployment | เลือก branch/host ที่ใช้จริง ตรวจ `npm ci`, `npm run typecheck`, unit, integration, response fixtures, regression, responsive, rate-limit และ `npm run build` ตรวจ `npm run start` หรือ adapter ของ host และ egress User-Agent ทดสอบ no-network build ตอน production runtime เป็นผู้ดึงข้อมูล |

### ถ้า deployment เดิมเป็น static-only

ตรวจว่า host หรือ CI เดิมมี schedule ที่รองรับโดยไม่มีค่าใช้จ่ายเพิ่มหรือไม่ เสนอ job แบบ server-side ใช้ User-Agent และ budget เดียวกัน ดึง/validate เฉพาะ season ที่รองรับ เขียน snapshot JSON แบบ atomic ก่อน build พร้อม source, `fetchedAt`, as-of round และถือ snapshot ที่ผ่านครั้งก่อนเมื่อ refresh fail Browser อ่านไฟล์จาก origin เดิมและเลือกปีจากรายการ snapshot ที่มี หน้าและ image assets ตรวจ compatibility กับ static export ของ Next.js รวมถึง `next/image` loader หรือ unoptimized option หาก schedule ของ host ทำไม่ได้ ข้อมูลจะเปลี่ยนตามการ deploy เท่านั้น เจ้าของโครงการต้องยืนยันแนวทางที่ยอมรับก่อนลงมือ. [Next.js Static Exports](https://nextjs.org/docs/app/guides/static-exports)

## 15. Estimated API Usage

ตัวเลขด้านล่างอิงหนึ่ง active season, หนึ่ง shared cache ที่ใช้ได้ต่อเนื่อง, มี traffic ต่อ TTL, หนึ่งหน้าต่อ resource, ไม่มี retry และใช้ค่าประมาณสูงเมื่อครบ TTL เสมอ ตัวเลขเป็น upstream requests รวมทั้ง deployment ต่อช่วงเวลา

| สถานการณ์ | Jolpica | OpenF1 |
| --- | ---: | ---: |
| หน้าแรก cold cache ค่าเริ่มต้น | 2 ครั้ง (`current/races` + ผลล่าสุดของปีที่ resolve) | 0 |
| เปิด season เดิมซ้ำระหว่าง TTL | 0 | 0 |
| Active home วันปกติ | ประมาณ 28/วัน (`24 × Results` + `4 × Calendar`) | 0 |
| Active home ช่วงเร่ง refresh 24 ชม. | ประมาณ 120/วัน หรือ 5/ชม. (`96 × Results` + `24 × Calendar`) | 0 |
| เมื่อเปิดทั้งสอง standings ช่วงเร่ง refresh | เพิ่มได้ 8/ชม. สำหรับ 2 feeds แบบ TTL 15 นาที รวมประมาณ 13/ชม. | 0 |
| ฤดูกาลย้อนหลังที่เปิดครั้งแรก | สูงสุดประมาณ 2 ต่อปีที่ cache miss สำหรับ calendar + result ถ้าข้อมูลอยู่หน้าเดียว ผลตาม round คิดเพิ่มต่อการเลือกจริง | 0 |
| OpenF1 archive ที่อนุมัติ เปิดตัวอย่าง cold session | 0 เพิ่มเมื่อมี race context ใน cache | ประมาณ 5 ครั้ง (`meetings`, `sessions`, `drivers`, `laps`, `car_data` ที่จำกัดช่วง) เพิ่ม 1 ต่อ telemetry window/driver ใหม่เมื่อ cache miss |

สูตรเพิ่มเติมคือ cache misses ของ dataset/season/instance × จำนวน pages + retries + bounded fallback probes ถ้า `last` ยังว่างหรือชี้ความหมายผิดบริบท fallback ใช้ได้ถึง 2 round probes ต่อการ resolve ชุดเดียวภายใต้ budget เดิม กรณีใกล้เพดานใช้ cached data และเลื่อน enrichment ข้อมูลตัวเลขจริงต้องเก็บจาก staging และ deployment ที่ยืนยันแล้ว
