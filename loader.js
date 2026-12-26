(() => {
 const pending=new Map();
 window.jadeData=(key,base64)=>{
   const dst=pending.get(key);
   if (!dst) return;
   try {
     const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(base64):Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
     dst.resolve(bytes);
   }catch(e){dst.reject(e)}
   pending.delete(key);
 };
 window.jadeAsset=key=>new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   pending.set(key,{resolve,reject});
   script.src='./assets/'+key+'.js';
   script.onerror=()=>{pending.delete(key);reject(Error('Missing local asset '+key));};
   script.onload=()=>script.remove();
   document.head.appendChild(script);
 });
 let prepared;
 window.jadeTrackingAssets=()=>prepared??=Promise.all(
   ['face','hand','lite','full','heavy','js','bin'].map(window.jadeAsset)
 ).then(([face,hand,lite,full,heavy,js,bin])=>({face,hand,pose:{lite,full,heavy},wasm:{js,bin}})).catch(e=>{prepared=null;throw e});
})();
