import {fresh,advance,action,seconds} from './rules.mjs';
const txt={
en:{eyebrow:'ONE MINUTE · ONE POSTCARD',location:'THE LAKESIDE · DUSK',title:'Fishing <br>with Trích.',how:'Watch the red float. When it dips, tap or press Space to reel in. Three fish earn a lakeside stamp.',fish:'FISH',time:'TIME',credit:'Danny Phan · Based on Một vòng Sài Gòn',original:'Explore the original game ↗',ready:'Ready to cast?',waiting:'Quiet now. Watch the float.',bite:'It dipped! Reel in!',early:'Too early. Watch for the dip.',miss:'That one slipped away. The next cast is ready.',caught:'Caught one! Here comes the next cast.',earned:'Lakeside stamp earned! Keep fishing.',stamp:'Stamp earned. Pass the game to the next player.',done:'Time’s up. Try again or pass the game on.',start:'Start round',reel:'Reel in',again:'Play again'},
vi:{eyebrow:'MỘT PHÚT · MỘT TẤM BƯU THIẾP',location:'BÊN HỒ · CHẠNG VẠNG',title:'Câu cá <br>cùng Trích.',how:'Canh chiếc phao đỏ. Khi phao chìm, chạm nút hoặc bấm phím Cách để kéo. Đủ ba cá thì nhận dấu bờ hồ.',fish:'CÁ',time:'GIỜ',credit:'Danny Phan · Từ game Một vòng Sài Gòn',original:'Khám phá game gốc ↗',ready:'Sẵn sàng thả câu chưa?',waiting:'Suỵt, để ý chiếc phao nghen.',bite:'Phao chìm rồi! Kéo lên!',early:'Kéo sớm quá. Đợi phao chìm nhé.',miss:'Cá tuột mất rồi. Đợi lượt tiếp nhé.',caught:'Được một con! Thả câu tiếp nào.',earned:'Nhận dấu bờ hồ rồi! Câu tiếp nào.',stamp:'Đã nhận dấu. Đến lượt người tiếp theo!',done:'Hết giờ. Chơi lại hoặc nhường lượt nhé.',start:'Bắt đầu',reel:'Kéo cần',again:'Chơi lại'}};
const $=(id)=>document.getElementById(id); const btn=$('action'); const status=$('status');const splash=$('splash');
let lang='en',state=fresh(),signature='',priorSecs=-1,sound;
function paint(now){
  const t=txt[lang], phase=state.phase, n=seconds(state,now), bite=phase==='bite';
  if(n!==priorSecs){$('time').firstChild.nodeValue=String(n);priorSecs=n;}
  const k=[lang,phase,state.fish,state.message].join();
  if(k===signature)return;
  signature=k; $('fish').textContent=state.fish; $('stamp').hidden=state.fish<3;status.textContent=t[state.message];$('float').dataset.bite=bite;btn.dataset.bite=bite;
  btn.textContent=phase==='ready'?t.start:phase==='done'?t.again:t.reel;
}
function tone(win){
  if(!sound)return;
  const now=sound.currentTime;[0,.09].forEach((d,i)=>{if(i&&!win)return;const o=sound.createOscillator(),g=sound.createGain();o.type='sine';o.frequency.value=win?[523.25,783.99][i]:260;g.gain.setValueAtTime(.0001,now+d);g.gain.exponentialRampToValueAtTime(.11,now+d+.012);g.gain.exponentialRampToValueAtTime(.0001,now+d+.16);o.connect(g).connect(sound.destination);o.start(now+d);o.stop(now+d+.17);});
}
function press(){
  try{sound??=new AudioContext();void sound.resume().catch(()=>{});}catch{}
  const now=performance.now(),prev=state;
  state=action(state,now);
  if(state.fish>prev.fish){splash.classList.remove('pop');void splash.offsetWidth;splash.classList.add('pop');tone(true);}
  else if(state.message==='early')tone(false);
  paint(now);
}
function setLanguage(){const t=txt[lang]; document.documentElement.lang=lang;for(const id of ['location','eyebrow','how','credit','original'])$(id).textContent=t[id];$('title').innerHTML=t.title;$('fish-label').textContent=t.fish;$('time-label').textContent=t.time;$('lang').textContent=lang==='en'?'VI':'EN';$('lang').setAttribute('aria-label',lang==='en'?'Tiếng Việt':'English');paint(performance.now());}
$('lang').addEventListener('click',()=>{lang=lang==='en'?'vi':'en';setLanguage();});btn.addEventListener('click',press);
document.addEventListener('keydown',(e)=>{if(e.code!=='Space'||(e.target.closest('button,a')&&e.target!==btn))return;e.preventDefault();if(!e.repeat)press();});
function tick(now){const prev=state.phase;state=advance(state,now);if(state.phase==='bite'&&prev!=='bite')tone(false);paint(now);requestAnimationFrame(tick);}
paint(performance.now());requestAnimationFrame(tick);