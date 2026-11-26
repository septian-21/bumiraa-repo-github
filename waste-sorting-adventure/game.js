(() => {
  const canvas=document.getElementById('gameCanvas'),ctx=canvas.getContext('2d');
  const bg=new Image();bg.src='assets/river-adventure-bg.png';
  const $=id=>document.getElementById(id);
  const panel=$('gamePanel'),scene=$('sceneWrap'),scoreEl=$('score'),timeEl=$('time'),collectedEl=$('collected'),collectBtn=$('collectBtn'),sortOverlay=$('sortOverlay'),feedback=$('toast'),result=$('result');
  const W=1200,H=760,TOTAL=18,DURATION=60;
  const trashTypes=[
    {name:'Kulit pisang',shape:'banana',category:'organik'},
    {name:'Sisa makanan',shape:'food',category:'organik'},
    {name:'Daun kering',shape:'leaves',category:'organik'},
    {name:'Botol plastik',shape:'bottle',category:'nonorganik'},
    {name:'Bungkus makanan',shape:'wrapper',category:'residu'},
    {name:'Kaleng minuman',shape:'can',category:'nonorganik'},
    {name:'Botol kaca',shape:'glass',category:'nonorganik'},
    {name:'Kardus basah',shape:'cardboard',category:'nonorganik'},
    {name:'Kertas koran',shape:'newspaper',category:'nonorganik'},
    {name:'Tisu kotor',shape:'tissue',category:'residu'},
    {name:'Wadah styrofoam kotor',shape:'foam',category:'residu'},
    {name:'Popok bekas',shape:'diaper',category:'residu'},
    {name:'Kulit jeruk',shape:'orange',category:'organik'},
    {name:'Botol plastik penyok',shape:'bottle2',category:'nonorganik'},
    {name:'Kaleng makanan',shape:'can2',category:'nonorganik'},
    {name:'Sisa sayuran',shape:'greens',category:'organik'},
    {name:'Kemasan sachet',shape:'sachet',category:'residu'},
    {name:'Kertas kusut',shape:'paper',category:'nonorganik'}
  ];
  const positions=[[.34,.69],[.43,.65],[.61,.72],[.72,.66],[.28,.75],[.39,.83],[.67,.82],[.78,.73],[.53,.64],[.30,.86],[.60,.70],[.83,.84],[.72,.62],[.22,.79],[.48,.88],[.37,.65],[.80,.68],[.65,.78]];
  let items=[],player={x:W*.5,y:H*.83},score=0,collected=0,correctCount=0,timeLeft=DURATION,running=false,pausedForSort=false,nearby=null,held={},last=0,raf=0,timer=null,sfxOn=true,musicOn=true,audioCtx=null,ambience=null,currentItem=null,joystickPointer=null,worldTime=0,orientationPaused=false;
  const keys={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
  const rand=(a,b)=>a+Math.random()*(b-a);
  // Safe-water corridor: intentionally excludes the rocky banks, shrubs and foreground plants.
  // Coordinates are based on the visible river channel in the background illustration.
  const riverPolygon=[[275,438],[925,438],[1010,525],[1040,620],[1000,720],[205,720],[165,620],[205,520]];
  function pointInRiver(x,y){
    let inside=false;
    for(let i=0,j=riverPolygon.length-1;i<riverPolygon.length;j=i++){
      const [xi,yi]=riverPolygon[i],[xj,yj]=riverPolygon[j];
      const cross=((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi+1e-9)+xi);
      if(cross)inside=!inside;
    }
    return inside;
  }
  function clampToRiver(x,y,margin=42){
    // The player/raft must remain farther from the bank than small floating trash.
    const safe=riverPolygon;
    x=Math.max(220,Math.min(980,x));y=Math.max(450,Math.min(700,y));
    if(pointInRiver(x,y))return {x,y};
    // Search outward for the nearest point inside the playable water corridor.
    for(let r=6;r<=420;r+=6){
      for(let deg=0;deg<360;deg+=12){
        const a=deg*Math.PI/180,nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r;
        if(pointInRiver(nx,ny))return {x:nx,y:ny};
      }
    }
    return {x:600,y:590};
  }
  let toastTimer=null;
  function showToast(message){
    if(!feedback)return;
    feedback.textContent=message;feedback.classList.add('is-visible');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>feedback.classList.remove('is-visible'),1500);
  }
  function initAudio(){if(!audioCtx){audioCtx=new(window.AudioContext||window.webkitAudioContext)();startAmbience()}if(audioCtx.state==='suspended')audioCtx.resume()}
  function noiseBuffer(seconds=3){const n=Math.floor(audioCtx.sampleRate*seconds),b=audioCtx.createBuffer(1,n,audioCtx.sampleRate),d=b.getChannelData(0);let lastv=0;for(let i=0;i<n;i++){const white=Math.random()*2-1;lastv=(lastv+.025*white)/1.025;d[i]=lastv*3.5}return b}
  function startAmbience(){if(!audioCtx||ambience)return;const master=audioCtx.createGain();master.gain.value=musicOn?.12:0;master.connect(audioCtx.destination);const src=audioCtx.createBufferSource();src.buffer=noiseBuffer();src.loop=true;const low=audioCtx.createBiquadFilter();low.type='lowpass';low.frequency.value=650;const gain=audioCtx.createGain();gain.gain.value=.55;src.connect(low);low.connect(gain);gain.connect(master);src.start();ambience={master,src};birdLoop()}
  let birdTimer=null;function birdLoop(){if(birdTimer)clearInterval(birdTimer);birdTimer=setInterval(()=>{if(!audioCtx||!musicOn||!running)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(1650+Math.random()*650,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(900+Math.random()*350,audioCtx.currentTime+.18);g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.018,audioCtx.currentTime+.03);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.23);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.25)},4100)}
  function tone(freq,dur,type='sine',vol=.12){if(!audioCtx||!sfxOn)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);g.gain.setValueAtTime(vol,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}
  function sfx(kind){if(!audioCtx||!sfxOn)return;if(kind==='pickup'){tone(420,.1,'triangle',.1);setTimeout(()=>tone(680,.14,'triangle',.08),75)}else if(kind==='good'){tone(660,.12,'sine',.12);setTimeout(()=>tone(880,.18,'sine',.1),100);setTimeout(()=>tone(1050,.2,'sine',.08),210)}else if(kind==='bad'){tone(180,.25,'sawtooth',.08)}else if(kind==='finish'){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.3,'sine',.1),i*130))}}
  function setSound(){const b=$('soundToggle');b.textContent=`♫ Musik ${musicOn?'ON':'OFF'} · SFX ${sfxOn?'ON':'OFF'}`;if(ambience)ambience.master.gain.setTargetAtTime(musicOn?.12:0,audioCtx.currentTime,.1)}
  $('soundToggle').addEventListener('click',()=>{initAudio();if(musicOn&&sfxOn){musicOn=false}else if(!musicOn&&sfxOn){sfxOn=false}else{musicOn=true;sfxOn=true}setSound()});
  function spawnItems(){items=trashTypes.map((t,i)=>{const p=clampToRiver(positions[i][0]*W+rand(-18,18),positions[i][1]*H+rand(-10,10),48);return {...t,x:p.x,y:p.y,phase:rand(0,6.28),rotation:rand(-.45,.45),scale:rand(.82,1.12),active:true,id:i,speed:rand(4,12)}})}
  function drawBackground(){
    if(bg.complete&&bg.naturalWidth)ctx.drawImage(bg,0,0,W,H);
    else{const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8dbb70');g.addColorStop(.45,'#5d9e79');g.addColorStop(1,'#277e9a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
    // Animated water surface: layered current ribbons, moving glints and soft ripples.
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<46;i++){
      const speed=18+(i%7)*5, x=((i*83+worldTime*speed)%(W+180))-90;
      const baseY=H*.55+(i*31%330), y=baseY+Math.sin(worldTime*1.35+i*.8)*3.5;
      const len=26+(i%6)*15;
      ctx.strokeStyle=`rgba(205,246,239,${.12+(i%5)*.025})`;
      ctx.lineWidth=1+(i%3)*.55;ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+len*.25,y-4+Math.sin(worldTime+i)*2,x+len*.7,y+4+Math.cos(worldTime*.8+i)*2,x+len,y);
      ctx.stroke();
    }
    for(let i=0;i<20;i++){
      const x=((i*137-worldTime*(12+i%3*4))%(W+100))-50;
      const y=H*.57+(i*19%300)+Math.sin(worldTime*.9+i)*2;
      const rx=9+(i%4)*4;
      ctx.fillStyle=`rgba(255,255,224,${.07+(i%3)*.025})`;
      ctx.beginPath();ctx.ellipse(x,y,rx,1.8+(i%2),Math.sin(worldTime*.4+i)*.04,0,Math.PI*2);ctx.fill();
    }
    // Slow rolling wave bands make the river visibly move, not just sparkle.
    for(let band=0;band<5;band++){
      const y=H*.59+band*62+Math.sin(worldTime*.65+band)*4;
      ctx.strokeStyle=`rgba(19,91,103,${.10+band*.012})`;ctx.lineWidth=7;
      ctx.beginPath();ctx.moveTo(-20,y);
      for(let x=0;x<=W+20;x+=60)ctx.lineTo(x,y+Math.sin(x*.012-worldTime*1.7+band)*5);
      ctx.stroke();
      ctx.strokeStyle='rgba(220,255,246,.20)';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(-20,y-3);
      for(let x=0;x<=W+20;x+=60)ctx.lineTo(x,y-3+Math.sin(x*.012-worldTime*1.7+band)*4);
      ctx.stroke();
    }
    ctx.restore();
    // Leaves and branches gently sway in the breeze to animate the village canopy.
    drawSwayLeaf(34,80,1.05,Math.sin(worldTime*.7)*.045,'#397a36');
    drawSwayLeaf(1162,115,-1.0,Math.sin(worldTime*.62+1)*.04,'#4f923d');
    drawSwayLeaf(1080,725,-.5,Math.sin(worldTime*.8+2)*.035,'#2f7438');
    drawTreeSway(285,92,Math.sin(worldTime*.48)*.035);
    drawTreeSway(930,115,Math.sin(worldTime*.42+1.4)*.028);
  }
  function drawTreeSway(x,y,sway){
    ctx.save();ctx.translate(x,y);ctx.rotate(sway);
    ctx.strokeStyle='rgba(63,86,38,.78)';ctx.lineWidth=5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(0,28);ctx.quadraticCurveTo(10,0,32,-22);ctx.stroke();
    const leaves=[[-4,4,1],[-17,-12,.85],[12,-20,.95],[34,-27,.82],[20,3,.78],[-28,-28,.72]];
    leaves.forEach(([lx,ly,sc],i)=>{
      ctx.save();ctx.translate(lx,ly);ctx.rotate(Math.sin(worldTime*.75+i)*.08);ctx.scale(sc,sc);
      const g=ctx.createLinearGradient(-18,-12,20,12);g.addColorStop(0,'#1d5a2d');g.addColorStop(.55,'#4f963b');g.addColorStop(1,'#a3c95a');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-8,-23,17,-24);ctx.quadraticCurveTo(31,-7,0,0);ctx.fill();
      ctx.strokeStyle='rgba(225,250,185,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(15,-18);ctx.stroke();ctx.restore();
    });
    ctx.restore();
  }
  function drawSwayLeaf(x,y,rot,sway,color){ctx.save();ctx.translate(x,y);ctx.rotate(rot+sway);for(let i=0;i<4;i++){ctx.save();ctx.rotate((i-1.5)*.22);const g=ctx.createLinearGradient(-25,-8,30,8);g.addColorStop(0,'#174d2a');g.addColorStop(.55,color);g.addColorStop(1,'#a6c96b');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(5,-24,44,-15);ctx.quadraticCurveTo(34,7,0,0);ctx.fill();ctx.strokeStyle='rgba(230,255,202,.45)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(39,-13);ctx.stroke();ctx.restore()}ctx.restore()}
  function gradient(x1,y1,x2,y2,stops){const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g}
  function drawBottle(glass=false,crushed=false){ctx.save();ctx.rotate(-.12);const body=glass?gradient(-17,0,17,0,[[0,'#174b35'],[.22,'#65a77a'],[.48,'#d7e9b7'],[.7,'#43805d'],[1,'#153e31']]):gradient(-18,0,18,0,[[0,'#6b9caa'],[.18,'#d6f3e9'],[.42,'#83c9d5'],[.72,'#e8fff4'],[1,'#4d8e9b']]);ctx.fillStyle=body;ctx.strokeStyle=glass?'#164c37':'#4b8490';ctx.lineWidth=2;ctx.beginPath();if(crushed){ctx.moveTo(-26,-12);ctx.lineTo(-18,-20);ctx.lineTo(-7,-15);ctx.lineTo(4,-22);ctx.lineTo(22,-12);ctx.lineTo(25,11);ctx.lineTo(10,18);ctx.lineTo(-5,12);ctx.lineTo(-22,18);ctx.closePath()}else{ctx.moveTo(-14,-26);ctx.lineTo(-9,-36);ctx.lineTo(-7,-49);ctx.lineTo(7,-49);ctx.lineTo(9,-36);ctx.lineTo(14,-26);ctx.quadraticCurveTo(20,-20,20,-10);ctx.lineTo(18,31);ctx.quadraticCurveTo(0,39,-18,31);ctx.lineTo(-20,-10);ctx.quadraticCurveTo(-20,-20,-14,-26);ctx.closePath()}ctx.fill();ctx.stroke();ctx.fillStyle=glass?'#285b42':'#277caa';ctx.fillRect(-8,-57,16,10);ctx.fillStyle='#d9f4e9';ctx.fillRect(-7,-55,14,3);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-11,-19);ctx.quadraticCurveTo(-15,0,-12,21);ctx.stroke();if(!glass){ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1;for(let y=10;y<28;y+=6){ctx.beginPath();ctx.moveTo(-15,y);ctx.lineTo(15,y);ctx.stroke()}}ctx.restore()}
  function drawCan(red=true){ctx.save();const g=gradient(-19,0,19,0,[[0,'#642f29'],[.18,red?'#c43d32':'#7c8b83'],[.42,red?'#f18b70':'#d7e1d7'],[.68,red?'#c83d32':'#9aa9a0'],[1,'#552d2a']]);ctx.fillStyle=g;ctx.strokeStyle='#633c32';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-18,-30,36,60,7);ctx.fill();ctx.stroke();ctx.fillStyle='#b9c5bf';ctx.beginPath();ctx.ellipse(0,-29,17,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#66756e';ctx.beginPath();ctx.ellipse(0,-29,7,2.4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9e1d8';ctx.beginPath();ctx.ellipse(0,30,17,4,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawBanana(){ctx.save();ctx.fillStyle=gradient(-28,-20,26,20,[[0,'#6d5424'],[.25,'#e4c75d'],[.58,'#f6df79'],[1,'#8b6b2c']]);ctx.strokeStyle='#765824';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-35,14);ctx.bezierCurveTo(-12,-38,20,-40,38,7);ctx.bezierCurveTo(20,-3,5,-3,-4,19);ctx.bezierCurveTo(-15,35,-29,31,-35,14);ctx.fill();ctx.stroke();ctx.fillStyle='#3d3320';ctx.fillRect(-37,10,8,8);ctx.fillRect(33,4,8,8);for(let i=0;i<7;i++){ctx.fillStyle='rgba(75,53,18,.35)';ctx.beginPath();ctx.arc(-20+i*8,8+Math.sin(i)*7,1.7,0,Math.PI*2);ctx.fill()}ctx.restore()}
  function drawFood(){
    // Clearly identifiable leftover food: a small wet clump of rice and vegetable scraps.
    ctx.save();ctx.rotate(-.08);
    ctx.fillStyle='rgba(35,48,27,.22)';ctx.beginPath();ctx.ellipse(0,17,30,8,0,0,Math.PI*2);ctx.fill();
    const rice=ctx.createRadialGradient(-8,-10,2,0,0,28);rice.addColorStop(0,'#fff9df');rice.addColorStop(.55,'#e9dfbd');rice.addColorStop(1,'#9f987b');
    ctx.fillStyle=rice;ctx.beginPath();ctx.moveTo(-27,5);ctx.quadraticCurveTo(-31,-10,-15,-15);ctx.quadraticCurveTo(-4,-29,9,-15);ctx.quadraticCurveTo(28,-19,28,-2);ctx.quadraticCurveTo(34,12,14,15);ctx.quadraticCurveTo(-7,23,-22,13);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(117,103,70,.55)';ctx.lineWidth=1.5;ctx.stroke();
    // Distinct vegetable scraps on top; fixed geometry avoids frame-to-frame jitter.
    ctx.fillStyle='#6f9848';ctx.beginPath();ctx.moveTo(-9,-7);ctx.quadraticCurveTo(-20,-23,-4,-23);ctx.quadraticCurveTo(5,-18,-1,-8);ctx.fill();
    ctx.fillStyle='#d77c3d';ctx.beginPath();ctx.moveTo(8,-5);ctx.quadraticCurveTo(17,-17,23,-7);ctx.quadraticCurveTo(18,1,8,-5);ctx.fill();
    ctx.fillStyle='#668b3e';ctx.beginPath();ctx.ellipse(-12,8,8,4,-.4,0,Math.PI*2);ctx.fill();
    for(let i=0;i<8;i++){ctx.fillStyle='rgba(255,255,245,.7)';ctx.beginPath();ctx.arc(-17+(i%4)*9,-7+Math.floor(i/4)*12,1.3,0,Math.PI*2);ctx.fill()}
    ctx.restore();
  }
  function drawOrangePeel(){
    // Orange peel, shown as a curled strip rather than whole fruit.
    ctx.save();ctx.rotate(.18);
    ctx.fillStyle=gradient(-25,-18,26,18,[[0,'#9d4d1e'],[.25,'#e47a25'],[.58,'#ffad3d'],[1,'#a94b1d']]);
    ctx.strokeStyle='#a34c1d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-30,10);ctx.bezierCurveTo(-27,-16,-8,-24,3,-13);ctx.bezierCurveTo(15,-2,6,8,-4,3);ctx.bezierCurveTo(-14,-2,-17,10,-7,15);ctx.bezierCurveTo(4,22,22,11,29,-5);ctx.bezierCurveTo(22,23,-1,30,-18,21);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(255,218,150,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-24,8);ctx.quadraticCurveTo(-12,-12,-2,-7);ctx.stroke();ctx.restore();
  }
  function drawLeaves(){for(let i=0;i<5;i++){ctx.save();ctx.translate((i-2)*12,Math.sin(i*2)*5);ctx.rotate((i-2)*.28);ctx.fillStyle=gradient(-8,-8,8,8,[[0,'#9cae50'],[.5,'#637e32'],[1,'#344f27']]);ctx.beginPath();ctx.ellipse(0,0,17,8,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#d4d58b';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(13,0);ctx.stroke();ctx.restore()}}
  function drawWrapper(){ctx.save();ctx.beginPath();ctx.moveTo(-35,-15);ctx.lineTo(-18,-27);ctx.lineTo(-5,-17);ctx.lineTo(11,-26);ctx.lineTo(34,-12);ctx.lineTo(27,18);ctx.lineTo(12,26);ctx.lineTo(-8,17);ctx.lineTo(-27,24);ctx.closePath();ctx.fillStyle=gradient(-25,-20,25,20,[[0,'#f5d56b'],[.22,'#d43b26'],[.5,'#f4a82e'],[.78,'#bd2b24'],[1,'#7e291c']]);ctx.fill();ctx.strokeStyle='#f8d58b';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=1.5;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(-22+i*12,-14);ctx.lineTo(-10+i*11,14);ctx.stroke()}ctx.restore()}
  function drawCardboard(){ctx.save();ctx.rotate(.1);ctx.fillStyle=gradient(-25,-18,25,18,[[0,'#785032'],[.2,'#c89a62'],[.55,'#e0bd83'],[1,'#8d633d']]);ctx.beginPath();ctx.moveTo(-30,-20);ctx.lineTo(23,-25);ctx.lineTo(32,17);ctx.lineTo(-20,25);ctx.closePath();ctx.fill();ctx.strokeStyle='#795333';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.moveTo(-20,-12);ctx.lineTo(20,-16);ctx.moveTo(-16,7);ctx.lineTo(25,4);ctx.stroke();ctx.restore()}
  function drawPaper(){ctx.save();ctx.rotate(.12);ctx.fillStyle=gradient(-20,-20,20,20,[[0,'#fff7d9'],[.45,'#d8d1b8'],[1,'#8d897a']]);ctx.beginPath();ctx.moveTo(-28,-17);ctx.lineTo(17,-23);ctx.lineTo(28,-3);ctx.lineTo(12,20);ctx.lineTo(-25,16);ctx.lineTo(-17,1);ctx.closePath();ctx.fill();ctx.strokeStyle='#8b897d';ctx.lineWidth=1.3;ctx.stroke();for(let i=0;i<5;i++){ctx.strokeStyle='rgba(88,85,72,.45)';ctx.beginPath();ctx.moveTo(-15,-10+i*5);ctx.lineTo(15,-13+i*5);ctx.stroke()}ctx.restore()}
  function drawTissue(){ctx.save();ctx.fillStyle=gradient(-20,-10,20,20,[[0,'#fffdf1'],[.45,'#d9d4c7'],[1,'#a69f90']]);ctx.beginPath();ctx.moveTo(-28,-5);ctx.quadraticCurveTo(-18,-27,0,-15);ctx.quadraticCurveTo(20,-28,27,-3);ctx.quadraticCurveTo(13,5,22,18);ctx.quadraticCurveTo(0,24,-17,12);ctx.quadraticCurveTo(-32,10,-28,-5);ctx.fill();ctx.strokeStyle='#b4ad9e';ctx.stroke();ctx.strokeStyle='rgba(105,98,83,.35)';ctx.beginPath();ctx.moveTo(-15,-4);ctx.quadraticCurveTo(0,4,12,-9);ctx.moveTo(-8,12);ctx.quadraticCurveTo(5,2,18,14);ctx.stroke();ctx.restore()}
  function drawFoam(){ctx.save();ctx.fillStyle=gradient(-25,-12,25,12,[[0,'#fffdf2'],[.45,'#dedccf'],[1,'#9b9b8d']]);ctx.beginPath();ctx.roundRect(-29,-18,58,36,7);ctx.fill();ctx.strokeStyle='#929285';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#f2efe0';ctx.beginPath();ctx.roundRect(-24,-13,48,24,4);ctx.fill();ctx.fillStyle='rgba(148,91,50,.5)';ctx.beginPath();ctx.ellipse(5,2,13,7,-.2,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawDiaper(){ctx.save();ctx.fillStyle=gradient(-27,-18,27,18,[[0,'#e7f0df'],[.4,'#fffdf1'],[1,'#c1d9d1']]);ctx.beginPath();ctx.moveTo(-28,-14);ctx.quadraticCurveTo(-12,-26,0,-16);ctx.quadraticCurveTo(15,-27,28,-12);ctx.lineTo(21,17);ctx.quadraticCurveTo(0,27,-21,17);ctx.closePath();ctx.fill();ctx.strokeStyle='#9bb8ad';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='#83a6a1';ctx.beginPath();ctx.moveTo(-22,-9);ctx.quadraticCurveTo(0,4,22,-9);ctx.moveTo(-18,12);ctx.quadraticCurveTo(0,20,18,12);ctx.stroke();ctx.restore()}
  function drawTrash(it){
    const bob=Math.sin(worldTime*1.55+it.phase)*4,drift=Math.sin(worldTime*.45+it.phase)*5;
    ctx.save();ctx.translate(it.x+drift,it.y+bob);ctx.rotate(it.rotation+Math.sin(worldTime*.6+it.phase)*.035);ctx.scale(it.scale,it.scale);
    ctx.fillStyle='rgba(7,36,35,.28)';ctx.beginPath();ctx.ellipse(0,22,34,9,0,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=8;ctx.shadowOffsetY=5;
    switch(it.shape){
      case 'banana':drawBanana();break;case 'food':drawFood();break;case 'leaves':drawLeaves();break;
      case 'bottle':case 'bottle2':drawBottle(false,it.shape==='bottle2');break;case 'glass':drawBottle(true,false);break;
      case 'can':case 'can2':drawCan(it.shape==='can');break;case 'wrapper':case 'sachet':drawWrapper();break;
      case 'cardboard':drawCardboard();break;case 'newspaper':case 'paper':drawPaper();break;case 'tissue':drawTissue();break;case 'foam':drawFoam();break;case 'diaper':drawDiaper();break;case 'orange':drawOrangePeel();break;case 'greens':drawLeaves();break;
    }
    ctx.restore();
    // No decorative oval/ring outlines: keep silhouettes clean and readable.
    ctx.restore();
  }
  function drawPlayer(){
    ctx.save();ctx.translate(player.x,player.y);const bob=Math.sin(worldTime*4)*2;ctx.translate(0,bob);
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(0,34,48,13,0,0,Math.PI*2);ctx.fill();
    const raft=gradient(-45,0,45,0,[[0,'#6c4228'],[.3,'#c28a50'],[.7,'#e0b575'],[1,'#654027']]);ctx.fillStyle=raft;ctx.beginPath();ctx.moveTo(-43,1);ctx.quadraticCurveTo(0,-8,43,1);ctx.lineTo(30,31);ctx.quadraticCurveTo(0,39,-30,31);ctx.closePath();ctx.fill();ctx.strokeStyle='#57391f';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='#8c5b35';ctx.lineWidth=4;[-22,-7,8,23].forEach(x=>{ctx.beginPath();ctx.moveTo(x,4);ctx.lineTo(x*.8,29);ctx.stroke()});
    // Character body, backpack and head in a softly shaded 3D-cartoon style.
    ctx.fillStyle='#7b5030';ctx.beginPath();ctx.roundRect(13,-38,17,27,7);ctx.fill();
    ctx.fillStyle=gradient(-18,-30,18,0,[[0,'#1e603c'],[.5,'#4d9652'],[1,'#17452f']]);ctx.beginPath();ctx.roundRect(-17,-43,34,38,12);ctx.fill();ctx.strokeStyle='#153e2a';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#d9a779';ctx.beginPath();ctx.arc(0,-58,15,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#3e3324';ctx.beginPath();ctx.arc(0,-64,15,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#e4bd76';ctx.beginPath();ctx.ellipse(0,-68,22,5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#263a2c';ctx.beginPath();ctx.arc(-5,-58,1.6,0,Math.PI*2);ctx.arc(5,-58,1.6,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#e6c090';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-14,-30);ctx.lineTo(-24,-13);ctx.moveTo(14,-30);ctx.lineTo(23,-14);ctx.stroke();
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);drawBackground();
    const t=worldTime;
    for(let i=0;i<items.length;i++){const it=items[i];if(it.active)drawTrash(it)}
    drawPlayer();
    if(running&&!pausedForSort){nearby=getNearest();collectBtn.disabled=!nearby}else{nearby=null;collectBtn.disabled=true}
    scoreEl.textContent=String(score).padStart(4,'0');collectedEl.textContent=`${collected} / ${TOTAL}`;
  }
  function getNearest(){let best=null,dist=92;for(const it of items){if(!it.active||!pointInRiver(it.x,it.y))continue;const d=Math.hypot(it.x-player.x,it.y-player.y);if(d<dist){dist=d;best=it}}return best}
  function loop(ts){if(!running)return;const dt=Math.max(0,Math.min((ts-last)/1000,.04));last=ts;worldTime+=dt;if(!pausedForSort&&!orientationPaused){let dx=0,dy=0;if(held.up)dy--;if(held.down)dy++;if(held.left)dx--;if(held.right)dx++;if(dx||dy){const n=Math.hypot(dx,dy),next=clampToRiver(player.x+dx/n*245*dt,player.y+dy/n*245*dt,48);player.x=next.x;player.y=next.y}
      // Gentle current drift, always constrained to the river channel.
      items.forEach(it=>{if(!it.active)return;const driftX=Math.sin(worldTime*.42+it.phase)*it.speed*.08;const driftY=Math.cos(worldTime*.31+it.phase)*it.speed*.035;const p=clampToRiver(it.x+driftX,it.y+driftY,42);it.x=p.x;it.y=p.y;});
    }draw();raf=requestAnimationFrame(loop)}
  function updateOrientationState(){
    const portrait=window.matchMedia('(orientation: portrait)').matches;
    orientationPaused=!!(running&&document.body.classList.contains('playing')&&portrait);
    document.body.classList.toggle('orientation-required',orientationPaused);
    if(orientationPaused)releaseJoystick();
  }
  function releaseJoystick(){held={};joystickPointer=null;const k=$('joystickKnob');if(k)k.style.transform='translate(0,0)';}
  async function tryLandscapeLock(){try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');}catch(e){/* unsupported or browser denied; rotate overlay is the fallback */}}
  function updateFullscreenButton(){const active=!!document.fullscreenElement||panel.classList.contains('is-fullscreen');const b=$('fullscreenToggle');b.setAttribute('aria-label',active?'Keluar dari layar penuh':'Masuk layar penuh');b.title=active?'Keluar dari layar penuh':'Masuk layar penuh'}
  async function toggleFullscreen(){if(document.fullscreenElement||panel.classList.contains('is-fullscreen')){document.body.classList.remove('playing','orientation-required');panel.classList.remove('is-fullscreen');orientationPaused=false;releaseJoystick();try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock()}catch(e){}if(document.fullscreenElement){try{await document.exitFullscreen()}catch(e){}}}else{document.body.classList.add('playing');try{if(panel.requestFullscreen)await panel.requestFullscreen();else panel.classList.add('is-fullscreen')}catch(e){panel.classList.add('is-fullscreen')}await tryLandscapeLock();updateOrientationState()}updateFullscreenButton()}
  $('fullscreenToggle').addEventListener('click',toggleFullscreen);
  function begin(){initAudio();$('intro').hidden=true;result.hidden=true;panel.hidden=false;score=0;collected=0;correctCount=0;timeLeft=DURATION;worldTime=0;player={x:W*.5,y:H*.78};pausedForSort=false;currentItem=null;spawnItems();sortOverlay.hidden=true;feedback.classList.remove('is-visible');feedback.textContent='';timeEl.textContent='01:00';running=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);clearInterval(timer);timer=setInterval(()=>{if(!running)return;timeLeft--;timeEl.textContent=`${String(Math.floor(timeLeft/60)).padStart(2,'0')}:${String(timeLeft%60).padStart(2,'0')}`;if(timeLeft<=0)finish()},1000);setSound();toggleStartFullscreen()}
  async function toggleStartFullscreen(){document.body.classList.add('playing');try{if(panel.requestFullscreen)await panel.requestFullscreen();else panel.classList.add('is-fullscreen')}catch(e){panel.classList.add('is-fullscreen')}await tryLandscapeLock();updateOrientationState();updateFullscreenButton()}
  function collect(){if(!running||pausedForSort)return;const it=getNearest();if(!it){showToast('Dekati sampah yang mengapung terlebih dahulu.');return}it.active=false;currentItem=it;pausedForSort=true;$('itemName').textContent=it.name;$('itemPreview').textContent=iconFor(it.shape);$('sortCount').textContent=`${String(collected+1).padStart(2,'0')} / ${TOTAL}`;$('sortFeedback').textContent='Pilih Organik, Nonorganik, atau Residu.';sortOverlay.hidden=false;sfx('pickup');draw()}
  function iconFor(shape){return ({banana:'🍌',food:'🍚',leaves:'🍂',bottle:'🧴',bottle2:'🧴',glass:'🍾',can:'🥫',can2:'🥫',wrapper:'🍬',sachet:'🧃',cardboard:'📦',newspaper:'📰',paper:'📄',tissue:'🧻',foam:'🥡',diaper:'🧷',orange:'🟠',greens:'🥬'})[shape]||'♻️'}
  function sort(category){if(!pausedForSort||!currentItem)return;const it=currentItem;if(category===it.category){score+=100;correctCount++;$('sortFeedback').textContent='Tepat! +100 poin. Sungai semakin bersih!';showToast(`Benar! ${it.name} berhasil dipilah. +100 poin.`);sfx('good')}else{score=Math.max(0,score-25);$('sortFeedback').textContent=`Belum tepat. ${it.name} termasuk ${it.category}. -25 poin.`;showToast(`Coba ingat kategorinya: ${it.category}. -25 poin.`);sfx('bad')}collected++;currentItem=null;setTimeout(()=>{sortOverlay.hidden=true;pausedForSort=false;draw();if(collected>=TOTAL)finish()},650)}
  async function finish(){if(!running)return;running=false;pausedForSort=false;sortOverlay.hidden=true;clearInterval(timer);clearTimeout(toastTimer);feedback.classList.remove('is-visible');cancelAnimationFrame(raf);draw();sfx('finish');if(document.fullscreenElement){try{await document.exitFullscreen()}catch(e){}}panel.classList.remove('is-fullscreen');document.body.classList.remove('playing','orientation-required');orientationPaused=false;releaseJoystick();try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock()}catch(e){}updateFullscreenButton();result.hidden=false;$('finalScore').textContent=score.toLocaleString('id-ID');$('resultSummary').textContent=`Kamu telah mengumpulkan ${collected} sampah dan memilah ${correctCount} di antaranya dengan tepat. Terima kasih sudah ikut menjaga sungai bersama BUMIRA!`;result.scrollIntoView({behavior:'smooth',block:'center'})}
  $('startBtn').addEventListener('click',begin);$('againBtn').addEventListener('click',()=>{result.hidden=true;begin()});collectBtn.addEventListener('click',collect);document.querySelectorAll('[data-sort]').forEach(b=>b.addEventListener('click',()=>sort(b.dataset.sort)));
  window.addEventListener('keydown',e=>{const d=keys[e.key];if(d){e.preventDefault();held[d]=true}if(e.key==='Shift'&&running&&!pausedForSort&&!e.repeat){e.preventDefault();collect()}if((e.key===' '||e.key==='Enter')&&running&&!pausedForSort){e.preventDefault();collect()}});
  window.addEventListener('keyup',e=>{const d=keys[e.key];if(d)held[d]=false});window.addEventListener('blur',releaseJoystick);window.addEventListener('visibilitychange',()=>{if(document.hidden)releaseJoystick();else if(running){last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}});window.addEventListener('orientationchange',()=>{releaseJoystick();updateOrientationState();if(running){last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}});window.addEventListener('resize',()=>{updateOrientationState();releaseJoystick()});
  const joystick=$('joystick'),knob=$('joystickKnob');function moveStick(e){const r=joystick.querySelector('.joystick-ring').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=r.width*.31,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max}knob.style.transform=`translate(${dx}px,${dy}px)`;held.left=dx< -10;held.right=dx>10;held.up=dy< -10;held.down=dy>10}
  joystick.addEventListener('pointerdown',e=>{e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveStick(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer)moveStick(e)});function releaseStick(e){if(e.pointerId!==joystickPointer)return;joystickPointer=null;held.left=held.right=held.up=held.down=false;knob.style.transform='translate(0,0)'}['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joystick.addEventListener(ev,releaseStick));
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&running){panel.classList.remove('is-fullscreen');document.body.classList.remove('playing','orientation-required');orientationPaused=false;try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock()}catch(e){}}updateOrientationState();updateFullscreenButton()});
  $('year').textContent=new Date().getFullYear();draw();setSound();updateFullscreenButton();
})();