export function createWidgetStateBridge(origin) {
  let revision=0;
  return {
    outgoing(privateContent,modelContent=null){return {modelContent,privateContent:{...privateContent,replayOrigin:origin,replayRevision:++revision}};},
    accept(state){return !!state?.privateContent && state.privateContent.replayOrigin!==origin;}
  };
}

export function createPlayback({length,delay,onChange,onSave,setTimer=setTimeout,clearTimer=clearTimeout}) {
  let index=0,playing=false,timer;
  const state=()=>({index,playing});
  const cancel=()=>{clearTimer(timer);timer=undefined;};
  const emit=(persist=false)=>{onChange(state());if(persist)onSave(state());};
  const schedule=()=>{cancel();if(!playing)return;timer=setTimer(()=>{if(index>=length-1){playing=false;cancel();emit();return;}index++;emit(true);schedule();},delay());};
  return {
    play(){if(playing){this.pause();return;}if(index===length-1)index=0;playing=true;emit();schedule();},
    pause(){playing=false;cancel();emit();},
    jump(next){playing=false;cancel();index=Math.max(0,Math.min(length-1,next));emit(true);},
    restore(next){playing=false;cancel();index=Math.max(0,Math.min(length-1,next));emit();},
    reschedule:schedule,
    state
  };
}
