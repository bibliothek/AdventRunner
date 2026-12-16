module Server.Storage

open System
open System.IO
open Newtonsoft.Json
open Shared

let private getStoragePath () =
    System.Environment.GetEnvironmentVariable "AR_Storage_Path"
    |> Option.ofObj
    |> Option.defaultValue ".data"

let private getContainerPath containerName =
    Path.GetFullPath(Path.Combine(getStoragePath (), containerName))

let private toFileName (id: string) = id.Replace('|', '-')

let private getPath containerName (id: string) =
    let containerPath = getContainerPath containerName

    if not (Directory.Exists containerPath) then
        Directory.CreateDirectory containerPath |> ignore

    let path = Path.GetFullPath(Path.Combine(containerPath, $"%s{toFileName id}.json"))

    if Path.GetDirectoryName path <> containerPath then
        raise (ArgumentException $"Invalid storage id: %s{id}")

    path

let private uploadData containerName id data =
    let path = getPath containerName id
    let serializedData = JsonConvert.SerializeObject data
    File.WriteAllText(path, serializedData)

let private dataExists containerName id = File.Exists(getPath containerName id)

let private getData<'T> containerName id =
    let path = getPath containerName id
    let serializedData = File.ReadAllText path
    JsonConvert.DeserializeObject<'T> serializedData

let private listAllEntries containerName =
    let containerPath = getContainerPath containerName

    Directory.GetFiles containerPath
    |> Array.map Path.GetFileNameWithoutExtension

let private migrateV2toV3 (userData: UserData) =
    let mapCalendar (cal: Calendar) =
        { cal with
            settings =
                { cal.settings with
                    distance =
                        match cal.settings.distanceFactor with
                        | 0.5 -> Half
                        | 2.0 -> Double
                        | _ -> Full
                }
        }

    match userData.version with
    | "2.0" ->
        { userData with
            version = "3.0"
            calendars = userData.calendars |> Map.map (fun _ -> mapCalendar)
        }
    | _ -> userData

type UserDataStorage() =
    let containerName = "users"
    let getId owner = owner.name

    member __.GetUserData owner =
        getData<UserData> containerName (getId owner)

    member __.UserExists owner = dataExists containerName (getId owner)

    member __.UpdateUserData(updatedUserData: UserData) =
        uploadData containerName (getId updatedUserData.owner) updatedUserData
        updatedUserData

    member __.AddNewUser userData =
        uploadData containerName (getId userData.owner) userData
        userData

    member __.Migrate() =
        listAllEntries containerName
        |> Array.iter (fun name ->
            getData<UserData> containerName name
            |> migrateV2toV3
            |> __.UpdateUserData
            |> ignore )
