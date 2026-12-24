import * as T from 'three';
import { parts } from './parts';

export function buildCar() {
  const root=new T.Group();
  const groups=new Map<string,T.Group>();
  const flaps:T.Object3D[]=[];
  const steering:T.Group[]=[];
  const paint=new T.MeshStandardMaterial({color:0xac152b,metalness:.45,roughness:.31});
  const trim=new T.MeshStandardMaterial({color:0x242a31,metalness:.48,roughness:.39});
  const alloy=new T.MeshStandardMaterial({color:0xabb3bf,metalness:.8,roughness:.36});
  const rubber=new T.MeshStandardMaterial({color:0x19191c,roughness:.94});
  const carbon=document.createElement('canvas');
  carbon.width=carbon.height=32;
  const ctx=carbon.getContext('2d')!;
  for(let x=0;x<8;x++)for(let y=0;y<8;y++){
    ctx.fillStyle=(x+y)%4<2?'#383942':'#25272c';
    ctx.fillRect(x*4,y*4,4,4);
  }
  const weave=new T.CanvasTexture(carbon);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;
  weave.repeat.set(12,9);weave.colorSpace=T.SRGBColorSpace;
  trim.map=weave;trim.color.set(0xffffff);
  for(const item of parts){
    const group=new T.Group();
    group.position.fromArray(item.position);
    group.name=item.id;groups.set(item.id,group);root.add(group);
  }
  function mesh(id:string,geometry:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);groups.get(id)!.add(m);return m;
  }
  function box(id:string,w:number,h:number,l:number,mat=paint,x=0,y=0,z=0){
    return mesh(id,new T.BoxGeometry(w,h,l),mat,x,y,z);
  }
  function shape(id:string, stations:number[][],material=paint){
    const vertices:number[]=[], indices:number[]=[];
    stations.forEach(([z,w,h])=>{
      vertices.push(-w*.5,-h*.4,z,w*.5,-h*.4,z,w*.38,h*.6,z,-w*.38,h*.6,z);
    });
    for(let i=0;i<stations.length-1;i++)for(let side=0;side<4;side++){
      const a=i*4+side,b=i*4+(side+1)%4;
      indices.push(a,b,a+4,b,b+4,a+4);
    }
    indices.push(0,2,1,0,3,2);
    const end=(stations.length-1)*4;
    indices.push(end,end+1,end+2,end,end+2,end+3);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const object=mesh(id,geo,material);object.material.side=T.DoubleSide;
  }
  function tube(id:string,points:number[][],r:number,mat=trim){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(id,new T.TubeGeometry(curve,16,r,8),mat);
  }
  shape('nose',[[-1,.64,.42],[-.35,.54,.35],[.66,.26,.22],[.85,.2,.17]]);
  shape('monocoque',[[-.78,.78,.57],[-.46,.94,.62],[.46,.8,.56],[.76,.62,.45]]);
  shape('engine-cover',[[-1.02,.27,.26],[-.38,.58,.52],[.52,.61,.66],[.83,.43,.57]]);
  shape('floor',[[-2,1.64,.09],[-1.35,1.85,.1],[.8,1.88,.1],[1.43,.68,.09]],trim);
  box('diffuser',1.45,.11,.78,trim).rotation.x=.22;
  for(const x of [-.56,-.28,0,.28,.56])box('diffuser',.025,.19,.69,trim,x,.05).rotation.x=.22;
  box('front-wing',2.04,.07,.34,trim);
  box('rear-wing',1.66,.075,.33,trim);
  for(const side of [-1,1]){
    const wing=box('front-wing',.9,.055,.23,paint,side*.45,.09,-.16);flaps.push(wing);
    const end=box('endplates',.07,.32,.55,trim,side*.99-.99,.018);
    end.rotation.x=-.09;
    box('rear-wing',.06,.5,.56,paint,side*.83,-.09);
    box('rear-wing',.065,.55,.13,trim,side*.29,-.30);
    const sidepod=box('sidepods',.48,.44,1.45,paint,side*.61-.63,0,.08);
    sidepod.rotation.y=side*.12;
    box('sidepods',.36,.25,.09,trim,side*.64-.63,.05,.78);
    box('brake-ducts',.12,.26,.22,trim,side*.83-.83);
    for(const kind of ['front','rear']){
      const wheel=groups.get(kind+'-tyres')!;
      const half=wheel.position.x;const x=side*half-half;
      const pivot=new T.Group();pivot.position.x=x;wheel.add(pivot);
      const tyre=new T.Mesh(new T.CylinderGeometry(.47,.47,kind==='front'?.34:.43,40),rubber);
      tyre.rotation.z=Math.PI/2;pivot.add(tyre);
      const wheelFace=new T.Mesh(new T.CylinderGeometry(.27,.27,.035,32),alloy);
      wheelFace.rotation.z=Math.PI/2;wheelFace.position.x=side*(kind==='front'?.174:.219);pivot.add(wheelFace);
      const rim=new T.Mesh(new T.TorusGeometry(.405,.012,6,40),paint);rim.rotation.y=Math.PI/2;rim.position.x=wheelFace.position.x;pivot.add(rim);
      if(kind==='front')steering.push(pivot);
      const suspension=groups.get(kind+'-suspension')!;
      for(const y of [-.12,.10]) tube(kind+'-suspension',[[side*.36-suspension.position.x,y,.24],[side*.91-suspension.position.x,y-.08,0],[side*.36-suspension.position.x,y,-.32]],.038);
    }
  }
  flaps.push(box('rear-wing',1.52,.07,.24,paint,0,.13,-.15));
  tube('halo',[[-.34,-.14,-.38],[-.3,.04,.03],[0,.065,.36],[.3,.04,.03],[.34,-.14,-.38]],.051);
  tube('halo',[[0,.06,.36],[0,-.21,.49]],.047);
  box('cockpit',.54,.045,.88,rubber);
  box('cockpit',.44,.26,.15,rubber,0,.09,-.34).rotation.x=-.24;
  box('steering',.36,.17,.075,trim);
  box('steering',.16,.072,.08,alloy,0,.02,.02);
  box('airbox',.33,.28,.35,paint);
  box('airbox',.22,.14,.04,trim,0,.02,.18);
  box('power-unit',.62,.42,.84,alloy);
  for(const x of [-.2,.2])box('power-unit',.2,.18,.67,trim,x,.22);
  box('power-unit',.44,.18,.35,paint,0,-.12,.59);
  shape('gearbox',[[-.44,.18,.25],[.2,.46,.35],[.37,.58,.41]],alloy);
  return {root,groups,flaps,steering};
}
