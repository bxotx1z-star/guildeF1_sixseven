import { SiteHeader } from '../site-header';
import s from './engineer.module.css';
export function EngineerPage({title,children,workspace = false}:{title:string;children:React.ReactNode;workspace?:boolean}){
  return <><SiteHeader page="data" skipTo="#engineer" skipLabel="ข้ามไปยังเนื้อหา"/>
    <main id="engineer" tabIndex={-1} className={'shell '+s.page+(workspace?' '+s.workspace:'')}><h1>{title}</h1>{children}</main></>;
}
