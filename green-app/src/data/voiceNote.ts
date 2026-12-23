// Version A. The opening pair of lines and the sign-off are Domi's recording.
// The middle uses his local voice clone. Both languages follow the audio clock.
export const cues: [number, string, string][] = [
  [0, "I want to find my folks.", "我想找到我的同类。"],
  [3.67, "People who are in the same wonderland.", "那些也在这片奇境里漫游的人。"],
  [7.41, "The funny thing is, the closer I get to finding you, the faster I talk.", "说来也怪，眼看就要找到你了，我却说得越来越快。"],
  [11.56, "I get stuck on a word. And while I’m looking for it,", "有个词卡住了。我正想着那个词，"],
  [15.76, "I think of three more things I have to explain.", "又想起还有三件事得先解释。"],
  [18.71, "By the time I find the word, I’ve lost you.", "等我想起那个词，你已经走远了。"],
  [22.35, "So let me try that again.", "那，让我再试一次。"],
  [24.69, "Imagine two stars, going round each other.", "想象一下，两颗星，绕着彼此转。"],
  [28.11, "Bring them a little closer.", "让它们再靠近一点。"],
  [29.88, "Do they go faster, or slower?", "它们会转得更快，还是更慢？"],
  [34.15, "Did you just stop for a second, to think about it?", "刚才，你是不是停下来，想了那么一秒？"],
  [38.11, "I love that second.", "我好喜欢那一秒。"],
  [40, "Somewhere in the world, someone I’ve never met", "在世界的某个角落，有个我从没见过的人，"],
  [42.6, "is wondering about the very same thing I am.", "正和我好奇着同一件事。"],
  [45.95, "Maybe that’s how we find each other.", "也许，我们就是这样找到彼此的。"],
  [48.75, "Hello, new world. I’m coming.", "你好，新世界。我来了。"],
];

export const starsAt = 24.69;

// A separate reading with a stock synthetic narrator and an original score.
export const narratorCues: typeof cues = [
  [0, "There’s a moment in a conversation that I love.", "和人聊天时，有一个瞬间我特别喜欢。"],
  [3.45, "It’s when the other person leans in and says,", "就是对方往前一凑，说，"],
  [7.28, "“Wait. What if…?”", "“等等，要是……呢？”"],
  [10.27, "For years, I talked right through that moment.", "好多年来，我总是自顾自地说，一开口就错过了那个瞬间。"],
  [14.13, "I’d get excited about an idea. I’d stumble over a word.", "一想到个好玩的点子，我就激动。讲着讲着，一个词卡住了。"],
  [18.02, "And while I was looking for it,", "我正想着那个词，"],
  [19.96, "I’d think of three more things I had to explain.", "又想起还有三件事得先解释。"],
  [23.48, "So this time, let me try something different.", "所以这次，我想换个方式。"],
  [26.83, "Imagine two stars, circling each other.", "想象一下，两颗星，绕着彼此转。"],
  [30.37, "Bring them a little closer.", "让它们再靠近一点。"],
  [32.57, "Do they go faster, or slower?", "它们会转得更快，还是更慢？"],
  [37.73, "I wish I could see your face just then.", "真想看看你刚才的表情。"],
  [41.19, "Because somewhere, in the space between my question and your answer,", "因为就在我问完、你还没回答的那一刻，"],
  [45.52, "two people who’ve never met were thinking together.", "两个素未谋面的人，竟然在一起想同一件事。"],
  [49.39, "I love that second.", "我好喜欢那一秒。"],
  [52.76, "Welcome to my little corner of the universe.", "欢迎来到宇宙里属于我的这个小角落。"],
  [56.77, "Now, what if…?", "那么，要是……呢？"],
];

export const readings = {
  narrator: {
    src: "/audio/what-if.mp3",
    duration: 60.45,
    cues: narratorCues,
    starsAt: 26.83,
  },
  domi: {
    src: "/audio/i-love-that-second.mp3",
    duration: 52.12,
    cues,
    starsAt,
  },
};
