module Server.Runner

open Microsoft.Extensions.DependencyInjection
open Microsoft.Extensions.Logging
open Newtonsoft.Json
open Saturn
open Giraffe
open Server.Auth.TokenAuthenticationExtensions

open Server.Storage
open Server.MsgProcessor

let userDataStorage = UserDataStorage()
let sharedLinksStorage = SharedLinksStorage()

let serviceConfig (serviceCollection: IServiceCollection) =
    let jsonSerializer: Json.ISerializer =
        NewtonsoftJson.Serializer(JsonSerializerSettings())

    serviceCollection
        .AddSingleton(userDataStorage)
        .AddSingleton(sharedLinksStorage)
        .AddSingleton(jsonSerializer)
        .AddSingleton<SyncQueue>(fun provider -> (userDataStorage, provider.GetService<ILogger<SyncQueue>>()) |> SyncQueue)

let webApp =
    choose
        [ WebhookEndpoints.handlers
          SharedLinkEndpoints.handlers
          CalendarEndpoints.handlers ]


let app =
    application {
        url "http://0.0.0.0:8085"
        use_token_authentication
        use_router webApp
        memory_cache
        use_static "public"
        use_gzip
        service_config serviceConfig
    }

run app
