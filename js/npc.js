// NPC 样板（Muse 前期制作）：皇帝日常 / 侍卫巡逻 / 御膳房送膳
export function installNPC(THREE, scene){
  const group=new THREE.Group(); scene.add(group);
  function figure(color, hat){
    const g=new THREE.Group();
    const mat=new THREE.MeshLambertMaterial({color});
    const robe=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.42,1.25,10),mat); robe.position.y=0.62; g.add(robe);
    const chest=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.24,0.45,10),mat); chest.position.y=1.35; g.add(chest);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.17,12,10),new THREE.MeshLambertMaterial({color:0xe8c39a})); head.position.y=1.78; g.add(head);
    const h=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.22,0.16,10),new THREE.MeshLambertMaterial({color:hat})); h.position.y=1.95; g.add(h);
    const armL=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.65,8),mat); armL.position.set(-0.34,1.25,0); armL.rotation.z=0.35; g.add(armL);
    const armR=armL.clone(); armR.position.x=0.34; armR.rotation.z=-0.35; g.add(armR);
    g.userData={armL,armR,robe};
    return g;
  }
  function label(text){
    const c=document.createElement('canvas'); c.width=256; c.height=64;
    const x=c.getContext('2d'); x.font='bold 34px sans-serif'; x.textAlign='center';
    x.fillStyle='rgba(0,0,0,0.45)'; x.fillRect(28,8,200,48);
    x.fillStyle='#ffe9a8'; x.fillText(text,128,44);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
    sp.scale.set(2.4,0.6,1); sp.position.y=2.45; return sp;
  }
  const actors=[];
  function addActor(name,color,hat,route,speed,offset=0){
    const g=figure(color,hat); g.add(label(name)); group.add(g);
    actors.push({g,route,speed,dist:offset,seg:0});
  }
  // 路线坐标（x,z）沿长街/院门
  const emperor=[[-35,-120,0],[35,-120,0],[45,-150,0],[35,-185,0],[-35,-185,0],[-45,-150,0],[-35,-120,0]];
  const guard=[[-55,-600],[55,-600],[68,-700],[68,-850],[0,-905],[-68,-850],[-68,-700],[-55,-600]];
  const meal=[[-110,-580],[-68,-620],[-68,-720],[-100,-725],[-68,-780],[-110,-785],[-68,-780],[68,-780],[88,-725],[68,-720],[68,-620],[-68,-620],[-110,-580]];
  addActor('皇帝',0xf2c230,0x8a1a1a,emperor,2.0);
  addActor('苏培盛',0x2e4a6b,0x222222,emperor,2.0,-3);
  for(let i=0;i<4;i++) addActor('侍卫',0xc9a227,0x8a1a1a,guard,2.4,i*4);
  for(let i=0;i<6;i++){ const a=figure(0x3a6b5a,0x222222); a.add(label(i?'':'御膳房送膳'));
    const tray=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.05,12),new THREE.MeshLambertMaterial({color:0xb08a3a}));
    tray.position.set(0,1.35,0.42); a.add(tray); group.add(a);
    actors.push({g:a,route:meal,speed:2.4,dist:i*2.2,seg:0}); }

  // 对话字幕与场景说明
  const cap=document.createElement('div');
  cap.style.cssText='position:fixed;left:50%;bottom:86px;transform:translateX(-50%);max-width:88%;background:rgba(20,10,5,.72);color:#ffe9a8;padding:8px 14px;border-radius:10px;font-size:15px;text-align:center;z-index:9999;pointer-events:none';
  setTimeout(()=>document.body.appendChild(cap),500);
  const lines=[
    '【午时 · 内金水桥】皇帝散朝后经太和门广场回养心殿，苏培盛随侍。',
    '皇帝：今日早朝，军机处奏的河工银子，着户部再核一遍。',
    '苏培盛：嗻，奴才这就传旨。',
    '皇帝：午膳摆在养心殿，叫御膳房不必铺张。',
    '苏培盛：皇上勤政爱民，奴才记下了。',
    '【场景】侍卫在长街巡逻，御膳房送膳队正分送各宫。'
  ];
  let li=0; cap.textContent=lines[0];
  setInterval(()=>{li=(li+1)%lines.length;cap.textContent=lines[li];},4200);
  let last=performance.now();
  function tick(now){
    const dt=Math.min(0.1,(now-last)/1000); last=now;
    for(const a of actors){
      a.dist+=a.speed*dt;
      let total=0; const lens=[];
      for(let i=0;i<a.route.length-1;i++){const dx=a.route[i+1][0]-a.route[i][0],dz=a.route[i+1][1]-a.route[i][1];const l=Math.hypot(dx,dz);lens.push(l);total+=l;}
      let d=((a.dist%total)+total)%total, i=0;
      while(i<lens.length&&d>lens[i]){d-=lens[i];i++;}
      if(i>=lens.length)i=lens.length-1;
      const p=a.route[i],q=a.route[i+1],t=lens[i]?d/lens[i]:0;
      a.g.position.set(p[0]+(q[0]-p[0])*t,((p[2]||0)+((q[2]||0)-(p[2]||0))*t),p[1]+(q[1]-p[1])*t);
      a.g.rotation.y=Math.atan2(q[0]-p[0],q[1]-p[1]);
      const swing=Math.sin(now/180+a.dist)*0.45;
      a.g.userData.armL.rotation.x=swing; a.g.userData.armR.rotation.x=-swing;
      a.g.position.y+=Math.abs(Math.sin(now/260+a.dist*2))*0.03;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return {actors};
}
