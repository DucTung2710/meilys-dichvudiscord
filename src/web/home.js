(function () {
  "use strict";

  const DISCORD_INVITE = "https://discord.gg/rennii";

  const I18N = {
    vi: {
      nav: {
        features: "Tính năng",
        showcase: "Hoạt động",
        plans: "Bảng giá",
        faq: "Hỏi đáp",
        dashboard: "Mở Dashboard",
      },
      hero: {
        eyebrow: "Discord Cloud Engine · Không cần treo máy",
        titleHtml: "Giữ hồ sơ Discord <em>sống động</em> ngay trên đám mây.",
        sub: "Tự động hóa Rich Presence đa ngữ cảnh, Custom Status theo lời nhạc, treo Voice, Video Stream, Auto Quest và Huy hiệu Discord từ một bảng điều khiển duy nhất.",
        ctaPrimary: "Bắt đầu miễn phí",
        ctaSecondary: "Xem bảng giá & giới hạn",
        proof1: "0% tải CPU cá nhân",
        proof2: "56+ biến thời gian & thời tiết thực",
        proof3: "Tự động kết nối lại khi rớt mạng",
        presetTitle: "Trình mô phỏng Rich Presence trực tiếp",
        presetHint: "Dữ liệu thực từ Cloud",
        telemetryTitle: "Trạng thái tiến trình đám mây",
        telemetrySub: "Cụm máy chủ VN · Độ trễ 18ms",
      },
      presets: [
        {
          label: "Cloud Studio",
          type: "PLAYING",
          header: "Đang chơi",
          name: "Meilys Cloud Studio",
          detail: "Building Cloud Presence · {hour:1}:{min:1}",
          state: "{city} · {temp:c}°C · Meilys Cloud",
          asset: "/superutils-logo-v1.png?v=2",
          btn1: "Mở Cloud Studio",
          btn2: "Cộng đồng Discord",
        },
        {
          label: "Spotify Sync",
          type: "LISTENING",
          header: "Đang nghe Spotify",
          name: "Spotify",
          detail: "After Dark — Mr.Kitty",
          state: "Đồng bộ thời gian thực · {hour:2}:{min:1}",
          asset: "/assets/spotify.gif",
          btn1: "Nghe trên Spotify",
          btn2: "Xem cấu hình",
        },
        {
          label: "Code Studio",
          type: "PLAYING",
          header: "Đang lập trình",
          name: "Visual Studio Code",
          detail: "meilys-cloud / engine.ts",
          state: "Workspace: Production · {temp:c}°C",
          asset: "/assets/github.gif",
          btn1: "Xem Repository",
          btn2: "Mở Dashboard",
        },
        {
          label: "Cinema Stream",
          type: "WATCHING",
          header: "Đang xem Stream",
          name: "YouTube Cloud Cinema",
          detail: "Lo-Fi Late Night Broadcast",
          state: "Voice #chill-lounge · HD 60fps",
          asset: "/assets/youtube.gif",
          btn1: "Tham gia phòng",
          btn2: "Mở kênh Stream",
        },
      ],
      features: {
        kicker: "01 / HỆ SINH THÁI TÍNH NĂNG",
        title: "Biến Discord thành không gian mang dấu ấn riêng",
        sub: "Mỗi công cụ vận hành độc lập theo từng slot token trên hạ tầng đám mây, đóng gói gọn gàng và kiểm soát tức thì.",
        rpcBadge: "CUSTOM RICH PRESENCE · 56+ PLACEHOLDERS",
        rpcTitle: "Rich Presence đa Scene & biến động thời gian thực",
        rpcDesc: "Chuyển đổi mượt giữa Playing, Listening, Watching, Streaming; chèn tự động giờ địa phương, nhiệt độ, AQI, số thành viên server, ảnh GIF và 2 nút bấm tùy biến.",
        questBadge: "MIỄN PHÍ TRÊN MỌI TÀI KHOẢN",
        questTitle: "Auto Quest tự động 24h",
        questDesc: "Tự nhận và hoàn thành nhiệm vụ Orbs & Avatar Decoration mới mỗi ngày ngay cả trên gói Free.",
        voiceBadge: "VOICE GATEWAY + VIDEO BOT",
        voiceTitle: "Treo Voice & Phát Video Stream",
        voiceDesc: "Giữ mặt trong kênh thoại liên tục kèm trạng thái mic/cam/stream, hoặc điều khiển bot phát video trực tiếp trong phòng thoại.",
        statusBadge: "CUSTOM STATUS & LYRIC SYNC",
        statusTitle: "Xoay vòng Status & đồng bộ lời bài hát",
        statusDesc: "Hẹn nhịp đổi trạng thái theo từng dòng nhạc hoặc ngẫu nhiên kèm emoji Nitro, tự khôi phục status gốc khi tắt.",
        autoBadge: "AUTO CHAT · AUTO REPLY · MULTI POOL",
        autoTitle: "Phản hồi Mention & Multi Chat tới 30 Token",
        autoDesc: "Tự trả lời khi có người tag bạn lúc vắng mặt, lưu lịch sử tin nhắn trên web và phối hợp dàn token chat theo kịch bản.",
        badgeBadge: "EXCLUSIVE · DISCORD BADGES",
        badgeTitle: "Mở khóa Huy hiệu Giờ chơi & Đa dạng game",
        badgeDesc: "Kích hoạt an toàn cột mốc Playtime 5.000+ giờ (chia đều 250 tựa game) và Variety 100+ game ngay trên trình duyệt.",
      },
      showcase: {
        kicker: "02 / TRƯNG BÀY TRỰC TUYẾN",
        title: "Hàng trăm cấu hình hoạt động bền bỉ mỗi giây",
        sub: "Từ hồ sơ lập trình viên, nghe nhạc đêm khuya cho tới treo sảnh server lớn — hiển thị chuẩn xác trên mọi thiết bị Discord.",
      },
      plans: {
        kicker: "03 / BẢNG GIÁ MINH BẠCH",
        title: "Chọn quy mô đám mây phù hợp với bạn",
        sub: "Khởi đầu miễn phí với Auto Quest, hoặc mở khóa trọn bộ công cụ đám mây chỉ từ 35.000đ / 30 ngày.",
        perMonth: "/ 30 ngày",
        forever: "mãi mãi",
        popular: "Phổ biến nhất",
        freeDesc: "Dành cho người mới muốn trải nghiệm Auto Quest ngay lập tức.",
        paidDesc: {
          pluna: "Trọn bộ công cụ đám mây cho 2 tài khoản Discord song song.",
          pterra: "Mở rộng 4 tài khoản, xoay vòng 3 Scene RPC và kho ảnh rộng rãi.",
          psol: "Cấu hình tối đa 6 tài khoản và 5 Scene RPC cho chủ cộng đồng.",
        },
        ctaFree: "Dùng gói Free",
        ctaPaid: "Chọn gói",
        compareTitle: "So sánh chi tiết giới hạn từng gói",
        payMethods: ["VietQR / SePay tự động", "Thẻ cào Viettel · Vina · Mobi · Zing · Garena", "Kích hoạt tức thì"],
        rows: [
          ["Số tài khoản (Token Slots)", "1 slot (Quest)", "2 slots", "4 slots", "6 slots"],
          ["Số Scene Rich Presence / token", "—", "1 scene", "3 scenes", "5 scenes"],
          ["Hiển thị nhiều Scene đồng thời", "—", "—", "Hỗ trợ", "Hỗ trợ"],
          ["Số dòng Custom Status xoay vòng", "—", "5 status", "15 status", "25 status"],
          ["Multi Chat Token Pool", "—", "10 tokens", "20 tokens", "30 tokens"],
          ["Dung lượng Kho ảnh riêng", "—", "10 MB", "20 MB", "30 MB"],
          ["Treo Voice & Video Stream", "—", "Có", "Có", "Có"],
          ["Auto Quest (Orbs & Decor)", "Thủ công", "Tự động 24h", "Tự động 24h", "Tự động 24h"],
          ["Mở khóa Huy hiệu (5000h+ / Variety)", "—", "Có", "Có", "Có"],
        ],
      },
      faq: {
        kicker: "04 / CÂU HỎI THƯỜNG GẶP",
        title: "Mọi điều cần biết trước khi khởi chạy",
        sub: "Giải đáp rõ ràng về cơ chế vận hành đám mây, bảo mật tài khoản và thanh toán tự động.",
        asideTitle: "Cần hỗ trợ trực tiếp?",
        asideDesc: "Đội ngũ kỹ thuật và cộng đồng Meilys luôn túc trực tại máy chủ Discord chính thức.",
        asideBtn: "Tham gia Discord",
        items: [
          [
            "Tôi tắt máy tính hoặc điện thoại thì trạng thái có còn duy trì không?",
            "Có. Toàn bộ Rich Presence, Custom Status, Voice, Stream và lịch Auto Quest chạy trực tiếp trên cụm máy chủ đám mây của Meilys — thiết bị cá nhân của bạn không tốn pin hay CPU.",
          ],
          [
            "Gói Free khác gì so với Luna, Terra và Sol?",
            "Gói Free hoàn toàn miễn phí để bạn chạy Auto Quest nhận Orbs và trang trí hồ sơ. Các gói trả phí (Luna, Terra, Sol) mở khóa toàn bộ hệ sinh thái: Rich Presence tùy chỉnh, xoay vòng Status, treo Voice, Video Stream, Auto Chat/Reply, Kho ảnh riêng và lịch chạy Quest tự động mỗi 24 giờ.",
          ],
          [
            "Tôi có thể đổi sang tài khoản Discord khác giữa chừng không?",
            "Hoàn toàn được. Bạn mua theo số lượng ô chứa (Slot). Bất kỳ lúc nào bạn cũng có thể gỡ token cũ và gắn token mới vào slot mà vẫn giữ nguyên thời hạn sử dụng còn lại.",
          ],
          [
            "Thanh toán qua ngân hàng và thẻ cào mất bao lâu để kích hoạt?",
            "Quét mã VietQR (SePay) được đối soát tự động chỉ sau 5–15 giây. Nạp thẻ cào điện thoại hoặc thẻ game (Viettel, Vinaphone, Mobifone, Zing, Garena) cũng được xử lý tự động ngay trên Dashboard.",
          ],
          [
            "Tính năng Custom Status xoay vòng có làm mất status gốc của tôi không?",
            "Không. Hệ thống tự lưu lại nội dung và emoji Custom Status ban đầu của bạn trước khi chạy xoay vòng, và tự động khôi phục nguyên trạng ngay khi bạn tắt tính năng.",
          ],
          [
            "Biến động Placeholder hoạt động như thế nào trong Rich Presence?",
            "Bạn chỉ cần chèn các thẻ như {hour:1}:{min:1}, {temp:c}, {city} hay {guild=members:ID} vào dòng mô tả. Máy chủ sẽ tự cập nhật thời gian thực và thông số thời tiết địa phương lên thẻ hồ sơ Discord của bạn.",
          ],
        ],
      },
      cta: {
        title: "Sẵn sàng nâng cấp diện mạo Discord trên mây?",
        sub: "Đăng nhập bằng Discord chỉ trong vài giây — khởi chạy ngay trên trình duyệt mà không cần cài đặt phần mềm.",
        primary: "Truy cập Bảng điều khiển",
        secondary: "Vào máy chủ hỗ trợ",
      },
      footer: {
        tagline: "Nền tảng tự động hóa hồ sơ Discord trên đám mây tinh gọn, ổn định và chủ động.",
        colProduct: "Sản phẩm",
        colCommunity: "Cộng đồng",
        support: "Discord chính thức",
        apiRef: "Bảng biến Placeholder",
        copy: "© 2026 Meilys Cloud. Chế tác cho trải nghiệm Discord chuyên nghiệp.",
      },
    },
    en: {
      nav: {
        features: "Features",
        showcase: "Showcase",
        plans: "Pricing",
        faq: "FAQ",
        dashboard: "Open Dashboard",
      },
      hero: {
        eyebrow: "Discord Cloud Engine · Zero PC Uptime",
        titleHtml: "Keep your Discord identity <em>always active</em> in the cloud.",
        sub: "Run multi-scene Rich Presence, lyric-synced Custom Status, cloud Voice stay, Video Stream, Auto Quest, and Discord Badges from one refined control studio.",
        ctaPrimary: "Start for Free",
        ctaSecondary: "Compare Plans & Limits",
        proof1: "0% local CPU usage",
        proof2: "56+ dynamic time & weather variables",
        proof3: "Automatic gateway reconnect",
        presetTitle: "Interactive Rich Presence Simulator",
        presetHint: "Cloud Telemetry",
        telemetryTitle: "Cloud Runtime Telemetry",
        telemetrySub: "Edge Cluster · 18ms Gateway",
      },
      presets: [
        {
          label: "Cloud Studio",
          type: "PLAYING",
          header: "Playing a game",
          name: "Meilys Cloud Studio",
          detail: "Building Cloud Presence · {hour:1}:{min:1}",
          state: "{city} · {temp:c}°C · Meilys Cloud",
          asset: "/superutils-logo-v1.png?v=2",
          btn1: "Open Cloud Studio",
          btn2: "Discord Community",
        },
        {
          label: "Spotify Sync",
          type: "LISTENING",
          header: "Listening to Spotify",
          name: "Spotify",
          detail: "After Dark — Mr.Kitty",
          state: "Real-time Cloud Sync · {hour:2}:{min:1}",
          asset: "/assets/spotify.gif",
          btn1: "Listen on Spotify",
          btn2: "View Preset",
        },
        {
          label: "Code Studio",
          type: "PLAYING",
          header: "Playing a game",
          name: "Visual Studio Code",
          detail: "meilys-cloud / engine.ts",
          state: "Workspace: Production · {temp:c}°C",
          asset: "/assets/github.gif",
          btn1: "View Repository",
          btn2: "Open Dashboard",
        },
        {
          label: "Cinema Stream",
          type: "WATCHING",
          header: "Watching Stream",
          name: "YouTube Cloud Cinema",
          detail: "Lo-Fi Late Night Broadcast",
          state: "Voice #chill-lounge · HD 60fps",
          asset: "/assets/youtube.gif",
          btn1: "Join Lounge",
          btn2: "Open Stream",
        },
      ],
      features: {
        kicker: "01 / CLOUD CAPABILITIES",
        title: "Make your Discord presence unmistakably yours",
        sub: "Every module runs independently per token slot in our cloud cluster, designed for instant setup and effortless control.",
        rpcBadge: "CUSTOM RICH PRESENCE · 56+ PLACEHOLDERS",
        rpcTitle: "Multi-Scene Rich Presence & Dynamic Variables",
        rpcDesc: "Switch seamlessly between Playing, Listening, Watching, and Streaming with real-time local clock, weather, AQI, server member counts, animated GIFs, and custom buttons.",
        questBadge: "INCLUDED ON FREE PLAN",
        questTitle: "Automated 24h Quest Runner",
        questDesc: "Claim and complete Discord Orbs and Avatar Decoration quests automatically in the background.",
        voiceBadge: "VOICE GATEWAY + VIDEO BOT",
        voiceTitle: "Cloud Voice Stay & Video Stream Bot",
        voiceDesc: "Stay connected to any voice room with custom mic/cam/stream states, or broadcast videos directly to your voice channel.",
        statusBadge: "CUSTOM STATUS & LYRIC SYNC",
        statusTitle: "Rotating Status & Lyric Timestamps",
        statusDesc: "Cycle custom statuses on lyric cues or timed intervals with Nitro emojis, and auto-restore your original status anytime.",
        autoBadge: "AUTO CHAT · AUTO REPLY · MULTI POOL",
        autoTitle: "Mention Auto-Reply & 30-Token Multi Chat",
        autoDesc: "Reply automatically when mentioned while AFK, log every ping in your web dashboard, and orchestrate multi-token chat pools.",
        badgeBadge: "EXCLUSIVE · DISCORD BADGES",
        badgeTitle: "5,000h+ Playtime & Game Variety Unlocker",
        badgeDesc: "Safely progress Playtime (distributed across 250 titles) and 100+ Game Variety milestones straight from your browser.",
      },
      showcase: {
        kicker: "02 / ACTIVITY SHOWCASE",
        title: "Engineered for creators, developers & communities",
        sub: "From late-night Spotify sessions to community voice lounges — rendered natively across Discord desktop and mobile.",
      },
      plans: {
        kicker: "03 / TRANSPARENT PRICING",
        title: "Scale your cloud slots as you grow",
        sub: "Start free with Auto Quest, or unlock the full cloud automation suite starting at 35,000 VND / 30 days.",
        perMonth: "/ 30 days",
        forever: "forever",
        popular: "Most Popular",
        freeDesc: "Get started right away with manual Auto Quest runs.",
        paidDesc: {
          pluna: "Complete cloud presence suite for 2 concurrent Discord accounts.",
          pterra: "4 token slots, 3-scene rotation, and expanded media storage.",
          psol: "Maximum 6-slot capacity and 5 RPC scenes for power users and server owners.",
        },
        ctaFree: "Start Free",
        ctaPaid: "Choose",
        compareTitle: "Compare Plan Limits",
        payMethods: ["Instant VietQR / SePay", "Prepaid Cards (Viettel · Vina · Mobi · Zing)", "Instant Activation"],
        rows: [
          ["Account Slots (Tokens)", "1 slot (Quest)", "2 slots", "4 slots", "6 slots"],
          ["Rich Presence Scenes / slot", "—", "1 scene", "3 scenes", "5 scenes"],
          ["Simultaneous Multi-Scene RPC", "—", "—", "Included", "Included"],
          ["Rotating Custom Statuses", "—", "5 statuses", "15 statuses", "25 statuses"],
          ["Multi Chat Token Pool", "—", "10 tokens", "20 tokens", "30 tokens"],
          ["Dedicated Media Library", "—", "10 MB", "20 MB", "30 MB"],
          ["Cloud Voice Stay & Video Stream", "—", "Included", "Included", "Included"],
          ["Auto Quest (Orbs & Decor)", "Manual run", "Every 24h", "Every 24h", "Every 24h"],
          ["Badge Unlocker (5000h+ / Variety)", "—", "Included", "Included", "Included"],
        ],
      },
      faq: {
        kicker: "04 / FREQUENTLY ASKED",
        title: "Everything you need to know",
        sub: "Clear answers on cloud uptime, slot flexibility, and automated billing.",
        asideTitle: "Need a hand?",
        asideDesc: "Our engineering team and community members are active daily in the official Discord server.",
        asideBtn: "Join Discord",
        items: [
          [
            "Does everything stay online when I shut down my PC or phone?",
            "Yes. Rich Presence, Custom Status, Voice stay, Video Stream, and scheduled Quests run entirely on Meilys cloud nodes with zero drain on your devices.",
          ],
          [
            "What is the difference between Free and paid plans?",
            "The Free tier lets you run Auto Quest manually at zero cost. Luna, Terra, and Sol unlock the entire cloud suite: custom Rich Presence, rotating Status, Voice stay, Video Stream, Auto Chat/Reply, Media Library, and 24-hour scheduled Quests.",
          ],
          [
            "Can I swap another Discord token into my active slot later?",
            "Anytime. Your subscription belongs to the slot itself — unbind an old token and bind a new one whenever you wish while keeping your remaining days intact.",
          ],
          [
            "How fast are bank QR and prepaid card top-ups confirmed?",
            "VietQR (SePay) bank transfers reconcile automatically within 5–15 seconds. Supported telecom and game cards are processed automatically inside the Dashboard.",
          ],
          [
            "Will rotating Custom Status overwrite my original status permanently?",
            "Never. Meilys snapshots your original status text and emoji before starting rotation, restoring it cleanly the moment you toggle the module off.",
          ],
          [
            "How do dynamic Placeholders work inside Rich Presence?",
            "Drop tokens like {hour:1}:{min:1}, {temp:c}, {city}, or {guild=members:ID} into any text field. Our cloud worker resolves real-time clock and weather telemetry automatically.",
          ],
        ],
      },
      cta: {
        title: "Ready to elevate your Discord profile in the cloud?",
        sub: "Sign in with Discord in seconds — configure everything in the browser with zero software installs.",
        primary: "Launch Dashboard",
        secondary: "Join Support Server",
      },
      footer: {
        tagline: "Precision cloud automation for Discord presence, voice lounges, quests, and profile craft.",
        colProduct: "Platform",
        colCommunity: "Community",
        support: "Official Discord",
        apiRef: "Placeholder Reference",
        copy: "© 2026 Meilys Cloud. Crafted for continuous Discord presence.",
      },
    },
  };

  const MARQUEE_ROW_A = [
    { kind: "PLAYING", app: "Visual Studio Code", line: "meilys / cloud-worker.ts", elapsed: "08:42:19", img: "/assets/github.gif" },
    { kind: "LISTENING", app: "Spotify", line: "After Dark — Mr.Kitty", elapsed: "02:14 / 04:19", img: "/assets/spotify.gif" },
    { kind: "PLAYING", app: "Cyberpunk 2077", line: "Night City · 6.000h Playtime", elapsed: "14:09:33", img: "/assets/discord1.gif" },
    { kind: "WATCHING", app: "YouTube Cinema", line: "Chill Lo-Fi Night Broadcast", elapsed: "HD · 60FPS", img: "/assets/youtube.gif" },
  ];

  const MARQUEE_ROW_B = [
    { kind: "COMPETING", app: "VALORANT", line: "Immortal Lobby · Ascent", elapsed: "03:27:05", img: "/assets/verified.gif" },
    { kind: "STREAMING", app: "Voice Cloud Lounge", line: "#chill-night · 29°C TP.HCM", elapsed: "72:15:40", img: "/assets/tiktok.gif" },
    { kind: "QUEST", app: "Discord Orbs Drop", line: "Auto Quest · 700 Orbs Claimed", elapsed: "100% DONE", img: "/assets/logo.png?v=2" },
    { kind: "STATUS", app: "Lyric Sync Engine", line: "♪ Đang treo mây tại Meilys", elapsed: "SYNCED", img: "/assets/discord.png" },
  ];

  const RPC_LAB_MODES = [
    { id: "playing", label: "Playing", title: "Playing Elden Ring: Nightreign", sub: "Limveld · {hour:1}:{min:1} · {temp:c}°C", badge: "DESKTOP" },
    { id: "listening", label: "Listening", title: "Listening to Spotify", sub: "Starboy — The Weeknd · 01:48", badge: "SPOTIFY" },
    { id: "streaming", label: "Streaming", title: "Streaming Cloud Cinema", sub: "Voice #movie-room · HD 1080p", badge: "TWITCH · HD" },
    { id: "ps5", label: "PlayStation 5", title: "Playing Ghost of Yōtei", sub: "Remote Cloud Presence · Console", badge: "PS5 CONSOLE" },
  ];

  const NAV_SECTIONS = ["features", "showcase", "plans", "faq"];

  let currentLang = (localStorage.getItem("meilys:lang") === "en") ? "en" : "vi";
  let showcaseData = null;
  let plansData = null;
  let activeNavIdx = (function () {
    const hash = String(window.location.hash || "").replace(/^#/, "");
    const found = NAV_SECTIONS.indexOf(hash);
    return found >= 0 ? found : 0;
  })();
  let activePresetIdx = 0;
  let activeLabIdx = 0;
  let elapsedSec = 4 * 3600 + 18 * 60 + 22;
  let destroyHeroShader = null;
  let navGooey = null;
  let presetGooey = null;
  let labGooey = null;
  let isProgrammaticNavScroll = false;

  function formatVnd(n) {
    const val = Number(n) || 0;
    return val.toLocaleString("vi-VN") + "đ";
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function resolveTokens(str, weather) {
    if (!str) return "";
    const now = new Date();
    const h24 = pad2(now.getHours());
    const h12 = pad2(now.getHours() % 12 || 12);
    const min = pad2(now.getMinutes());
    const city = (weather && weather.city) ? weather.city : (currentLang === "vi" ? "TP.HCM" : "Ho Chi Minh");
    const tempC = (weather && weather.tempC && weather.tempC !== "N/A") ? weather.tempC : "29";
    return String(str)
      .replace(/\{hour:1\}/g, h24)
      .replace(/\{hour:2\}/g, h12)
      .replace(/\{min:1\}/g, min)
      .replace(/\{min:2\}/g, min)
      .replace(/\{city\}/g, city)
      .replace(/\{temp:c\}/g, tempC);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Lightweight raw WebGL1 ColorBends atmospheric shader (~85% Neya diagonal silk beams + ~15% Meilys warm platinum rim)
  function mountColorBends(canvas) {
    if (!canvas) return null;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return null;
    }
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "high-performance" });
    if (!gl) return null;

    const vsSource = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    // Obsidian aurora silk waves (same look as the SuperUtils React landing backdrop).
    const fsSource = `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      varying vec2 vUv;
      uniform vec2 uCanvas;
      uniform float uTime;
      uniform vec2 uPointer;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 3; i++) { v += a * noise(p); p = rot * p * 2.02; a *= 0.5; }
        return v;
      }

      void main() {
        vec2 res = max(uCanvas, vec2(1.0));
        vec2 uv = gl_FragCoord.xy / res;
        vec2 p = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
        p += uPointer * 0.07;
        float t = uTime * 0.42;
        vec2 q = vec2(fbm(p * 1.45 + vec2(t * 0.45, -t * 0.25)), fbm(p * 1.45 + vec2(-t * 0.35, t * 0.30) + vec2(5.2, 1.3)));
        vec2 r = vec2(fbm(p * 1.85 + 2.1 * q + vec2(t * 0.55, 1.7)), fbm(p * 1.85 + 2.1 * q + vec2(-t * 0.48, 8.3)));
        float wave1 = sin(p.x * 2.4 + p.y * 1.2 + r.x * 3.8 + t * 1.35) * 0.5 + 0.5;
        float wave2 = sin(p.x * 1.7 - p.y * 2.1 + r.y * 3.4 - t * 1.05) * 0.5 + 0.5;
        float wave3 = fbm(p * 2.2 + r * 1.8 - vec2(t * 0.65, t * 0.25));
        float silkBody = smoothstep(0.18, 0.92, wave1 * 0.55 + wave2 * 0.45);
        float ridge1 = pow(1.0 - abs(wave1 - 0.52) * 2.0, 5.0);
        float ridge2 = pow(1.0 - abs(wave2 - 0.48) * 2.0, 6.0);
        float silkHighlight = clamp(ridge1 * 0.65 + ridge2 * 0.55, 0.0, 1.0);
        vec3 colObsidian = vec3(0.020, 0.020, 0.026);
        vec3 colGraphite = vec3(0.115, 0.108, 0.128);
        vec3 colChampagne = vec3(0.390, 0.340, 0.270);
        vec3 colSilverGold = vec3(0.894, 0.831, 0.718);
        vec3 col = mix(colObsidian, colGraphite, silkBody * 0.76);
        col = mix(col, colChampagne, smoothstep(0.38, 0.88, wave3) * 0.34);
        col += colSilverGold * silkHighlight * (0.24 + 0.20 * wave3);
        float vignette = smoothstep(0.95, 0.18, length(uv - vec2(0.5, 0.46)));
        col = mix(colObsidian, col, 0.42 + 0.58 * vignette);
        col += (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.022;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uCanvas = gl.getUniformLocation(prog, "uCanvas");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uPointer = gl.getUniformLocation(prog, "uPointer");

    let width = 1;
    let height = 1;
    function resize() {
      const dpr = 1; // fbm shader is fill-rate heavy; the source renders at dpr 1 too
      width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    }
    resize();

    let targetX = 0, targetY = 0, curX = 0, curY = 0;
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize, { passive: true });

    let raf = 0;
    let visible = true;
    const start = performance.now();

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((en) => en.isIntersecting);
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(canvas);

    function tick(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      gl.uniform2f(uCanvas, width, height);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform2f(uPointer, curX, curY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    return function cleanup() {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }

  function isReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // React Bits GooeyNav controller: 60fps sliding pill + SVG metaball droplet burst
  function mountGooeyNav(container, opts) {
    if (!container) return null;
    const itemSelector = (opts && opts.itemSelector) || "button, a";
    const items = Array.from(container.querySelectorAll(itemSelector));
    if (!items.length) return null;

    const particleCount = (opts && opts.particleCount) || 15;
    const animationTime = (opts && opts.animationTime) || 600;
    const timeVariance = (opts && opts.timeVariance) || 280;
    const setAriaCurrent = Boolean(opts && opts.setAriaCurrent);
    const MAX_ACTIVE_PARTICLES = 48;

    let currentIdx = Math.min(Math.max(0, Number(opts && opts.initialIndex) || 0), items.length - 1);
    let disposed = false;
    let raf = 0;

    const fxLayer = document.createElement("div");
    fxLayer.className = "gooey-fx-layer";
    fxLayer.setAttribute("aria-hidden", "true");
    if (opts && opts.tone) fxLayer.setAttribute("data-tone", opts.tone);
    fxLayer.style.filter = "url(#su-gooey)";
    fxLayer.style.webkitFilter = "url(#su-gooey)";

    const pillEl = document.createElement("span");
    pillEl.className = "gooey-pill";
    fxLayer.appendChild(pillEl);

    container.classList.add("has-gooey");
    container.insertBefore(fxLayer, container.firstChild);

    const particles = [];
    const curPill = { x: 0, y: 0, w: 0, h: 0, ready: false };
    const pillAnim = {
      moving: false,
      start: 0,
      duration: 460,
      x0: 0,
      y0: 0,
      w0: 0,
      h0: 0,
      x1: 0,
      y1: 0,
      w1: 0,
      h1: 0,
      stretchAmp: 0,
    };

    function syncActiveClasses(idx) {
      items.forEach((el, i) => {
        const active = i === idx;
        el.classList.toggle("is-active", active);
        if (setAriaCurrent) {
          if (active) el.setAttribute("aria-current", "true");
          else el.removeAttribute("aria-current");
        }
      });
    }

    function measureItem(idx) {
      const item = items[idx];
      if (!item) return null;
      const layerBox = fxLayer.getBoundingClientRect();
      const itemBox = item.getBoundingClientRect();
      if (itemBox.width <= 0.5 || itemBox.height <= 0.5) return null;
      return {
        x: itemBox.left - layerBox.left,
        y: itemBox.top - layerBox.top,
        w: itemBox.width,
        h: itemBox.height,
      };
    }

    function writePill(x, y, w, h, sx, sy) {
      curPill.x = x;
      curPill.y = y;
      curPill.w = w;
      curPill.h = h;
      curPill.ready = true;
      pillEl.style.opacity = "1";
      pillEl.style.width = `${w}px`;
      pillEl.style.height = `${h}px`;
      if (sx !== undefined && sy !== undefined && (Math.abs(sx - 1) > 0.0005 || Math.abs(sy - 1) > 0.0005)) {
        pillEl.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      } else {
        pillEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    }

    function settle(idx) {
      pillAnim.moving = false;
      const rect = measureItem(idx);
      if (!rect) {
        pillEl.style.opacity = "0";
        curPill.ready = false;
        return;
      }
      writePill(rect.x, rect.y, rect.w, rect.h, 1, 1);
    }

    function removeParticleRecord(p) {
      if (p.timer) {
        clearTimeout(p.timer);
        p.timer = 0;
      }
      if (p.el && p.el.parentNode) {
        p.el.parentNode.removeChild(p.el);
      }
    }

    function spawnBurst(fromRect, toRect, now) {
      while (particles.length + particleCount > MAX_ACTIVE_PARTICLES && particles.length > 0) {
        const oldest = particles.shift();
        removeParticleRecord(oldest);
      }

      const fromCx = fromRect.x + fromRect.w * 0.5;
      const fromCy = fromRect.y + fromRect.h * 0.5;
      const toCx = toRect.x + toRect.w * 0.5;
      const toCy = toRect.y + toRect.h * 0.5;
      const dx = toCx - fromCx;
      const dy = toCy - fromCy;
      const dist = Math.hypot(dx, dy);
      const rx = toRect.w * 0.5;
      const ry = toRect.h * 0.5;

      const bridgeCount = dist > 12 ? Math.min(5, Math.floor(particleCount * 0.34)) : 0;
      const radialCount = particleCount - bridgeCount;

      for (let i = 0; i < particleCount; i++) {
        const size = 18 + Math.random() * 9;
        const r = size * 0.5;
        const duration = Math.max(360, animationTime + (Math.random() - 0.5) * timeVariance);
        let delay = 0;
        let x0 = toCx;
        let y0 = toCy;
        let cx = toCx;
        let cy = toCy;
        let x1 = toCx;
        let y1 = toCy;

        if (i < bridgeCount) {
          const frac = 0.16 + ((i + 0.5) / bridgeCount) * 0.66;
          const nx = -dy / dist;
          const ny = dx / dist;
          const side = (i % 2 === 0 ? 1 : -1) * (13 + Math.random() * 15);
          x0 = fromCx + dx * (frac * 0.72) + (Math.random() - 0.5) * 8;
          y0 = fromCy + dy * (frac * 0.72) + (Math.random() - 0.5) * 6;
          x1 = fromCx + dx * Math.min(1.02, frac + 0.24) + nx * side;
          y1 = fromCy + dy * Math.min(1.02, frac + 0.24) + ny * side;
          cx = (x0 + x1) * 0.5 + nx * side * 0.85;
          cy = (y0 + y1) * 0.5 + ny * side * 0.85;
          delay = i * 16;
        } else {
          const k = i - bridgeCount;
          const angle = (k / Math.max(1, radialCount)) * Math.PI * 2 + (Math.random() - 0.5) * 0.44;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const extraX = 12 + Math.random() * 17;
          const extraY = 10 + Math.random() * 16;
          const swirl = (Math.random() - 0.5) * 18;
          x0 = toCx + cosA * (rx * 0.56);
          y0 = toCy + sinA * (ry * 0.48);
          x1 = toCx + cosA * (rx + extraX);
          y1 = toCy + sinA * (ry + extraY);
          cx = (x0 + x1) * 0.5 - sinA * swirl;
          cy = (y0 + y1) * 0.5 + cosA * swirl;
          delay = (dist > 12 ? 32 : 0) + Math.random() * 72;
        }

        const el = document.createElement("span");
        el.className = Math.random() < 0.3 ? "gooey-particle is-alt" : "gooey-particle";
        el.style.width = `${size.toFixed(1)}px`;
        el.style.height = `${size.toFixed(1)}px`;
        el.style.transform = `translate3d(${(x0 - r).toFixed(2)}px, ${(y0 - r).toFixed(2)}px, 0) scale(0.01)`;
        fxLayer.appendChild(el);

        const rec = { el, r, startTime: now, delay, duration, x0, y0, cx, cy, x1, y1, timer: 0 };
        rec.timer = window.setTimeout(() => {
          const idxInArr = particles.indexOf(rec);
          if (idxInArr >= 0) particles.splice(idxInArr, 1);
          removeParticleRecord(rec);
        }, Math.ceil(delay + duration + 80));
        particles.push(rec);
      }
    }

    function stepFrame(now) {
      raf = 0;
      if (disposed) return;

      if (pillAnim.moving) {
        const rawT = Math.min(1, Math.max(0, (now - pillAnim.start) / pillAnim.duration));
        if (rawT >= 1) {
          pillAnim.moving = false;
          settle(currentIdx);
        } else {
          const e = 1 - Math.pow(1 - rawT, 3.6);
          const x = pillAnim.x0 + (pillAnim.x1 - pillAnim.x0) * e;
          const y = pillAnim.y0 + (pillAnim.y1 - pillAnim.y0) * e;
          const w = pillAnim.w0 + (pillAnim.w1 - pillAnim.w0) * e;
          const h = pillAnim.h0 + (pillAnim.h1 - pillAnim.h0) * e;
          const wave = Math.sin(Math.PI * rawT) * (1 - rawT) * pillAnim.stretchAmp;
          const sx = 1 + wave;
          const sy = 1 / sx;
          writePill(x, y, w, h, sx, sy);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const elapsed = now - (p.startTime + p.delay);
        if (elapsed < 0) continue;
        const u = elapsed / p.duration;
        if (u >= 1) {
          particles.splice(i, 1);
          removeParticleRecord(p);
          continue;
        }
        const qe = 1 - Math.pow(1 - u, 2.35);
        const inv = 1 - qe;
        const bx = inv * inv * p.x0 + 2 * inv * qe * p.cx + qe * qe * p.x1;
        const by = inv * inv * p.y0 + 2 * inv * qe * p.cy + qe * qe * p.y1;
        const scale = u < 0.22
          ? Math.max(0.02, u / 0.22)
          : Math.max(0, Math.pow(1 - (u - 0.22) / 0.78, 1.32));
        p.el.style.transform = `translate3d(${(bx - p.r).toFixed(2)}px, ${(by - p.r).toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      }

      if (pillAnim.moving || particles.length > 0) {
        raf = requestAnimationFrame(stepFrame);
      }
    }

    function wake() {
      if (!raf && !disposed) {
        raf = requestAnimationFrame(stepFrame);
      }
    }

    function select(nextIdx, withBurst) {
      if (disposed || nextIdx < 0 || nextIdx >= items.length) return;
      currentIdx = nextIdx;
      syncActiveClasses(currentIdx);

      const nextRect = measureItem(currentIdx);
      if (!nextRect || isReducedMotion()) {
        settle(currentIdx);
        return;
      }

      const fromRect = curPill.ready
        ? { x: curPill.x, y: curPill.y, w: curPill.w, h: curPill.h }
        : nextRect;
      const travel = Math.hypot(
        nextRect.x + nextRect.w * 0.5 - (fromRect.x + fromRect.w * 0.5),
        nextRect.y + nextRect.h * 0.5 - (fromRect.y + fromRect.h * 0.5)
      );

      const now = performance.now();
      pillAnim.moving = true;
      pillAnim.start = now;
      pillAnim.duration = travel > 6 ? 460 : 320;
      pillAnim.x0 = fromRect.x;
      pillAnim.y0 = fromRect.y;
      pillAnim.w0 = fromRect.w;
      pillAnim.h0 = fromRect.h;
      pillAnim.x1 = nextRect.x;
      pillAnim.y1 = nextRect.y;
      pillAnim.w1 = nextRect.w;
      pillAnim.h1 = nextRect.h;
      pillAnim.stretchAmp = travel > 6 ? Math.min(0.08, travel / 900) : 0.045;

      if (withBurst) {
        spawnBurst(fromRect, nextRect, now);
      }
      wake();
    }

    syncActiveClasses(currentIdx);
    settle(currentIdx);

    const onWinResize = () => {
      if (disposed) return;
      if (!pillAnim.moving) {
        settle(currentIdx);
      } else {
        const updated = measureItem(currentIdx);
        if (updated) {
          pillAnim.x1 = updated.x;
          pillAnim.y1 = updated.y;
          pillAnim.w1 = updated.w;
          pillAnim.h1 = updated.h;
        }
      }
    };

    const ro = typeof ResizeObserver === "function"
      ? new ResizeObserver(onWinResize)
      : null;
    if (ro) {
      ro.observe(container);
      items.forEach((el) => ro.observe(el));
    }
    window.addEventListener("resize", onWinResize, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed && !pillAnim.moving) settle(currentIdx);
      });
    }

    return {
      select,
      getIndex: () => currentIdx,
      refresh: () => {
        if (!disposed && !pillAnim.moving) settle(currentIdx);
      },
      destroy: () => {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (ro) ro.disconnect();
        window.removeEventListener("resize", onWinResize);
        while (particles.length) {
          removeParticleRecord(particles.pop());
        }
        container.classList.remove("has-gooey");
        if (fxLayer.parentNode) fxLayer.parentNode.removeChild(fxLayer);
      },
    };
  }

  function renderMarqueeTiles(items) {
    const doubled = [...items, ...items];
    return doubled
      .map(
        (item) => `
        <article class="activity-tile">
          <div class="activity-tile-top">
            <span>${escapeHtml(item.kind)}</span>
            <span>${escapeHtml(item.elapsed)}</span>
          </div>
          <div class="activity-tile-main">
            <img src="${escapeHtml(item.img)}" alt="" loading="lazy" />
            <div class="activity-tile-text">
              <b>${escapeHtml(item.app)}</b>
              <p>${escapeHtml(item.line)}</p>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function renderPlansMarkup(t) {
    const apiPlans = Array.isArray(plansData?.plans) && plansData.plans.length
      ? plansData.plans
      : [
          { id: "pluna", name: "Luna", price: 35000, slots: 2, configs: 1, statuses: 5, poolTokens: 10, mediaMb: 10 },
          { id: "pterra", name: "Terra", price: 55000, slots: 4, configs: 3, statuses: 15, poolTokens: 20, mediaMb: 20 },
          { id: "psol", name: "Sol", price: 80000, slots: 6, configs: 5, statuses: 25, poolTokens: 30, mediaMb: 30 },
        ];

    const freePerks = currentLang === "vi"
      ? ["1 slot chạy Auto Quest", "Nhận Orbs & Avatar Decor", "Không giới hạn thời gian"]
      : ["1 Auto Quest slot", "Claim Orbs & Avatar Decor", "No time expiration"];

    const freeCol = `
      <article class="plan-col">
        <div class="plan-top">
          <div class="plan-title-row"><h3>Free</h3></div>
          <div class="plan-price-line"><strong>0đ</strong><span>${escapeHtml(t.plans.forever)}</span></div>
          <p class="plan-desc">${escapeHtml(t.plans.freeDesc)}</p>
          <ul class="plan-perks">
            ${freePerks.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
          </ul>
        </div>
        <a class="btn btn-ghost plan-cta" href="/dashboard">${escapeHtml(t.plans.ctaFree)}</a>
      </article>
    `;

    const paidCols = apiPlans
      .map((plan) => {
        const featured = plan.id === "pterra";
        const scenes = plan.configs ?? plan.scenesPerSlot ?? 1;
        const statuses = plan.statuses ?? plan.statusLimit ?? 5;
        const pool = plan.poolTokens ?? plan.poolTokenLimit ?? 10;
        const media = plan.mediaMb ?? plan.mediaLimitMb ?? 10;
        const perks = currentLang === "vi"
          ? [
              `${plan.slots} tài khoản Discord song song`,
              `${scenes} Scene Rich Presence / token`,
              `Xoay vòng ${statuses} Custom Status`,
              `Multi Chat ${pool} token · Kho ảnh ${media}MB`,
              `Treo Voice, Video Stream & Auto Quest 24h`,
            ]
          : [
              `${plan.slots} concurrent Discord ${plan.slots > 1 ? "slots" : "slot"}`,
              `${scenes} Rich Presence ${scenes > 1 ? "scenes" : "scene"} / slot`,
              `Up to ${statuses} rotating Custom Statuses`,
              `${pool}-token Multi Chat · ${media}MB media`,
              `Cloud Voice, Video Stream & 24h Auto Quest`,
            ];
        return `
          <article class="plan-col${featured ? " is-featured" : ""}">
            <div class="plan-top">
              <div class="plan-title-row">
                <h3>${escapeHtml(plan.name)}</h3>
                ${featured ? `<span class="plan-pill">${escapeHtml(t.plans.popular)}</span>` : ""}
              </div>
              <div class="plan-price-line">
                <strong>${escapeHtml(formatVnd(plan.price))}</strong>
                <span>${escapeHtml(t.plans.perMonth)}</span>
              </div>
              <p class="plan-desc">${escapeHtml(t.plans.paidDesc[plan.id] || "")}</p>
              <ul class="plan-perks">
                ${perks.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
              </ul>
            </div>
            <a class="btn ${featured ? "btn-primary" : "btn-ghost"} plan-cta" href="/dashboard/plan">${escapeHtml(t.plans.ctaPaid)} ${escapeHtml(plan.name)}</a>
          </article>
        `;
      })
      .join("");

    return freeCol + paidCols;
  }

  function updateDiscordPreview() {
    const t = I18N[currentLang];
    const weather = showcaseData?.weather || null;
    const profile = showcaseData?.profile || null;
    const preset = t.presets[activePresetIdx] || t.presets[0];

    // If activePresetIdx === 0 and live showcase scenes exist, blend live scene data
    const liveScene = activePresetIdx === 0 && Array.isArray(showcaseData?.scenes) && showcaseData.scenes[0]
      ? showcaseData.scenes[0]
      : null;

    const nameEl = document.getElementById("discordName");
    const userEl = document.getElementById("discordUsername");
    const avatarEl = document.getElementById("discordAvatar");
    const fallbackEl = document.getElementById("discordAvatarFallback");
    const bannerEl = document.getElementById("discordBanner");
    const decEl = document.getElementById("discordDecoration");
    const clanWrap = document.getElementById("discordClanTag");
    const clanBadge = document.getElementById("discordClanBadge");
    const clanText = document.getElementById("discordClanText");
    const badgesEl = document.getElementById("discordBadges");

    if (nameEl) nameEl.textContent = profile?.globalName || "Kaii · Cloud Studio";
    if (userEl) userEl.textContent = "@" + (profile?.username || "kaii.studio");

    if (avatarEl && fallbackEl) {
      if (profile?.avatarUrl) {
        avatarEl.src = profile.avatarUrl;
        avatarEl.hidden = false;
        avatarEl.style.display = "block";
        fallbackEl.hidden = true;
        fallbackEl.style.display = "none";
      } else {
        avatarEl.hidden = true;
        avatarEl.style.display = "none";
        fallbackEl.hidden = false;
        fallbackEl.style.display = "grid";
        fallbackEl.textContent = "SU";
      }
    }

    if (bannerEl && profile?.bannerUrl) {
      bannerEl.style.backgroundImage = `url("${profile.bannerUrl}")`;
    }

    if (decEl) {
      if (profile?.decorationUrl) {
        decEl.src = profile.decorationUrl;
        decEl.hidden = false;
        decEl.style.display = "block";
      } else {
        decEl.hidden = true;
        decEl.style.display = "none";
      }
    }

    if (clanWrap && clanBadge && clanText) {
      if (profile?.clan?.tag) {
        clanWrap.hidden = false;
        clanWrap.style.display = "inline-flex";
        clanText.textContent = profile.clan.tag;
        if (profile.clan.badgeUrl) {
          clanBadge.src = profile.clan.badgeUrl;
          clanBadge.hidden = false;
          clanBadge.style.display = "block";
        } else {
          clanBadge.hidden = true;
          clanBadge.style.display = "none";
        }
      } else {
        clanWrap.hidden = false;
        clanWrap.style.display = "inline-flex";
        clanBadge.hidden = true;
        clanBadge.style.display = "none";
        clanText.textContent = "CLOUD";
      }
    }

    if (badgesEl) {
      const badges = Array.isArray(profile?.badges) && profile.badges.length
        ? profile.badges
        : [
          { iconUrl: "/assets/developer.png", description: "Active Developer" },
          { iconUrl: "/assets/verified.gif", description: "Verified Cloud" },
        ];
      badgesEl.innerHTML = badges
        .slice(0, 5)
        .map((b) => `<img class="dc-badge" src="${escapeHtml(b.iconUrl)}" alt="${escapeHtml(b.description)}" title="${escapeHtml(b.description)}" />`)
        .join("");
    }

    const headerEl = document.getElementById("discordHeader");
    const detailEl = document.getElementById("discordDetail");
    const stateEl = document.getElementById("discordState");
    const assetEl = document.getElementById("discordAsset");
    const btn1 = document.getElementById("discordButton1");
    const btn2 = document.getElementById("discordButton2");
    const elapsedEl = document.getElementById("discordElapsed");

    const rawDetail = liveScene?.config?.["text-1"]?.[0] || liveScene?.config?.details || preset.detail;
    const rawState = liveScene?.config?.["text-2"]?.[0] || liveScene?.config?.state || preset.state;
    const rawAsset = liveScene?.config?.bigimg?.[0] || liveScene?.config?.assets?.largeImage || preset.asset;

    if (headerEl) headerEl.textContent = preset.header;
    if (detailEl) detailEl.textContent = resolveTokens(rawDetail, weather);
    if (stateEl) stateEl.textContent = resolveTokens(rawState, weather);
    if (assetEl) assetEl.src = rawAsset;
    if (btn1) btn1.textContent = liveScene?.config?.["button-1"]?.[0]?.name || liveScene?.config?.buttons?.[0]?.label || preset.btn1;
    if (btn2) btn2.textContent = liveScene?.config?.["button-2"]?.[0]?.name || liveScene?.config?.buttons?.[1]?.label || preset.btn2;

    if (elapsedEl) {
      const h = pad2(Math.floor(elapsedSec / 3600));
      const m = pad2(Math.floor((elapsedSec % 3600) / 60));
      const s = pad2(elapsedSec % 60);
      elapsedEl.textContent = `${h}:${m}:${s}`;
    }

    // Update live [data-token] chips
    document.querySelectorAll("[data-token]").forEach((el) => {
      const tpl = el.getAttribute("data-token") || "";
      el.textContent = resolveTokens(tpl, weather);
    });
  }

  function updateRpcLab() {
    const mode = RPC_LAB_MODES[activeLabIdx] || RPC_LAB_MODES[0];
    const titleEl = document.getElementById("rpcLabTitle");
    const subEl = document.getElementById("rpcLabSub");
    const platEl = document.getElementById("rpcLabPlatform");
    if (titleEl) titleEl.textContent = mode.title;
    if (subEl) subEl.textContent = resolveTokens(mode.sub, showcaseData?.weather);
    if (platEl) platEl.textContent = mode.badge;
    document.querySelectorAll("[data-lab-idx]").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.getAttribute("data-lab-idx")) === activeLabIdx);
    });
  }

  function destroyAllGooeyNavs() {
    if (navGooey) {
      navGooey.destroy();
      navGooey = null;
    }
    if (presetGooey) {
      presetGooey.destroy();
      presetGooey = null;
    }
    if (labGooey) {
      labGooey.destroy();
      labGooey = null;
    }
  }

  function renderApp() {
    if (destroyHeroShader) {
      destroyHeroShader();
      destroyHeroShader = null;
    }
    destroyAllGooeyNavs();

    const t = I18N[currentLang];
    document.documentElement.lang = currentLang;
    const root = document.getElementById("root");
    if (!root) return;

    root.innerHTML = `
      <header class="nav-host">
        <nav class="nav-bar" aria-label="Primary">
          <a class="brand" href="/">
            <span class="brand-mark"><img src="/assets/logo.png?v=2" alt="Meilys" /></span>
            <span>Meilys</span>
            <span class="brand-tag">Cloud</span>
          </a>

          <div class="nav-links">
            <a href="#features" data-nav-idx="0" class="${activeNavIdx === 0 ? "is-active" : ""}">${escapeHtml(t.nav.features)}</a>
            <a href="#showcase" data-nav-idx="1" class="${activeNavIdx === 1 ? "is-active" : ""}">${escapeHtml(t.nav.showcase)}</a>
            <a href="#plans" data-nav-idx="2" class="${activeNavIdx === 2 ? "is-active" : ""}">${escapeHtml(t.nav.plans)}</a>
            <a href="#faq" data-nav-idx="3" class="${activeNavIdx === 3 ? "is-active" : ""}">${escapeHtml(t.nav.faq)}</a>
          </div>

          <div class="nav-actions">
            <div class="lang-switch" role="group" aria-label="Language">
              <button type="button" data-lang="vi" class="${currentLang === "vi" ? "is-active" : ""}">VI</button>
              <button type="button" data-lang="en" class="${currentLang === "en" ? "is-active" : ""}">EN</button>
            </div>
            <a class="icon-pill" href="${DISCORD_INVITE}" target="_blank" rel="noreferrer" aria-label="Discord Community">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.07.04c-.21.38-.44.87-.61 1.25a18.27 18.27 0 0 0-5.5 0 12.64 12.64 0 0 0-.62-1.25.08.08 0 0 0-.07-.04c-1.72.3-3.37.83-4.89 1.52a.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.22-2a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.12c.13-.1.25-.2.37-.3a.07.07 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.07 0a.07.07 0 0 1 .08.01c.12.1.25.2.37.3a.08.08 0 0 1-.01.12c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.11c.36.7.77 1.37 1.22 2a.08.08 0 0 0 .08.03 19.83 19.83 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>
            </a>
            <a class="btn btn-primary btn-sm" href="/dashboard">${escapeHtml(t.nav.dashboard)}</a>
          </div>
        </nav>
      </header>

      <main>
        <section class="hero">
          <div class="shader-stage" aria-hidden="true">
            <canvas class="shader-canvas" id="heroShader"></canvas>
          </div>

          <div class="wrap hero-inner">
            <div class="hero-copy">
              <div class="eyebrow-pill">
                <span class="eyebrow-dot" aria-hidden="true"></span>
                <span>${escapeHtml(t.hero.eyebrow)}</span>
              </div>
              <h1>${t.hero.titleHtml}</h1>
              <p class="hero-sub">${escapeHtml(t.hero.sub)}</p>
              <div class="hero-cta">
                <a class="btn btn-primary" href="/dashboard">
                  <span>${escapeHtml(t.hero.ctaPrimary)}</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </a>
                <a class="btn btn-ghost" href="#plans">${escapeHtml(t.hero.ctaSecondary)}</a>
              </div>
              <div class="hero-proof">
                <span>${escapeHtml(t.hero.proof1)}</span>
                <span>${escapeHtml(t.hero.proof2)}</span>
                <span>${escapeHtml(t.hero.proof3)}</span>
              </div>
            </div>

            <div class="studio-shell">
              <div class="studio-window">
                <div class="studio-chrome">
                  <div class="chrome-dots" aria-hidden="true"><i></i><i></i><i></i></div>
                  <div class="chrome-address">meilys.cloud / rich-presence</div>
                  <div class="chrome-live">CONNECTED</div>
                </div>

                <div class="studio-body">
                  <div class="studio-left">
                    <div class="studio-panel">
                      <div class="studio-panel-head">
                        <b>${escapeHtml(t.hero.presetTitle)}</b>
                        <span>${escapeHtml(t.hero.presetHint)}</span>
                      </div>
                      <div class="preset-pills" role="group" aria-label="Rich Presence Presets">
                        ${t.presets
        .map(
          (p, idx) =>
            `<button type="button" class="preset-pill${idx === activePresetIdx ? " is-active" : ""}" data-preset-idx="${idx}">${escapeHtml(p.label)}</button>`
        )
        .join("")}
                      </div>
                      <div class="token-preview-grid">
                        <div class="token-chip-card">
                          <code>{hour:1}:{min:1}</code>
                          <strong data-token="{hour:1}:{min:1}">--:--</strong>
                        </div>
                        <div class="token-chip-card">
                          <code>{temp:c}°C</code>
                          <strong data-token="{temp:c}°C · {city}">29°C · HCM</strong>
                        </div>
                        <div class="token-chip-card">
                          <code>UPTIME</code>
                          <strong>99.98%</strong>
                        </div>
                      </div>
                    </div>

                    <div class="studio-panel studio-panel-grow">
                      <div>
                        <div class="studio-panel-head">
                          <b>${escapeHtml(t.hero.telemetryTitle)}</b>
                          <span>${escapeHtml(t.hero.telemetrySub)}</span>
                        </div>
                        <div class="telemetry-grid">
                          <div class="telemetry-item">
                            <span class="telemetry-name"><i></i>Rich Presence</span>
                            <span class="telemetry-val">5 SCENES</span>
                          </div>
                          <div class="telemetry-item">
                            <span class="telemetry-name"><i></i>Voice Gateway</span>
                            <span class="telemetry-val">CONNECTED</span>
                          </div>
                          <div class="telemetry-item">
                            <span class="telemetry-name"><i></i>Auto Quest</span>
                            <span class="telemetry-val">24H LOOP</span>
                          </div>
                          <div class="telemetry-item">
                            <span class="telemetry-name"><i></i>Status Lyric</span>
                            <span class="telemetry-val">ACTIVE</span>
                          </div>
                        </div>
                      </div>
                      <div class="studio-panel-foot">
                        <span>wss://gateway.discord.gg/?v=10</span>
                        <b>0% Local CPU · Auto-Reconnect</b>
                      </div>
                    </div>
                  </div>

                  <div class="discord-stage-wrap">
                    <article class="discord-card" id="discordCard">
                      <div class="dc-effects" id="discordProfileEffects"></div>
                      <div class="dc-banner" id="discordBanner"></div>
                      <div class="dc-body">
                        <div class="dc-avatar-row">
                          <div class="dc-avatar-wrap" id="discordAvatarWrap">
                            <img class="dc-avatar" id="discordAvatar" src="/assets/logo.png?v=2" alt="Discord avatar" />
                            <span class="dc-avatar-fallback" id="discordAvatarFallback" hidden>SU</span>
                            <img class="dc-decoration" id="discordDecoration" alt="" hidden />
                            <span class="dc-status-dot" aria-hidden="true"></span>
                          </div>
                          <div class="dc-badges" id="discordBadges"></div>
                        </div>

                        <div class="dc-name-row">
                          <span class="dc-name" id="discordName">Kaii · Cloud Studio</span>
                          <span class="dc-clan" id="discordClanTag">
                            <img id="discordClanBadge" src="/assets/verified.gif" alt="" />
                            <span id="discordClanText">CLOUD</span>
                          </span>
                        </div>
                        <div class="dc-username" id="discordUsername">@kaii.studio</div>

                        <div class="dc-activity" id="discordActivity">
                          <div class="dc-act-head">
                            <span id="discordHeader">Đang chơi</span>
                            <span>CLOUD RPC</span>
                          </div>
                          <div class="dc-act-row">
                            <div class="dc-asset-wrap" id="discordAssetWrap">
                              <img id="discordAsset" src="/assets/discord1.gif" alt="Activity artwork" />
                            </div>
                            <div class="dc-lines">
                              <div class="dc-detail" id="discordDetail">Meilys Cloud Studio</div>
                              <div class="dc-state" id="discordState">Ho Chi Minh City · 29°C</div>
                              <div class="dc-elapsed">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                                <span id="discordElapsed">04:18:22</span>
                              </div>
                            </div>
                          </div>
                          <div class="dc-buttons" id="discordButtons">
                            <a class="dc-btn" id="discordButton1" href="/dashboard">Mở Cloud Studio</a>
                            <a class="dc-btn" id="discordButton2" href="${DISCORD_INVITE}" target="_blank" rel="noreferrer">Cộng đồng Discord</a>
                          </div>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="sec" id="features">
          <div class="wrap">
            <header class="sec-head">
              <span class="sec-kicker">${escapeHtml(t.features.kicker)}</span>
              <h2>${escapeHtml(t.features.title)}</h2>
              <p>${escapeHtml(t.features.sub)}</p>
            </header>

            <div class="bento-grid">
              <article class="bento-card bento-wide">
                <div class="bento-copy">
                  <span class="bento-badge">${escapeHtml(t.features.rpcBadge)}</span>
                  <h3>${escapeHtml(t.features.rpcTitle)}</h3>
                  <p>${escapeHtml(t.features.rpcDesc)}</p>
                </div>
                <div class="mini-stage">
                  <div class="rpc-lab-bar">
                    ${RPC_LAB_MODES.map(
          (m, idx) =>
            `<button type="button" class="rpc-lab-btn${idx === activeLabIdx ? " is-active" : ""}" data-lab-idx="${idx}">${escapeHtml(m.label)}</button>`
        ).join("")}
                  </div>
                  <div class="rpc-lab-preview">
                    <div class="rpc-lab-meta">
                      <b id="rpcLabTitle">Playing Elden Ring: Nightreign</b>
                      <span id="rpcLabSub">Limveld · 20:15 · 29°C</span>
                    </div>
                    <span class="rpc-lab-platform" id="rpcLabPlatform">DESKTOP</span>
                  </div>
                </div>
              </article>

              <article class="bento-card bento-mid">
                <div class="bento-copy">
                  <span class="bento-badge">${escapeHtml(t.features.questBadge)}</span>
                  <h3>${escapeHtml(t.features.questTitle)}</h3>
                  <p>${escapeHtml(t.features.questDesc)}</p>
                </div>
                <div class="mini-stage quest-orb-box">
                  <div class="quest-ring"><span>86%</span></div>
                  <div class="quest-meta">
                    <b>+700 Discord Orbs</b>
                    <small>Next cycle in 14h · DM Alert ON</small>
                  </div>
                </div>
              </article>

              <article class="bento-card bento-half">
                <div class="bento-copy">
                  <span class="bento-badge">${escapeHtml(t.features.voiceBadge)}</span>
                  <h3>${escapeHtml(t.features.voiceTitle)}</h3>
                  <p>${escapeHtml(t.features.voiceDesc)}</p>
                </div>
                <div class="mini-stage voice-channel-mock">
                  <div class="voice-room-head">
                    <span># chill-lounge</span>
                    <code>24:00:00</code>
                  </div>
                  <div class="voice-peers">
                    <span>Stream · Mic · Cam Ready</span>
                    <code>Voice Cloud</code>
                  </div>
                </div>
              </article>

              <article class="bento-card bento-half">
                <div class="bento-copy">
                  <span class="bento-badge">${escapeHtml(t.features.statusBadge)}</span>
                  <h3>${escapeHtml(t.features.statusTitle)}</h3>
                  <p>${escapeHtml(t.features.statusDesc)}</p>
                </div>
                <div class="mini-stage lyric-lines">
                  <div class="lyric-line"><code>00:12</code><span>As the hours pass...</span></div>
                  <div class="lyric-line is-current"><code>00:16</code><span>I will let you know · Nitro Emoji</span></div>
                </div>
              </article>

              <article class="bento-card bento-mid">
                <div class="bento-copy">
                  <span class="bento-badge">${escapeHtml(t.features.badgeBadge)}</span>
                  <h3>${escapeHtml(t.features.badgeTitle)}</h3>
                  <p>${escapeHtml(t.features.badgeDesc)}</p>
                </div>
                <div class="mini-stage badge-unlock-strip">
                  <div class="badge-unlock-pill">
                    <strong>6,000h+</strong>
                    <span>250 Safe Titles</span>
                  </div>
                  <div class="badge-unlock-pill">
                    <strong>105 Games</strong>
                    <span>Variety Max Tier</span>
                  </div>
                </div>
              </article>

              <article class="bento-card bento-wide">
                <div class="bento-copy">
                  <span class="bento-badge">${escapeHtml(t.features.autoBadge)}</span>
                  <h3>${escapeHtml(t.features.autoTitle)}</h3>
                  <p>${escapeHtml(t.features.autoDesc)}</p>
                </div>
                <div class="mini-stage rpc-lab-preview">
                  <div class="rpc-lab-meta">
                    <b>@kaii.studio mentioned in #general-chat</b>
                    <span>Auto-replied in 0.4s · Saved to Dashboard History & Bot DM</span>
                  </div>
                  <span class="rpc-lab-platform">30 TOKENS POOL</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section class="sec" id="showcase">
          <div class="wrap">
            <header class="sec-head is-center">
              <span class="sec-kicker">${escapeHtml(t.showcase.kicker)}</span>
              <h2>${escapeHtml(t.showcase.title)}</h2>
              <p>${escapeHtml(t.showcase.sub)}</p>
            </header>
          </div>

          <div class="showcase-stage">
            <div class="marquee-perspective">
              <div class="marquee" id="marquee">
                <div class="marquee-track">${renderMarqueeTiles(MARQUEE_ROW_A)}</div>
              </div>
              <div class="marquee marquee-reverse">
                <div class="marquee-track">${renderMarqueeTiles(MARQUEE_ROW_B)}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="sec" id="plans">
          <div class="wrap">
            <header class="sec-head is-center">
              <span class="sec-kicker">${escapeHtml(t.plans.kicker)}</span>
              <h2>${escapeHtml(t.plans.title)}</h2>
              <p>${escapeHtml(t.plans.sub)}</p>
            </header>

            <div class="pricing-frame">
              <div class="plan-grid" id="planGrid">
                ${renderPlansMarkup(t)}
              </div>

              <div class="compare-wrap">
                <div class="compare-head">
                  <h4>${escapeHtml(t.plans.compareTitle)}</h4>
                  <div class="compare-methods">
                    ${t.plans.payMethods.map((m) => `<span>${escapeHtml(m)}</span>`).join("")}
                  </div>
                </div>
                <div class="compare-scroll">
                  <table class="compare-table">
                    <colgroup><col /><col /><col /><col /><col /></colgroup>
                    <thead>
                      <tr>
                        <th>${currentLang === "vi" ? "Tính năng / Giới hạn" : "Feature / Limit"}</th>
                        <th>Free</th>
                        <th>Luna</th>
                        <th>Terra</th>
                        <th>Sol</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${t.plans.rows
        .map(
          (row) => `
                        <tr>
                          <td>${escapeHtml(row[0])}</td>
                          <td>${escapeHtml(row[1])}</td>
                          <td>${escapeHtml(row[2])}</td>
                          <td><strong>${escapeHtml(row[3])}</strong></td>
                          <td><strong>${escapeHtml(row[4])}</strong></td>
                        </tr>`
        )
        .join("")}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="sec" id="faq">
          <div class="wrap">
            <div class="faq-layout">
              <div>
                <header class="sec-head" style="margin-bottom:0">
                  <span class="sec-kicker">${escapeHtml(t.faq.kicker)}</span>
                  <h2>${escapeHtml(t.faq.title)}</h2>
                  <p>${escapeHtml(t.faq.sub)}</p>
                </header>
                <div class="faq-aside-card">
                  <b>${escapeHtml(t.faq.asideTitle)}</b>
                  <p>${escapeHtml(t.faq.asideDesc)}</p>
                  <div><a class="btn btn-ghost btn-sm" href="${DISCORD_INVITE}" target="_blank" rel="noreferrer">${escapeHtml(t.faq.asideBtn)}</a></div>
                </div>
              </div>

              <div class="faq-list">
                ${t.faq.items
        .map(
          (item, idx) => `
                  <details class="faq-item"${idx === 0 ? " open" : ""}>
                    <summary>
                      <span class="faq-num">${pad2(idx + 1)}</span>
                      <span>${escapeHtml(item[0])}</span>
                      <span class="faq-plus" aria-hidden="true">+</span>
                    </summary>
                    <p class="faq-answer">${escapeHtml(item[1])}</p>
                  </details>`
        )
        .join("")}
              </div>
            </div>
          </div>
        </section>

        <section class="sec">
          <div class="wrap">
            <div class="cta-banner">
              <h2>${escapeHtml(t.cta.title)}</h2>
              <p>${escapeHtml(t.cta.sub)}</p>
              <div class="cta-actions">
                <a class="btn btn-primary" href="/dashboard">${escapeHtml(t.cta.primary)}</a>
                <a class="btn btn-ghost" href="${DISCORD_INVITE}" target="_blank" rel="noreferrer">${escapeHtml(t.cta.secondary)}</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer class="site-footer">
        <div class="wrap">
          <div class="footer-grid">
            <div class="footer-brand">
              <a class="brand" href="/">
                <span class="brand-mark"><img src="/assets/logo.png?v=2" alt="Meilys" /></span>
                <span>Meilys</span>
              </a>
              <p>${escapeHtml(t.footer.tagline)}</p>
            </div>

            <div class="footer-col">
              <h4>${escapeHtml(t.footer.colProduct)}</h4>
              <ul>
                <li><a href="/dashboard">Dashboard</a></li>
                <li><a href="/dashboard/rpc">Rich Presence Studio</a></li>
                <li><a href="/dashboard/quest">Auto Quest</a></li>
                <li><a href="/dashboard/api">${escapeHtml(t.footer.apiRef)}</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>${escapeHtml(t.footer.colCommunity)}</h4>
              <ul>
                <li><a href="${DISCORD_INVITE}" target="_blank" rel="noreferrer">${escapeHtml(t.footer.support)}</a></li>
                <li><a href="#plans">${escapeHtml(t.nav.plans)}</a></li>
                <li><a href="#faq">${escapeHtml(t.nav.faq)}</a></li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>${escapeHtml(t.footer.copy)}</span>
            <span>VietQR · SePay · Card2K · Discord Cloud</span>
          </div>
        </div>
      </footer>
    `;

    destroyHeroShader = mountColorBends(document.getElementById("heroShader"));
    navGooey = mountGooeyNav(root.querySelector(".nav-links"), {
      itemSelector: "a[data-nav-idx]",
      initialIndex: activeNavIdx,
      tone: "platinum",
      particleCount: 15,
      animationTime: 600,
      timeVariance: 280,
      setAriaCurrent: true,
    });
    presetGooey = mountGooeyNav(root.querySelector(".preset-pills"), {
      itemSelector: "button[data-preset-idx]",
      initialIndex: activePresetIdx,
      tone: "platinum",
      particleCount: 15,
      animationTime: 600,
      timeVariance: 280,
    });
    labGooey = mountGooeyNav(root.querySelector(".rpc-lab-bar"), {
      itemSelector: "button[data-lab-idx]",
      initialIndex: activeLabIdx,
      tone: "champagne",
      particleCount: 14,
      animationTime: 600,
      timeVariance: 280,
    });
    updateDiscordPreview();
    updateRpcLab();
  }

  function syncNavFromScroll() {
    if (isProgrammaticNavScroll || !navGooey) return;
    const docEl = document.documentElement;
    const scrollBottom = window.scrollY + window.innerHeight;
    let nextIdx = 0;
    if (docEl.scrollHeight > 0 && scrollBottom >= docEl.scrollHeight - 36) {
      nextIdx = NAV_SECTIONS.length - 1;
    } else {
      const threshold = window.innerHeight * 0.36;
      for (let i = 0; i < NAV_SECTIONS.length; i++) {
        const sec = document.getElementById(NAV_SECTIONS[i]);
        if (!sec) continue;
        if (sec.getBoundingClientRect().top <= threshold) {
          nextIdx = i;
        }
      }
    }
    if (nextIdx !== activeNavIdx) {
      activeNavIdx = nextIdx;
      navGooey.select(activeNavIdx, false);
    }
  }

  const releaseNavScrollLock = () => {
    isProgrammaticNavScroll = false;
  };
  window.addEventListener("wheel", releaseNavScrollLock, { passive: true });
  window.addEventListener("touchmove", releaseNavScrollLock, { passive: true });
  window.addEventListener("keydown", (e) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key)) {
      isProgrammaticNavScroll = false;
    }
  });
  window.addEventListener("scroll", syncNavFromScroll, { passive: true });

  document.addEventListener("click", (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const langBtn = target.closest("[data-lang]");
    if (langBtn) {
      const next = langBtn.getAttribute("data-lang");
      if (next === "vi" || next === "en") {
        currentLang = next;
        try { localStorage.setItem("meilys:lang", next); } catch { }
        renderApp();
      }
      return;
    }

    const navLink = target.closest("[data-nav-idx]");
    if (navLink) {
      const idx = Number(navLink.getAttribute("data-nav-idx"));
      const href = navLink.getAttribute("href") || "";
      if (!Number.isNaN(idx) && idx >= 0 && idx < NAV_SECTIONS.length) {
        e.preventDefault();
        activeNavIdx = idx;
        isProgrammaticNavScroll = true;
        if (navGooey) navGooey.select(activeNavIdx, true);
        const secId = href.replace(/^#/, "");
        const secEl = secId ? document.getElementById(secId) : null;
        if (secEl) {
          secEl.scrollIntoView({ behavior: isReducedMotion() ? "auto" : "smooth", block: "start" });
          try { history.replaceState(null, "", href); } catch { }
        }
      }
      return;
    }

    const presetBtn = target.closest("[data-preset-idx]");
    if (presetBtn) {
      activePresetIdx = Number(presetBtn.getAttribute("data-preset-idx")) || 0;
      if (presetGooey) {
        presetGooey.select(activePresetIdx, true);
      } else {
        document.querySelectorAll("[data-preset-idx]").forEach((b) => {
          b.classList.toggle("is-active", Number(b.getAttribute("data-preset-idx")) === activePresetIdx);
        });
      }
      updateDiscordPreview();
      return;
    }

    const labBtn = target.closest("[data-lab-idx]");
    if (labBtn) {
      activeLabIdx = Number(labBtn.getAttribute("data-lab-idx")) || 0;
      if (labGooey) {
        labGooey.select(activeLabIdx, true);
      }
      updateRpcLab();
    }
  });

  async function hydrateLiveEndpoints() {
    const [priceRes, showcaseRes] = await Promise.all([
      fetch("/api/price").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/showcase").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (priceRes) {
      plansData = priceRes;
      const grid = document.getElementById("planGrid");
      if (grid) grid.innerHTML = renderPlansMarkup(I18N[currentLang]);
    }
    if (showcaseRes) {
      showcaseData = showcaseRes;
      updateDiscordPreview();
      updateRpcLab();
    }
  }

  renderApp();
  void hydrateLiveEndpoints();

  setInterval(() => {
    elapsedSec += 1;
    updateDiscordPreview();
  }, 1000);
})();
