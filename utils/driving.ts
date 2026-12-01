/** Pure, frame-rate-independent arcade handling used by the real match loop. */
export function smoothSteering(previous:number,input:number,dt:number,drift:boolean){return previous+(input-previous)*(1-Math.exp(-Math.max(0,dt)*(drift?4.4:3)));}
export function yawDelta(steer:number,speed:number,turnRate:number,dt:number,drift:boolean,efficiency=1){const v=Math.abs(speed),direction=speed<-.6?-1:1;const step=steer*turnRate*Math.min(1,v/5.5)/(1+.85*(v/11)**2)*(drift?1.18:1)*efficiency*direction*dt;return Math.max(-1.2*dt,Math.min(1.2*dt,step));}
export function advanceSpeed(speed:number,throttle:number,top:number,accel:number,dt:number,mud:boolean,boost:boolean){const cap=Math.max(0.1,top*(boost?1.16:1));const a=Math.abs(speed);if(throttle>0){const force=accel*(boost?1.25:1)*(1-.22*Math.min(1,a/cap));return Math.min(cap,speed+throttle*force*dt);}if(throttle<0){if(speed>0)return Math.max(0,speed-accel*2.1*dt);return Math.max(-cap*.44,speed+throttle*accel*.85*dt);}const drag=(mud?2.5:.75)*3*dt;return Math.sign(speed)*Math.max(0,a-drag);}

// Matches the two animated ocean-swell harmonics in the world shader.
export function oceanWave(x:number,z:number,t:number){return .055*Math.sin(x*.17+z*.11+t*1.4)+.03*Math.sin(x*.08-z*.21-t*1.7);}
export function waterFloatHeight(level:number,x:number,z:number,t:number){return level+oceanWave(x,z,t)-.20;}
export function waterDriveHeight(current:number,target:number,dt:number){return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*5));}
