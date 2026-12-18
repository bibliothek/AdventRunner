namespace Shared

open System

type DoorState = Closed | Open | Done | Failed

type CalendarDistance = Half | Full | Double | HalfImperial | FullImperial

type CalendarDoor =
    { day: int
      distance: double
      state: DoorState }

type Owner = { name: string }

type DistanceUnit = Km | Mi

type Settings = { distanceFactor: double; distance: CalendarDistance ; distanceUnit : DistanceUnit }

type Calendar =
    { settings: Settings
      doors: CalendarDoor list
      verifiedDistance: float option
      hasSeenCompletionPopup: bool
    }

type DisplayType =
    Monthly | Door

type UserData =
    {
       version: string
       owner: Owner
       displayName: string option
       displayType: DisplayType
       calendars: Map<int, Calendar>
       latestPeriod: int
    }


module Settings =
    let initDefault = { distanceFactor = 1.0 ; distance = Full ; distanceUnit = Km }

module Calendar =
    let private initDoors () =
        let days = seq { 1 .. 24 } |> Seq.toList
        let random = Random()
        let distances = days
                        |> List.map double
                        |> List.sortBy (fun _ -> random.Next())
        let doors =
            days
            |> List.map (fun d ->
                { day = d
                  distance = distances.Item(d - 1)
                  state = Closed })
        doors

    let currentPeriod () =
        DateTime.UtcNow.Year

    let initCalendar settings: Calendar =
        { doors = initDoors ()
          settings = settings
          verifiedDistance = None
          hasSeenCompletionPopup = false
          }

    let initUserData owner settings: UserData =
        let period = currentPeriod()
        { owner = owner
          version = "3.0"
          calendars = Map [(period, initCalendar settings)]
          latestPeriod = period
          displayName = None
          displayType = Door}
