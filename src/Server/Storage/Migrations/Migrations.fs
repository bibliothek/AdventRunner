module Server.Migrations

open Shared

let migrateV2toV3 (userData: UserData) =
    let mapCalendar (cal: Calendar) =
        { cal with
            settings =
                { cal.settings with
                    distance =
                        match cal.settings.distanceFactor with
                        | 0.5 -> Half
                        | 2.0 -> Double
                        | _ -> Full
                    distanceUnit = Km
                }
        }

    match userData.version with
    | "2.0" ->
        Some
            { userData with
                version = "3.0"
                calendars = userData.calendars |> Map.map (fun _ -> mapCalendar)
            }
    | _ -> None
