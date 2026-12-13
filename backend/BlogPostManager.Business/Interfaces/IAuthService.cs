
using BlogPostManager.Business.DTOs;

namespace BlogPostManager.Business.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto?> RegisterAsync(RegisterDto dto);

    Task<AuthResponseDto?> LoginAsync(LoginDto dto);

    Task<AuthResponseDto?> GoogleLoginAsync(string credential);

    Task<AuthResponseDto?> RefreshAsync(string userId, string refreshToken);
}
