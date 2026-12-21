import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
} from "@tanstack/react-router";
import { MotionConfig } from "framer-motion";
import { TextSizeProvider } from "#/components/text-size/text-size-provider";
import { ThemeProvider } from "#/components/theme/theme-provider";
import { Toaster } from "../components/ui/toaster";
import TanStackQueryProvider from "../integrations/tanstack-query/root-provider";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: "Invoicly",
			},
			// Social card, declared once here so every public route inherits it.
			// Routes set their own og:title/og:description/og:url; the image is
			// shared. Regenerate from the brand tokens if the tagline changes.
			{
				property: "og:image",
				content: "https://invoicly.cv/og-image.png",
			},
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{
				property: "og:image:alt",
				content: "Invoicly — Send the bill. Track the trail.",
			},
			{ property: "og:site_name", content: "Invoicly" },
			{ name: "twitter:card", content: "summary_large_image" },
		],
		links: [
			{
				// Marketing and auth paint in Instrument Sans; preload the 30 KB
				// variable face so the first paint never swaps from the fallback.
				rel: "preload",
				href: "/fonts/instrument-sans-latin-var.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "stylesheet",
				href: appCss,
			},
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg",
			},
			{
				rel: "alternate icon",
				type: "image/x-icon",
				href: "/favicon.ico",
			},
			{
				rel: "apple-touch-icon",
				href: "/apple-touch-icon.png",
			},
		],
		scripts: [
			{
				// Applies the persisted theme to <html> before first paint: the CSS
				// :root default is light, so an unhandled dark preference (also the
				// app default) would flash white on every reload until hydration.
				children: `(function(){try{var e=localStorage.getItem("invoicly.theme");if(e===null){e=localStorage.getItem("velure.theme");if(e!==null){localStorage.setItem("invoicly.theme",e);localStorage.removeItem("velure.theme")}}var t=e==="light"?"light":"dark";var r=document.documentElement;r.classList.remove("light","dark");r.classList.add(t);r.style.colorScheme=t}catch(e){}})();`,
			},
			{
				children: `(function(){try{var s=localStorage.getItem("invoicly.textSize");if(s===null){s=localStorage.getItem("velure.textSize");if(s!==null){if(s!=="sm"&&s!=="lg"){s=null}else{localStorage.setItem("invoicly.textSize",s);localStorage.removeItem("velure.textSize")}}}if(s==="sm"||s==="lg"){document.documentElement.classList.add("text-"+s)}}catch(e){}})();`,
			},
		],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body className="bg-background text-foreground antialiased">
				<ThemeProvider>
					<TextSizeProvider>
						<TanStackQueryProvider>
							<MotionConfig reducedMotion="user">
								{children}
								<Toaster />
							</MotionConfig>
						</TanStackQueryProvider>
					</TextSizeProvider>
				</ThemeProvider>
				<Scripts />
			</body>
		</html>
	);
}
