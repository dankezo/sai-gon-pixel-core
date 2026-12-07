export function musicCredit() {
  const p = document.createElement("p");
  p.className = "music-credit";
  const artist = document.createElement("a"),
    license = document.createElement("a");
  artist.href = "https://incompetech.com/music/royalty-free/";
  artist.textContent = "Kevin MacLeod · Touching Moments I–V, Evening Fall (Piano), Meditation Impromptu 01";
  license.href = "https://creativecommons.org/licenses/by/4.0/";
  license.textContent = "CC BY 4.0";
  for (const a of [artist, license]) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  p.append("Nhạc phố · ", artist, " · ", license);
  const beat = document.createElement("a");
  beat.href = "https://freesound.org/people/bassimat/sounds/832692/";
  beat.textContent = "Disco Organic #001 — bassimat (CC0)";
  beat.target = "_blank";
  beat.rel = "noopener noreferrer";
  p.append(document.createElement("br"), "Nhạc Bùi Viện · ", beat);
  const piano = document.createElement("a");
  piano.href = "https://github.com/sfzinstruments/SalamanderGrandPiano"; piano.target="_blank";piano.rel="noopener noreferrer";
  piano.textContent = "Salamander Grand Piano · Alexander Holm · CC BY 3.0";
  p.append(document.createElement("br"),"Bờ hồ · Gió ngang bờ cát · ",piano);
  const jazz = document.createElement("a");
  jazz.href = "https://justinallanarnold.bandcamp.com/track/saigon-saturdays";
  jazz.textContent = "Saigon Saturdays · Justin Allan Arnold";
  jazz.target = "_blank"; jazz.rel = "noopener noreferrer";
  p.append(document.createElement("br"), "Mở đầu · ", jazz, " · ", license.cloneNode(true));
  return p;
}
