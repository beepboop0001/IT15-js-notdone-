import { Check, X } from "lucide-react";
import { validatePassword, type PasswordStrength } from "@/lib/password-validator";
import { cn } from "@/lib/utils";

interface PasswordStrengthIndicatorProps {
  password: string;
  showRequirements?: boolean;
}

export function PasswordStrengthIndicator({ password, showRequirements = true }: PasswordStrengthIndicatorProps) {
  const strength = validatePassword(password);

  if (!password) return null;

  return (
    <div className="space-y-3">
      {/* Strength Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Password Strength</span>
          <span
            className={cn(
              "font-medium",
              strength.strength === "strong" && "text-success",
              strength.strength === "medium" && "text-warning",
              strength.strength === "weak" && "text-destructive"
            )}
          >
            {strength.strength.charAt(0).toUpperCase() + strength.strength.slice(1)}
          </span>
        </div>
        <div className="flex gap-1">
          <div
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              strength.strength === "weak" ? "bg-destructive" : "bg-muted"
            )}
          />
          <div
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              strength.strength === "medium" || strength.strength === "strong"
                ? "bg-warning"
                : "bg-muted"
            )}
          />
          <div
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              strength.strength === "strong" ? "bg-success" : "bg-muted"
            )}
          />
        </div>
      </div>

      {/* Requirements Checklist */}
      {showRequirements && (
        <div className="space-y-1.5 text-xs">
          <RequirementItem met={strength.hasMinLength} text="At least 8 characters" />
          <RequirementItem met={strength.hasUppercase} text="One uppercase letter (A-Z)" />
          <RequirementItem met={strength.hasLowercase} text="One lowercase letter (a-z)" />
          <RequirementItem met={strength.hasNumber} text="One number (0-9)" />
          <RequirementItem met={strength.hasSpecialChar} text="One special character (!@#$%...)" />
        </div>
      )}
    </div>
  );
}

function RequirementItem({ met, text }: { met: boolean; text: string }) {
  return (
    <div className="flex items-center gap-2">
      {met ? (
        <Check className="h-3.5 w-3.5 text-success" />
      ) : (
        <X className="h-3.5 w-3.5 text-muted-foreground" />
      )}
      <span className={cn("text-muted-foreground", met && "text-foreground")}>{text}</span>
    </div>
  );
}
