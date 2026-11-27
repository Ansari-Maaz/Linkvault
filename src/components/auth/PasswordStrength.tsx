import { passwordStrength } from "@/lib/auth";
import { cn } from "@/lib/utils";

const barTone = ["bg-destructive", "bg-primary", "bg-success"] as const;
const textTone = ["text-destructive", "text-primary", "text-success"] as const;

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;

  const strength = passwordStrength(password);

  return (
    <div className="space-y-1.5" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-medium text-muted-foreground">Password strength</span>
        <span className={cn("text-[10px] font-semibold", textTone[strength.score])}>
          {strength.label}
        </span>
      </div>
      <div
        role="meter"
        aria-label={`Password strength: ${strength.label}`}
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={strength.score}
        className="grid grid-cols-3 gap-1"
      >
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={cn(
              "h-1.5 rounded-full bg-border transition-colors",
              index <= strength.score && barTone[strength.score],
            )}
          />
        ))}
      </div>
      <p className="text-[10px] leading-4 text-muted-foreground">{strength.hint}</p>
    </div>
  );
}
