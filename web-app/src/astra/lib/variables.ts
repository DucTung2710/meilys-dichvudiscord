export interface VarItem {
  token: string;
  labelVi: string;
  labelEn: string;
  example: string;
}

export interface VarGroup {
  id: string;
  labelVi: string;
  labelEn: string;
  items: VarItem[];
}

export const VARIABLE_GROUPS: VarGroup[] = [
  {
    id: "time",
    labelVi: "Thời gian & Đồng hồ",
    labelEn: "Time & Clock",
    items: [
      {
        token: "{time}",
        labelVi: "Giờ 24h (HH:mm)",
        labelEn: "24h Time (HH:mm)",
        example: "21:45",
      },
      {
        token: "{time:12}",
        labelVi: "Giờ 12h + AM/PM",
        labelEn: "12h Time + AM/PM",
        example: "09:45 PM",
      },
      {
        token: "{time:full}",
        labelVi: "Giờ:Phút:Giây (24h)",
        labelEn: "Full Time (HH:mm:ss)",
        example: "21:45:12",
      },
      {
        token: "{hour:1}",
        labelVi: "Giờ 24h",
        labelEn: "Hour (24h)",
        example: "21",
      },
      {
        token: "{hour:2}",
        labelVi: "Giờ 12h",
        labelEn: "Hour (12h)",
        example: "09",
      },
      {
        token: "{min:1}",
        labelVi: "Phút (00-59)",
        labelEn: "Minute (00-59)",
        example: "45",
      },
      {
        token: "{sec}",
        labelVi: "Giây (00-59)",
        labelEn: "Second (00-59)",
        example: "12",
      },
      {
        token: "{ampm}",
        labelVi: "Sáng / Chiều (AM/PM)",
        labelEn: "AM / PM",
        example: "PM",
      },
      {
        token: "{day_night}",
        labelVi: "Icon Ngày / Đêm",
        labelEn: "Day / Night Emoji",
        example: "🌙",
      },
      {
        token: "{emoji:clock}",
        labelVi: "Đồng hồ theo giờ",
        labelEn: "Clock Emoji",
        example: "🕘",
      },
      {
        token: "{greeting}",
        labelVi: "Lời chào tiếng Việt",
        labelEn: "Vietnamese Greeting",
        example: "Chào buổi tối",
      },
      {
        token: "{en=greeting}",
        labelVi: "Lời chào tiếng Anh",
        labelEn: "English Greeting",
        example: "Good evening",
      },
    ],
  },
  {
    id: "date",
    labelVi: "Ngày & Tiến trình năm",
    labelEn: "Date & Year Progress",
    items: [
      {
        token: "{vn=week}",
        labelVi: "Thứ tiếng Việt",
        labelEn: "Weekday (VI)",
        example: "Thứ Ba",
      },
      {
        token: "{vn=date}",
        labelVi: "Ngày/Tháng/Năm VN",
        labelEn: "Date (DD/MM/YYYY)",
        example: "01/12/2026",
      },
      {
        token: "{en=week:1}",
        labelVi: "Thứ viết tắt (EN)",
        labelEn: "Weekday Short (EN)",
        example: "Tue",
      },
      {
        token: "{en=week:2}",
        labelVi: "Thứ đầy đủ (EN)",
        labelEn: "Weekday Full (EN)",
        example: "Tuesday",
      },
      {
        token: "{en=date:1}",
        labelVi: "Ngày (DD)",
        labelEn: "Day (DD)",
        example: "01",
      },
      {
        token: "{en=date}",
        labelVi: "Ngày hậu tố (1st)",
        labelEn: "Ordinal Day",
        example: "1st",
      },
      {
        token: "{en=month:1}",
        labelVi: "Tháng số (MM)",
        labelEn: "Month Number",
        example: "12",
      },
      {
        token: "{en=month:2}",
        labelVi: "Tháng viết tắt (Dec)",
        labelEn: "Month Short",
        example: "Dec",
      },
      {
        token: "{en=month:3}",
        labelVi: "Tháng đầy đủ (December)",
        labelEn: "Month Full",
        example: "December",
      },
      {
        token: "{en=year:1}",
        labelVi: "Năm 4 số",
        labelEn: "Year (YYYY)",
        example: "2026",
      },
      {
        token: "{en=year:2}",
        labelVi: "Năm 2 số",
        labelEn: "Year (YY)",
        example: "26",
      },
      {
        token: "{progress:day}",
        labelVi: "% ngày đã trôi qua",
        labelEn: "Day Progress %",
        example: "74%",
      },
      {
        token: "{year_progress}",
        labelVi: "Thanh tiến trình năm",
        labelEn: "Year Progress Bar",
        example: "█████░ 92%",
      },
      {
        token: "{unix}",
        labelVi: "Unix timestamp (s)",
        labelEn: "Unix Timestamp (s)",
        example: "1796100400",
      },
    ],
  },
  {
    id: "account",
    labelVi: "Tài khoản, Gói & Uptime",
    labelEn: "Account, Plan & Uptime",
    items: [
      {
        token: "{user:name}",
        labelVi: "Tên hiển thị Discord",
        labelEn: "Discord Display Name",
        example: "Hairnzx_",
      },
      {
        token: "{user:tag}",
        labelVi: "Username (@handle)",
        labelEn: "Username (@handle)",
        example: "@v2ke",
      },
      {
        token: "{user:id}",
        labelVi: "Discord User ID",
        labelEn: "Discord User ID",
        example: "1336998...",
      },
      {
        token: "{plan}",
        labelVi: "Tên gói đang sở hữu",
        labelEn: "Current Plan Name",
        example: "Plus",
      },
      {
        token: "{slots}",
        labelVi: "Slot tài khoản",
        labelEn: "Account Slots",
        example: "1/5",
      },
      {
        token: "{uptime:full}",
        labelVi: "Uptime HH:MM:SS",
        labelEn: "Uptime HH:MM:SS",
        example: "01:24:18",
      },
      {
        token: "{uptime:hours}",
        labelVi: "Số giờ hoạt động",
        labelEn: "Uptime Hours",
        example: "1",
      },
      {
        token: "{uptime:minutes}",
        labelVi: "Số phút hoạt động",
        labelEn: "Uptime Minutes",
        example: "84",
      },
      {
        token: "{uptime:days}",
        labelVi: "Số ngày liên tục",
        labelEn: "Uptime Days",
        example: "0",
      },
      {
        token: "{latency}",
        labelVi: "Ping Gateway (ms)",
        labelEn: "Gateway Ping (ms)",
        example: "38ms",
      },
    ],
  },
  {
    id: "weather",
    labelVi: "Thời tiết & Khu vực",
    labelEn: "Weather & Region",
    items: [
      {
        token: "{city}",
        labelVi: "Thành phố",
        labelEn: "City",
        example: "Ho Chi Minh City",
      },
      {
        token: "{country}",
        labelVi: "Quốc gia",
        labelEn: "Country",
        example: "Vietnam",
      },
      {
        token: "{temp:c}",
        labelVi: "Nhiệt độ °C",
        labelEn: "Temperature °C",
        example: "29°C",
      },
      {
        token: "{temp:f}",
        labelVi: "Nhiệt độ °F",
        labelEn: "Temperature °F",
        example: "84°F",
      },
      {
        token: "{feelslike:c}",
        labelVi: "Cảm giác thực",
        labelEn: "Feels Like °C",
        example: "32°C",
      },
      {
        token: "{humidity}",
        labelVi: "Độ ẩm",
        labelEn: "Humidity",
        example: "74%",
      },
      {
        token: "{wind:kph}",
        labelVi: "Tốc độ gió",
        labelEn: "Wind Speed",
        example: "11 km/h",
      },
      {
        token: "{cloud}",
        labelVi: "Độ phủ mây",
        labelEn: "Cloud Cover",
        example: "25%",
      },
    ],
  },
  {
    id: "vibes",
    labelVi: "Ngẫu nhiên & Biểu cảm",
    labelEn: "Vibes & Random",
    items: [
      {
        token: "{random(chill,afk,coding,sleep)}",
        labelVi: "Xoay vòng từ trong ngoặc",
        labelEn: "Rotate Custom Words",
        example: "coding",
      },
      {
        token: "{emoji:random}",
        labelVi: "Icon năng lượng ngẫu nhiên",
        labelEn: "Random Vibe Emoji",
        example: "⚡",
      },
      {
        token: "{kaomoji}",
        labelVi: "Kaomoji ngẫu nhiên",
        labelEn: "Random Kaomoji",
        example: "(つ✧ω✧)つ",
      },
      {
        token: "{quote}",
        labelVi: "Câu quote ngắn",
        labelEn: "Short Quote",
        example: "stay sharp",
      },
      {
        token: "{blank}",
        labelVi: "Ký tự khoảng trắng ẩn",
        labelEn: "Invisible Blank Char",
        example: "(blank)",
      },
    ],
  },
];

export interface ResolveVariablesOptions {
  now?: Date;
  uptimeSec?: number;
  username?: string;
  userTag?: string;
  discordId?: string;
  plan?: string;
  servers?: number;
  slots?: string;
  latencyMs?: number;
}

function buildProgressBar(ratio: number, width = 6): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  return `${"█".repeat(filled)}${"░".repeat(Math.max(0, width - filled))} ${Math.round(clamped * 100)}%`;
}

export function resolveVariablesText(
  input: string,
  opts?: ResolveVariablesOptions
): string {
  if (!input || !input.includes("{")) return input;
  const d = opts?.now ?? new Date(1796039040000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const hr = d.getHours();
  const min = d.getMinutes();
  const sec = d.getSeconds();
  const hr12 = hr % 12 === 0 ? 12 : hr % 12;
  const ampm = hr >= 12 ? "PM" : "AM";

  const up = Math.max(0, Math.floor(opts?.uptimeSec ?? 5058));
  const upH = Math.floor(up / 3600);
  const upM = Math.floor((up % 3600) / 60);
  const upS = up % 60;

  const clocks = [
    "🕛",
    "🕐",
    "🕑",
    "🕒",
    "🕓",
    "🕔",
    "🕕",
    "🕖",
    "🕗",
    "🕘",
    "🕙",
    "🕚",
  ];
  const wShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const wFull = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const wVn = [
    "Chủ Nhật",
    "Thứ Hai",
    "Thứ Ba",
    "Thứ Tư",
    "Thứ Năm",
    "Thứ Sáu",
    "Thứ Bảy",
  ];
  const mShort = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const mFull = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const kaomojis = [
    "(づ｡◕‿‿◕｡)づ",
    "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧",
    "(つ✧ω✧)つ",
    "(⌐■_■)",
    "( •_•)>⌐■-■",
  ];
  const quotes = [
    "stay sharp",
    "build in silence",
    "own the night",
    "focus mode",
    "always online",
  ];
  const randEmojis = ["⚡", "🌙", "🎧", "🔥", "❄️", "✨"];
  const secondIdx = sec;

  const vnGreeting =
    hr < 5
      ? "Đêm khuya"
      : hr < 11
        ? "Chào buổi sáng"
        : hr < 14
          ? "Chào buổi trưa"
          : hr < 18
            ? "Chào buổi chiều"
            : "Chào buổi tối";
  const enGreeting =
    hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

  const yearStart = new Date(d.getFullYear(), 0, 1).getTime();
  const yearEnd = new Date(d.getFullYear() + 1, 0, 1).getTime();
  const yearRatio =
    (d.getTime() - yearStart) / Math.max(1, yearEnd - yearStart);
  const dayRatio = (hr * 3600 + min * 60 + sec) / 86400;

  const ord = (n: number) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
  };

  return input
    .replace(/\{time:full\}/g, `${pad(hr)}:${pad(min)}:${pad(sec)}`)
    .replace(/\{time:12\}/g, `${pad(hr12)}:${pad(min)} ${ampm}`)
    .replace(/\{time\}/g, `${pad(hr)}:${pad(min)}`)
    .replace(/\{hour:1\}/g, pad(hr))
    .replace(/\{hour:2\}/g, pad(hr12))
    .replace(/\{min:1\}/g, pad(min))
    .replace(/\{min:2\}/g, `${pad(min)} ${ampm}`)
    .replace(/\{sec\}/g, pad(sec))
    .replace(/\{ampm\}/g, ampm)
    .replace(/\{day_night\}|\{emoji:time\}/g, hr >= 6 && hr < 18 ? "☀️" : "🌙")
    .replace(/\{emoji:clock\}/g, clocks[hr % 12])
    .replace(/\{greeting\}/g, vnGreeting)
    .replace(/\{en=greeting\}/g, enGreeting)
    .replace(/\{vn=week\}/g, wVn[d.getDay()])
    .replace(
      /\{vn=date\}/g,
      `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
    )
    .replace(/\{en=date:1\}/g, pad(d.getDate()))
    .replace(/\{en=date\}/g, ord(d.getDate()))
    .replace(/\{en=week:1\}/g, wShort[d.getDay()])
    .replace(/\{en=week:2\}/g, wFull[d.getDay()])
    .replace(/\{en=month:1\}/g, pad(d.getMonth() + 1))
    .replace(/\{en=month:2\}/g, mShort[d.getMonth()])
    .replace(/\{en=month:3\}/g, mFull[d.getMonth()])
    .replace(/\{en=year:1\}/g, String(d.getFullYear()))
    .replace(/\{en=year:2\}/g, String(d.getFullYear()).slice(-2))
    .replace(/\{progress:day\}/g, `${Math.round(dayRatio * 100)}%`)
    .replace(/\{year_progress\}/g, buildProgressBar(yearRatio, 6))
    .replace(/\{unix\}/g, String(Math.floor(d.getTime() / 1000)))
    .replace(/\{uptime:full\}/g, `${pad(upH)}:${pad(upM)}:${pad(upS)}`)
    .replace(/\{uptime:hours\}/g, String(upH))
    .replace(/\{uptime:minutes\}/g, String(Math.floor(up / 60)))
    .replace(/\{uptime:days\}/g, String(Math.floor(up / 86400)))
    .replace(/\{user:name\}/g, opts?.username || "MEILYS")
    .replace(
      /\{user:tag\}/g,
      opts?.userTag ? `@${opts.userTag.replace(/^@/, "")}` : "@astra"
    )
    .replace(/\{user:id\}/g, opts?.discordId || "1336998398427136043")
    .replace(/\{plan\}/g, opts?.plan || "Free")
    .replace(/\{servers\}/g, String(opts?.servers ?? 152))
    .replace(/\{slots\}/g, opts?.slots || "1/5")
    .replace(/\{latency\}/g, `${opts?.latencyMs ?? 38}ms`)
    .replace(/\{city\}/g, "Ho Chi Minh City")
    .replace(/\{country\}/g, "Vietnam")
    .replace(/\{temp:c\}/g, "29°C")
    .replace(/\{temp:f\}/g, "84°F")
    .replace(/\{feelslike:c\}/g, "32°C")
    .replace(/\{humidity\}/g, "74%")
    .replace(/\{wind:kph\}/g, "11 km/h")
    .replace(/\{cloud\}/g, "25%")
    .replace(/\{emoji:random\}/g, randEmojis[secondIdx % randEmojis.length])
    .replace(/\{kaomoji\}/g, kaomojis[secondIdx % kaomojis.length])
    .replace(/\{quote\}/g, quotes[secondIdx % quotes.length])
    .replace(/\{invisible\}|\{blank\}|\{hide\}/g, "\u200B")
    .replace(/\{random\(([^)]+)\)\}/g, (_, list: string) => {
      const parts = list
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return parts.length > 0 ? parts[secondIdx % parts.length] : "";
    });
}
