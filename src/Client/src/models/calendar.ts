import { FEnum, FOption, None } from "./fsharp-helpers";

export type Calendar = {
    version: string;
    settings: Settings;
    doors: Door[];
    owner: Owner;
    verifiedDistance: FOption<number> | undefined;
    hasSeenCompletionPopup: boolean;
};

export enum DisplayType {
    Monthly,
    Door
}

export type UserData = {
    version: string;
    calendars: { [key: number]: Calendar };
    owner: Owner;
    displayName: FOption<string>;
    latestPeriod: number;
    displayType: FEnum<DisplayType> | undefined;
};

export function emptyCalendar(): Calendar {
    return {
        version: "",
        settings: { distance: { Case: "Full" }, distanceUnit: { Case: "Km" } },
        doors: [],
        owner: { name: "" },
        verifiedDistance: None<number>(),
        hasSeenCompletionPopup: false
    };
}

export function emptyUserData(): UserData {
    return {
        version: "",
        owner: { name: "" },
        calendars: { 0: emptyCalendar() },
        latestPeriod: 0,
        displayName: None<string>(),
        displayType: {Case: DisplayType[DisplayType.Door]}
    };
}

export type Owner = {
    name: string;
};

export type Door = {
    day: number;
    distance: number;
    state: DoorState;
};

export type DoorState = {
    Case: DoorStateCase;
};

export type DoorStateCase = "Closed" | "Open" | "Done" | "Failed";

export type CalendarDistanceCase = "Half" | "Full" | "Double" | "HalfImperial" | "FullImperial";

export type DistanceUnitCase = "Km" | "Mi";

export type Settings = {
    distance: { Case: CalendarDistanceCase };
    distanceUnit: { Case: DistanceUnitCase };
};

const kmPerMile = 1.609344;

const distanceFactors: Record<CalendarDistanceCase, number> = {
    Half: 0.5,
    Full: 1.0,
    Double: 2.0,
    HalfImperial: 0.5 * kmPerMile,
    FullImperial: kmPerMile,
};

const kmPerUnit: Record<DistanceUnitCase, number> = {
    Km: 1.0,
    Mi: kmPerMile,
};

function distanceFactor(settings: Settings): number {
    return distanceFactors[settings.distance?.Case] ?? 1.0;
}

export function distanceUnit(settings: Settings): DistanceUnitCase {
    return settings.distanceUnit?.Case ?? "Km";
}

export function unitLabel(settings: Settings): string {
    return distanceUnit(settings) === "Mi" ? "mi" : "km";
}

export function kmToUnit(km: number, settings: Settings): number {
    return km / kmPerUnit[distanceUnit(settings)];
}

// Door distance multiplier, in the selected unit
export function displayFactor(settings: Settings): number {
    return kmToUnit(distanceFactor(settings), settings);
}
