import type { Country } from "@/lib/countries";
import Picture from "./Picture";

type Props = {
  /** The country asked for, or `null` while there is none yet: the frame is then empty. */
  country: Country | null;
  /** Whether the question names the country. If not, nothing here may. */
  named: boolean;
  /** Called with the country's id when its flag cannot be shown. */
  onFail: (id: string) => void;
};

/**
 * The flag of the country a question asks for, in the question section of a
 * game. The `ask` rules in globals.css place and size it.
 */
export default function AskedFlag({ country, named, onFail }: Props) {
  if (!country) return <span className="ask-flag block border border-line bg-paper" />;
  return (
    <Picture
      key={country.id}
      kind="flags"
      country={country}
      alt={named ? "" : "Flag of the country asked for"}
      className="ask-flag border border-ink"
      onFail={() => onFail(country.id)}
    />
  );
}
