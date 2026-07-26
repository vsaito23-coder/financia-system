import { Button } from "@/components/ui/button";
import { logoutAction } from "@/shared/actor/actions";

export function SignOutButton() {
  return (
    <form action={logoutAction}>
      <Button type="submit" variant="ghost" size="sm" className="text-primary-foreground hover:text-primary-foreground">
        Sair
      </Button>
    </form>
  );
}
