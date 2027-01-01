import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

/** A labelled text box. `code` marks a room code: spaced capitals, no autocomplete. */
export function TextField({
  label,
  code = false,
  ...input
}: { label: string; code?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ui-field">
      <span>{label}</span>
      <input data-code={code || undefined} autoComplete={code ? "off" : undefined} {...input} />
    </label>
  );
}

/** A labelled native select. */
export function SelectField({
  label,
  children,
  ...select
}: { label: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="ui-field">
      <span>{label}</span>
      <select {...select}>{children}</select>
    </label>
  );
}

export type Choice<T extends string> = {
  value: T;
  label: ReactNode;
  /** One short line under the label. */
  note?: string;
  disabled?: boolean;
};

/** One question answered by picking a card. Arrow keys move between the cards. */
export function ChoiceField<T extends string>({
  label,
  name,
  value,
  onChange,
  options,
  columns = 2,
}: {
  label: string;
  /** Unique on the page; groups the radio inputs. */
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: Choice<T>[];
  columns?: number;
}) {
  return (
    <fieldset className="ui-field">
      <legend>{label}</legend>
      <div className="ui-choices" style={{ ["--ui-choice-columns" as string]: columns }}>
        {options.map((o) => (
          <label key={o.value} className="ui-choice" title={o.disabled ? o.note : undefined}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
            />
            <span>
              {o.label}
              {o.note && <small>{o.note}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A quiet line of help under a field. */
export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="ui-field-hint">{children}</p>;
}

/** What went wrong, next to the field it concerns. */
export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <p className="ui-notice" role="alert">
      {children}
    </p>
  );
}

/** The bottom of a dialog form. It stays in view while the fields above it scroll. */
export function FormFooter({ children }: { children: ReactNode }) {
  return <div className="ui-form-footer">{children}</div>;
}

/** A tick box with a name and one line about what it changes. */
export function CheckField({
  label,
  note,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode; note?: ReactNode }) {
  return (
    <label className="ui-check">
      <input type="checkbox" {...input} />
      <span>
        <strong>{label}</strong>
        {note && <small>{note}</small>}
      </span>
    </label>
  );
}
