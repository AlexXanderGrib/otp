// Keep code, API identifiers and link destinations in the English sources.
// Only whole headings, paragraphs, list items and table cells enter a catalog.
export function translateMarkdown(source, translate) {
  function inline(value) {
    const text = value.trim().replace(/\n/g, " ");
    if (
      !/[a-zA-Z]/.test(text.replace(/`[^`]*`/g, "")) ||
      /^(?:otp-io$|crypto-(node|web)$|HOTP$|TOTP$|Google Authenticator$|OTPAuth$|otplib$)/.test(
        text
      ) ||
      text.startsWith("[OTP io]") ||
      /^\[[^\]]+\]\([^)]+\)$/.test(text) ||
      /^(?:\w+\?|\w+\(\)|options|bytes|counter|secret|pad|window|algorithm|digits|stepSeconds|now)$/.test(
        text
      )
    )
      return value;
    const links = [];
    const key = text.replace(/\]\(([^)]+)\)/g, (_, href) => {
      links.push(href);
      return "](" + links.length + ")";
    });
    const translated = translate(key);
    // A translated sentence can reorder links but must retain every target
    // and inline API example exactly once per original occurrence.
    const markers = (input) =>
      (input.match(/`[^`]+`|\]\(\d+\)/g) ?? []).sort().join("\n");
    if (markers(key) !== markers(translated))
      throw Error("Changed Markdown placeholders: " + translated);
    return value.replace(value.trim(), () =>
      translated.replace(/\]\((\d+)\)/g, (_, id) => "](" + links[id - 1] + ")")
    );
  }
  return source
    .split(/(\n\n+|```[^\n]*\n[\s\S]*?```)/g)
    .map((block) => {
      if (!block.trim() || block.startsWith("```")) return block;
      if (block.startsWith("|"))
        return block
          .split("\n")
          .map((row) =>
            row
              .split(/(?<!\\)\|/)
              .map(inline)
              .join("|")
          )
          .join("\n");
      if (/^(?:#+ |\d+\. |- )/.test(block))
        return block
          .split("\n")
          .map((line) =>
            line.replace(
              /^(#+ |\d+\. |- )(.+)$/,
              (_, prefix, item) => prefix + inline(item)
            )
          )
          .join("\n");
      return inline(block);
    })
    .join("");
}

const languages = [
  ["en", "English", "en_US"],
  ["ar", "العربية", "ar_SA"],
  ["bn", "বাংলা", "bn_BD"],
  ["de", "Deutsch", "de_DE"],
  ["es", "Español", "es_ES"],
  ["fr", "Français", "fr_FR"],
  ["hi", "हिन्दी", "hi_IN"],
  ["id", "Bahasa Indonesia", "id_ID"],
  ["it", "Italiano", "it_IT"],
  ["ja", "日本語", "ja_JP"],
  ["ko", "한국어", "ko_KR"],
  ["pl", "Polski", "pl_PL"],
  ["pt", "Português", "pt_BR"],
  ["ru", "Русский", "ru_RU"],
  ["tr", "Türkçe", "tr_TR"],
  ["uk", "Українська", "uk_UA"],
  ["zh", "简体中文", "zh_CN"]
];

export const locales = languages.map(([code, name, og]) => ({
  code,
  name,
  og,
  lang: code === "zh" ? "zh-Hans" : code,
  prefix: code === "en" ? "" : "/" + code,
  dir: code === "ar" ? "rtl" : "ltr"
}));

export function alternates(path) {
  return [
    ...locales.map(({ lang, prefix }) => [lang, prefix + path]),
    ["x-default", path]
  ];
}
