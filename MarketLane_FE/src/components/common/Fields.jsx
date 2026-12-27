import { Input } from "../ui/input";
import { Label } from "../ui/label";

export function Field({
  name,
  label,
  form,
  rules,
  type = "text",
  options,
  multiline,
  ...props
}) {
  const error = form.formState.errors[name]; // react-hook-form

  const shared = {
    id: name,
    ...form.register(name, rules),
    "aria-invalid": !!error,
    ...props,
  };
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {options ? (
        <select className="field" {...shared}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : multiline ? (
        <textarea className="field min-h-24" {...shared} />
      ) : (
        <Input className="h-11" type={type} {...shared} />
      )}{" "}
      {error && (
        <p className="text-xs text-red-700">
          {error.message || "Check this field"}
        </p>
      )}
    </div>
  );
}
export const required = { required: "Required" };

export const passwordRules = {
  required: "Required",
  minLength: { value: 12, message: "At least 12 characters" },
  validate: (v) =>
    new TextEncoder().encode(v).length <= 72 || "Maximum 72 bytes",
};
