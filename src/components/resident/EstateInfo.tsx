import { Mail, Phone } from "lucide-react";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { useAuth } from "@/contexts/AuthContext";
import { parseEstateBranding } from "@/lib/estate-branding";

/** House rules and estate office contacts, as the manager set them in Estate settings. */
export function EstateInfo() {
  const { estate } = useAuth();
  const branding = parseEstateBranding(estate?.branding);
  const rules = ((estate?.security_rules as { rules?: string } | undefined)?.rules ?? "").trim();
  const phone = branding.support_phone?.trim();
  const email = branding.support_email?.trim();
  if (!rules && !phone && !email) return null;

  return (
    <>
      <SectionTitle className="mt-6">Your estate</SectionTitle>
      <MobileCard className="space-y-4 !p-4">
        {(phone || email) && (
          <div className="flex flex-wrap gap-2">
            {phone && (
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-background/60"
              >
                <Phone className="h-4 w-4 text-gold" /> Call estate office
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm hairline hover:bg-background/60"
              >
                <Mail className="h-4 w-4 text-gold" /> Email
              </a>
            )}
          </div>
        )}
        {rules && (
          <div>
            <h3 className="text-sm font-semibold">House rules</h3>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {rules}
            </p>
          </div>
        )}
      </MobileCard>
    </>
  );
}
