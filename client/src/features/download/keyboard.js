export function navigateQuality(event) {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const radios = Array.from(
    event.currentTarget.querySelectorAll("input[type=radio]:enabled"),
  );
  const index = radios.indexOf(event.target);
  if (index < 0) return;
  const columns = getComputedStyle(
    event.currentTarget,
  ).gridTemplateColumns.split(" ").length;
  const last = radios.length - 1;
  const moves = {
    Home: 0,
    End: last,
    ArrowLeft: index === 0 ? last : index - 1,
    ArrowRight: index === last ? 0 : index + 1,
    ArrowUp:
      index >= columns ? index - columns : index === 0 ? last : index - 1,
    ArrowDown:
      index + columns <= last
        ? index + columns
        : index === last
          ? 0
          : index + 1,
  };
  const target = radios[moves[event.key]];
  if (!target) return;
  event.preventDefault();
  target.focus();
  target.click();
}
