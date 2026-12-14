namespace BlogPostManager.Business.Interfaces;

public sealed record PostToEmbed(Guid Id, string Title, string Content);

public interface IPostEmbeddingRepository
{
    /// <summary>Gets posts that have no embedding from the given model, newest first.</summary>
    Task<IReadOnlyList<PostToEmbed>> GetPendingAsync(
        string model,
        int take,
        CancellationToken cancellationToken);

    /// <summary>
    /// Saves an embedding, unless the post was edited or deleted since it was read.
    /// </summary>
    Task SaveAsync(
        PostToEmbed post,
        string model,
        float[] embedding,
        CancellationToken cancellationToken);
}
