self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 const day=typeof data.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.day)?data.day:new Date().toISOString().slice(0,10);
 const target=new URL('?missive=1',self.registration.scope).href;
 event.waitUntil(self.registration.showNotification('Le Cercle — La Missive du soir',{body:typeof data.body==='string'?data.body:'La Missive du soir vous attend.',tag:'cercle-missive-'+day,data:{url:target}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const target=new URL('?missive=1',self.registration.scope).href;
  const windows=await clients.matchAll({type:'window',includeUncontrolled:true});
  for(const w of windows){if(w.url.startsWith(self.registration.scope)){try{await w.navigate(target);await w.focus();return}catch{}}}
  await clients.openWindow(target);
 })());
});