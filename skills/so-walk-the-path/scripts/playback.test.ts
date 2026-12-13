import {test,expect} from 'bun:test';
import {createPlayback,createWidgetStateBridge} from '../assets/playback.js';

test('playback continues across multiple synchronous and delayed host state echoes',()=>{
 let scheduled:Function|undefined, latest:any, echoes:any[]=[];
 const bridge=createWidgetStateBridge('this-view');
 const playback=createPlayback({length:5,delay:()=>1,setTimer:(fn)=>{scheduled=fn;return 1},clearTimer:()=>{scheduled=undefined},onChange:s=>latest=s,onSave:s=>{const snapshot=bridge.outgoing({step:s.index});echoes.push(snapshot);if(bridge.accept(snapshot))playback.restore(snapshot.privateContent.step);}});
 playback.play();
 scheduled!();expect(latest).toEqual({index:1,playing:true});
 scheduled!();expect(latest).toEqual({index:2,playing:true});
 if(bridge.accept(echoes[0]))playback.restore(echoes[0].privateContent.step);
 scheduled!();expect(latest).toEqual({index:3,playing:true});
 const external={privateContent:{step:1}};
 if(bridge.accept(external))playback.restore(external.privateContent.step);
 expect(latest).toEqual({index:1,playing:false});expect(scheduled).toBeUndefined();
});

test('pause and end stop scheduling, replay restarts, restore clamps indexes',()=>{
 let scheduled:Function|undefined,latest:any;
 const p=createPlayback({length:2,delay:()=>1,setTimer:fn=>{scheduled=fn;return 1},clearTimer:()=>{scheduled=undefined},onChange:s=>latest=s,onSave:()=>{}});
 p.play();p.pause();expect(scheduled).toBeUndefined();
 p.play();scheduled!();expect(latest).toEqual({index:1,playing:true});scheduled!();expect(latest.playing).toBe(false);
 p.play();expect(latest).toEqual({index:0,playing:true});p.restore(999);expect(latest).toEqual({index:1,playing:false});
});
