import { tokenize } from "@/lib/strata";

export function WordStream({
  text,
  hotRatio,
  tone,
  onBore,
  empty,
}: {
  text: string;
  hotRatio: number | null;
  tone: "ink" | "umber";
  onBore: (ratio: number) => void;
  empty: string;
}) {
  const tokens = tokenize(text);
  const words = tokens.filter((token) => /\p{L}|\p{N}/u.test(token));
  if (!words.length) {
    return <p className="font-serif text-leaf text-faded italic">{empty}</p>;
  }
  let wordIndex = 0;
  return (
    <p
      className={
        tone === "ink"
          ? "font-serif text-leaf text-pretty break-words text-ink"
          : "font-serif text-leaf text-pretty break-words text-umber italic"
      }
    >
      {tokens.map((token, index) => {
        if (token === "\n") return <br key={`br-${index}`} />;
        if (!/\p{L}|\p{N}/u.test(token)) {
          return <span key={`mark-${index}`}>{token} </span>;
        }
        const at = wordIndex;
        wordIndex += 1;
        const ratio = words.length <= 1 ? 0 : at / (words.length - 1);
        const hot =
          hotRatio != null && Math.round(hotRatio * (words.length - 1)) === at;
        return (
          <span key={`${token}-${index}`}>
            <button
              type="button"
              className="word"
              data-hot={hot ? "true" : "false"}
              aria-pressed={hot}
              onClick={() => onBore(ratio)}
            >
              {token}
            </button>{" "}
          </span>
        );
      })}
    </p>
  );
}
