import { Moon, Sun } from "lucide-react";
import { Button } from "#/components/ui/button";
import { useTheme } from "./theme-provider";

export function ThemeToggle({ className }: { className?: string }) {
	const { toggleTheme } = useTheme();

	return (
		<Button
			type="button"
			variant="ghost"
			size="icon"
			className={className}
			aria-label="Switch between light and dark mode"
			title="Switch between light and dark mode"
			onClick={toggleTheme}
		>
			{/* Both icons render on the server and CSS reveals the one matching the
			    persisted theme, so SSR never mismatches hydration when the inline
			    head script has already applied light mode. */}
			<Moon className="block h-4 w-4 dark:hidden" aria-hidden="true" />
			<Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
		</Button>
	);
}
