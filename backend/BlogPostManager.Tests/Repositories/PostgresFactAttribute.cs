namespace BlogPostManager.Tests.Repositories;

/// <summary>
/// A test that needs a real PostgreSQL server. It is skipped unless
/// FOLIO_TEST_POSTGRES holds a connection string whose user may create databases.
/// </summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class PostgresFactAttribute : FactAttribute
{
    public static string? ConnectionString =>
        Environment.GetEnvironmentVariable("FOLIO_TEST_POSTGRES");

    public PostgresFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(ConnectionString))
            Skip = "Set FOLIO_TEST_POSTGRES to run the PostgreSQL search tests.";
    }
}
