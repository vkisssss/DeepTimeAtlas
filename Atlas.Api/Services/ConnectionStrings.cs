using Npgsql;

namespace Atlas.Api.Services;

public static class ConnectionStrings
{
    /// <summary>
    /// Hosting providers show the connection string as a postgresql:// address, which Npgsql does not read.
    /// Any other text is returned unchanged.
    /// </summary>
    public static string? Normalize(string? value)
    {
        value = value?.Trim();
        if (value == null
            || !(value.StartsWith("postgresql://", StringComparison.Ordinal)
                || value.StartsWith("postgres://", StringComparison.Ordinal)))
        {
            return value;
        }

        // The message must not contain the address, because it holds the password.
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.UserInfo.Split(':', 2) is not [var user, var password])
        {
            throw new InvalidOperationException("The database address needs a user name, a password and a host.");
        }

        return new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(user),
            Password = Uri.UnescapeDataString(password),
            SslMode = SslMode.VerifyFull
        }.ConnectionString;
    }
}
