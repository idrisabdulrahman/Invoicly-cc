export function toIsoDay(date: Date) {
	// Format the local calendar day; `toISOString()` shifts to UTC and turns
	// e.g. 1 July 00:06 WAT into 30 June, skewing period windows by a day.
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

export type PeriodPreset = "last-6-months" | "year-to-date" | "last-12-months";

export const PERIOD_OPTIONS: Array<{
	value: PeriodPreset;
	label: string;
}> = [
	{ value: "last-6-months", label: "Last 6 months" },
	{ value: "year-to-date", label: "Year to date" },
	{ value: "last-12-months", label: "Last 12 months" },
];

export function resolvePeriod(value: PeriodPreset) {
	const now = new Date();
	const to = toIsoDay(now);

	if (value === "year-to-date") {
		return { from: `${now.getFullYear()}-01-01`, to };
	}

	const from = new Date(now);
	from.setDate(1);
	from.setMonth(from.getMonth() - (value === "last-6-months" ? 5 : 11));
	return { from: toIsoDay(from), to };
}
