namespace BlogPostManager.Business.Entities;

public class BlogPost
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Content { get; set; } = string.Empty;


    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public DateTimeOffset? UpdatedAt { get; set; }

    public string? UserId { get; set; }

    public ApplicationUser? User { get; set; }
}