using BlogPostManager.Business.DTOs;

namespace BlogPostManager.Business.Interfaces;

public interface IGoogleTokenValidator
{
    Task<GoogleUserInfo?> ValidateAsync(string credential);
}
