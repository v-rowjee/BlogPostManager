namespace BlogPostManager.Business.Interfaces;

public interface IPostEmbeddingService
{
    /// <summary>
    /// Embeds every post that needs it. Returns false if any failed and should be retried.
    /// </summary>
    Task<bool> EmbedPendingPostsAsync(CancellationToken cancellationToken);
}
