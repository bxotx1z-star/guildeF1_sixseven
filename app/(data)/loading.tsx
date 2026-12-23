import s from './_dashboard/panel.module.css';
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className={s.loading}>
      กำลังโหลดข้อมูลการแข่งขัน…
    </div>
  );
}
