namespace BlogPostManager.Business.Interfaces;

/// <summary>Turns text into a vector, so that texts with similar meanings are close together.</summary>
public interface IEmbeddingClient
{
    bool IsConfigured { get; }

    /// <summary>Vectors from different models cannot be compared with each other.</summary>
    string Model { get; }

    Task<float[]> EmbedAsync(string text, CancellationToken cancellationToken);
}
