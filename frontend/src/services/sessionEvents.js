const listeners=new Set();
export const onSessionExpired=fn=>{listeners.add(fn);return ()=>listeners.delete(fn);};
export const expireSession=()=>listeners.forEach(fn=>fn());
