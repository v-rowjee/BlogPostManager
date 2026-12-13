
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace BlogPostManager.Business.Services;

public class AuthService : IAuthService
{
    private const string RefreshTokenProvider = "BlogPostManager";
    private const string RefreshTokenNamePrefix = "RefreshToken:";

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IGoogleTokenValidator _googleTokenValidator;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        IConfiguration configuration,
        IGoogleTokenValidator googleTokenValidator)
    {
        _userManager = userManager;
        _configuration = configuration;
        _googleTokenValidator = googleTokenValidator;
    }

    public async Task<AuthResponseDto?> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim();

        var existingUser = await _userManager.FindByEmailAsync(email);

        if (existingUser != null)
            return null;

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim()
        };

        var result = await _userManager.CreateAsync(user, dto.Password);

        if (!result.Succeeded)
            return null;

        return await GenerateTokenAsync(user);
    }

    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto)
    {
        var email = dto.Email.Trim();

        var user = await _userManager.FindByEmailAsync(email);

        if (user == null)
            return null;

        var passwordValid = await _userManager.CheckPasswordAsync(
            user,
            dto.Password);

        if (!passwordValid)
            return null;

        return await GenerateTokenAsync(user);
    }

    public async Task<AuthResponseDto?> GoogleLoginAsync(string credential)
    {
        if (string.IsNullOrWhiteSpace(credential))
            return null;

        var googleUser = await _googleTokenValidator.ValidateAsync(credential);
        if (googleUser is null)
            return null;

        var loginInfo = new UserLoginInfo(
            "Google",
            googleUser.Subject,
            "Google");
        var user = await _userManager.FindByLoginAsync(
            loginInfo.LoginProvider,
            loginInfo.ProviderKey);

        if (user is null)
        {
            var email = googleUser.Email.Trim();
            user = await _userManager.FindByEmailAsync(email);
            var createdUser = false;

            if (user is null)
            {
                var name = email.Split('@', 2)[0];
                user = new ApplicationUser
                {
                    UserName = email,
                    Email = email,
                    FirstName = string.IsNullOrWhiteSpace(googleUser.FirstName)
                        ? name
                        : googleUser.FirstName.Trim(),
                    LastName = googleUser.LastName?.Trim() ?? string.Empty
                };

                var createResult = await _userManager.CreateAsync(user);
                if (!createResult.Succeeded)
                    return null;

                createdUser = true;
            }

            var linkResult = await _userManager.AddLoginAsync(user, loginInfo);
            if (!linkResult.Succeeded)
            {
                var linkedUser = await _userManager.FindByLoginAsync(
                    loginInfo.LoginProvider,
                    loginInfo.ProviderKey);
                if (linkedUser is not null)
                {
                    user = linkedUser;
                }
                else
                {
                    if (createdUser)
                    {
                        var deleteResult = await _userManager.DeleteAsync(user);
                        if (!deleteResult.Succeeded)
                        {
                            throw new InvalidOperationException(
                                "The unlinked Google account could not be removed.");
                        }
                    }

                    return null;
                }
            }
        }

        return await GenerateTokenAsync(user);
    }

    public async Task<AuthResponseDto?> RefreshAsync(
        string userId,
        string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(userId) ||
            string.IsNullOrWhiteSpace(refreshToken))
        {
            return null;
        }

        var separatorIndex = refreshToken.IndexOf('.');
        if (separatorIndex <= 0 ||
            !Guid.TryParseExact(
                refreshToken[..separatorIndex],
                "N",
                out _))
        {
            return null;
        }

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null)
            return null;

        var tokenName = RefreshTokenNamePrefix + refreshToken[..separatorIndex];
        var storedToken = await _userManager.GetAuthenticationTokenAsync(
            user,
            RefreshTokenProvider,
            tokenName);

        if (storedToken is null)
            return null;

        var storedSeparatorIndex = storedToken.IndexOf('.');
        if (storedSeparatorIndex <= 0)
            return null;

        if (!long.TryParse(
                storedToken[..storedSeparatorIndex],
                NumberStyles.None,
                CultureInfo.InvariantCulture,
                out var expiresAtTicks))
        {
            return null;
        }

        if (expiresAtTicks < DateTime.MinValue.Ticks ||
            expiresAtTicks > DateTime.MaxValue.Ticks)
        {
            return null;
        }

        var storedHash = storedToken[(storedSeparatorIndex + 1)..];
        if (storedHash.Length != 64 ||
            storedHash.Any(character => !Uri.IsHexDigit(character)))
        {
            return null;
        }

        var expiresAt = new DateTime(expiresAtTicks, DateTimeKind.Utc);
        if (expiresAt <= DateTime.UtcNow)
        {
            await RemoveRefreshTokenAsync(user, tokenName);
            return null;
        }

        var expectedHash = Convert.FromHexString(storedHash);
        var suppliedHash = SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken));
        if (!CryptographicOperations.FixedTimeEquals(expectedHash, suppliedHash))
            return null;

        await RemoveRefreshTokenAsync(user, tokenName);
        return await GenerateTokenAsync(user);
    }

    private async Task<AuthResponseDto> GenerateTokenAsync(ApplicationUser user)
    {
        var jwtSettings = _configuration.GetSection("Jwt");

        var secretKey = jwtSettings["SecretKey"]
            ?? throw new InvalidOperationException(
                "JWT signing key is not configured.");

        var issuer = jwtSettings["Issuer"]
            ?? throw new InvalidOperationException(
                "JWT issuer is not configured.");

        var audience = jwtSettings["Audience"]
            ?? throw new InvalidOperationException(
                "JWT audience is not configured.");

        var expirationMinutes = int.Parse(
            jwtSettings["ExpirationMinutes"] ?? "60");

        var expiresAt = DateTime.UtcNow.AddMinutes(expirationMinutes);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id),
            new(ClaimTypes.Name, user.UserName!),
            new(ClaimTypes.Email, user.Email!),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(secretKey));

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        var refreshTokenExpirationDays = int.Parse(
            jwtSettings["RefreshTokenExpirationDays"] ?? "30",
            CultureInfo.InvariantCulture);
        var refreshTokenExpiresAt = DateTime.UtcNow
            .AddDays(refreshTokenExpirationDays);
        var refreshTokenId = Guid.NewGuid().ToString("N");
        var tokenSecret = Convert.ToBase64String(
                RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
        var refreshToken = $"{refreshTokenId}.{tokenSecret}";
        var refreshTokenHash = Convert.ToHexString(
            SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken)));

        var refreshTokenResult = await _userManager.SetAuthenticationTokenAsync(
            user,
            RefreshTokenProvider,
            RefreshTokenNamePrefix + refreshTokenId,
            $"{refreshTokenExpiresAt.Ticks}.{refreshTokenHash}");

        if (!refreshTokenResult.Succeeded)
        {
            throw new InvalidOperationException(
                "The refresh token could not be stored.");
        }

        return new AuthResponseDto
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            ExpiresAt = expiresAt,
            RefreshToken = refreshToken,
            RefreshTokenExpiresAt = refreshTokenExpiresAt,
            UserId = user.Id,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email!
        };
    }

    private async Task RemoveRefreshTokenAsync(
        ApplicationUser user,
        string tokenName)
    {
        var result = await _userManager.RemoveAuthenticationTokenAsync(
            user,
            RefreshTokenProvider,
            tokenName);

        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                "The refresh token could not be revoked.");
        }
    }
}
