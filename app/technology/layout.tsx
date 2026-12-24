import { SiteHeader } from '../site-header';
export default function Layout({children}:{children:React.ReactNode}) {
  return <><SiteHeader page="data" skipTo="#technology-content" skipLabel="ข้ามไปยังเนื้อหา"/>
    <main className="shell" id="technology-content" tabIndex={-1}>{children}</main></>;
}
