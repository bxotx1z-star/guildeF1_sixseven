import { SiteHeader } from '../site-header';
import styles from './_dashboard/panel.module.css';

export default function DataLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader page="data" skipTo="#data" skipLabel="ข้ามไปยังข้อมูล" />
      <main className={'shell ' + styles.main} id="data" tabIndex={-1}>
        {children}
      </main>
      <footer className={'shell ' + styles.source}>
        ข้อมูลจาก <a href="https://github.com/jolpica/jolpica-f1">Jolpica F1</a> ·
        จัดรูปแบบและคำนวณส่วนต่างคะแนนโดย F1 Guide
        {' · '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
      </footer>
    </>
  );
}
