using BlogPostManager.Business.Services;
using Microsoft.Extensions.Configuration;

namespace BlogPostManager.Tests.Services;

public class GoogleTokenValidatorTests
{
    [Fact]
    public async Task ValidateAsync_WithMalformedCredential_ReturnsNull()
    {
        var validator = new GoogleTokenValidator(CreateConfiguration("client-id"));

        var result = await validator.ValidateAsync("not-a-jwt");

        Assert.Null(result);
    }

    [Fact]
    public async Task ValidateAsync_WithoutClientId_ThrowsConfigurationError()
    {
        var validator = new GoogleTokenValidator(CreateConfiguration(null));

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => validator.ValidateAsync("credential"));

        Assert.Contains("Google client ID", exception.Message);
    }

    private static IConfiguration CreateConfiguration(string? clientId) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Google:ClientId"] = clientId
            })
            .Build();
}
