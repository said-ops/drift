// Reserve the whole title from the first frame so wrapping stays stable.
export default function Headline({ prefix, accent }) {
  function letters(text, start) {
    return [...text].map((letter, i) =>
      letter === " " ? (
        " "
      ) : (
        <span key={i} style={{ "--step": start + i }}>
          {letter}
        </span>
      ),
    );
  }
  return (
    <h1 className="typing" aria-label={prefix + accent}>
      <span aria-hidden="true">
        {letters(prefix, 0)}
        <em>{letters(accent, prefix.length)}</em>
      </span>
    </h1>
  );
}
