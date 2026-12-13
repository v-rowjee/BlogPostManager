using System.Security.Cryptography;
using System.Text;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace BlogPostManager.Tests.Services;

public class AuthServiceTests
{
    [Fact]
    public async Task RefreshAsync_WithValidToken_RotatesRefreshToken()
    {
        const string userId = "user-1";
        const string tokenProvider = "BlogPostManager";
        var refreshTokenId = Guid.NewGuid().ToString("N");
        var refreshToken = $"{refreshTokenId}.old-token-secret";
        var tokenName = $"RefreshToken:{refreshTokenId}";
        var user = new ApplicationUser
        {
            Id = userId,
            UserName = "writer@example.com",
            Email = "writer@example.com",
            FirstName = "Writer",
            LastName = "Person"
        };
        var refreshTokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken)));
        var storedToken = $"{DateTime.UtcNow.AddDays(1).Ticks}.{refreshTokenHash}";
        var userManager = CreateUserManager();

        userManager
            .Setup(manager => manager.FindByIdAsync(userId))
            .ReturnsAsync(user);
        userManager
            .Setup(manager => manager.GetAuthenticationTokenAsync(
                user,
                tokenProvider,
                tokenName))
            .ReturnsAsync(storedToken);
        userManager
            .Setup(manager => manager.RemoveAuthenticationTokenAsync(
                user,
                tokenProvider,
                tokenName))
            .ReturnsAsync(IdentityResult.Success);
        userManager
            .Setup(manager => manager.SetAuthenticationTokenAsync(
                user,
                tokenProvider,
                It.IsAny<string>(),
                It.IsAny<string>()))
            .ReturnsAsync(IdentityResult.Success);

        var service = CreateAuthService(userManager.Object);

        var response = await service.RefreshAsync(userId, refreshToken);

        Assert.NotNull(response);
        Assert.NotEqual(refreshToken, response.RefreshToken);
        Assert.True(response.ExpiresAt > DateTime.UtcNow);
        Assert.True(response.RefreshTokenExpiresAt > DateTime.UtcNow);
        userManager.Verify(
            manager => manager.RemoveAuthenticationTokenAsync(
                user,
                tokenProvider,
                tokenName),
            Times.Once);
        userManager.Verify(
            manager => manager.SetAuthenticationTokenAsync(
                user,
                tokenProvider,
                It.Is<string>(name => name.StartsWith(
                    "RefreshToken:",
                    StringComparison.Ordinal)),
                It.IsAny<string>()),
            Times.Once);
    }

    [Fact]
    public async Task RefreshAsync_WithInvalidToken_DoesNotIssueNewTokens()
    {
        const string userId = "user-1";
        const string tokenProvider = "BlogPostManager";
        var refreshTokenId = Guid.NewGuid().ToString("N");
        var user = new ApplicationUser { Id = userId };
        var tokenName = $"RefreshToken:{refreshTokenId}";
        var userManager = CreateUserManager();

        userManager
            .Setup(manager => manager.FindByIdAsync(userId))
            .ReturnsAsync(user);
        userManager
            .Setup(manager => manager.GetAuthenticationTokenAsync(
                user,
                tokenProvider,
                tokenName))
            .ReturnsAsync($"{DateTime.UtcNow.AddDays(1).Ticks}.{new string('0', 64)}");

        var service = CreateAuthService(userManager.Object);

        var response = await service.RefreshAsync(
            userId,
            $"{refreshTokenId}.incorrect-secret");

        Assert.Null(response);
        userManager.Verify(
            manager => manager.SetAuthenticationTokenAsync(
                It.IsAny<ApplicationUser>(),
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string>()),
            Times.Never);
    }

    [Fact]
    public async Task GoogleLoginAsync_WithExistingGoogleLogin_IssuesTokens()
    {
        var googleUser = new GoogleUserInfo(
            "google-subject",
            "writer@example.com",
            "Writer",
            "Person");
        var user = new ApplicationUser
        {
            Id = "user-1",
            UserName = googleUser.Email,
            Email = googleUser.Email,
            FirstName = googleUser.FirstName!,
            LastName = googleUser.LastName!
        };
        var userManager = CreateUserManager();
        var tokenValidator = new Mock<IGoogleTokenValidator>();
        tokenValidator
            .Setup(validator => validator.ValidateAsync("google-credential"))
            .ReturnsAsync(googleUser);
        userManager
            .Setup(manager => manager.FindByLoginAsync("Google", googleUser.Subject))
            .ReturnsAsync(user);
        userManager
            .Setup(manager => manager.SetAuthenticationTokenAsync(
                user,
                "BlogPostManager",
                It.IsAny<string>(),
                It.IsAny<string>()))
            .ReturnsAsync(IdentityResult.Success);

        var service = CreateAuthService(userManager.Object, tokenValidator.Object);

        var response = await service.GoogleLoginAsync("google-credential");

        Assert.NotNull(response);
        Assert.Equal(user.Id, response.UserId);
        Assert.Equal(user.Email, response.Email);
        userManager.Verify(
            manager => manager.AddLoginAsync(
                It.IsAny<ApplicationUser>(),
                It.IsAny<UserLoginInfo>()),
            Times.Never);
    }

    [Fact]
    public async Task GoogleLoginAsync_WithNewGoogleUser_CreatesAndLinksAccount()
    {
        var googleUser = new GoogleUserInfo(
            "google-subject",
            "writer@example.com",
            "Writer",
            "Person");
        var userManager = CreateUserManager();
        var tokenValidator = new Mock<IGoogleTokenValidator>();
        tokenValidator
            .Setup(validator => validator.ValidateAsync("google-credential"))
            .ReturnsAsync(googleUser);
        userManager
            .Setup(manager => manager.FindByLoginAsync("Google", googleUser.Subject))
            .ReturnsAsync((ApplicationUser?)null);
        userManager
            .Setup(manager => manager.FindByEmailAsync(googleUser.Email))
            .ReturnsAsync((ApplicationUser?)null);
        userManager
            .Setup(manager => manager.CreateAsync(It.IsAny<ApplicationUser>()))
            .ReturnsAsync(IdentityResult.Success);
        userManager
            .Setup(manager => manager.AddLoginAsync(
                It.IsAny<ApplicationUser>(),
                It.IsAny<UserLoginInfo>()))
            .ReturnsAsync(IdentityResult.Success);
        userManager
            .Setup(manager => manager.SetAuthenticationTokenAsync(
                It.IsAny<ApplicationUser>(),
                "BlogPostManager",
                It.IsAny<string>(),
                It.IsAny<string>()))
            .ReturnsAsync(IdentityResult.Success);

        var service = CreateAuthService(userManager.Object, tokenValidator.Object);

        var response = await service.GoogleLoginAsync("google-credential");

        Assert.NotNull(response);
        Assert.Equal(googleUser.Email, response.Email);
        userManager.Verify(
            manager => manager.CreateAsync(It.Is<ApplicationUser>(
                created => created.UserName == googleUser.Email &&
                    created.FirstName == googleUser.FirstName &&
                    created.LastName == googleUser.LastName)),
            Times.Once);
        userManager.Verify(
            manager => manager.AddLoginAsync(
                It.IsAny<ApplicationUser>(),
                It.Is<UserLoginInfo>(login =>
                    login.LoginProvider == "Google" &&
                    login.ProviderKey == googleUser.Subject)),
            Times.Once);
    }

    [Fact]
    public async Task GoogleLoginAsync_WithInvalidCredential_DoesNotLookUpUser()
    {
        var userManager = CreateUserManager();
        var tokenValidator = new Mock<IGoogleTokenValidator>();
        tokenValidator
            .Setup(validator => validator.ValidateAsync("invalid-credential"))
            .ReturnsAsync((GoogleUserInfo?)null);
        var service = CreateAuthService(userManager.Object, tokenValidator.Object);

        var response = await service.GoogleLoginAsync("invalid-credential");

        Assert.Null(response);
        userManager.Verify(
            manager => manager.FindByLoginAsync(
                It.IsAny<string>(),
                It.IsAny<string>()),
            Times.Never);
    }

    private static Mock<UserManager<ApplicationUser>> CreateUserManager()
    {
        var store = new Mock<IUserStore<ApplicationUser>>();
        return new Mock<UserManager<ApplicationUser>>(
            store.Object,
            Options.Create(new IdentityOptions()),
            new PasswordHasher<ApplicationUser>(),
            Array.Empty<IUserValidator<ApplicationUser>>(),
            Array.Empty<IPasswordValidator<ApplicationUser>>(),
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            null!,
            NullLogger<UserManager<ApplicationUser>>.Instance);
    }

    private static AuthService CreateAuthService(
        UserManager<ApplicationUser> userManager,
        IGoogleTokenValidator? tokenValidator = null) =>
        new(
            userManager,
            CreateConfiguration(),
            tokenValidator ?? Mock.Of<IGoogleTokenValidator>());

    private static IConfiguration CreateConfiguration() =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SecretKey"] = "a-test-signing-key-that-is-at-least-thirty-two-bytes",
                ["Jwt:Issuer"] = "BlogPostManager",
                ["Jwt:Audience"] = "BlogPostManager.Client",
                ["Jwt:ExpirationMinutes"] = "60",
                ["Jwt:RefreshTokenExpirationDays"] = "30"
            })
            .Build();
}
