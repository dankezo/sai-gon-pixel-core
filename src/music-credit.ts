export function musicCredit() {
  const p = document.createElement("p");
  p.className = "music-credit";
  const artist = document.createElement("a"),
    license = document.createElement("a");
  artist.href = "https://justinallanarnold.bandcamp.com/track/saigon-saturdays";
  artist.textContent = "Saigon Saturdays — Justin Allan Arnold";
  license.href = "https://creativecommons.org/licenses/by/4.0/";
  license.textContent = "CC BY 4.0";
  for (const a of [artist, license]) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  p.append("Nhạc phố · ", artist, " · ", license);
  return p;
}
