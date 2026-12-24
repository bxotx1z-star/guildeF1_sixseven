import { existsSync } from 'node:fs';
import { Explorer } from './explorer';
export const metadata={title:'F1 Car Explorer 2026 | F1 Guide'};
export default async function Page({searchParams}:{searchParams:Promise<{part?:string}>}){
  const modelUrl=['glb','gltf'].map(ext=>'/models/f1_concept_2026.'+ext).find(url=>existsSync('public'+url));
  return <Explorer modelUrl={modelUrl} initial={(await searchParams).part}/>;
}
