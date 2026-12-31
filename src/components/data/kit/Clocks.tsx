/** Minutes on a dial: one turn is an hour, and what goes past it starts a
 * second, outer turn. */
export type Clock = {
  id: string;
  name: string;
  from: number;
  to: number;
  text: string;
};

const point = (minute: number, radius: number) => {
  const a = (minute / 60) * 2 * Math.PI;
  return `${(100 + radius * Math.sin(a)).toFixed(2)} ${(100 - radius * Math.cos(a)).toFixed(2)}`;
};

/** Arc between two minutes of the same hour. */
function arc(from: number, to: number, radius: number) {
  if (to - from >= 60)
    return `M${point(0, radius)}A${radius} ${radius} 0 1 1 ${point(30, radius)}A${radius} ${radius} 0 1 1 ${point(0, radius)}`;
  return `M${point(from, radius)}A${radius} ${radius} 0 ${to - from > 30 ? 1 : 0} 1 ${point(to, radius)}`;
}

/** The part of a stretch of minutes that falls in each hour. */
const turns = (from: number, to: number) =>
  [0, 1].flatMap((hour) => {
    const [a, b] = [Math.max(from - 60 * hour, 0), Math.min(to - 60 * hour, 60)];
    return b > a ? [{ d: arc(a, b, hour ? 84 : 66), key: hour }] : [];
  });

export function Clocks({ items }: { items: Clock[] }) {
  return (
    <ul className="dh-clocks">
      {items.map((item) => (
        <li key={item.id}>
          <svg viewBox="0 0 200 200" role="img" aria-label={`${item.name}: ${item.text}`}>
            <circle cx="100" cy="100" r="66" />
            {Array.from({ length: 60 }, (_, i) => (
              <path
                key={i}
                data-hour={i % 5 === 0 || undefined}
                d={`M${point(i, 95)}L${point(i, i % 5 === 0 ? 99 : 97.5)}`}
              />
            ))}
            {turns(0, item.from).map(({ d, key }) => (
              <path key={key} d={d} data-arc="sure" />
            ))}
            {turns(item.from, item.to).map(({ d, key }) => (
              <path key={key} d={d} data-arc="up-to" />
            ))}
          </svg>
          <p>
            <b>{item.text}</b>
            <span>{item.name}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
