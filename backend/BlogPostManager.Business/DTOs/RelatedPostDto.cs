namespace BlogPostManager.Business.DTOs;

/// <summary>A link to another post, without its content.</summary>
public class RelatedPostDto
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Author { get; set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; set; }

    public int ReadingTimeMinutes { get; set; }
}
