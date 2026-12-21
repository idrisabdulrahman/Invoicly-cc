import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "#/utils/cn";

interface RouteTransitionProps {
	routeKey: string;
	children: ReactNode;
	className?: string;
}

/**
 * Subtle settle on dashboard route changes.
 *
 * The previous `AnimatePresence mode="wait"` faded the old page to opacity 0
 * for 180ms before mounting the next one, so every navigation passed through a
 * blank frame. The new page now mounts immediately at full opacity and only
 * settles a few pixels into place — no blank gap, no flash.
 */
export function RouteTransition({
	routeKey,
	children,
	className,
}: RouteTransitionProps) {
	return (
		<motion.div
			key={routeKey}
			className={cn("w-full", className)}
			initial={{ opacity: 1, y: 6 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
		>
			{children}
		</motion.div>
	);
}
