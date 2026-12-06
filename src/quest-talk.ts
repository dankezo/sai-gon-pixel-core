import { loadPainting } from "./assets";
import type { Activity } from "./activities";

type Hero = "Dũng" | "Trang";
interface Encounter {
  speaker: string;
  place: string;
  hello: string;
  reply: string;
  offer: string;
  ask: string;
  clue: string;
  accept: string;
  again: string;
}
export const meetings: Record<Activity, Encounter> = {
  cat: {
    speaker: "Bà Sáu",
    place: "Đường Sách · hiên nhà",
    hello:
      "Con có nghe tiếng lục lạc hông? Mướp núp đâu mất tiêu, bà kêu khản cổ rồi.",
    reply: "Dạ có! Hình như tiếng leng keng ngay dưới giàn bông giấy đó bà.",
    offer:
      "Con ngó giùm bà với. Mướp mê trò ba chiếc giỏ lắm. Con để ý cái giỏ nó chui vô nghen.",
    ask: "Mướp trông ra sao?",
    clue: "Vàng như bánh khọt, chót đuôi trắng. Mình nhìn lúc nó chui vào, rồi dõi theo cái giỏ đó.",
    accept: "Để con tìm Mướp",
    again: "Mướp lại trốn nữa kìa. Chắc nó tưởng con qua chơi trốn tìm!",
  },
  bin: {
    speaker: "Cô Tư",
    place: "Chợ Bình Tây · đầu hẻm",
    hello: "Chà, mới quay lưng mua ly trà đá mà cái thùng đã nằm ăn vạ rồi!",
    reply: "Để con phụ một tay. Cô giữ bánh xe giùm con nha?",
    offer:
      "Rồi, cô ghì bánh đây. Con nâng từng chút một, mỏi tay thì nghỉ. Hai cô cháu mình làm được.",
    ask: "Mình nâng chỗ nào cô?",
    clue: "Nắm cái vành phía trên nè. Hai cô cháu cùng ghì bánh xe. Con nghe cô đếm rồi nâng tiếp nghen.",
    accept: "Một, hai… nâng!",
    again:
      "Con còn nhớ cách ghì bánh xe hông? Lại đây cô chỉ cho cái mẹo nữa.",
  },
  dance: {
    speaker: "Vy",
    place: "Bùi Viện · trước sàn nhảy",
    hello:
      "Ê, đôi giày đó đứng coi hoài uổng quá! Vô nhảy với Vy một đoạn hông?",
    reply: "Nhảy thì được, mà lỡ trật nhịp nhớ làm bộ hổng thấy nha.",
    offer:
      "Ở đây ai cũng từng trật hết á. Nghe ba tiếng đếm, rồi đợi mũi tên chạm vạch hãy bước.",
    ask: "Đi chân nào trước?",
    clue: "Trái trước nha. Nhìn xuống vạch sáng, lỡ một nhịp thì bắt nhịp kế là được.",
    accept: "Lên sàn cùng Vy",
    again: "Ê, bạn nhảy cũ của Vy! Thêm một bài rồi hẵng đi nghen?",
  },
  guitar: {
    speaker: "Mi",
    place: "Bờ hồ · dưới xích đu",
    hello:
      "Ngồi xuống coi. Tui nghe cái dây thứ tư ngân y như tiếng nước vỗ dưới cầu.",
    reply: "Vậy bà giữ nhịp đi, cho tui ké một câu nhạc coi.",
    offer:
      "Ừ. Bốn dây đếm từ trên xuống. Nốt nào tới vạch vàng thì gảy dây đó, thong thả thôi.",
    ask: "Nhỡ hụt một nốt thì sao?",
    clue: "Cứ để nó trôi. Tui vẫn giữ nhịp cho tới cuối câu mà.",
    accept: "Gảy đàn cùng Mi",
    again: "Đàn còn ấm tay nè. Chơi lại câu hồi nãy với tui hông?",
  },
  fish: {
    speaker: "Trích",
    place: "Bờ hồ · cuối cầu gỗ",
    hello:
      "Suỵt. Thấy cái phao vừa động hông? Đứng sát tui chút, ván ngoài trơn đó.",
    reply: "Thấy rồi! Đưa cần đây, bữa nay tui muốn tự tay câu thử.",
    offer:
      "Rô phi trước, rồi rô đồng với cá lóc. Chờ kim vào dải xanh hãy kéo. Mình cứ từ từ.",
    ask: "Cá giật mạnh thì sao?",
    clue: "Thả lỏng tay, đợi thêm vòng nữa. Cá đã vô giỏ là của mình, nó hổng nhảy ra đâu.",
    accept: "Nhận cần từ Trích",
    again: "Giỏ đủ cá rồi. Muốn ngồi thêm thì tui kiếm cho cục mồi khác.",
  },
};

export function talkBeforeJob(
  modal: HTMLDialogElement,
  id: Activity,
  hero: Hero,
  replay: boolean,
  fish: number,
  accept: () => void,
  decline: () => void,
  signal: AbortSignal,
) {
  const story = meetings[id],
    talk = document.createElement("section");
  talk.className = "activity-chat";
  talk.setAttribute("aria-label", "Trò chuyện trước nhiệm vụ");
  talk.innerHTML =
    '<div class="chat-scene-label"></div><div class="chat-exchange"><div class="chat-portrait"><canvas width="80" height="84" aria-hidden="true"></canvas></div><div class="chat-words" aria-live="polite"><strong></strong><p></p></div></div><div class="chat-choices"></div>';
  const face = talk.querySelector("canvas")!,
    name = talk.querySelector("strong")!,
    body = talk.querySelector("p")!,
    choices = talk.querySelector<HTMLElement>(".chat-choices")!;
  talk.querySelector(".chat-scene-label")!.textContent = story.place;
  const portraits = new Map<string, HTMLImageElement>();
  const npcKey =
    id === "cat" || id === "bin"
      ? "scene-helpers"
      : id === "dance"
        ? "venue-dance1"
        : "lake-friends";
  const heroKey = hero === "Trang" ? "portrait-trang" : "portrait-dung";
  let line = 0,
    heroSpeaking = false,
    ended = false;
  function portrait() {
    const g = face.getContext("2d")!,
      im = portraits.get(heroSpeaking ? heroKey : npcKey);
    g.clearRect(0, 0, 80, 84);
    if (!im) return;
    g.imageSmoothingEnabled = false;
    const crop = heroSpeaking
      ? [im.width * 0.27, 0, im.width * 0.61, im.height * 0.67]
      : id === "cat"
        ? [25, 0, 43, 45]
        : id === "bin"
          ? [27, 96, 42, 44]
          : id === "dance"
            ? [20, 3, 51, 54]
            : id === "guitar"
              ? [102, 37, 166, 175]
              : [79, 484, 148, 155];
    g.drawImage(im, crop[0], crop[1], crop[2], crop[3], 0, 1, 80, 83);
  }
  const add = (label: string, fn: () => void, primary = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    if (primary) b.className = "talk-primary";
    b.onclick = fn;
    choices.append(b);
    return b;
  };
  function end(yes: boolean) {
    if (ended) return;
    ended = true;
    talk.remove();
    if (yes) accept();
    else decline();
  }
  function speak(index: number) {
    line = index;
    heroSpeaking = line === 1;
    talk.dataset.side = heroSpeaking ? "hero" : "local";
    name.textContent = heroSpeaking ? hero : story.speaker;
    body.textContent =
      line === 0
        ? replay
          ? story.again
          : id === "fish" && fish > 0
            ? "Còn chiếc cần của bạn nè. Trong giỏ mình có " +
              fish +
              " con rồi, câu tiếp nghen?"
            : story.hello
        : line === 1
          ? replay
            ? id === "cat" || id === "bin"
              ? "Dạ, để con phụ thêm một tay."
              : "Còn chứ. Lần này tui sẵn sàng rồi!"
            : story.reply
          : line === 2
            ? story.offer
            : story.clue;
    choices.replaceChildren();
    let primary: HTMLButtonElement;
    if (line < 2) primary = add("Tiếp", () => speak(line + 1), true);
    else {
      primary = add(story.accept, () => end(true), true);
      if (line === 2) add(story.ask, () => speak(3));
    }
    add("Để lát nữa", () => end(false));
    portrait();
    primary.focus({ preventScroll: true });
  }
  modal.prepend(talk);
  speak(0);
  for (const key of [heroKey, npcKey])
    void loadPainting(key)
      .then((img) => {
        if (!ended && !signal.aborted) {
          portraits.set(key, img);
          portrait();
        }
      })
      .catch(() => {});
}
