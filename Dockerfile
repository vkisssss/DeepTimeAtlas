FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish Atlas.Api --configuration Release --output /app \
    && dotnet publish Atlas.Client --configuration Release --output /client

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
# Program.cs serves the client when it finds this file.
COPY --from=build /client/Atlas.Client.staticwebassets.endpoints.json .
COPY --from=build /client/wwwroot wwwroot
# The hosting platform ends HTTPS in front of the container and passes the original scheme in a header.
ENV ASPNETCORE_HTTP_PORTS=10000 ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
EXPOSE 10000
USER $APP_UID
ENTRYPOINT ["dotnet", "Atlas.Api.dll"]
