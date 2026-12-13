namespace BlogPostManager.Business.DTOs;

public sealed record GoogleUserInfo(
    string Subject,
    string Email,
    string? FirstName,
    string? LastName);
