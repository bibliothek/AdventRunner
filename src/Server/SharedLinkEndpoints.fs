module Server.SharedLinkEndpoints

open System
open Microsoft.AspNetCore.Http
open Giraffe
open Server.Auth.EndpointsHelpers
open Shared
open Server.Storage

let getHandler (id: string) next (ctx: HttpContext) =
    let linkStorage = ctx.GetService<SharedLinksStorage>()

    match linkStorage.LinkExists id with
    | false ->
        ctx.SetStatusCode 404
        next ctx
    | true ->
        let userDataStorage = ctx.GetService<UserDataStorage>()
        let sharedLink = linkStorage.GetSharedLink id
        let userData =
            userDataStorage.GetUserData sharedLink.owner
        let response: SharedLinkResponse = { calendar = userData.calendars.[sharedLink.period]; displayName = userData.displayName; period = sharedLink.period}
        json response next ctx

let getUpdatedSharedLinkInUserData userData sharedLinkOption period =
    let calendarToUpdate = userData.calendars.[period]

    let updatedCalendar =
        { calendarToUpdate with
              settings =
                  { calendarToUpdate.settings with
                        sharedLinkId = sharedLinkOption } }

    { userData with
          calendars = userData.calendars.Add(period, updatedCalendar) }

let deleteHandler (id: string) next (ctx: HttpContext) =
    let linkStorage = ctx.GetService<SharedLinksStorage>()
    let userDataStorage = ctx.GetService<UserDataStorage>()
    let owner = getUser ctx

    match linkStorage.LinkExists id with
    | false ->
        ctx.SetStatusCode 404
        next ctx
    | true ->
        let sharedLink = linkStorage.GetSharedLink id

        if sharedLink.owner <> owner then
            ctx.SetStatusCode 403
            next ctx
        else
            let userData = userDataStorage.GetUserData owner

            let updatedUserData =
                getUpdatedSharedLinkInUserData userData None sharedLink.period

            userDataStorage.UpdateUserData updatedUserData
            |> ignore

            linkStorage.DeleteSharedLink id |> ignore
            ctx.SetStatusCode 204
            next ctx

let postHandler next (ctx: HttpContext) =
    task {
        let linkStorage = ctx.GetService<SharedLinksStorage>()
        let userDataStorage = ctx.GetService<UserDataStorage>()
        let owner = getUser ctx

        let! sharedLinkPostRequest = ctx.BindJsonAsync<Shared.SharedLinkPostRequest>()
        let sharedLinkId = Guid.NewGuid() |> ShortGuid.fromGuid

        let sharedLink =
            { id = sharedLinkId
              owner = owner
              period = sharedLinkPostRequest.period }

        let userData = userDataStorage.GetUserData owner

        let updatedUserData =
            getUpdatedSharedLinkInUserData userData (Some sharedLinkId) sharedLinkPostRequest.period

        linkStorage.UpsertSharedLink sharedLink |> ignore

        return! json (userDataStorage.UpdateUserData updatedUserData) next ctx
    }


let handlers: HttpFunc -> HttpContext -> HttpFuncResult =
    choose [ GET
             >=> routef "/api/sharedCalendars/%s" getHandler

             mustBeLoggedIn
             >=> POST
             >=> route "/api/sharedCalendars"
             >=> postHandler

             mustBeLoggedIn
             >=> DELETE
             >=> routef "/api/sharedCalendars/%s" deleteHandler ]
