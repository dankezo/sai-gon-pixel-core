// Đoạn nhạc tám ô nhịp của Mướp, tổng hợp nguyên âm tại chỗ.
function catSong() {
  const ctx = new AudioContext();
  void ctx.resume().catch(()=>{});
  const master = ctx.createGain();
  master.gain.value = .12;
  master.connect(ctx.destination);
  const pitches = [196,247,294,330,247,220,294,196];
  const vowels = [[330,870],[310,2150],[780,1320],[320,2100]];
  for (let beat=0;beat<32;beat++) {
    const when = ctx.currentTime + .12 + beat*.25;
    const pitch = pitches[(beat + Math.floor(beat/8)*2)%8];
    const voice = ctx.createOscillator(), env = ctx.createGain();
    voice.type="sawtooth";
    voice.frequency.setValueAtTime(pitch,when);
    voice.frequency.exponentialRampToValueAtTime(pitch*(beat%4===0?1.18:.91),when+.18);
    env.gain.setValueAtTime(.0001,when);
    env.gain.exponentialRampToValueAtTime(.38,when+.025);
    env.gain.exponentialRampToValueAtTime(.0001,when+.20);
    for (const hz of vowels[beat%4]) {
      const formant=ctx.createBiquadFilter();formant.type="bandpass";
      formant.frequency.value=hz;formant.Q.value=4;
      voice.connect(formant);formant.connect(env);
    }
    env.connect(master);voice.start(when);voice.stop(when+.22);
  }
  return ()=>{void ctx.close().catch(()=>{});};
}
export function muopOrbit(sheet: HTMLImageElement, music: boolean, motion: boolean, done:()=>void) {
  const scene=document.createElement("dialog");
  scene.className="muop-orbit";
  scene.setAttribute("aria-label","Mướp giữa dải Ngân Hà");
  scene.innerHTML='<div class="muop-stars"></div><div class="muop-ring"><canvas width="128" height="128"></canvas></div><p>u ii a i · uu ii a i</p><button type="button">Về với bà Sáu</button>';
  const canvas=scene.querySelector("canvas")!;
  canvas.getContext("2d")!.drawImage(sheet,128,0,128,128,0,0,128,128);
  scene.classList.toggle("still",!motion);
  document.body.append(scene);
  scene.showModal();
  let silence: (()=>void)|undefined;
  if (music) { try { silence=catSong(); } catch { /* Thiết bị đang tắt âm. */ } }
  const timer=window.setTimeout(()=>scene.close(),8500);
  scene.querySelector("button")!.onclick=()=>scene.close();
  scene.addEventListener("close",()=>{clearTimeout(timer);silence?.();scene.remove();done();},{once:true});
}
