namespace BlogPostManager.Business.DTOs;

public class BlogPostPageDto
{
    public required IReadOnlyList<BlogPostDto> Items { get; init; }

    public required int TotalCount { get; init; }

    public required bool HasMore { get; init; }
}
