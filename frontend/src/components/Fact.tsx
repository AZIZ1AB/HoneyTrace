interface Props {
  label: string;
  value: string;
  large?: boolean;
}

export function Fact({ label, value, large = false }: Props) {
  return (
    <div className="fact">
      <p className="fact__label">{label}</p>
      <p className={large ? "fact__value fact__value--lg" : "fact__value"}>{value}</p>
    </div>
  );
}