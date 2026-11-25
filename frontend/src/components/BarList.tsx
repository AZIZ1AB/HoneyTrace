interface Item {
  label: string;
  value: number;
  display: string;
}

interface Props {
  items: Item[];
  inline?: boolean;
}

export function BarList({ items, inline = false }: Props) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className={inline ? "barlist barlist--inline" : "barlist"}>
      {items.map((i) => (
        <div className="bar" key={i.label}>
          {inline ? (
            <span className="bar__label">{i.label}</span>
          ) : (
            <div className="bar__row"><span>{i.label}</span><span>{i.display}</span></div>
          )}
          <div className="bar__track">
            <div className="bar__fill" style={{ width: (i.value / max) * 100 + "%" }} />
          </div>
          {inline && <span className="bar__count">{i.display}</span>}
        </div>
      ))}
    </div>
  );
}