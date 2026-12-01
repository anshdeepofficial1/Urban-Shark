import React,{useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {getGroundSurfaceHeight,WATER_LEVEL,ISLAND_HALF_EXTENT} from './BananaBayMap';
import {oceanWave} from '../utils/driving';

type Species='dolphin'|'shark'|'turtle'|'whale'|'fish'|'ray';
type Route={species:Species;x:number;z:number;r:number;phase:number;speed:number;scale:number;color:string};
const TYPES:Species[]=['dolphin','shark','turtle','whale','fish','ray'];
const COLORS=['#4a9dbb','#7b92a6','#5fa56c','#376888','#f9c24b','#a0b9cc'];
// Choose routes once. Sample the whole circle to avoid beaches and bridges.
export function makeMarineRoutes(high:boolean):Route[]{
 const routes:Route[]=[];
 let seed=19537;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let j=0;j<TYPES.length;j++){
   const species=TYPES[j],count=high?[9,7,9,3,14,7][j]:[4,3,4,2,6,3][j];
   for(let i=0,attempt=0;i<count&&attempt<500;attempt++){
     const r=(species==='whale'?18:species==='fish'?5:10)+random()*8;
     const x=(random()*2-1)*295,z=(random()*2-1)*295;
     let safe=true;
     for(let k=0;k<16;k++){const a=k*Math.PI/8,px=x+r*Math.cos(a),pz=z+r*Math.sin(a);if(Math.abs(px)>ISLAND_HALF_EXTENT-5||Math.abs(pz)>ISLAND_HALF_EXTENT-5||getGroundSurfaceHeight(px,pz)>WATER_LEVEL-.65){safe=false;break;}}
     if(!safe)continue;
     routes.push({species,x,z,r,phase:random()*Math.PI*2,speed:(species==='whale'?2.7:species==='turtle'?1.4:species==='dolphin'?5.5:3.5)/r,scale:species==='fish'?.55+random()*.2: .86+random()*.28,color:species==='fish'?['#f4bc38','#f1876f','#64d5dc'][i%3]:COLORS[j]});i++;
   }
 }
 return routes;
}

function Body({species,color,tail,flippers}:{species:Species;color:string;tail:React.RefObject<THREE.Group|null>;flippers:React.RefObject<THREE.Group|null>}){
 const whale=species==='whale',shark=species==='shark',dolphin=species==='dolphin',turtle=species==='turtle',ray=species==='ray',fish=species==='fish';
 const len=whale?4.7:shark?2.55:dolphin?2.05:fish?.68:ray?1.25:1.05;
 const width=whale?1.35:shark?.66:dolphin?.53:fish?.21:ray?1.25:.72;
 const h=whale?1.02:turtle?.39:ray?.12:fish?.29:.44;
 return <group>
  <mesh scale={[width,h,len*.66]}><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color={color} roughness={.62}/></mesh>
  <mesh position={[0,-h*.34,-len*.13]} scale={[width*.83,h*.50,len*.49]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={turtle?'#e4bc73':'#e0edf1'} roughness={.8}/></mesh>
  {turtle?<><mesh position={[0,.16,.04]} scale={[.72,.40,.86]}><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color="#527c45"/></mesh>
    {[0,1,2,3,4,5].map(i=><mesh key={i} position={[Math.cos(i*Math.PI/3)*.38,.49,Math.sin(i*Math.PI/3)*.48]} rotation={[-Math.PI/2,0,i]}><circleGeometry args={[.16,6]}/><meshStandardMaterial color="#87a75b" side={THREE.DoubleSide}/></mesh>)}
    <mesh position={[0,.03,-1]} scale={[.30,.22,.36]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#91b77d"/></mesh></>:null}
  {dolphin?<mesh position={[0,-.07,-len*.67]} scale={[.23,.14,.52]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color}/></mesh>:null}
  {(shark||dolphin||fish)&&<mesh position={[0,h*.9,.1]} rotation={[.26,0,0]} scale={[.13,shark?.70:fish?.23:.44,.48]}><coneGeometry args={[1,1.8,3]}/><meshStandardMaterial color={color}/></mesh>}
  <group ref={flippers}>
    {[-1,1].map(side=><mesh key={side} position={[side*width*.95,-.06,-len*.10]} rotation={[0,side*.34,side*.17]} scale={[ray?1.05:turtle?.52:width*.6,ray?.075:.11,turtle?.42:len*.24]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color}/></mesh>)}
  </group>
  {[-1,1].map(side=><group key={side} position={[side*(turtle?.24:width*.68),h*.20,-len*(turtle?.98:.39)]}><mesh><sphereGeometry args={[fish?.045:.083,8,6]}/><meshStandardMaterial color="#f7fbef"/></mesh><mesh position={[side*.035,.005,-.026]}><sphereGeometry args={[fish?.028:.052,8,6]}/><meshBasicMaterial color="#17252e"/></mesh></group>)}
  <group ref={tail} position={[0,0,len*.59]}>
    <mesh position={[0,0,len*.17]} scale={[width*.36,h*.55,len*.32]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color}/></mesh>
    {turtle?<mesh position={[0,0,.35]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.14,.35,8]}/><meshStandardMaterial color={color}/></mesh>:ray?<mesh position={[0,0,.9]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.08,1.7,8]}/><meshStandardMaterial color={color}/></mesh>:shark||fish?<>{[-1,1].map(s=><mesh key={s} position={[0,s*h*.65,len*.41]} rotation={[s*.42,0,0]} scale={[.10,h*.9,len*.22]}><sphereGeometry args={[1,10,6]}/><meshStandardMaterial color={color}/></mesh>)}</>:<>{[-1,1].map(s=><mesh key={s} position={[s*width*.61,0,len*.42]} rotation={[0,s*.35,0]} scale={[width*.8,.12,len*.25]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color}/></mesh>)}</>}
  </group>
 </group>
}
function Animal({route,high}:{route:Route;high:boolean}){
 const root=useRef<THREE.Group>(null),tail=useRef<THREE.Group>(null),flippers=useRef<THREE.Group>(null),ripples=useRef<THREE.Mesh>(null),spray=useRef<THREE.Group>(null);
 useFrame(({clock,camera})=>{const t=clock.getElapsedTime();if(!root.current)return;const a=route.phase+t*route.speed;
  const x=route.x+route.r*Math.cos(a),z=route.z+route.r*Math.sin(a),wave=oceanWave(x,z,t);
  const range=high?145:90;root.current.visible=(camera.position.x-x)**2+(camera.position.z-z)**2<range**2;if(!root.current.visible)return;
  const s=route.species,leap=s==='dolphin'?Math.pow(Math.max(0,Math.sin(t*.75+route.phase)),7)*2.2:0;
  const depth=s==='whale'?.16:s==='shark'?.20:s==='dolphin'?.30:s==='turtle'?.09:s==='ray'?.45:.32;
  const y=WATER_LEVEL+wave-depth+leap+Math.sin(t*1.6+route.phase)*.07;
  root.current.position.set(x,y,z);root.current.rotation.y=Math.atan2(Math.sin(a),-Math.cos(a));root.current.rotation.x=s==='dolphin'?Math.cos(t*.75+route.phase)*leap*.24:Math.sin(t*1.3+route.phase)*.035;
  if(tail.current){tail.current.rotation.y=Math.sin(t*(s==='fish'?9:4.2)+route.phase)*(s==='shark'||s==='fish'?.42:.15);tail.current.rotation.x=Math.sin(t*3.1+route.phase)*(s==='whale'||s==='dolphin'?.27:.05);}
  if(flippers.current)flippers.current.rotation.z=Math.sin(t*(s==='turtle'?2.5:3.2)+route.phase)*(s==='ray'?.23:.10);
  if(ripples.current){ripples.current.position.y=(WATER_LEVEL+wave-y)/route.scale+.07;const p=(t*.55+route.phase)%1;ripples.current.scale.set(1+p*.6,1+p*.8,1);(ripples.current.material as THREE.MeshBasicMaterial).opacity=(1-p)*.36*(leap>.7?.12:1);}
  if(spray.current){const p=(t+route.phase)%9;spray.current.visible=s==='whale'&&p<1.2;spray.current.scale.setScalar(Math.max(.01,Math.sin(p/1.2*Math.PI)));}
 });
 return <group ref={root} scale={route.scale}>
  <Body species={route.species} color={route.color} tail={tail} flippers={flippers}/>
  {route.species==='fish'&&[-1,1].map((side,i)=><group key={side} position={[side*.6, -.10, .45+i*.38]} scale={.73}><mesh scale={[.20,.27,.45]}><sphereGeometry args={[1,10,6]}/><meshStandardMaterial color={route.color}/></mesh><mesh position={[0,0,.49]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.18,.36,3]}/><meshStandardMaterial color={route.color}/></mesh></group>)}
  {(route.species==='whale'||route.species==='dolphin'||route.species==='shark'||route.species==='turtle')&&<mesh ref={ripples} renderOrder={2} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[route.species==='whale'?1.6:.7,route.species==='whale'?1.75:.79,24]}/><meshBasicMaterial color="#e4fbff" transparent opacity={.2} depthWrite={false} side={THREE.DoubleSide}/></mesh>}
  {route.species==='whale'&&<group ref={spray} visible={false} position={[0,1,-.6]}>{[-1,0,1].map(i=><mesh key={i} position={[i*.24,1.0,0]} rotation={[0,0,i*.25]}><coneGeometry args={[.15,2.2,8]}/><meshBasicMaterial color="#c7f5ff" transparent opacity={.65} depthWrite={false}/></mesh>)}</group>}
 </group>
}
export function MarineLife({high}:{high:boolean}){
 const routes=useMemo(()=>makeMarineRoutes(high),[high]);
 return <group>{routes.map((r,i)=><Animal key={i} route={r} high={high}/>)}</group>
}
