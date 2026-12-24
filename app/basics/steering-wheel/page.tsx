import { existsSync } from 'node:fs';
import type { Metadata } from 'next';
import { SiteHeader } from '../../site-header';
import { WheelViewer } from './wheel-viewer';
import './wheel.css';

export const metadata: Metadata = {
  title: 'พวงมาลัย Mercedes W11 3D | F1 Guide',
  description: 'หมุนดูโมเดลพวงมาลัย Mercedes W11 และชี้ปุ่มเพื่อสำรวจหน้าที่ของแต่ละตัวควบคุม',
};

export default function SteeringWheelPage() {
  const modelUrl = ['glb', 'gltf'].map(ext => '/models/f1_steering_wheel_w11.' + ext)
    .find(url => existsSync('public' + url));
  return (
    <>
      <SiteHeader page="wheel" skipTo="#steering-wheel" skipLabel="ข้ามไปยังพวงมาลัย 3D" />
      <main className="wheel-page">
        <header className="shell wheel-toolbar">
          <h1 className="wheel-title" id="steering-wheel" tabIndex={-1}>พวงมาลัย <span lang="en">Mercedes W11 · 2020</span></h1>
        </header>
        <WheelViewer modelUrl={modelUrl} />
        <footer className="shell wheel-credit">
          {modelUrl && <a href="https://sketchfab.com/3d-models/f1-steering-wheel-w11-97e6f81365714a78a784c4bc92903b7b">ต้นฉบับโมเดล 3D โดย pawel7557</a>}
          <a href="https://www.mercedesamgf1.com/news/how-does-an-f1-steering-wheel-work">คู่มือพวงมาลัย Mercedes</a>
        </footer>
      </main>
    </>
  );
}
